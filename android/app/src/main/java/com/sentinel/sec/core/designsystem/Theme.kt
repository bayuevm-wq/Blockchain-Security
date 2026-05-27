package com.sentinel.sec.core.designsystem

import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val Slate950 = Color(0xFF020617)
val CardNavy = Color(0xFF0B1329)
val BorderSlate = Color(0xFF1E293B)
val TextPrimary = Color(0xFFF8FAFC)
val TextSecondary = Color(0xFF94A3B8)
val TextMuted = Color(0xFF64748B)

val BrandIndigo = Color(0xFF6366F1)
val BrandCyan = Color(0xFF06B6D4)

val VulnCritical = Color(0xFFEF4444)
val VulnHigh = Color(0xFFF97316)
val VulnMedium = Color(0xFFF59E0B)
val VulnLow = Color(0xFF10B981)

private val DarkColorScheme = darkColorScheme(
    primary = BrandIndigo,
    secondary = BrandCyan,
    background = Slate950,
    surface = CardNavy,
    onPrimary = Color.White,
    onSecondary = Color.White,
    onBackground = TextPrimary,
    onSurface = TextPrimary
)

@Composable
fun SentinelTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = DarkColorScheme,
        typography = SentinelTypography,
        content = content
    )
}
