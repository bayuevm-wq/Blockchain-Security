package com.sentinel.sec.features.monitor

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.util.UUID
import kotlin.random.Random

data class LiveBlockEvent(
    val id: String,
    val chainName: String,
    val blockNumber: Long,
    val txHash: String,
    val contractAddress: String,
    val eventType: String, // DEPLOYMENT, UPGRADE
    val details: String,
    val alertSeverity: String // INFO, WARNING, ALERT
)

class MonitorViewModel : ViewModel() {
    private val _events = MutableStateFlow<List<LiveBlockEvent>>(emptyList())
    val events: StateFlow<List<LiveBlockEvent>> = _events.asStateFlow()

    private var initialBlock = 19842100L

    init {
        // Pre-populate with initial entries
        _events.value = listOf(
            LiveBlockEvent("1", "Ethereum", 19842095, "0x12a3d...b56ef", "0xbc503...12ab4", "DEPLOYMENT", "Deployer: 0x123...456 (Size: 4200b)", "INFO"),
            LiveBlockEvent("2", "BNB Chain", 38910421, "0x98b42...c2a11", "0x7a250...f2488", "UPGRADE", "Proxy Admin changed to 0xProxyAdmin", "WARNING")
        )
        
        startWebsocketPoller()
    }

    private fun startWebsocketPoller() {
        viewModelScope.launch {
            while (true) {
                delay(4000) // Emit every 4 seconds
                initialBlock += 1
                
                val isUpgrade = Random.nextBoolean()
                val hexStr = UUID.randomUUID().toString().replace("-", "")
                val address = "0x" + hexStr.take(40)
                val txHash = "0x" + hexStr.take(64)
                
                val newEvent = if (isUpgrade) {
                    LiveBlockEvent(
                        id = UUID.randomUUID().toString(),
                        chainName = "Ethereum",
                        blockNumber = initialBlock,
                        txHash = txHash.take(12) + "...",
                        contractAddress = address.take(12) + "...",
                        eventType = "UPGRADE",
                        details = "EIP-1967 Proxy target upgrade detected",
                        alertSeverity = "WARNING"
                    )
                } else {
                    LiveBlockEvent(
                        id = UUID.randomUUID().toString(),
                        chainName = "BNB Chain",
                        blockNumber = initialBlock,
                        txHash = txHash.take(12) + "...",
                        contractAddress = address.take(12) + "...",
                        eventType = "DEPLOYMENT",
                        details = "New contract created: bytecode size ${Random.nextInt(1500, 8000)}b",
                        alertSeverity = "INFO"
                    )
                }
                
                _events.value = listOf(newEvent) + _events.value.take(24) // Keep last 25 items
            }
        }
    }
}
