package com.seniortv.remote.control

import android.content.Context
import android.net.wifi.WifiManager
import com.seniortv.remote.util.DiagLog
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.withContext
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.SocketTimeoutException

/** Finds Samsung TVs with SSDP (UPnP) and confirms each with the REST probe on port 8001. */
class SamsungDiscovery(private val ctx: Context, private val tv: SamsungTvClient) {

    suspend fun find(timeoutMs: Int = 4000): List<TvInfo> = withContext(Dispatchers.IO) {
        val wifi = ctx.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
        val lock = wifi.createMulticastLock("seniortv").apply { setReferenceCounted(false); acquire() }
        val hosts = linkedSetOf<String>()
        try {
            DatagramSocket().use { s ->
                s.soTimeout = 700
                for (st in listOf("urn:samsung.com:device:RemoteControlReceiver:1", "urn:dial-multiscreen-org:service:dial:1")) {
                    val req = ("M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: \"ssdp:discover\"\r\nMX: 2\r\nST: $st\r\n\r\n").toByteArray()
                    s.send(DatagramPacket(req, req.size, InetAddress.getByName("239.255.255.250"), 1900))
                }
                val end = System.currentTimeMillis() + timeoutMs
                val buf = ByteArray(2048)
                while (System.currentTimeMillis() < end) {
                    try {
                        val p = DatagramPacket(buf, buf.size); s.receive(p)
                        hosts += p.address.hostAddress ?: continue
                    } catch (_: SocketTimeoutException) { }
                }
            }
        } finally { lock.release() }
        DiagLog.d("Discovery", "SSDP candidates: $hosts")
        coroutineScope { hosts.map { h -> async { tv.probeDeviceInfo(h) } }.awaitAll().filterNotNull() }
    }
}
