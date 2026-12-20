package com.seniortv.remote.ui

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavGraphBuilder
import androidx.navigation.NavHostController
import androidx.navigation.compose.composable
import com.seniortv.remote.AppContainer
import com.seniortv.remote.control.BroadlinkClient
import com.seniortv.remote.control.ControlException
import com.seniortv.remote.control.TvInfo
import com.seniortv.remote.data.*
import com.seniortv.remote.util.DiagLog
import kotlinx.coroutines.launch

/** Administrator screens are English-only by design (family member, not the elderly user). */
fun NavGraphBuilder.adminGraph(nav: NavHostController, c: AppContainer) {
    composable("pin?next={next}") { e ->
        val next = e.arguments?.getString("next") ?: "admin"
        PinScreen(c.secure, onBack = { nav.popBackStack() }, onOk = { nav.navigate(next) { popUpTo("pin?next={next}") { inclusive = true } } })
    }
    composable("admin") { AdminHome(nav, c) }
    composable("admin/tv") { AdminTv(c, nav) }
    composable("admin/stb") { AdminStb(c, nav) }
    composable("admin/catalog") { AdminCatalog(c, nav) }
    composable("admin/genre/{g}") { AdminGenre(c, nav, it.arguments!!.getString("g")!!) }
    composable("admin/log") { AdminLog(nav) }
}

@Composable
private fun AdminPage(title: String, nav: NavHostController, content: @Composable ColumnScope.() -> Unit) = Column(
    Modifier.fillMaxSize().padding(16.dp).verticalScroll(rememberScrollState()), Arrangement.spacedBy(12.dp),
) {
    Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) {
        Text(title, fontSize = 26.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold)
        OutlinedButton({ nav.popBackStack() }) { Text("Back") }
    }
    content()
}

@Composable
private fun Section(t: String) = Text(t, fontSize = 18.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold, color = Blue, modifier = Modifier.padding(top = 8.dp))

@Composable
private fun Note(t: String) = Text(t, fontSize = 14.sp, color = Grey)

@Composable
private fun Field(label: String, value: String, onChange: (String) -> Unit, number: Boolean = false, modifier: Modifier = Modifier.fillMaxWidth()) =
    OutlinedTextField(value, onChange, label = { Text(label) }, singleLine = true, modifier = modifier,
        keyboardOptions = KeyboardOptions(keyboardType = if (number) KeyboardType.Number else KeyboardType.Text))

@Composable
private fun Small(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true) =
    Button(onClick, modifier, enabled = enabled, contentPadding = PaddingValues(12.dp, 6.dp)) { Text(text, fontSize = 15.sp) }

@Composable
fun PinScreen(secure: SecureStore, onBack: () -> Unit, onOk: () -> Unit) {
    val creating = remember { !secure.hasPin }
    var pin by remember { mutableStateOf("") }
    var confirm by remember { mutableStateOf("") }
    var err by remember { mutableStateOf<String?>(null) }
    Column(Modifier.fillMaxSize().padding(24.dp), Arrangement.spacedBy(16.dp, Alignment.CenterVertically)) {
        Text(if (creating) "Create an admin PIN (4+ digits)" else "Enter admin PIN", fontSize = 28.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold)
        OutlinedTextField(pin, { pin = it.filter(Char::isDigit) }, label = { Text("PIN") }, singleLine = true,
            visualTransformation = PasswordVisualTransformation(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword), modifier = Modifier.fillMaxWidth())
        if (creating) OutlinedTextField(confirm, { confirm = it.filter(Char::isDigit) }, label = { Text("Repeat PIN") }, singleLine = true,
            visualTransformation = PasswordVisualTransformation(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword), modifier = Modifier.fillMaxWidth())
        err?.let { Text(it, color = Red) }
        BigButton("OK", {
            if (creating) { if (pin.length < 4) err = "At least 4 digits" else if (pin != confirm) err = "PINs do not match" else { secure.setPin(pin); onOk() } }
            else if (secure.checkPin(pin)) onOk() else { err = "Wrong PIN"; pin = "" }
        }, Modifier.fillMaxWidth())
        OutlinedButton(onBack, Modifier.fillMaxWidth()) { Text("Cancel") }
    }
}

