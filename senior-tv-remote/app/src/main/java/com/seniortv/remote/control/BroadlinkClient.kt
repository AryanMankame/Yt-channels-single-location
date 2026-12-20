package com.seniortv.remote.control

import com.seniortv.remote.util.DiagLog
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.SocketTimeoutException
import javax.crypto.Cipher
import javax.crypto.spec.IvParameterSpec
import javax.crypto.spec.SecretKeySpec

data class BroadlinkInfo(val host: String, val devType: Int, val mac: ByteArray)

/**
 * Local-LAN client for Broadlink RM mini / RM4 mini / RM pro IR blasters (UDP port 80, AES-128-CBC).
 *
 * EXPERIMENTAL / UNTESTED ON HARDWARE: the packet layout follows the community-documented protocol
 * (python-broadlink). RM4-family devices use a different inner framing, detected via [RM4_TYPES].
 * Validate against a real device before relying on it (see docs/TESTING.md, test H-6).
 */
class BroadlinkClient(private val host: String) : IrBlaster {
    private val mutex = Mutex()
    private var info: BroadlinkInfo? = null
    private var devId = 0
    private var key = DEFAULT_KEY.copyOf()
    private var count = (0..0xFFFF).random()
    private var authed = false

    override suspend fun isAvailable(): Boolean = withContext(Dispatchers.IO) { mutex.withLock { ensureAuth() } }

    override suspend fun send(code: String): Boolean = withContext(Dispatchers.IO) {
        mutex.withLock {
            val data = IrCodec.broadlinkBytes(code) ?: return@withLock false
            if (!ensureAuth()) return@withLock false
            runCatching { command(SEND, data); true }.getOrElse {
                DiagLog.d("Broadlink", "send failed: ${it.message}"); authed = false; false
            }
        }
    }

    /** Puts the device in learning mode and waits (up to 30 s) for the user to press a remote key at it. */
    suspend fun learn(): String? = withContext(Dispatchers.IO) {
        mutex.withLock {
            if (!ensureAuth()) return@withLock null
            runCatching {
                command(ENTER_LEARN, ByteArray(0))
                repeat(30) {
                    delay(1000)
                    val r = runCatching { command(CHECK_DATA, ByteArray(0)) }.getOrNull()
                    if (r != null && r.size > 8) return@withLock "bl:" + android.util.Base64.encodeToString(r, android.util.Base64.NO_WRAP)
                }
                null
            }.getOrNull()
        }
    }

    // ---------------- protocol ----------------
    private fun ensureAuth(): Boolean {
        if (authed) return true
        val i = info ?: discover(host)?.also { info = it } ?: return false
        devId = 0; key = DEFAULT_KEY.copyOf()
        val p = ByteArray(0x50)
        for (n in 0x04..0x12) p[n] = 0x31
        p[0x1E] = 1; p[0x2D] = 1
        "Test 1".toByteArray().copyInto(p, 0x30)
        val resp = exchange(buildPacket(0x65, p, i)) ?: return false
        if (errorOf(resp) != 0) return false
        val pl = decrypt(resp.copyOfRange(0x38, 0x38 + ((resp.size - 0x38) / 16) * 16))
        devId = (pl[0].toInt() and 0xFF) or ((pl[1].toInt() and 0xFF) shl 8) or ((pl[2].toInt() and 0xFF) shl 16) or ((pl[3].toInt() and 0xFF) shl 24)
        key = pl.copyOfRange(4, 0x14)
        authed = true; DiagLog.d("Broadlink", "authenticated, devType=0x${i.devType.toString(16)}")
        return true
    }

    /** Sends one inner command and returns the inner response data. Throws on error. */
    private fun command(cmd: Int, data: ByteArray): ByteArray {
        val i = info ?: error("no device")
        val rm4 = i.devType in RM4_TYPES
        val inner = if (rm4) {
            val n = data.size + 4
            byteArrayOf((n and 0xFF).toByte(), (n shr 8).toByte(), cmd.toByte(), 0, 0, 0) + data
        } else byteArrayOf(cmd.toByte(), 0, 0, 0) + data
        val resp = exchange(buildPacket(0x6a, inner, i)) ?: error("no response")
        val err = errorOf(resp); if (err != 0) error("device error 0x${err.toString(16)}")
        val pl = decrypt(resp.copyOfRange(0x38, 0x38 + ((resp.size - 0x38) / 16) * 16))
        return if (rm4) {
            val len = (pl[0].toInt() and 0xFF) or ((pl[1].toInt() and 0xFF) shl 8)
            pl.copyOfRange(6, minOf(pl.size, len + 2))
        } else pl.copyOfRange(4, pl.size)
    }

