package com.sentinel.sec.features.simulation

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class TimelineStep(
    val stepNumber: Int,
    val title: String,
    val info: String,
    val isCompleted: Boolean = false,
    val isActive: Boolean = false
)

data class SimulationUiState(
    val status: String = "IDLE", // IDLE, RUNNING, SUCCESS
    val steps: List<TimelineStep> = emptyList()
)

class SimulationViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(SimulationUiState())
    val uiState: StateFlow<SimulationUiState> = _uiState.asStateFlow()

    private val allSteps = listOf(
        TimelineStep(1, "Launch Isolated Chain Fork", "Anvil node connected at http://127.0.0.1:8545"),
        TimelineStep(2, "Deploy Exploit Attacker Contract", "Exploit address: 0xAttackerContract"),
        TimelineStep(3, "Trigger Reentrancy Call Loop", "Withdraw() recursive invocation initialized"),
        TimelineStep(4, "Assert Target Vault State balance", "Target pool balance drained to 0"),
        TimelineStep(5, "Simulate Verification Completed", "Audit status: EXPLOIT CONFIRMED (98% probability)")
    )

    fun startForkExploitSimulation() {
        viewModelScope.launch {
            _uiState.value = SimulationUiState(status = "RUNNING", steps = emptyList())
            
            for (i in 0 until allSteps.size) {
                delay(800)
                val currentSteps = allSteps.take(i + 1).mapIndexed { idx, step ->
                    if (idx == i) {
                        step.copy(isActive = true)
                    } else {
                        step.copy(isCompleted = true)
                    }
                }
                _uiState.value = _uiState.value.copy(steps = currentSteps)
            }
            
            // Mark last step completed
            delay(800)
            _uiState.value = SimulationUiState(
                status = "SUCCESS",
                steps = allSteps.map { it.copy(isCompleted = true) }
            )
        }
    }
}