@Composable
fun AdminHome(nav: NavHostController, c: AppContainer) {
    val cfg by c.settings.flow.collectAsStateWithLifecycle(AppConfig())
    val scope = rememberCoroutineScope()
    AdminPage("Admin", nav) {
        Section("Language")
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            AppLanguage.values().forEach { l ->
                FilterChip(cfg.language == l, { scope.launch { c.settings.update { it.copy(language = l) } } }, label = { Text(if (l == AppLanguage.EN) "English" else "हिन्दी", fontSize = 18.sp) })
            }
        }
        Spacer(Modifier.height(8.dp))
        BigButton("Samsung TV setup", { nav.navigate("admin/tv") }, Modifier.fillMaxWidth(), height = 60, fontSize = 20)
        BigButton("Tata Play control (IR) setup", { nav.navigate("admin/stb") }, Modifier.fillMaxWidth(), height = 60, fontSize = 20)
        BigButton("Channels & categories", { nav.navigate("admin/catalog") }, Modifier.fillMaxWidth(), height = 60, fontSize = 20)
        BigButton("Diagnostic log", { nav.navigate("admin/log") }, Modifier.fillMaxWidth(), height = 60, fontSize = 20, color = Grey)
        Section("Status")
        Note("TV: ${cfg.tvName ?: "not paired"} | Input: ${cfg.hdmiLabel} (${cfg.switchMode}) | Tata Play control: ${cfg.stbMode}")
    }
}

@Composable
fun AdminTv(c: AppContainer, nav: NavHostController) {
    val cfg by c.settings.flow.collectAsStateWithLifecycle(AppConfig())
    val scope = rememberCoroutineScope()
    var found by remember { mutableStateOf<List<TvInfo>>(emptyList()) }
    var busy by remember { mutableStateOf(false) }
    var msg by remember { mutableStateOf("") }
    var ip by remember(cfg.tvIp) { mutableStateOf(cfg.tvIp.orEmpty()) }
    var stToken by remember { mutableStateOf("") }
    var stDevices by remember { mutableStateOf<List<StDeviceUi>>(emptyList()) }

    AdminPage("Samsung TV", nav) {
        Section("1. Find and pair")
        Note("TV and phone must be on the same Wi-Fi. Switch the TV on. On first connect, press ALLOW on the TV screen.")
        Small(if (busy) "Searching…" else "Search for TV", { scope.launch { busy = true; found = c.discovery.find(); msg = "${found.size} TV(s) found"; busy = false } }, enabled = !busy)
        found.forEach { t -> Small("${t.name} (${t.model}) ${t.ip}", { ip = t.ip; scope.launch { c.settings.update { it.copy(tvIp = t.ip, tvName = t.name, tvDeviceId = t.id) } } }, Modifier.fillMaxWidth()) }
        Field("TV IP address (or type manually)", ip, { ip = it })
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Small("Pair / test connect", {
                scope.launch {
                    busy = true; msg = "Connecting… (accept on TV)"
                    val info = c.tv.probeDeviceInfo(ip)
                    c.settings.update { it.copy(tvIp = ip, tvName = info?.name ?: it.tvName, tvDeviceId = info?.id ?: it.tvDeviceId) }
                    msg = if (runCatching { c.tv.connect() }.getOrDefault(false)) "Connected ✔" else "Could not connect ✘ (see log)"
                    busy = false
                }
            }, enabled = !busy && ip.isNotBlank())
            Small("Forget pairing", { c.tv.forgetPairing(); msg = "Pairing cleared" })
        }
        if (msg.isNotEmpty()) Text(msg, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold)

        Section("2. Volume test (TV speaker)")
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Small("Vol −", { scope.launch { c.tv.volumeDown() } }); Small("Mute", { scope.launch { c.tv.toggleMute() } }); Small("Vol +", { scope.launch { c.tv.volumeUp() } })
        }

        Section("3. Switching to the Tata Play HDMI input")
        Field("HDMI port Tata Play is plugged into (e.g. HDMI1)", cfg.hdmiLabel, { v -> scope.launch { c.settings.update { it.copy(hdmiLabel = v.trim().uppercase()) } } })
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            InputSwitchMode.values().forEach { m -> FilterChip(cfg.switchMode == m, { scope.launch { c.settings.update { it.copy(switchMode = m) } } }, label = { Text(m.name.replace('_', ' '), fontSize = 13.sp) }) }
        }
        Note("SMARTTHINGS: official cloud API, selects the exact port and verifies it (needs internet + token). LOCAL KEY: sends KEY_HDMI N times - behaviour differs per TV, test it. MANUAL: shows an on-screen instruction to the user.")
        if (cfg.switchMode == InputSwitchMode.LOCAL_KEY) {
            Field("KEY_HDMI presses", cfg.hdmiKeyPresses.toString(), { v -> v.toIntOrNull()?.let { n -> scope.launch { c.settings.update { it.copy(hdmiKeyPresses = n) } } } }, number = true)
            Small("Test: send KEY_HDMI once", { scope.launch { msg = if (c.tv.sendKey("KEY_HDMI")) "Sent" else "Failed" } })
        }
        if (cfg.switchMode == InputSwitchMode.SMARTTHINGS) {
            Field("SmartThings token", stToken, { stToken = it })
            Small("Save token & list TVs", {
                scope.launch { c.secure.smartThingsToken = stToken.trim(); stToken = ""; stDevices = c.smartThings.listTvs().map { StDeviceUi(it.id, it.label) }; msg = "${stDevices.size} device(s)" }
            })
            stDevices.forEach { d -> Small(d.label, { scope.launch { c.settings.update { it.copy(smartThingsDeviceId = d.id) } } }, Modifier.fillMaxWidth()) }
            Note("Selected device: ${cfg.smartThingsDeviceId ?: "none"}")
            Small("Test: switch to ${cfg.hdmiLabel}", { scope.launch { val id = cfg.smartThingsDeviceId; msg = if (id != null && c.smartThings.setInput(id, cfg.hdmiLabel)) "Command accepted; now: ${c.smartThings.currentInput(id)}" else "Failed" } }, enabled = cfg.smartThingsDeviceId != null)
        }
        Field("Wait after switching, ms (box warm-up)", cfg.settleDelayMs.toString(), { v -> v.toLongOrNull()?.let { n -> scope.launch { c.settings.update { it.copy(settleDelayMs = n.coerceIn(0, 60000)) } } } }, number = true)
    }
}

