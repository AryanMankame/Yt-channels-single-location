# 3. Setup & pairing (administrator)

## Hardware
1. Samsung Tizen TV (2016+) on home Wi-Fi/LAN; note which HDMI port Tata Play uses.
2. **IR blaster** (Broadlink RM mini/RM4 mini or Tasmota IR bridge) on the same Wi-Fi, pointed at the Tata Play box. (Skip if the phone has a real IR emitter.)
3. Phone on the same Wi-Fi. Router: reserve fixed IPs for TV and blaster.
4. On the TV: Settings › General › Network › Expert settings › *Power on with mobile* ON, and allow external devices to connect (*Device Connect Manager › Access notification: First time only*).

## First-time configuration (≈10 min)
Install the APK (`dist/SeniorTvRemote-debug.apk`; allow "install unknown apps"). Choose language. On **Source** tap **Edit** → create PIN.
1. **Samsung TV setup** → *Search for TV* → pick it → *Pair / test connect* → press **Allow** on the TV. Test **Vol−/Mute/Vol+**.
2. Same screen: enter the HDMI label (e.g. `HDMI2`) and choose input switching:
   * **MANUAL** (default, always works): user is told to press SOURCE.
   * **LOCAL KEY**: set presses, tap *Test*; keep it only if the TV lands on the Tata Play input.
   * **SMARTTHINGS**: create a SmartThings token (OAuth-In app for long life), paste it, *Save & list TVs*, choose the TV, *Test*.
3. **Tata Play control (IR)** → choose blaster type, IP, *Test blaster connection*. For each key `0–9` tap **Learn** (Broadlink) and press that key on the Tata Play remote at the blaster, or paste a code. Use **Try a channel** to confirm a multi-digit number tunes; raise the digit delay if digits get lost; enable *Send OK* only if the box needs it.
4. **Channels & categories** → set each channel's number from your own Tata Play list (only-without-number filter helps), add logos from the gallery, reorder with Top/▲/▼, add/remove channels per category, create categories. Channels are only marked ✔ verified once a number is saved.
5. Close admin. Test as the grandfather would.

Troubleshooting: *Diagnostic log* in Admin. To re-pair the TV: *Forget pairing* then pair again. If the TV's IP changed the app re-finds it by its device id.
