package com.seniortv.remote.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.seniortv.remote.AppContainer
import com.seniortv.remote.R
import com.seniortv.remote.control.ControlException
import com.seniortv.remote.control.FailureKind
import com.seniortv.remote.data.AppConfig
import com.seniortv.remote.data.AppLanguage
import com.seniortv.remote.data.ChannelEntity
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

sealed interface ChannelCmd {
    data object Idle : ChannelCmd
    data object Sending : ChannelCmd
    /** The IR command was delivered to the blaster. The channel change itself is NOT confirmed. */
    data object Delivered : ChannelCmd
    data class Failed(val kind: FailureKind) : ChannelCmd
}

/** App-wide state: volume, channel commands and transient error banner. */
class AppViewModel(private val c: AppContainer) : ViewModel() {
    val errors = MutableSharedFlow<FailureKind>(extraBufferCapacity = 4)
    private val _cmd = MutableStateFlow<ChannelCmd>(ChannelCmd.Idle)
    val cmd: StateFlow<ChannelCmd> = _cmd
    private var last: ChannelEntity? = null

    private fun volume(op: suspend () -> Boolean) = viewModelScope.launch {
        val ok = runCatching { op() }.getOrDefault(false)
        if (!ok) errors.tryEmit(FailureKind.TV_UNREACHABLE)
    }
    fun volUp() = volume { c.tvControl.volumeUp() }
    fun volDown() = volume { c.tvControl.volumeDown() }
    fun mute() = volume { c.tvControl.toggleMute() }

    fun changeChannel(ch: ChannelEntity) {
        last = ch
        val n = ch.number
        if (n == null) { _cmd.value = ChannelCmd.Failed(FailureKind.CHANNEL_NUMBER_MISSING); errors.tryEmit(FailureKind.CHANNEL_NUMBER_MISSING); return }
        _cmd.value = ChannelCmd.Sending
        viewModelScope.launch {
            _cmd.value = try { c.stb.changeChannel(n); ChannelCmd.Delivered }
            catch (e: ControlException) { ChannelCmd.Failed(e.kind) }
            catch (e: Exception) { ChannelCmd.Failed(FailureKind.CHANNEL_COMMAND_FAILED) }
        }
    }
    fun retry() { last?.let(::changeChannel) }
    fun reset() { _cmd.value = ChannelCmd.Idle }
}

@Composable
fun failureText(k: FailureKind) = stringResource(
    when (k) {
        FailureKind.TV_UNREACHABLE -> R.string.err_tv
        FailureKind.HDMI_SWITCH_FAILED -> R.string.err_hdmi
        FailureKind.STB_UNREACHABLE -> R.string.err_stb
        FailureKind.CHANNEL_COMMAND_FAILED -> R.string.err_channel
        FailureKind.IR_BLASTER_NOT_CONNECTED -> R.string.err_blaster
        FailureKind.NOT_CONFIGURED -> R.string.err_not_configured
        FailureKind.CHANNEL_NUMBER_MISSING -> R.string.err_no_number
    }
)

@Composable
fun AppRoot(c: AppContainer, cfg: AppConfig) {
    val nav = rememberNavController()
    val app: AppViewModel = viewModel(factory = viewModelFactory { initializer { AppViewModel(c) } })
    val hi = cfg.language == AppLanguage.HI
    var banner by remember { mutableStateOf<FailureKind?>(null) }
    LaunchedEffect(Unit) { app.errors.collect { banner = it; delay(5000); banner = null } }
    val start = remember { if (cfg.language == null) "language" else "source" }

    Box(Modifier.fillMaxSize().background(Paper).systemBarsPadding()) {
        NavHost(nav, start) {
            composable("language") {
                LanguageScreen { l ->
                    c.scope.launch { c.settings.update { it.copy(language = l) } }
                    nav.navigate("source") { popUpTo("language") { inclusive = true } }
                }
            }
            composable("source") {
                SourceScreen(onTata = { nav.navigate("init") }, onEdit = { nav.navigate("pin") })
            }
            composable("init") {
                InitScreen(c, onReady = { nav.navigate("genres") { popUpTo("source") } }, onBack = { nav.popBackStack() })
            }
            composable("genres") {
                GenreScreen(c, hi, app, onGenre = { nav.navigate("channels/$it") }, onEdit = { nav.navigate("pin") })
            }
            composable("channels/{g}") { e ->
                val g = e.arguments!!.getString("g")!!
                ChannelScreen(c, hi, g, app,
                    onBack = { nav.popBackStack() },
                    onPick = { ch -> app.changeChannel(ch); if (ch.number != null) nav.navigate("playing/$g/${ch.id}") },
                    onEdit = { nav.navigate("pin?next=admin/genre/$g") })
            }
            composable("playing/{g}/{id}") { e ->
                PlayingScreen(c, hi, e.arguments!!.getString("id")!!, app,
                    onBack = { app.reset(); nav.popBackStack() },
                    onHome = { app.reset(); nav.popBackStack("genres", false) })
            }
            adminGraph(nav, c)
        }
        AnimatedVisibility(banner != null, Modifier.align(Alignment.TopCenter)) {
            Text(
                banner?.let { failureText(it) }.orEmpty(),
                Modifier.fillMaxWidth().background(Red).padding(20.dp),
                color = Color.White, style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.Center,
            )
        }
    }
}