private data class StDeviceUi(val id: String, val label: String)

@Composable
fun AdminStb(c: AppContainer, nav: NavHostController) {
    val cfg by c.settings.flow.collectAsStateWithLifecycle(AppConfig())
    val scope = rememberCoroutineScope()
    var msg by remember { mutableStateOf("") }
    var host by remember(cfg.blasterHost) { mutableStateOf(cfg.blasterHost.orEmpty()) }
    var testNum by remember { mutableStateOf("") }
    val keys = listOf("0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "OK")

    AdminPage("Tata Play control", nav) {
        Note("Tata Play boxes have no Wi-Fi/Bluetooth control for apps, so channel digits are sent as infrared. You need an IR source: the phone's own IR emitter (rare), a Broadlink RM mini/RM4 mini, or a Tasmota IR bridge. Point it at the Tata Play box.")
        Section("Blaster type")
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            StbMode.values().forEach { m -> FilterChip(cfg.stbMode == m, { scope.launch { c.settings.update { it.copy(stbMode = m) } } }, label = { Text(m.name.replace('_', ' '), fontSize = 13.sp) }) }
        }
        if (cfg.stbMode == StbMode.BROADLINK || cfg.stbMode == StbMode.TASMOTA) {
            Field("Blaster IP address", host, { host = it })
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Small("Save", { scope.launch { c.settings.update { it.copy(blasterHost = host.trim()) } }; msg = "Saved" })
                if (cfg.stbMode == StbMode.BROADLINK) Small("Find on Wi-Fi", { scope.launch { msg = "Searching…"; val i = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { BroadlinkClient.findOnLan() }; if (i != null) { host = i.host; c.settings.update { it.copy(blasterHost = i.host) }; msg = "Found ${i.host}" } else msg = "None found" } })
            }
        }
        Small("Test blaster connection", { scope.launch { msg = if (c.stb.isCommandPathAvailable()) "Blaster reachable ✔" else "Not reachable ✘ (see log)" } })
        Section("IR codes for the Tata Play remote")
        Note("Formats: nec:0x20DF10EF | raw:38000:9000,4500,... | bl:<base64> (Broadlink) | json:{...} (Tasmota). Broadlink users can tap Learn and press the key on the ORIGINAL Tata Play remote, aimed at the blaster.")
        keys.forEach { k ->
            var v by remember(cfg.irCodes[k]) { mutableStateOf(cfg.irCodes[k].orEmpty()) }
            Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(6.dp), Alignment.CenterVertically) {
                Text(k, fontSize = 22.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold, modifier = Modifier.width(34.dp))
                OutlinedTextField(v, { v = it; scope.launch { c.settings.update { s -> s.copy(irCodes = s.irCodes + (k to it.trim())) } } }, singleLine = true, modifier = Modifier.weight(1f), placeholder = { Text("not set") })
                if (cfg.stbMode == StbMode.BROADLINK) Small("Learn", { scope.launch { msg = "Press '$k' on the Tata Play remote now (30 s)…"; val code = cfg.blasterHost?.let { BroadlinkClient(it).learn() }; if (code != null) { v = code; c.settings.update { s -> s.copy(irCodes = s.irCodes + (k to code)) }; msg = "Learned '$k'" } else msg = "Nothing learned" } })
                Small("Test", { scope.launch { msg = if (c.blasters.current(cfg)?.send(v) == true) "Sent '$k'" else "Failed (see log)" } }, enabled = v.isNotBlank())
            }
        }
        Section("Timing")
        Field("Delay between digits, ms", cfg.interDigitDelayMs.toString(), { v -> v.toLongOrNull()?.let { n -> scope.launch { c.settings.update { it.copy(interDigitDelayMs = n.coerceIn(100, 3000)) } } } }, number = true)
        Row(verticalAlignment = Alignment.CenterVertically) { Checkbox(cfg.sendOkAfterDigits, { b -> scope.launch { c.settings.update { it.copy(sendOkAfterDigits = b) } } }); Text("Send OK after the digits (only if your box needs it)") }
        Section("Try a channel")
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            Field("Channel number", testNum, { testNum = it.filter(Char::isDigit) }, number = true, modifier = Modifier.weight(1f))
            Small("Send", { scope.launch { msg = try { c.stb.changeChannel(testNum.toInt()); "Delivered (verify on the TV)" } catch (e: ControlException) { "${e.kind}: ${e.message}" } } }, enabled = testNum.isNotBlank())
        }
        if (msg.isNotEmpty()) Text(msg, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold)
    }
}