    private fun buildPacket(cmd: Int, payload: ByteArray, i: BroadlinkInfo): ByteArray {
        count = ((count + 1) or 0x8000) and 0xFFFF
        val padded = payload.copyOf(((payload.size + 15) / 16) * 16)
        val h = ByteArray(0x38)
        byteArrayOf(0x5a, 0xa5.toByte(), 0xaa.toByte(), 0x55, 0x5a, 0xa5.toByte(), 0xaa.toByte(), 0x55).copyInto(h)
        h[0x24] = (i.devType and 0xFF).toByte(); h[0x25] = (i.devType shr 8).toByte()
        h[0x26] = cmd.toByte()
        h[0x28] = (count and 0xFF).toByte(); h[0x29] = (count shr 8).toByte()
        i.mac.copyInto(h, 0x2A)
        for (n in 0..3) h[0x30 + n] = ((devId shr (8 * n)) and 0xFF).toByte()
        val pc = checksum(padded); h[0x34] = (pc and 0xFF).toByte(); h[0x35] = (pc shr 8).toByte()
        val full = h + encrypt(padded)
        val c = checksum(full); full[0x20] = (c and 0xFF).toByte(); full[0x21] = (c shr 8).toByte()
        return full
    }

    private fun exchange(pkt: ByteArray): ByteArray? {
        repeat(2) {
            runCatching {
                DatagramSocket().use { s ->
                    s.soTimeout = 2500
                    s.send(DatagramPacket(pkt, pkt.size, InetAddress.getByName(host), 80))
                    val buf = ByteArray(2048); val p = DatagramPacket(buf, buf.size)
                    s.receive(p); return buf.copyOf(p.length)
                }
            }.onFailure { if (it !is SocketTimeoutException) DiagLog.d("Broadlink", "io: ${it.message}") }
        }
        return null
    }

    private fun errorOf(r: ByteArray) = (r[0x22].toInt() and 0xFF) or ((r[0x23].toInt() and 0xFF) shl 8)
    private fun checksum(b: ByteArray): Int { var s = 0xBEAF; for (x in b) s += x.toInt() and 0xFF; return s and 0xFFFF }
    private fun encrypt(b: ByteArray) = aes(Cipher.ENCRYPT_MODE, b)
    private fun decrypt(b: ByteArray) = aes(Cipher.DECRYPT_MODE, b)
    private fun aes(mode: Int, b: ByteArray) = Cipher.getInstance("AES/CBC/NoPadding").run {
        init(mode, SecretKeySpec(key, "AES"), IvParameterSpec(IV)); doFinal(b)
    }

    companion object {
        private const val SEND = 0x6; private const val ENTER_LEARN = 0x3; private const val CHECK_DATA = 0x4
        private val DEFAULT_KEY = byteArrayOf(0x09, 0x76, 0x28, 0x34, 0x3f, 0xe9.toByte(), 0x9e.toByte(), 0x23, 0x76, 0x5c, 0x15, 0x13, 0xac.toByte(), 0xcf.toByte(), 0x8b.toByte(), 0x02)
        private val IV = byteArrayOf(0x56, 0x2e, 0x17, 0x99.toByte(), 0x6d, 0x09, 0x3d, 0x28, 0xdd.toByte(), 0xb3.toByte(), 0xba.toByte(), 0x69, 0x5a, 0x2e, 0x6f, 0x58)
        /** Device types known to use the RM4 inner framing (python-broadlink rm4mini / rm4pro families). */
        private val RM4_TYPES = setOf(0x51da, 0x5f36, 0x6026, 0x6070, 0x610e, 0x610f, 0x61a2, 0x62bc, 0x62be, 0x6364, 0x649b, 0x653a, 0x653c, 0x6539, 0x5216)

        /** Unicast or broadcast hello. Returns null when nothing answers. */
        fun discover(target: String): BroadlinkInfo? = runCatching {
            val pkt = ByteArray(0x30); pkt[0x26] = 6
            var s = 0xBEAF; for (x in pkt) s += x.toInt() and 0xFF
            pkt[0x20] = (s and 0xFF).toByte(); pkt[0x21] = ((s shr 8) and 0xFF).toByte()
            DatagramSocket().use { sock ->
                sock.broadcast = true; sock.soTimeout = 2000
                sock.send(DatagramPacket(pkt, pkt.size, InetAddress.getByName(target), 80))
                val buf = ByteArray(1024); val p = DatagramPacket(buf, buf.size); sock.receive(p)
                if (p.length < 0x40) return null
                BroadlinkInfo(
                    p.address.hostAddress ?: target,
                    (buf[0x34].toInt() and 0xFF) or ((buf[0x35].toInt() and 0xFF) shl 8),
                    buf.copyOfRange(0x3A, 0x40),
                )
            }
        }.getOrNull()

        fun findOnLan(): BroadlinkInfo? = discover("255.255.255.255")
    }
}
