package com.seniortv.remote.control

import com.seniortv.remote.data.SecureStore
import com.seniortv.remote.util.DiagLog
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

data class StDevice(val id: String, val label: String)

/**
 * OFFICIAL Samsung SmartThings REST API (https://api.smartthings.com/v1). Needs internet, the TV linked to
 * a Samsung account, and an access token. NOTE: SmartThings personal access tokens issued since Dec 2024
 * expire after 24 h, so a long-lived install needs an OAuth-In app token (see docs/SETUP.md).
 * The `samsungvd.mediaInputSource` capability exists on 2020+ TVs; availability per model is UNVERIFIED.
 */
class SmartThingsClient(private val secure: SecureStore) {
    private val http = OkHttpClient.Builder().connectTimeout(6, TimeUnit.SECONDS).readTimeout(8, TimeUnit.SECONDS).build()
    private val base = "https://api.smartthings.com/v1"
    private val json = "application/json".toMediaType()

    val configured get() = !secure.smartThingsToken.isNullOrBlank()

    private fun req(path: String) = Request.Builder().url(base + path)
        .header("Authorization", "Bearer ${secure.smartThingsToken.orEmpty()}")

    suspend fun listTvs(): List<StDevice> = withContext(Dispatchers.IO) {
        http.newCall(req("/devices").build()).execute().use { r ->
            if (!r.isSuccessful) { DiagLog.d("ST", "list failed HTTP ${r.code}"); return@use emptyList() }
            val items: JSONArray = JSONObject(r.body!!.string()).optJSONArray("items") ?: JSONArray()
            (0 until items.length()).map { items.getJSONObject(it) }
                .filter { it.toString().contains("samsungvd.mediaInputSource") || it.toString().contains("\"mediaInputSource\"") }
                .map { StDevice(it.getString("deviceId"), it.optString("label", it.optString("name"))) }
        }
    }

    suspend fun setInput(deviceId: String, source: String): Boolean = withContext(Dispatchers.IO) {
        val body = """{"commands":[{"component":"main","capability":"samsungvd.mediaInputSource","command":"setInputSource","arguments":["$source"]}]}"""
        runCatching {
            http.newCall(req("/devices/$deviceId/commands").post(body.toRequestBody(json)).build()).execute().use { r ->
                DiagLog.d("ST", "setInput $source -> HTTP ${r.code}"); r.isSuccessful
            }
        }.getOrDefault(false)
    }

    suspend fun currentInput(deviceId: String): String? = withContext(Dispatchers.IO) {
        runCatching {
            http.newCall(req("/devices/$deviceId/components/main/capabilities/samsungvd.mediaInputSource/status").build()).execute().use { r ->
                if (!r.isSuccessful) return@use null
                JSONObject(r.body!!.string()).optJSONObject("inputSource")?.optString("value")
            }
        }.getOrNull()
    }
}
