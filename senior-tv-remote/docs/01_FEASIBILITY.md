# 1. Technical feasibility report

Legend: ✅ confirmed (documented/official) · 🟡 widely reported, needs physical test · ❌ not possible · ⚠ assumption.
Research was done from documentation and community knowledge; **no hardware was available**, so every 🟡/⚠ item is listed in `TESTING.md` as a physical test.

## A. Samsung TV

| Function | Route | Status | Notes |
|---|---|---|---|
| Volume ±, mute | Local WebSocket `wss://<tv>:8002/api/v2/channels/samsung.remote.api` keys `KEY_VOLUP/KEY_VOLDOWN/KEY_MUTE` | 🟡 | Unofficial but used by every third-party Samsung remote since 2016 (Tizen). Controls the TV speaker/line-out = the audio actually used when Tata Play is on HDMI. Works without the SmartThings app. |
| Volume, mute | SmartThings REST API (`audioVolume`, `audioMute`) | ✅ official | Cloud round-trip (slower); not used in v1 because local is faster for repeated taps. |
| Select HDMI port **directly** | SmartThings REST `samsungvd.mediaInputSource.setInputSource("HDMI2")` + status read-back | ✅ API exists, 🟡 per model | 2020+ models. Needs internet, Samsung account, token. PATs issued since Dec 2024 expire in 24 h → use an OAuth-In SmartThings app for a permanent setup. |
| Select HDMI port | Local key `KEY_HDMI` | 🟡 | Jumps to / cycles HDMI sources; **not deterministic and no read-back**. The app sends it N times (admin setting). |
| Select HDMI port | Local `KEY_SOURCE` + arrow navigation | ⚠ | Fragile, not implemented. |
| Detect current input locally | — | ❌ | Local API exposes no input status. Only SmartThings can read it. |
| Discovery | SSDP + `GET http://<tv>:8001/api/v2/` | ✅/🟡 | Returns name/model/id/power state; used to re-find the TV if DHCP changes its IP. |
| Pairing | First WebSocket connect shows "Allow?" on TV; token returned and reused | 🟡 | Token kept in Keystore-backed `EncryptedSharedPreferences`. |
| Without SmartThings app open | Yes for both routes | ✅ | Both are plain network calls from our app. |

Generations: Tizen 2016+ (K/M/N/Q/R/T/…) supports the WebSocket API; pre-2016 (Orsay/E-F-H series) uses different protocols → **unsupported**. Some 2022+ TVs require the token handshake (implemented) and can disable "Power on with mobile / Access notification" – see SETUP.

Security: port 8002 uses a self-signed certificate. We **pin it on first use** (TOFU) rather than disabling TLS verification, restricted to the configured TV address. Port 8001 (plain `ws`) is not used. App allows cleartext HTTP only for LAN calls (TV probe, Tasmota); SmartThings uses HTTPS.

## B. Tata Play set-top box

| Option | Verdict |
|---|---|
| Direct Wi-Fi/LAN control | ❌ Standard Tata Play HD/HD+ DTH boxes expose no local API. (Tata Play *Binge+* is an Android TV box and would be controllable with the Android TV Remote protocol – **different product, not v1**.) |
| Bluetooth | ❌ Not on standard boxes (some Binge+ remotes are BT, not usable by a phone). |
| HDMI-CEC | ❌ for channel digits. CEC can power/wake or switch input at best; Tata Play DTH boxes are not documented to accept CEC channel/number keys. ⚠ some TVs auto-switch input when the box powers on ("One Touch Play") – nice-to-have, untested. |
| Phone IR blaster | 🟡 Works **only** on phones with an IR emitter (rare today). `ConsumerIrManager` implemented. |
| External Wi-Fi IR blaster | ✅ **Recommended.** Broadlink RM mini/RM4 mini (≈ ₹1,500–2,500) or a Tasmota/ESP IR bridge. Local-LAN, no cloud. |
| Official Tata Play API | ❌ None found for third-party control. Tata Play's own app can control boxes, but through an undocumented/closed route; not usable. |

Channel digits: sent as IR codes `0`–`9` (+ optional `OK`) with a configurable gap. **The Tata Play IR code set is not published and is not shipped here** (would be fabricated). The admin learns the codes from the real remote (Broadlink *Learn*) or pastes them. After the digits the box tunes by itself; `OK` is optional.

Confirmation: IR is one-way. The app can confirm only that the blaster accepted the command – the UI says "Channel sent to Tata Play", never "channel changed". Box "responsiveness" cannot be probed; the app checks the blaster path and waits a configurable warm-up.

## C. Connectivity recommendation

| Approach | Verdict |
|---|---|
| Same home Wi-Fi (TV + phone + blaster) | ✅ **Recommended.** Reliable, no per-use setup; all local. Reserve a DHCP address for the TV and blaster in the router. |
| Phone hotspot | ❌ Not recommended: breaks when phone changes network, battery, TV must be re-joined. |
| External IR blaster on home network | ✅ Required for Tata Play control. Must have line-of-sight to the box. |
| Bluetooth | ❌ Not applicable to either device here. |

## D. Summary
**Supported in v1:** language, Tata Play flow, TV discovery/pairing, volume/mute, HDMI switching (SmartThings direct, local key, or guided manual), IR channel entry, catalogue/genre/many-to-many/ordering/admin editing, PIN, diagnostics.
**Unsupported:** Tata Play status read-back, channel confirmation, powering devices, pre-2016 Samsung TVs, Tata Play Binge+.
**Extra hardware:** one IR blaster (unless the phone has IR).

## Risks
1. Samsung WebSocket API is unofficial – firmware can change it (mitigation: abstraction + SmartThings fallback).
2. Tata Play IR codes must be learned – blocked until a blaster is purchased.
3. `KEY_HDMI` behaviour varies → MANUAL mode always available.
4. SmartThings token lifetime (OAuth needed for permanence).
5. Broadlink protocol client written from public protocol notes – **untested on a device**.
6. Channel numbers differ by region/pack; none are pre-filled.

## Implementation plan (status)
1 Research ✔ → 2 Architecture ✔ → 3 UI ✔ → 4 Integrations ✔ (compiles; hardware-untested) → 5 Hardware testing (**you**: `TESTING.md`) → 6 Fill channel numbers/logos, tune delays.
