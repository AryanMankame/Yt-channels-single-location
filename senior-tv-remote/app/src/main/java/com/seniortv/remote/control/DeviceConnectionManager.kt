package com.seniortv.remote.control

import com.seniortv.remote.data.AppSettings
import com.seniortv.remote.data.InputSwitchMode
import com.seniortv.remote.util.DiagLog
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.withTimeoutOrNull

sealed interface InitStep {
    data object ConnectingTv : InitStep
    data object SwitchingInput : InitStep
    data object PreparingBox : InitStep
    /** TV cannot be switched automatically: show a big instruction and a Continue button. */
    data class NeedsManualSwitch(val hdmiLabel: String) : InitStep
    data object Ready : InitStep
    data class Failed(val kind: FailureKind) : InitStep
}

/** Orchestrates the multi-device "get Tata Play on screen" sequence. The UI only sees [InitStep]s. */
class DeviceConnectionManager(
    private val settings: AppSettings,
    val tv: SamsungTvClient,
    private val discovery: SamsungDiscovery,
    private val smartThings: SmartThingsClient,
    private val secure: com.seniortv.remote.data.SecureStore,
    val stb: SetTopBoxControlManager,
) {
    /** Re-finds the TV if its DHCP address changed (matches by the stored device id). */
    private suspend fun relocateTv(): Boolean {
        val cfg = settings.current()
        val id = cfg.tvDeviceId ?: return false
        val found = discovery.find().firstOrNull { it.id == id } ?: return false
        settings.update { it.copy(tvIp = found.ip) }
        DiagLog.d("Conn", "TV moved to ${found.ip}")
        return true
    }

    private suspend fun connectTv(): Boolean {
        repeat(3) { n ->
            if (runCatching { tv.connect() }.getOrDefault(false)) return true
            if (n == 1) relocateTv()
            delay(800L * (n + 1))
        }
        return false
    }

    /** Warm-up when the app opens: never throws, never blocks the UI. */
    suspend fun warmUp() { if (settings.current().tvIp != null) runCatching { connectTv() } }

    fun initTataPlay(afterManualSwitch: Boolean = false): Flow<InitStep> = flow {
        val cfg = settings.current()
        if (cfg.tvIp == null) { emit(InitStep.Failed(FailureKind.NOT_CONFIGURED)); return@flow }

        if (!afterManualSwitch) {
            emit(InitStep.ConnectingTv)
            if (!connectTv()) { emit(InitStep.Failed(FailureKind.TV_UNREACHABLE)); return@flow }

            emit(InitStep.SwitchingInput)
            when (cfg.switchMode) {
                InputSwitchMode.SMARTTHINGS -> {
                    val dev = cfg.smartThingsDeviceId
                    if (dev == null || !smartThings.configured) { emit(InitStep.Failed(FailureKind.NOT_CONFIGURED)); return@flow }
                    if (!smartThings.setInput(dev, cfg.hdmiLabel)) { emit(InitStep.Failed(FailureKind.HDMI_SWITCH_FAILED)); return@flow }
                    // Confirm by reading it back instead of guessing with a fixed delay.
                    val confirmed = withTimeoutOrNull(8000) {
                        while (smartThings.currentInput(dev)?.equals(cfg.hdmiLabel, true) != true) delay(700)
                        true
                    } ?: false
                    if (!confirmed) { emit(InitStep.Failed(FailureKind.HDMI_SWITCH_FAILED)); return@flow }
                }
                InputSwitchMode.LOCAL_KEY -> {
                    repeat(cfg.hdmiKeyPresses.coerceIn(1, 6)) { n ->
                        if (!tv.sendKey("KEY_HDMI")) { emit(InitStep.Failed(FailureKind.HDMI_SWITCH_FAILED)); return@flow }
                        if (n < cfg.hdmiKeyPresses - 1) delay(1200)
                    }
                    // KEY_HDMI gives no read-back: we cannot prove it landed on the right port.
                }
                InputSwitchMode.MANUAL -> { emit(InitStep.NeedsManualSwitch(cfg.hdmiLabel)); return@flow }
            }
        }

        emit(InitStep.PreparingBox)
        // The IR command path can be checked; the box's own readiness cannot (IR is one-way).
        if (!stb.isCommandPathAvailable()) {
            emit(InitStep.Failed(if (cfg.stbMode == com.seniortv.remote.data.StbMode.NONE) FailureKind.NOT_CONFIGURED else FailureKind.IR_BLASTER_NOT_CONNECTED))
            return@flow
        }
        delay(cfg.settleDelayMs)
        emit(InitStep.Ready)
    }
}
