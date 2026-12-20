package com.seniortv.remote.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

val Ink = Color(0xFF101828)
val Paper = Color(0xFFFFFFFF)
val Blue = Color(0xFF0B4DA2)
val Green = Color(0xFF1B6B2F)
val Red = Color(0xFFB3261E)
val Soft = Color(0xFFE8EEF7)
val Grey = Color(0xFF5B6472)

private val scheme = lightColorScheme(
    primary = Blue, onPrimary = Color.White, background = Paper, onBackground = Ink,
    surface = Paper, onSurface = Ink, error = Red,
)

private val base = Typography()
private fun t(s: Int, w: FontWeight = FontWeight.Bold) = base.bodyLarge.copy(fontSize = s.sp, lineHeight = (s * 1.25).sp, fontWeight = w)

private val typo = Typography(
    headlineLarge = t(36), headlineMedium = t(30), titleLarge = t(28), titleMedium = t(24),
    bodyLarge = t(22, FontWeight.SemiBold), bodyMedium = t(20, FontWeight.Medium), labelLarge = t(22),
)

@Composable fun SeniorTheme(content: @Composable () -> Unit) =
    MaterialTheme(colorScheme = scheme, typography = typo, content = content)

/** Big, high-contrast button. Min height 72dp. */
@Composable
fun BigButton(
    text: String, onClick: () -> Unit, modifier: Modifier = Modifier,
    color: Color = Blue, enabled: Boolean = true, height: Int = 76, fontSize: Int = 26,
) = Button(
    onClick = onClick, enabled = enabled, shape = RoundedCornerShape(20.dp),
    colors = ButtonDefaults.buttonColors(containerColor = color, contentColor = Color.White),
    contentPadding = PaddingValues(12.dp),
    modifier = modifier.heightIn(min = height.dp),
) { Text(text, fontSize = fontSize.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center) }

@Composable
fun CenterMessage(text: String, modifier: Modifier = Modifier) = Box(modifier.fillMaxWidth().padding(24.dp), Alignment.Center) {
    Text(text, style = MaterialTheme.typography.headlineMedium, textAlign = TextAlign.Center)
}