@Composable
fun AdminLog(nav: NavHostController) {
    val lines by DiagLog.lines.collectAsStateWithLifecycle()
    AdminPage("Diagnostic log", nav) {
        OutlinedButton({ DiagLog.clear() }) { Text("Clear") }
        lines.asReversed().forEach { Text(it, fontSize = 12.sp, fontFamily = androidx.compose.ui.text.font.FontFamily.Monospace) }
    }
}

@Composable
fun AdminCatalog(c: AppContainer, nav: NavHostController) {
    val genres by c.catalog.genres.collectAsStateWithLifecycle(emptyList())
    val channels by c.catalog.allChannels.collectAsStateWithLifecycle(emptyList())
    val scope = rememberCoroutineScope()
    var newGenre by remember { mutableStateOf(false) }
    var editing by remember { mutableStateOf<ChannelEntity?>(null) }
    var showMissing by remember { mutableStateOf(false) }
    val missing = channels.count { it.number == null }

    AdminPage("Channels & categories", nav) {
        Section("Categories (tap to reorder / add / remove channels)")
        genres.forEach { g -> Small(g.nameEn + if (g.custom) " (custom)" else "", { nav.navigate("admin/genre/${g.id}") }, Modifier.fillMaxWidth()) }
        Small("+ New category", { newGenre = true })
        Section("Channels")
        Note("$missing of ${channels.size} channels have no number yet. Numbers are NOT pre-filled: copy them from your own Tata Play channel list.")
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Small("+ New channel", { editing = ChannelEntity("", "", custom = true) })
            FilterChip(showMissing, { showMissing = !showMissing }, label = { Text("Only without number") })
        }
        channels.filter { !showMissing || it.number == null }.forEach { ch ->
            Small("${ch.nameEn}  —  ${ch.number ?: "no number"}${if (ch.verified) " ✔" else ""}", { editing = ch }, Modifier.fillMaxWidth())
        }
    }
    if (newGenre) {
        var en by remember { mutableStateOf("") }; var hi by remember { mutableStateOf("") }
        AlertDialog({ newGenre = false }, title = { Text("New category") },
            text = { Column { Field("Name (English)", en, { en = it }); Field("Name (Hindi)", hi, { hi = it }) } },
            confirmButton = { TextButton({ if (en.isNotBlank()) scope.launch { c.catalog.createGenre(en.trim(), hi.trim()); newGenre = false } }) { Text("Create") } },
            dismissButton = { TextButton({ newGenre = false }) { Text("Cancel") } })
    }
    editing?.let { ChannelEditor(c, it, genres) { editing = null } }
}

