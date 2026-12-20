package com.seniortv.remote.control

import android.content.Context
import android.hardware.ConsumerIrManager
import com.seniortv.remote.util.DiagLog
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

/** Uses the phone's own IR emitter (only a few phones have one, e.g. some Xiaomi/Huawei/older Samsung). */
class PhoneIrBlaster(ctx: Context) : IrBlaster {
    private val ir = ctx.getSystemService(Context.CONSUMER_IR_SERVICE) as ConsumerIrManager?
    override suspend fun isAvailable() = ir?.hasIrEmitter() == true
    override suspend fun send(code: String): Boolean = withContext(Dispatchers.Default) {
        val raw = IrCodec.parse(code) ?: return@withContext false
        runCatching { ir!!.transmit(raw.freqHz, raw.pulsesUs); true }.getOrElse { DiagLog.d("PhoneIR", it.message ?: "fail"); false }
    }
}

/**
 * Tasmota (ESP8266/ESP32 IR bridge, ~Rs 500 DIY). Supports `nec:` codes and `json:{...}` pass-through, e.g.
 * json:{"Protocol":"NEC","Bits":32,"Data":"0x20DF10EF"}.  Raw timings are not supported here.
 */
class TasmotaBlaster(private val host: String) : IrBlaster {
    private val http = OkHttpClient.Builder().connectTimeout(2, TimeUnit.SECONDS).readTimeout(3, TimeUnit.SECONDS).build()

    override suspend fun isAvailable() = withContext(Dispatchers.IO) {
        runCatching { http.newCall(Request.Builder().url("http://$host/cm?cmnd=Status").build()).execute().use { it.isSuccessful } }.getOrDefault(false)
    }

    override suspend fun send(code: String): Boolean = withContext(Dispatchers.IO) {
        val c = code.trim()
        val payload = when {
            c.startsWith("json:", true) -> c.substring(5)
            c.startsWith("nec:", true) -> """{"Protocol":"NEC","Bits":32,"Data":"0x${c.substring(4).trim().removePrefix("0x")}"}"""
            else -> return@withContext false
        }
        val url = "http://$host/cm?cmnd=" + URLEncoder.encode("IRSend $payload", "UTF-8")
        runCatching { http.newCall(Request.Builder().url(url).build()).execute().use { DiagLog.d("Tasmota", "HTTP ${it.code}"); it.isSuccessful } }.getOrDefault(false)
    }
}
