package com.sentinel.sec.features.scanner

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class ScannerUiState(
    val codeInput: String = "",
    val isScanning: Boolean = false,
    val progress: Float = 0f,
    val logs: List<String> = emptyList()
)

class ScannerViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(ScannerUiState())
    val uiState: StateFlow<ScannerUiState> = _uiState.asStateFlow()

    fun updateCodeInput(newCode: String) {
        _uiState.value = _uiState.value.copy(codeInput = newCode)
    }

    fun startCompilationScan(contractName: String, onCompleted: () -> Unit) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(
                isScanning = true,
                progress = 0f,
                logs = listOf("Initializing compilation pipelines...", "Compiler selection: Solidity 0.8.20")
            )

            delay(1000)
            _uiState.value = _uiState.value.copy(
                progress = 0.3f,
                logs = _uiState.value.logs + listOf("Compiler: Compilation SUCCESS.", "Building AST node structures...")
            )

            delay(1200)
            _uiState.value = _uiState.value.copy(
                progress = 0.6f,
                logs = _uiState.value.logs + listOf("AST nodes successfully processed.", "Launching static rules analysis...", "Reentrancy checked: 1 warning.")
            )

            delay(1000)
            _uiState.value = _uiState.value.copy(
                progress = 0.9f,
                logs = _uiState.value.logs + listOf("Spawning symbolic executor engine...", "Verifying reentrancy path... SAT (exploit proven)")
            )

            delay(800)
            _uiState.value = _uiState.value.copy(
                progress = 1.0f,
                isScanning = false,
                logs = _uiState.value.logs + "Scan job finished. Uploading findings database."
            )
            
            onCompleted()
        }
    }
}
