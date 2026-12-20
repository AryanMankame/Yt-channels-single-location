package com.seniortv.remote.control

import android.util.Base64

/** A raw IR waveform: carrier frequency + alternating mark/space durations in microseconds. */
class IrRaw(val freqHz: Int, val pulsesUs: IntArray)

/**
 * IR codes are stored as strings so they can be pasted/learned in Admin:
 *   nec:0x20DF10EF            NEC 32-bit frame (38 kHz)
 *   raw:38000:9000,4500,...   raw timings (microseconds)
 *   bl:<base64>               Broadlink learned packet
 */
object IrCodec {
    fun parse(code: String): IrRaw? = runCatching {
        val c = code.trim()
        when {
            c.startsWith("nec:", true) -> nec(c.substring(4).trim().removePrefix("0x").toLong(16))
            c.startsWith("raw:", true) -> {
                val (f, p) = c.substring(4).split(":", limit = 2)
                IrRaw(f.trim().toInt(), p.split(",").map { it.trim().toInt() }.toIntArray())
            }
            c.startsWith("bl:", true) -> fromBroadlink(Base64.decode(c.substring(3).trim(), Base64.DEFAULT))
            else -> null
        }
    }.getOrNull()

    fun nec(value: Long): IrRaw {
        val p = ArrayList<Int>(68); p += 9000; p += 4500
        for (i in 31 downTo 0) { p += 560; p += if ((value shr i) and 1L == 1L) 1690 else 560 }
        p += 560
        return IrRaw(38000, p.toIntArray())
    }

    /** Broadlink: 0x26 (IR) | repeat | len LE16 | durations in 32.84 us units (0 + BE16 for long) | 0x0d05. */
    fun toBroadlink(raw: IrRaw): ByteArray {
        val d = java.io.ByteArrayOutputStream()
        for (us in raw.pulsesUs) {
            val u = (us * 269L / 8192L).toInt()
            if (u > 255) { d.write(0); d.write(u shr 8); d.write(u and 0xFF) } else d.write(u)
        }
        d.write(0x0d); d.write(0x05)
        val body = d.toByteArray()
        val out = java.io.ByteArrayOutputStream()
        out.write(0x26); out.write(0); out.write(body.size and 0xFF); out.write(body.size shr 8); out.write(body)
        while (out.size() % 16 != 0) out.write(0)
        return out.toByteArray()
    }

    fun fromBroadlink(b: ByteArray): IrRaw {
        require(b.size > 4 && (b[0].toInt() and 0xFF) == 0x26) { "not an IR packet" }
        val len = (b[2].toInt() and 0xFF) or ((b[3].toInt() and 0xFF) shl 8)
        val out = ArrayList<Int>()
        var i = 4; var end = minOf(b.size, 4 + len)
        if (end - 2 >= 4 && b[end - 2].toInt() == 0x0d && b[end - 1].toInt() == 0x05) end -= 2 // terminator
        while (i < end) {
            var v = b[i++].toInt() and 0xFF
            if (v == 0 && i + 1 < end) { v = ((b[i].toInt() and 0xFF) shl 8) or (b[i + 1].toInt() and 0xFF); i += 2 }
            out += (v * 8192L / 269L).toInt()
        }
        return IrRaw(38000, out.toIntArray())
    }

    fun broadlinkBytes(code: String): ByteArray? {
        val c = code.trim()
        if (c.startsWith("bl:", true)) return Base64.decode(c.substring(3).trim(), Base64.DEFAULT)
        return parse(c)?.let { toBroadlink(it) }
    }
}
