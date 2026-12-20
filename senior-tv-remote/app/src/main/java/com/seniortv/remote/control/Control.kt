package com.seniortv.remote.control

/** What went wrong, in terms an elderly user can be told about (mapped to friendly strings in the UI). */
enum class FailureKind {
    TV_UNREACHABLE, HDMI_SWITCH_FAILED, STB_UNREACHABLE, CHANNEL_COMMAND_FAILED,
    IR_BLASTER_NOT_CONNECTED, NOT_CONFIGURED, CHANNEL_NUMBER_MISSING
}

class ControlException(val kind: FailureKind, detail: String) : Exception(detail)

/** Everything the UI may ask of the television. No protocol details leak through this interface. */
interface TvControlManager {
    suspend fun connect(): Boolean
    suspend fun isReachable(): Boolean
    suspend fun volumeUp(): Boolean
    suspend fun volumeDown(): Boolean
    suspend fun toggleMute(): Boolean
}

/** Everything the UI may ask of the set-top box. */
interface SetTopBoxControlManager {
    /** Whether the command path (blaster) is available. The box itself cannot be probed over IR. */
    suspend fun isCommandPathAvailable(): Boolean
    /** Delivers the digits. Success means the command was SENT, never that the channel changed. */
    suspend fun changeChannel(number: Int)
}

/** Something that can emit an infrared code. */
interface IrBlaster {
    suspend fun isAvailable(): Boolean
    suspend fun send(code: String): Boolean
}
