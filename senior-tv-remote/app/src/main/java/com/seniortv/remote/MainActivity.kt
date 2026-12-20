package com.seniortv.remote

import android.content.res.Configuration
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import com.seniortv.remote.data.AppLanguage
import com.seniortv.remote.ui.AppRoot
import com.seniortv.remote.ui.SeniorTheme
import java.util.Locale

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val container = (application as App).container
        setContent {
            val cfg by container.settings.flow.collectAsState(initial = null)
            val lang = cfg?.language ?: AppLanguage.EN
            val base = LocalContext.current
            val conf = remember(lang) { Configuration(base.resources.configuration).apply { setLocale(Locale(lang.tag)) } }
            val ctx = remember(conf) { base.createConfigurationContext(conf) }
            CompositionLocalProvider(LocalContext provides ctx, LocalConfiguration provides conf) {
                SeniorTheme { if (cfg != null) AppRoot(container, cfg!!) }
            }
        }
    }
}
