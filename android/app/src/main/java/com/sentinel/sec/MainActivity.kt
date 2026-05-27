package com.sentinel.sec

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.sentinel.sec.core.designsystem.SentinelTheme
import com.sentinel.sec.features.dashboard.DashboardScreen
import com.sentinel.sec.features.scanner.ScannerScreen
import com.sentinel.sec.features.vulnerabilities.VulnerabilityScreen
import com.sentinel.sec.features.simulation.SimulationScreen
import com.sentinel.sec.features.monitor.MonitorScreen

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            SentinelTheme {
                val navController = rememberNavController()
                var selectedItem by remember { mutableIntStateOf(0) }
                
                val items = listOf(
                    NavigationItem("Overview", "overview", Icons.Default.Home),
                    NavigationItem("Scanner", "scanner", Icons.Default.Search),
                    NavigationItem("Audits", "audits", Icons.Default.List),
                    NavigationItem("Simulator", "simulator", Icons.Default.Warning),
                    NavigationItem("Monitor", "monitor", Icons.Default.Info)
                )

                Scaffold(
                    modifier = Modifier.fillMaxSize(),
                    bottomBar = {
                        NavigationBar(
                            containerColor = MaterialTheme.colorScheme.surface,
                            tonalElevation = 8.dp
                        ) {
                            items.forEachIndexed { index, item ->
                                NavigationBarItem(
                                    icon = { Icon(item.icon, contentDescription = item.label) },
                                    label = { Text(item.label) },
                                    selected = selectedItem == index,
                                    onClick = {
                                        selectedItem = index
                                        navController.navigate(item.route) {
                                            popUpTo(navController.graph.startDestinationId) {
                                                saveState = true
                                            }
                                            launchSingleTop = true
                                            restoreState = true
                                        }
                                    }
                                )
                            }
                        }
                    }
                ) { innerPadding ->
                    NavHost(
                        navController = navController,
                        startDestination = "overview",
                        modifier = Modifier.padding(innerPadding)
                    ) {
                        composable("overview") {
                            DashboardScreen(
                                onNavigateToScanDetails = {
                                    selectedItem = 2 // Move navigation selection to Audits tab
                                    navController.navigate("audits")
                                }
                            )
                        }
                        composable("scanner") {
                            ScannerScreen(
                                onNavigateToReport = {
                                    selectedItem = 2
                                    navController.navigate("audits")
                                }
                            )
                        }
                        composable("audits") {
                            VulnerabilityScreen()
                        }
                        composable("simulator") {
                            SimulationScreen()
                        }
                        composable("monitor") {
                            MonitorScreen()
                        }
                    }
                }
            }
        }
    }
}

data class NavigationItem(val label: String, val route: String, val icon: androidx.compose.ui.graphics.vector.ImageVector)
