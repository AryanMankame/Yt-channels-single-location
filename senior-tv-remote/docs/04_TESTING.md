# 4. Testing

## Done here (no hardware)
* Debug build compiles; unit tests (`./gradlew testDebugUnitTest`): IR NEC generation, Broadlink encode/decode round-trip, parser rejection – **pass**.
* Not run: instrumented/UI tests, any device test. **Nothing hardware-facing has been validated.**

## Physical test sheet (mark Pass/Fail)
| # | Test (spec §16) | Expected |
|---|---|---|
| 1 | Fresh install shows language screen; pick; reopen | Not asked again; all elderly screens in chosen language |
| 2 | Tata Play tile; Others tile | Tata Play opens init; Others greyed, tap does nothing |
| 3 | Admin pairing | TV shows Allow once; next launches silent |
| 4 | Init with each switch mode | TV ends on Tata Play input (SmartThings: read-back confirms) |
| 5 | Warm-up | Genre screen appears after the configured delay; tune delay |
| 6 | Genre list | 16 rows, 1 column |
| 7 | DD News in both News-Hindi and Public Broadcasting | present in both; order independent |
| 8 | Channel grid | exactly 2 columns, logos fill tile |
| 9 | Tap a channel with a 3-digit number | correct digits, no drops (adjust digit delay) |
| 10–11 | Vol+/−, mute, repeated rapid taps | TV volume changes, no lag/crash |
| 12 | BACK on playing / list | returns only; **no** TV/STB command (watch the box) |
| 13 | Reorder, force-stop app, reopen | order persists; number unchanged |
| 14 | Wi-Fi off during use | friendly error, large Retry; no technical text |
| 15 | Wi-Fi on again | reconnects without restart (volume works) |
| 16 | Hindi mode | every elderly-facing string Hindi (+ genre names) |
| 17 | Others tile | not clickable |
| 18 | Navigate around 5 min | no channel change unless a tile tapped |
| H-1 | Local KEY_HDMI behaviour per TV | record result |
| H-2 | SmartThings `samsungvd.mediaInputSource` on your model | record |
| H-3 | Blaster stops/IR line-of-sight, range | record |
| H-4 | Tata Play accepts digits at chosen gap; OK needed? | record |
| H-5 | TV IP change (reboot router) | re-discovered |
| H-6 | **Broadlink client** (discover/auth/send/learn) on RM mini and RM4 mini | record; if it fails, use Tasmota or fix `BroadlinkClient` against python-broadlink |
