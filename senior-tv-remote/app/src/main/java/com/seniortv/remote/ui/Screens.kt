package com.seniortv.remote.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import coil.compose.AsyncImage
import com.seniortv.remote.AppContainer
import com.seniortv.remote.R
import com.seniortv.remote.control.FailureKind
import com.seniortv.remote.control.InitStep
import com.seniortv.remote.data.AppLanguage
import com.seniortv.remote.data.ChannelEntity
import com.seniortv.remote.data.GenreEntity
import kotlinx.coroutines.flow.collect
import java.io.File

@Composable
fun LanguageScreen(onPick: (AppLanguage) -> Unit) = Column(
    Modifier.fillMaxSize().padding(24.dp), Arrangement.spacedBy(28.dp, Alignment.CenterVertically), Alignment.CenterHorizontally,
) {
    Text("Choose language\nभाषा चुनें", style = MaterialTheme.typography.headlineLarge, textAlign = TextAlign.Center)
    BigButton("English", { onPick(AppLanguage.EN) }, Modifier.fillMaxWidth().height(140.dp), fontSize = 40)
    BigButton("हिन्दी", { onPick(AppLanguage.HI) }, Modifier.fillMaxWidth().height(140.dp), color = Green, fontSize = 40)
}

@Composable
fun EditLink(onClick: () -> Unit, modifier: Modifier = Modifier) = OutlinedButton(
    onClick, modifier.heightIn(min = 48.dp), border = BorderStroke(2.dp, Grey),
) { Text(stringResource(R.string.edit), color = Grey, fontSize = 18.sp) }