@Composable
private fun ChannelEditor(c: AppContainer, original: ChannelEntity, genres: List<GenreEntity>, onClose: () -> Unit) {
    val scope = rememberCoroutineScope()
    val isNew = original.id.isEmpty()
    var en by remember { mutableStateOf(original.nameEn) }
    var hi by remember { mutableStateOf(original.nameHi.orEmpty()) }
    var num by remember { mutableStateOf(original.number?.toString().orEmpty()) }
    var lang by remember { mutableStateOf(original.language.orEmpty()) }
    var active by remember { mutableStateOf(original.active) }
    var logo by remember { mutableStateOf(original.logoPath) }
    var picked by remember { mutableStateOf<Uri?>(null) }
    var sel by remember { mutableStateOf<Set<String>>(emptySet()) }
    LaunchedEffect(original.id) { if (!isNew) sel = c.catalog.genreIdsOf(original.id).toSet() }
    val pick = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { picked = it }

    AlertDialog(onClose, title = { Text(if (isNew) "New channel" else original.nameEn) }, text = {
        Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Field("Name (English)", en, { en = it }); Field("Name (Hindi, optional)", hi, { hi = it })
            Field("Tata Play channel number", num, { num = it.filter(Char::isDigit) }, number = true)
            Field("Language (optional)", lang, { lang = it })
            Row(verticalAlignment = Alignment.CenterVertically) { Checkbox(active, { active = it }); Text("Active (shown in the app)") }
            Small(if (logo != null || picked != null) "Change logo (picked)" else "Choose logo image", { pick.launch("image/*") })
            Note("Categories (a channel can be in several):")
            genres.forEach { g -> Row(verticalAlignment = Alignment.CenterVertically) { Checkbox(g.id in sel, { b -> sel = if (b) sel + g.id else sel - g.id }); Text(g.nameEn, fontSize = 15.sp) } }
            if (original.custom && !isNew) TextButton({ scope.launch { c.catalog.deleteChannel(original.id); onClose() } }) { Text("Delete channel", color = Red) }
        }
    }, confirmButton = {
        TextButton({
            if (en.isBlank()) return@TextButton
            scope.launch {
                val id = if (isNew) c.catalog.newCustomChannelId() else original.id
                val path = picked?.let { c.catalog.importLogo(id, it) } ?: logo
                val n = num.toIntOrNull()
                c.catalog.saveChannel(original.copy(id = id, nameEn = en.trim(), nameHi = hi.trim().ifBlank { null }, number = n,
                    language = lang.trim().ifBlank { null }, active = active, logoPath = path, verified = n != null), sel)
                onClose()
            }
        }) { Text("Save") }
    }, dismissButton = { TextButton(onClose) { Text("Cancel") } })
}

@Composable
fun AdminGenre(c: AppContainer, nav: NavHostController, genreId: String) {
    val list by c.catalog.channelsInAdmin(genreId).collectAsStateWithLifecycle(emptyList())
    val all by c.catalog.allChannels.collectAsStateWithLifecycle(emptyList())
    val genres by c.catalog.genres.collectAsStateWithLifecycle(emptyList())
    val genre = genres.firstOrNull { it.id == genreId }
    val scope = rememberCoroutineScope()
    var adding by remember { mutableStateOf(false) }
    var editing by remember { mutableStateOf<ChannelEntity?>(null) }
    val ids = list.map { it.id }

    Column(Modifier.fillMaxSize().padding(12.dp), Arrangement.spacedBy(8.dp)) {
        Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) {
            Text(genre?.nameEn ?: "Category", fontSize = 22.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold, modifier = Modifier.weight(1f))
            OutlinedButton({ nav.popBackStack() }) { Text("Done") }
        }
        Note("Order here is the order shown in the app for this category only. Channel numbers never change.")
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Small("+ Add channel", { adding = true })
            if (genre?.custom == true) Small("Delete category", { scope.launch { c.catalog.deleteGenre(genreId); nav.popBackStack() } })
        }
        LazyColumn(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            items(list, key = { it.id }) { ch ->
                Card { Column(Modifier.padding(8.dp)) {
                    Text("${ch.nameEn}  (${ch.number ?: "no number"})", fontSize = 17.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.SemiBold)
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        Small("Top", { scope.launch { c.catalog.moveToTop(genreId, ids, ch.id) } })
                        Small("▲", { scope.launch { c.catalog.move(genreId, ids, ch.id, -1) } })
                        Small("▼", { scope.launch { c.catalog.move(genreId, ids, ch.id, 1) } })
                        Small("Edit", { editing = ch })
                        Small("Remove", { scope.launch { c.catalog.removeFromGenre(genreId, ch.id) } })
                    }
                } }
            }
        }
    }
    if (adding) AlertDialog({ adding = false }, title = { Text("Add to this category") }, text = {
        LazyColumn { items(all.filter { it.id !in ids }, key = { it.id }) { ch ->
            TextButton({ scope.launch { c.catalog.addToGenre(genreId, ch.id) } }, Modifier.fillMaxWidth()) { Text(ch.nameEn, fontSize = 17.sp) }
        } }
    }, confirmButton = { TextButton({ adding = false }) { Text("Close") } })
    editing?.let { ChannelEditor(c, it, genres) { editing = null } }
}
