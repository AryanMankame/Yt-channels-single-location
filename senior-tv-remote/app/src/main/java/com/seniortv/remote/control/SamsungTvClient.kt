package com.seniortv.remote.control

import android.util.Base64
import com.seniortv.remote.data.AppSettings
import com.seniortv.remote.data.SecureStore
import com.seniortv.remote.util.DiagLog
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import okhttp3.*
import org.json.JSONObject
import java.net.InetSocketAddress
import java.net.Socket
import java.security.MessageDigest
import java.security.SecureRandom
import java.security.cert.CertificateException
import java.security.cert.X509Certificate
import java.util.concurrent.TimeUnit
import javax.net.ssl.SSLContext
import javax.net.ssl.X509TrustManager

/**
 * Local-network control of Samsung Tizen TVs (2016+) over the "samsung.remote.api" WebSocket.
 *
 * UNOFFICIAL: Samsung does not publish this protocol; it is what the SmartThings-less remote apps use.
 * Security notes:
 *  - TV uses a self-signed certificate on port 8002. We pin it Trust-On-First-Use (fingerprint kept in
 *    [SecureStore]) instead of disabling verification, and only for the configured TV address.
 *  - The pairing token returned by the TV is stored in [SecureStore] (Keystore-encrypted).
 */
class SamsungTvClient(
    private val settings: AppSettings,
    private val secure: SecureStore,
) : TvControlManager {

    private val mutex = Mutex()
    @Volatile private var ws: WebSocket? = null
    @Volatile private var ready = false
    @Volatile private var waiter: CompletableDeferred<Boolean>? = null
    @Volatile private var pinnedHost: String = ""

    private val appName = Base64.encodeToString("SeniorTV".toByteArray(), Base64.NO_WRAP)

    private val trustManager = object : X509TrustManager {
        override fun checkClientTrusted(chain: Array<X509Certificate>, authType: String) {}
        override fun getAcceptedIssuers(): Array<X509Certificate> = emptyArray()
        override fun checkServerTrusted(chain: Array<X509Certificate>, authType: String) {
            val fp = MessageDigest.getInstance("SHA-256").digest(chain[0].encoded).joinToString("") { "%02x".format(it) }
            val saved = secure.tvCertFingerprint
            if (saved == null) { secure.tvCertFingerprint = fp; DiagLog.d("TV", "Pinned TV certificate (first use)") }
            else if (saved != fp) throw CertificateException("TV certificate changed - re-pair in Admin")
        }
    }

    private val client: OkHttpClient by lazy {
        val ctx = SSLContext.getInstance("TLS").apply { init(null, arrayOf(trustManager), SecureRandom()) }
        OkHttpClient.Builder()
            .sslSocketFactory(ctx.socketFactory, trustManager)
            .hostnameVerifier { host, _ -> host == pinnedHost }
            .connectTimeout(4, TimeUnit.SECONDS)
            .pingInterval(20, TimeUnit.SECONDS)
            .build()
    }

    private val probe = OkHttpClient.Builder()
        .connectTimeout(2, TimeUnit.SECONDS).readTimeout(2, TimeUnit.SECONDS).build()

    override suspend fun isReachable(): Boolean = withContext(Dispatchers.IO) {
        val ip = settings.current().tvIp ?: return@withContext false
        probeDeviceInfo(ip) != null
    }

    /** GET http://ip:8001/api/v2/ : works without pairing on Tizen TVs; also used for discovery. */
    fun probeDeviceInfo(ip: String): TvInfo? = runCatching {
        probe.newCall(Request.Builder().url("http://$ip:8001/api/v2/").build()).execute().use { r ->
            if (!r.isSuccessful) return null
            val dev = JSONObject(r.body!!.string()).optJSONObject("device") ?: return null
            TvInfo(ip, dev.optString("name", "Samsung TV"), dev.optString("id"), dev.optString("modelName"), dev.optString("PowerState"))
        }
    }.getOrNull()

    override suspend fun connect(): Boolean = mutex.withLock {
        if (ready && ws != null) return true
        val ip = settings.current().tvIp ?: throw ControlException(FailureKind.NOT_CONFIGURED, "No TV configured")
        openSocket(ip)
    }

    private suspend fun openSocket(ip: String): Boolean {
        ws?.cancel(); ready = false
        pinnedHost = ip
        val w = CompletableDeferred<Boolean>().also { waiter = it }
        val token = secure.tvToken
        val url = "wss://$ip:8002/api/v2/channels/samsung.remote.api/?name=$appName" + (token?.let { "&token=$it" } ?: "")
        ws = client.newWebSocket(Request.Builder().url(url).build(), object : WebSocketListener() {
            override fun onMessage(webSocket: WebSocket, text: String) {
                val o = runCatching { JSONObject(text) }.getOrNull() ?: return
                when (o.optString("event")) {
                    "ms.channel.connect" -> {
                        o.optJSONObject("data")?.optString("token")?.takeIf { it.isNotBlank() }?.let { secure.tvToken = it }
                        ready = true; DiagLog.d("TV", "Connected"); w.complete(true)
                    }
                    "ms.channel.unauthorized", "ms.channel.timeOut", "ms.error" -> {
                        DiagLog.d("TV", "Refused: ${o.optString("event")}"); w.complete(false)
                    }
                }
            }
            override fun onClosed(webSocket: WebSocket, code: Int, reason: String) { ready = false; w.complete(false) }
            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                ready = false; DiagLog.d("TV", "Socket failure: ${t.javaClass.simpleName}: ${t.message}"); w.complete(false)
            }
        })
        // First pairing needs a person to press "Allow" on the TV: allow ample time.
        return withTimeoutOrNull(if (token == null) 30_000 else 8_000) { w.await() } ?: false
    }

    suspend fun sendKey(key: String): Boolean {
        if (!ready && !connect()) return false
        val msg = """{"method":"ms.remote.control","params":{"Cmd":"Click","DataOfCmd":"$key","Option":"false","TypeOfRemote":"SendRemoteKey"}}"""
        if (ws?.send(msg) == true) { DiagLog.d("TV", "key $key"); return true }
        ready = false
        return connect() && ws?.send(msg) == true
    }

    override suspend fun volumeUp() = sendKey("KEY_VOLUP")
    override suspend fun volumeDown() = sendKey("KEY_VOLDOWN")
    override suspend fun toggleMute() = sendKey("KEY_MUTE")

    fun disconnect() { ws?.close(1000, null); ws = null; ready = false }

    /** Forget pairing (admin "re-pair"). */
    fun forgetPairing() { disconnect(); secure.clearTvPairing() }

    /** Quick TCP check, used when scanning the subnet as a fallback. */
    fun portOpen(ip: String, port: Int = 8001): Boolean = runCatching {
        Socket().use { it.connect(InetSocketAddress(ip, port), 400); true }
    }.getOrDefault(false)
}

data class TvInfo(val ip: String, val name: String, val id: String, val model: String, val powerState: String)
