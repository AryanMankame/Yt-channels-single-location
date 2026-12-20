package com.seniortv.remote.control

import com.seniortv.remote.data.AppSettings
import com.seniortv.remote.data.StbMode
import com.seniortv.remote.util.DiagLog
import kotlinx.coroutines.delay
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

/**
 * Tata Play DTH boxes have no network/Bluetooth control API that a custom app can use, so channel digits are
 * sent as infrared codes through a [IrBlaster] (phone IR emitter, Broadlink or Tasmota bridge).
 * The codes themselves are learned/entered once in Admin ("0".."9" and optionally "OK").
 */
class IrSetTopBox(
    private val settings: AppSettings,
    private val blasters: BlasterFactory,
) : SetTopBoxControlManager {
    private val mutex = Mutex()

    override suspend fun isCommandPathAvailable(): Boolean = blasters.current(settings.current())?.isAvailable() == true

    override suspend fun changeChannel(number: Int) = mutex.withLock {
        val cfg = settings.current()
        val blaster = blasters.current(cfg) ?: throw ControlException(FailureKind.NOT_CONFIGURED, "No blaster configured")
        val digits = number.toString()
        val codes = digits.map { d -> cfg.irCodes[d.toString()] ?: throw ControlException(FailureKind.NOT_CONFIGURED, "No IR code learned for digit $d") }
        if (!blaster.isAvailable()) throw ControlException(FailureKind.IR_BLASTER_NOT_CONNECTED, "Blaster not reachable")
        codes.forEachIndexed { i, c ->
            if (!blaster.send(c)) throw ControlException(FailureKind.CHANNEL_COMMAND_FAILED, "Digit ${digits[i]} not delivered")
            if (i < codes.lastIndex || cfg.sendOkAfterDigits) delay(cfg.interDigitDelayMs)
        }
        if (cfg.sendOkAfterDigits) {
            val ok = cfg.irCodes["OK"] ?: throw ControlException(FailureKind.NOT_CONFIGURED, "No IR code for OK")
            if (!blaster.send(ok)) throw ControlException(FailureKind.CHANNEL_COMMAND_FAILED, "OK not delivered")
        }
        DiagLog.d("STB", "Sent channel $number (delivery only; no confirmation possible over IR)")
    }
}

/** Builds (and caches) the blaster selected in settings. */
class BlasterFactory(private val ctx: android.content.Context) {
    private var cacheKey: Pair<StbMode, String?>? = null
    private var cached: IrBlaster? = null

    fun current(cfg: com.seniortv.remote.data.AppConfig): IrBlaster? {
        val k = cfg.stbMode to cfg.blasterHost
        if (k != cacheKey) {
            cached = when (cfg.stbMode) {
                StbMode.NONE -> null
                StbMode.PHONE_IR -> PhoneIrBlaster(ctx)
                StbMode.BROADLINK -> cfg.blasterHost?.let { BroadlinkClient(it) }
                StbMode.TASMOTA -> cfg.blasterHost?.let { TasmotaBlaster(it) }
            }
            cacheKey = k
        }
        return cached
    }
}
