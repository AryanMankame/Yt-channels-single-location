package com.seniortv.remote

import com.seniortv.remote.control.IrCodec
import org.junit.Assert.*
import org.junit.Test

class IrCodecTest {
    @Test fun necHas67Pulses() {
        val r = IrCodec.nec(0x20DF10EFL)
        assertEquals(67, r.pulsesUs.size); assertEquals(9000, r.pulsesUs[0]); assertEquals(38000, r.freqHz)
    }
    @Test fun broadlinkRoundTripKeepsTimingsWithin3Percent() {
        val r = IrCodec.nec(0x20DF10EFL)
        val back = IrCodec.fromBroadlink(IrCodec.toBroadlink(r))
        assertEquals(r.pulsesUs.size, back.pulsesUs.size)
        r.pulsesUs.zip(back.pulsesUs).forEach { (a, b) -> assertTrue("$a vs $b", Math.abs(a - b) <= a * 0.03 + 40) }
    }
    @Test fun broadlinkPacketIsBlockAligned() {
        val b = IrCodec.toBroadlink(IrCodec.nec(1)); assertEquals(0, b.size % 16); assertEquals(0x26, b[0].toInt())
    }
    @Test fun parseRejectsGarbage() { assertNull(IrCodec.parse("hello")) }
}
