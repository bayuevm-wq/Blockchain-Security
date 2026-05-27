import pytest
import json
from services.scanner.parser import SolidityParser
from services.scanner.static import StaticAnalysisEngine
from services.scanner.symbolic import SymbolicExecutionEngine
from services.scanner.risk import RiskScoringEngine
from services.ai_explanation.main import AIExplanationService
from services.report_gen.main import ReportGenerator


# Sample vulnerable contract code for testing
TEST_SOLIDITY_CODE = """
pragma solidity ^0.8.0;

contract VulnerableBank {
    mapping(address => uint256) public balances;
    address public owner;
    uint256[50] private __gap; // Upgradeable mock

    event Withdraw(address indexed user, uint256 amount);

    constructor() {
        owner = msg.sender;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    function deposit() external payable {
        balances[msg.sender] += msg.value;
    }

    // Vulnerable: state change after transfer
    function withdraw(uint256 amount) external {
        require(balances[msg.sender] >= amount, "Insufficient balance");
        
        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Transfer failed");
        
        balances[msg.sender] -= amount;
        emit Withdraw(msg.sender, amount);
    }

    // Unprotected selfdestruct
    function kill() external {
        selfdestruct(payable(owner));
    }

    // Gas optimization target
    function setSettings(string memory newName) external {
        // memory instead of calldata
    }
}
"""

def test_solidity_parser():
    """Validates parser extracts compiler, contracts, modifiers, events and functions."""
    parser = SolidityParser(TEST_SOLIDITY_CODE)
    ast = parser.parse()
    
    assert ast["compiler_version"] == "^0.8.0"
    assert "VulnerableBank" in ast["contracts"]
    
    contract_data = ast["contracts"]["VulnerableBank"]
    assert contract_data["type"] == "contract"
    
    # Verify State variables
    state_vars = [v["name"] for v in contract_data["state_variables"]]
    assert "balances" in state_vars
    assert "owner" in state_vars
    
    # Verify functions
    func_names = [f["name"] for f in contract_data["functions"]]
    assert "deposit" in func_names
    assert "withdraw" in func_names
    assert "kill" in func_names
    assert "setSettings" in func_names

def test_static_analysis_rules():
    """Checks that static rules flag reentrancy, unprotected selfdestruct, and gas optimizations."""
    engine = StaticAnalysisEngine(TEST_SOLIDITY_CODE)
    findings = engine.run_scanners()
    
    detector_ids = [f["detector_id"] for f in findings]
    
    # 1. Verify Reentrancy detection
    assert "reentrancy" in detector_ids
    reentrancy_vuln = next(f for f in findings if f["detector_id"] == "reentrancy")
    assert reentrancy_vuln["severity"] == "critical"
    
    # 2. Verify selfdestruct detection
    assert "unprotected-selfdestruct" in detector_ids
    selfdestruct_vuln = next(f for f in findings if f["detector_id"] == "unprotected-selfdestruct")
    assert selfdestruct_vuln["severity"] == "critical"
    
    # 3. Verify gas optimization detection
    assert "gas-calldata-vs-memory" in detector_ids

def test_symbolic_execution_engine():
    """Verifies that symbolic execution maps bytecode and tracks constraints."""
    # Test symbolic engine with dummy bytecode
    engine = SymbolicExecutionEngine("0x6060604052341561000f57600080fd5b604051")
    findings = engine.explore_paths()
    
    assert len(findings) > 0
    reentrancy_path = next(f for f in findings if f["detector_id"] == "symbolic-reentrancy")
    assert reentrancy_path["severity"] == "critical"
    assert "msg.sender != owner" in reentrancy_path["solver_constraints"]
    assert len(reentrancy_path["exploit_trace"]) > 0

def test_risk_scoring_engine():
    """Validates math and logic for risk scoring calculations."""
    findings = [
        {"detector_id": "reentrancy", "severity": "critical", "confidence": "high"},
        {"detector_id": "gas-calldata-vs-memory", "severity": "optimization", "confidence": "high"}
    ]
    meta = {"is_proxy": True, "has_owner": True, "function_count": 5}
    
    scorer = RiskScoringEngine(findings, meta)
    score_report = scorer.calculate_score()
    
    assert score_report["risk_score"] > 5.0  # Weighted critical + structural proxy/owner risk
    assert score_report["severity_distribution"]["critical"] == 1
    assert "Contract is a Proxy, introducing upgradeability risk." in score_report["factors"]

@pytest.mark.asyncio
async def test_ai_explanation_fallback():
    """Verifies rule-based safety fallback for explanations when remote LLMs are offline."""
    service = AIExplanationService()
    fallback_details = service._generate_rule_based_fallback(
        title="Potential Reentrancy Vulnerability",
        description="External call happens before updating balances.",
        code_snippet="balances[msg.sender] -= amount;",
        severity="critical"
    )
    
    assert "re-entrancy" in fallback_details["explanation"]
    assert "drain" in fallback_details["impact"].lower()
    assert "ReentrancyGuard" in fallback_details["remediation"]
    await service.close()

def test_report_generation():
    """Verifies HTML and JSON report generator outputs conform to structure requirements."""
    scan_data = {
        "id": "11111111-2222-3333-4444-555555555555",
        "contract_id": "66666666-7777-8888-9999-000000000000",
        "target_address": "0x1234567890123456789012345678901234567890"
    }
    findings = [
        {
            "detector_id": "reentrancy",
            "severity": "critical",
            "confidence": "high",
            "title": "Potential Reentrancy",
            "description": "External call is triggered before updating internal balance state.",
            "recommendation": "Use ReentrancyGuard.",
            "file_path": "contract.sol",
            "line_start": 25,
            "line_end": 28,
            "code_snippet": "msg.sender.call{value: amount}(\"\");"
        }
    ]
    risk_data = {
        "risk_score": 8.5,
        "rating": "Critical Risk",
        "factors": ["Contains 1 critical vulnerability.", "Contract is a Proxy."]
    }
    
    generator = ReportGenerator(scan_data, findings, risk_data)
    
    # Verify JSON output
    json_report = json.loads(generator.generate_json())
    assert json_report["risk_assessment"]["risk_score"] == 8.5
    assert json_report["vulnerabilities"][0]["detector_id"] == "reentrancy"
    
    # Verify HTML output
    html_report = generator.generate_html()
    assert "Smart Contract Security Audit" in html_report
    assert "8.5/10" in html_report
    assert "badge-critical" in html_report
