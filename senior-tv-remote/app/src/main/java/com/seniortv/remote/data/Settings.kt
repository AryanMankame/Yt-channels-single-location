package com.seniortv.remote.data

import android.content.Context
import android.content.SharedPreferences
import androidx.datastore.preferences.core.*
import androidx.datastore.preferences.preferencesDataStore
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import org.json.JSONObject
import java.security.MessageDigest
import java.security.SecureRandom

private val Context.store by preferencesDataStore("settings")

enum class AppLanguage(val tag: String) { EN("en"), HI("hi") }

/** How the TV is told to show the Tata Play HDMI input. */
enum class InputSwitchMode {
    /** Official SmartThings cloud API: can select "HDMI2" directly and read it back. */
    SMARTTHINGS,
    /** Local remote key KEY_HDMI sent [AppConfig.hdmiKeyPresses] times. Behaviour varies per TV: needs testing. */
    LOCAL_KEY,
    /** Show a big "press SOURCE on the TV remote" instruction (always works, not automatic). */
    MANUAL
}

/** How channel digits reach the set-top box. */
enum class StbMode { NONE, PHONE_IR, BROADLINK, TASMOTA }

data class AppConfig(
    val catalogVersion: Int = 0,
    val language: AppLanguage? = null,
    val tvIp: String? = null,
    val tvName: String? = null,
    val tvDeviceId: String? = null,
    val hdmiLabel: String = "HDMI1",
    val switchMode: InputSwitchMode = InputSwitchMode.MANUAL,
    val hdmiKeyPresses: Int = 1,
    val smartThingsDeviceId: String? = null,
    val settleDelayMs: Long = 4000,
    val stbMode: StbMode = StbMode.NONE,
    val blasterHost: String? = null,
    val interDigitDelayMs: Long = 450,
    val sendOkAfterDigits: Boolean = false,
    val irCodes: Map<String, String> = emptyMap(),
)

/** Non-secret preferences (DataStore). Secrets live in [SecureStore]. */
class AppSettings(private val ctx: Context) {
    private object K {
        val catalog = intPreferencesKey("catalogVersion")
        val lang = stringPreferencesKey("language")
        val tvIp = stringPreferencesKey("tvIp")
        val tvName = stringPreferencesKey("tvName")
        val tvId = stringPreferencesKey("tvDeviceId")
        val hdmi = stringPreferencesKey("hdmiLabel")
        val mode = stringPreferencesKey("switchMode")
        val presses = intPreferencesKey("hdmiKeyPresses")
        val stId = stringPreferencesKey("stDeviceId")
        val settle = longPreferencesKey("settleMs")
        val stb = stringPreferencesKey("stbMode")
        val host = stringPreferencesKey("blasterHost")
        val digit = longPreferencesKey("digitDelayMs")
        val ok = booleanPreferencesKey("sendOk")
        val codes = stringPreferencesKey("irCodes")
    }

    val flow: Flow<AppConfig> = ctx.store.data.map { p ->
        AppConfig(
            catalogVersion = p[K.catalog] ?: 0,
            language = p[K.lang]?.let { t -> AppLanguage.values().firstOrNull { it.tag == t } },
            tvIp = p[K.tvIp], tvName = p[K.tvName], tvDeviceId = p[K.tvId],
            hdmiLabel = p[K.hdmi] ?: "HDMI1",
            switchMode = p[K.mode]?.let { runCatching { InputSwitchMode.valueOf(it) }.getOrNull() } ?: InputSwitchMode.MANUAL,
            hdmiKeyPresses = p[K.presses] ?: 1,
            smartThingsDeviceId = p[K.stId],
            settleDelayMs = p[K.settle] ?: 4000,
            stbMode = p[K.stb]?.let { runCatching { StbMode.valueOf(it) }.getOrNull() } ?: StbMode.NONE,
            blasterHost = p[K.host],
            interDigitDelayMs = p[K.digit] ?: 450,
            sendOkAfterDigits = p[K.ok] ?: false,
            irCodes = p[K.codes]?.let { s ->
                runCatching { JSONObject(s).let { o -> o.keys().asSequence().associateWith { k -> o.getString(k) } } }.getOrNull()
            } ?: emptyMap(),
        )
    }

    suspend fun current(): AppConfig = flow.first()

    suspend fun update(block: (AppConfig) -> AppConfig) {
        val n = block(current())
        ctx.store.edit { p ->
            fun <T> Preferences.Key<T>.put(v: T?) { if (v == null) p.remove(this) else p[this] = v }
            K.catalog.put(n.catalogVersion); K.lang.put(n.language?.tag)
            K.tvIp.put(n.tvIp); K.tvName.put(n.tvName); K.tvId.put(n.tvDeviceId)
            K.hdmi.put(n.hdmiLabel); K.mode.put(n.switchMode.name); K.presses.put(n.hdmiKeyPresses)
            K.stId.put(n.smartThingsDeviceId); K.settle.put(n.settleDelayMs)
            K.stb.put(n.stbMode.name); K.host.put(n.blasterHost); K.digit.put(n.interDigitDelayMs)
            K.ok.put(n.sendOkAfterDigits)
            K.codes.put(JSONObject(n.irCodes as Map<*, *>).toString())
        }
    }
}

/** Keystore-backed storage for tokens, certificate fingerprint and the admin PIN hash. */
class SecureStore(ctx: Context) {
    private val prefs: SharedPreferences = EncryptedSharedPreferences.create(
        ctx, "secure_prefs",
        MasterKey.Builder(ctx).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
    )

    var tvToken: String? get() = prefs.getString("tvToken", null); set(v) = put("tvToken", v)
    var tvCertFingerprint: String? get() = prefs.getString("tvCert", null); set(v) = put("tvCert", v)
    var smartThingsToken: String? get() = prefs.getString("stToken", null); set(v) = put("stToken", v)
    val hasPin get() = prefs.contains("pinHash")

    fun setPin(pin: String) {
        val salt = ByteArray(16).also { SecureRandom().nextBytes(it) }
        prefs.edit().putString("pinSalt", salt.toHex()).putString("pinHash", hash(pin, salt)).apply()
    }

    fun checkPin(pin: String): Boolean {
        val salt = prefs.getString("pinSalt", null)?.fromHex() ?: return false
        return MessageDigest.isEqual(hash(pin, salt).toByteArray(), (prefs.getString("pinHash", "")).orEmpty().toByteArray())
    }

    fun clearTvPairing() { tvToken = null; tvCertFingerprint = null }

    private fun hash(pin: String, salt: ByteArray) =
        MessageDigest.getInstance("SHA-256").digest(salt + pin.toByteArray()).toHex()

    private fun put(k: String, v: String?) = prefs.edit().apply { if (v == null) remove(k) else putString(k, v) }.apply()
    private fun ByteArray.toHex() = joinToString("") { "%02x".format(it) }
    private fun String.fromHex() = ByteArray(length / 2) { substring(it * 2, it * 2 + 2).toInt(16).toByte() }
}
