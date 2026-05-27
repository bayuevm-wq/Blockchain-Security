package com.sentinel.sec.features.dashboard

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class ScanSummary(
    val id: String,
    val name: String,
    val address: String,
    val riskScore: Double,
    val criticalCount: Int,
    val highCount: Int,
    val timestamp: String
)

data class DashboardState(
    val totalScans: Int = 3,
    val criticalAlerts: Int = 1,
    val averageRisk: Double = 4.8,
    val recentScans: List<ScanSummary> = emptyList(),
    val isRefreshing: Boolean = false
)

class DashboardViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(DashboardState())
    val uiState: StateFlow<DashboardState> = _uiState.asStateFlow()

    init {
        loadDashboardData()
    }

    fun loadDashboardData() {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isRefreshing = true)
            
            // Mocking repository fetching delay
            val mockScans = listOf(
                ScanSummary("1", "LendingPoolV2", "0x7a250...f2488", 8.7, 1, 2, "10 mins ago"),
                ScanSummary("2", "TokenProxyUpgradeable", "0xb47e3...93bbb", 4.2, 0, 1, "2 hours ago"),
                ScanSummary("3", "StakingRewards", "0xc02aa...56cc2", 1.5, 0, 0, "Yesterday")
            )
            
            _uiState.value = DashboardState(
                totalScans = mockScans.size,
                criticalAlerts = mockScans.sumOf { it.criticalCount },
                averageRisk = 4.8,
                recentScans = mockScans,
                isRefreshing = false
            )
        }
    }
}
