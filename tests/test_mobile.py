import os
import pytest

# Paths to verify
PROJECT_ROOT = "D:\\Coding\\AntiGravity\\Blockchain-Security"

REQUIRED_ANDROID_FILES = [
    "android/settings.gradle.kts",
    "android/app/build.gradle.kts",
    "android/app/src/main/java/com/sentinel/sec/MainActivity.kt",
    "android/app/src/main/java/com/sentinel/sec/SentinelApp.kt",
    "android/app/src/main/java/com/sentinel/sec/core/security/KeystoreManager.kt",
    "android/app/src/main/java/com/sentinel/sec/core/security/EncryptedPreferences.kt",
    "android/app/src/main/java/com/sentinel/sec/core/database/AppDatabase.kt",
    "android/app/src/main/java/com/sentinel/sec/core/designsystem/Theme.kt",
    "android/app/src/main/java/com/sentinel/sec/core/designsystem/Typography.kt",
    "android/app/src/main/java/com/sentinel/sec/core/designsystem/components/RiskGauge.kt",
    "android/app/src/main/java/com/sentinel/sec/features/dashboard/DashboardScreen.kt",
    "android/app/src/main/java/com/sentinel/sec/features/dashboard/DashboardViewModel.kt",
    "android/app/src/main/java/com/sentinel/sec/features/scanner/ScannerScreen.kt",
    "android/app/src/main/java/com/sentinel/sec/features/scanner/ScannerViewModel.kt",
    "android/app/src/main/java/com/sentinel/sec/features/vulnerabilities/VulnerabilityScreen.kt",
    "android/app/src/main/java/com/sentinel/sec/features/vulnerabilities/VulnerabilityViewModel.kt",
    "android/app/src/main/java/com/sentinel/sec/features/simulation/SimulationScreen.kt",
    "android/app/src/main/java/com/sentinel/sec/features/simulation/SimulationViewModel.kt",
    "android/app/src/main/java/com/sentinel/sec/features/monitor/MonitorScreen.kt",
    "android/app/src/main/java/com/sentinel/sec/features/monitor/MonitorViewModel.kt"
]

def test_android_structure_exists():
    """Validates that all architectural Android folders and files are created in the workspace."""
    for relative_path in REQUIRED_ANDROID_FILES:
        full_path = os.path.join(PROJECT_ROOT, relative_path.replace("/", os.sep))
        assert os.path.exists(full_path), f"Missing Android component at: {relative_path}"

def test_keystore_manager_content():
    """Ensures KeystoreManager declares AndroidKeyStore provider and symmetric cryptography."""
    keystore_path = os.path.join(
        PROJECT_ROOT, 
        "android/app/src/main/java/com/sentinel/sec/core/security/KeystoreManager.kt"
    )
    with open(keystore_path, "r", encoding="utf-8") as f:
        content = f.read()
        
    assert "AndroidKeyStore" in content
    assert "Cipher.getInstance" in content
    assert "encrypt" in content
    assert "decrypt" in content

def test_database_declarations():
    """Validates that Room Database implements proper entities and DAO queries."""
    database_path = os.path.join(
        PROJECT_ROOT, 
        "android/app/src/main/java/com/sentinel/sec/core/database/AppDatabase.kt"
    )
    with open(database_path, "r", encoding="utf-8") as f:
        content = f.read()
        
    assert "@Entity" in content
    assert "@Dao" in content
    assert "ScanEntity" in content
    assert "RoomDatabase" in content

def test_risk_gauge_canvas():
    """Ensures custom speedometer widget utilizes Compose Canvas to draw sweeps."""
    gauge_path = os.path.join(
        PROJECT_ROOT, 
        "android/app/src/main/java/com/sentinel/sec/core/designsystem/components/RiskGauge.kt"
    )
    with open(gauge_path, "r", encoding="utf-8") as f:
        content = f.read()
        
    assert "Canvas" in content
    assert "drawArc" in content
    assert "sweepAngle" in content
    assert "RiskGauge" in content
