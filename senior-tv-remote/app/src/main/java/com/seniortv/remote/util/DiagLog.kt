package com.seniortv.remote.util

import android.util.Log
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** In-memory diagnostic log, shown only in the admin area. Never contains tokens. */
object DiagLog {
    private val _lines = MutableStateFlow<List<String>>(emptyList())
    val lines: StateFlow<List<String>> = _lines
    private val fmt = SimpleDateFormat("HH:mm:ss", Locale.US)

    fun d(tag: String, msg: String) {
        Log.d(tag, msg)
        _lines.value = (_lines.value + "${fmt.format(Date())} [$tag] $msg").takeLast(300)
    }
    fun clear() { _lines.value = emptyList() }
}
