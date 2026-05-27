import os
import pytest

# Paths to verify
PROJECT_ROOT = "D:\\Coding\\AntiGravity\\Blockchain-Security"

REQUIRED_FILES = [
    "package.json",
    "tsconfig.json",
    "tailwind.config.js",
    "app/layout.tsx",
    "app/page.tsx",
    "app/globals.css",
    "app/login/page.tsx",
    "app/dashboard/layout.tsx",
    "app/dashboard/page.tsx",
    "app/dashboard/scanner/page.tsx",
    "app/dashboard/vulnerabilities/page.tsx",
    "app/dashboard/simulation/page.tsx",
    "app/dashboard/monitor/page.tsx",
    "app/dashboard/analytics/page.tsx",
    "app/dashboard/reports/page.tsx",
    "components/layout/Sidebar.tsx",
    "components/layout/Header.tsx",
    "components/visualizations/CallGraph.tsx",
    "components/visualizations/RiskRadar.tsx",
    "components/visualizations/AttackTimeline.tsx",
    "store/useScannerStore.ts",
    "hooks/useWebSocket.ts"
]

def test_frontend_structure_exists():
    """Validates that all architectural frontend folders and files are created in the workspace."""
    for relative_path in REQUIRED_FILES:
        full_path = os.path.join(PROJECT_ROOT, relative_path.replace("/", os.sep))
        assert os.path.exists(full_path), f"Missing frontend component at: {relative_path}"

def test_package_json_content():
    """Ensures package.json declares correct scripts and dependencies."""
    package_json_path = os.path.join(PROJECT_ROOT, "package.json")
    with open(package_json_path, "r", encoding="utf-8") as f:
        content = f.read()
        
    assert '"next":' in content
    assert '"framer-motion":' in content
    assert '"recharts":' in content
    assert '"zustand":' in content
    assert '"@monaco-editor/react":' in content

def test_tailwind_config_content():
    """Validates tailwind configuration holds custom theme definitions."""
    tailwind_config_path = os.path.join(PROJECT_ROOT, "tailwind.config.js")
    with open(tailwind_config_path, "r", encoding="utf-8") as f:
        content = f.read()
        
    assert "background" in content
    assert "vuln" in content
    assert "critical" in content
    assert "glow" in content

def test_store_declarations():
    """Ensures Zustand store tracks active vulnerability and scans states."""
    store_path = os.path.join(PROJECT_ROOT, "store", "useScannerStore.ts")
    with open(store_path, "r", encoding="utf-8") as f:
        content = f.read()
        
    assert "interface ScannerState" in content
    assert "triggerScan" in content
    assert "runSimulation" in content
    assert "activeVulnerabilities" in content
    assert "LendingPoolV2" in content