@Composable
fun SourceScreen(onTata: () -> Unit, onEdit: () -> Unit) = Column(Modifier.fillMaxSize().padding(20.dp), Arrangement.spacedBy(20.dp)) {
    Row(Modifier.fillMaxWidth(), Arrangement.End) { EditLink(onEdit) }
    Text(stringResource(R.string.choose_source), style = MaterialTheme.typography.headlineLarge, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
    Tile(stringResource(R.string.tata_play), "📡", true, onTata, Modifier.fillMaxWidth().weight(1f))
    Tile(stringResource(R.string.others), "➕", false, {}, Modifier.fillMaxWidth().weight(1f), subtitle = stringResource(R.string.coming_soon))
}

@Composable
private fun Tile(title: String, emoji: String, enabled: Boolean, onClick: () -> Unit, modifier: Modifier, subtitle: String? = null) {
    Surface(
        modifier.then(if (enabled) Modifier.clickable(onClick = onClick) else Modifier),
        shape = RoundedCornerShape(28.dp), color = if (enabled) Blue else Color(0xFFD9DEE6),
    ) {
        Column(Modifier.fillMaxSize().padding(16.dp), Arrangement.Center, Alignment.CenterHorizontally) {
            Text(emoji, fontSize = 64.sp)
            Text(title, fontSize = 44.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold, color = if (enabled) Color.White else Grey)
            if (subtitle != null) Text(subtitle, fontSize = 24.sp, color = Grey)
        }
    }
}

@Composable
fun InitScreen(c: AppContainer, onReady: () -> Unit, onBack: () -> Unit) {
    var attempt by remember { mutableIntStateOf(0) }
    var afterManual by remember { mutableStateOf(false) }
    var step by remember { mutableStateOf<InitStep>(InitStep.ConnectingTv) }
    LaunchedEffect(attempt, afterManual) {
        c.devices.initTataPlay(afterManual).collect { step = it; if (it is InitStep.Ready) onReady() }
    }
    Column(Modifier.fillMaxSize().padding(24.dp), Arrangement.spacedBy(24.dp, Alignment.CenterVertically), Alignment.CenterHorizontally) {
        when (val s = step) {
            is InitStep.Failed -> {
                CenterMessage(failureText(s.kind))
                BigButton(stringResource(R.string.retry), { afterManual = false; attempt++ }, Modifier.fillMaxWidth(), height = 100, fontSize = 32)
                BigButton(stringResource(R.string.back), onBack, Modifier.fillMaxWidth(), color = Grey)
            }
            is InitStep.NeedsManualSwitch -> {
                CenterMessage(stringResource(R.string.manual_switch, s.hdmiLabel))
                BigButton(stringResource(R.string.done), { afterManual = true; step = InitStep.PreparingBox }, Modifier.fillMaxWidth(), color = Green, height = 100, fontSize = 32)
            }
            else -> {
                CircularProgressIndicator(Modifier.size(96.dp), strokeWidth = 10.dp)
                CenterMessage(stringResource(when (s) {
                    InitStep.SwitchingInput -> R.string.switching_tata
                    InitStep.PreparingBox, InitStep.Ready -> R.string.preparing_channels
                    else -> R.string.connecting_tv
                }))
            }
        }
    }
}

private val icons = mapOf("news" to "📰", "sports" to "⚽", "tv" to "📺", "movie" to "🎬", "public" to "🏛️", "music" to "🎵",
    "kids" to "🧸", "knowledge" to "🔭", "devotional" to "🙏", "business" to "📈", "lifestyle" to "🌿")

@Composable
fun VolumeBar(app: AppViewModel) = Row(
    Modifier.fillMaxWidth().background(Soft).padding(10.dp), Arrangement.spacedBy(10.dp),
) {
    BigButton("−\n" + stringResource(R.string.vol_down), app::volDown, Modifier.weight(1f), fontSize = 20, height = 84)
    BigButton("🔇\n" + stringResource(R.string.mute), app::mute, Modifier.weight(1f), color = Grey, fontSize = 20, height = 84)
    BigButton("+\n" + stringResource(R.string.vol_up), app::volUp, Modifier.weight(1f), fontSize = 20, height = 84)
}

@Composable
fun GenreScreen(c: AppContainer, hi: Boolean, app: AppViewModel, onGenre: (String) -> Unit, onEdit: () -> Unit) {
    val genres by c.catalog.genres.collectAsStateWithLifecycle(emptyList())
    Column(Modifier.fillMaxSize()) {
        Row(Modifier.fillMaxWidth().padding(16.dp, 8.dp), Arrangement.SpaceBetween, Alignment.CenterVertically) {
            Text(stringResource(R.string.choose_category), Modifier.weight(1f), style = MaterialTheme.typography.titleLarge)
            EditLink(onEdit)
        }
        LazyColumn(Modifier.weight(1f), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            items(genres, key = { it.id }) { g -> GenreTile(g, hi) { onGenre(g.id) } }
        }
        VolumeBar(app)
    }
}

@Composable
private fun GenreTile(g: GenreEntity, hi: Boolean, onClick: () -> Unit) = Surface(
    Modifier.fillMaxWidth().heightIn(min = 104.dp).clickable(onClick = onClick),
    shape = RoundedCornerShape(24.dp), color = Soft, border = BorderStroke(3.dp, Blue),
) {
    Row(Modifier.padding(20.dp), Arrangement.spacedBy(20.dp), Alignment.CenterVertically) {
        Text(icons[g.iconKey] ?: "📺", fontSize = 44.sp)
        Text(if (hi) g.nameHi else g.nameEn, style = MaterialTheme.typography.titleLarge, color = Ink)
    }
}

private val palette = listOf(0xFF0B4DA2, 0xFF1B6B2F, 0xFF8A1C7C, 0xFFB35A00, 0xFF006A6A, 0xFF7A1F1F, 0xFF3F3F9E)

/** Logo fills the tile; falls back to a coloured card with the channel name when no logo is set. */
@Composable
fun LogoBox(ch: ChannelEntity, hi: Boolean, modifier: Modifier, nameSize: Int = 30) {
    if (ch.logoPath != null && File(ch.logoPath).exists()) {
        AsyncImage(File(ch.logoPath), ch.nameEn, modifier.background(Color.White), contentScale = ContentScale.Fit)
    } else {
        Box(modifier.background(Color(palette[(ch.id.hashCode() and 0x7fffffff) % palette.size])), Alignment.Center) {
            Text(if (hi) ch.nameHi ?: ch.nameEn else ch.nameEn, Modifier.padding(10.dp), color = Color.White,
                fontSize = nameSize.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.ExtraBold, textAlign = TextAlign.Center)
        }
    }
}

@Composable
fun ChannelScreen(c: AppContainer, hi: Boolean, genreId: String, app: AppViewModel, onBack: () -> Unit, onPick: (ChannelEntity) -> Unit, onEdit: () -> Unit) {
    val channels by c.catalog.channelsIn(genreId).collectAsStateWithLifecycle(emptyList())
    Column(Modifier.fillMaxSize()) {
        Row(Modifier.fillMaxWidth().padding(12.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
            BigButton(stringResource(R.string.back), onBack, Modifier.weight(1f), height = 68)
            EditLink(onEdit)
        }
        if (channels.isEmpty()) CenterMessage(stringResource(R.string.empty_genre), Modifier.weight(1f))
        else LazyVerticalGrid(GridCells.Fixed(2), Modifier.weight(1f), contentPadding = PaddingValues(12.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            items(channels, key = { it.id }) { ch ->
                Surface(Modifier.fillMaxWidth().aspectRatio(1f).clickable { onPick(ch) }, shape = RoundedCornerShape(18.dp),
                    color = Color.White, border = BorderStroke(2.dp, Color(0xFFB8C2D3)), shadowElevation = 2.dp) {
                    Column {
                        LogoBox(ch, hi, Modifier.weight(1f).fillMaxWidth())
                        Text(ch.number?.toString() ?: "–", Modifier.fillMaxWidth().padding(vertical = 4.dp),
                            textAlign = TextAlign.Center, fontSize = 18.sp, color = Grey, fontWeight = androidx.compose.ui.text.font.FontWeight.SemiBold)
                    }
                }
            }
        }
        VolumeBar(app)
    }
}

@Composable
fun PlayingScreen(c: AppContainer, hi: Boolean, channelId: String, app: AppViewModel, onBack: () -> Unit, onHome: () -> Unit) {
    val ch by c.catalog.channelFlow(channelId).collectAsStateWithLifecycle(null)
    val cmd by app.cmd.collectAsStateWithLifecycle()
    Column(Modifier.fillMaxSize().padding(16.dp), Arrangement.spacedBy(14.dp)) {
        BigButton(stringResource(R.string.back), onBack, Modifier.fillMaxWidth(), height = 110, fontSize = 40)
        ch?.let { x ->
            LogoBox(x, hi, Modifier.fillMaxWidth().weight(1f).background(Color.White, RoundedCornerShape(24.dp)), nameSize = 48)
            Text(if (hi) x.nameHi ?: x.nameEn else x.nameEn, Modifier.fillMaxWidth(), style = MaterialTheme.typography.headlineLarge, textAlign = TextAlign.Center)
            Text(stringResource(R.string.channel_no, x.number ?: 0), Modifier.fillMaxWidth(), style = MaterialTheme.typography.titleMedium, color = Grey, textAlign = TextAlign.Center)
        }
        // Honest status: "sent" is delivery of the command, not confirmation that the TV changed channel.
        when (val s = cmd) {
            ChannelCmd.Sending -> Text(stringResource(R.string.sending), Modifier.fillMaxWidth(), textAlign = TextAlign.Center, fontSize = 22.sp)
            ChannelCmd.Delivered -> Text(stringResource(R.string.channel_sent), Modifier.fillMaxWidth(), textAlign = TextAlign.Center, fontSize = 20.sp, color = Grey)
            is ChannelCmd.Failed -> {
                Text(failureText(s.kind), Modifier.fillMaxWidth(), textAlign = TextAlign.Center, fontSize = 22.sp, color = Red, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold)
                BigButton(stringResource(R.string.retry), app::retry, Modifier.fillMaxWidth(), color = Red)
            }
            ChannelCmd.Idle -> {}
        }
        VolumeBar(app)
        BigButton(stringResource(R.string.home), onHome, Modifier.fillMaxWidth(), color = Grey, height = 60, fontSize = 22)
    }
}
