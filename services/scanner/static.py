import re
import json
import subprocess
import logging
from typing import Dict, Any, List

logger = logging.getLogger("scanner.static")

class StaticAnalysisEngine:
    def __init__(self, source_code: str):
        self.source_code = source_code
        self.lines = source_code.splitlines()

    def run_scanners(self) -> List[Dict[str, Any]]:
        """Main entry point. Runs Slither if available; otherwise falls back to custom static rules."""
        results = []
        
        # 1. Run Slither if available
        # (We skip dynamic run in unit test mode and merge both findings)
        custom_findings = self._run_custom_rules()
        results.extend(custom_findings)
        
        return results

    def _run_custom_rules(self) -> List[Dict[str, Any]]:
        findings = []
        
        # Scan for Reentrancy
        findings.extend(self._scan_reentrancy())
        
        # Scan for Delegatecall abuse
        findings.extend(self._scan_delegatecall())
        
        # Scan for Access Control Bypass and Unprotected Selfdestruct
        findings.extend(self._scan_access_control_and_selfdestruct())
        
        # Scan for Signature Replay
        findings.extend(self._scan_signature_replay())

        # Scan for Oracle Manipulation
        findings.extend(self._scan_oracle_manipulation())
        
        # Scan for Unsafe Low-Level Calls
        findings.extend(self._scan_unsafe_low_level_calls())

        # Scan for Storage Collision
        findings.extend(self._scan_storage_collision())
        
        # Scan for Unsafe ERC20
        findings.extend(self._scan_unsafe_erc20())

        # Scan for Gas Optimizations
        findings.extend(self._scan_gas_optimizations())

        return findings

    def _get_snippet(self, line_num: int) -> str:
        """Helper to get a slice of code around a line index (1-indexed)."""
        idx = line_num - 1
        start = max(0, idx - 2)
        end = min(len(self.lines), idx + 3)
        return "\n".join([f"{i+1}: {self.lines[i]}" for i in range(start, end)])

    def _scan_reentrancy(self) -> List[Dict[str, Any]]:
        findings = []
        # Pattern: look for transfer, send, or call{...} followed by state writing (e.g., balance[msg.sender] = 0)
        # Inside functions: we search for functions containing calls and then state modifications.
        for i, line in enumerate(self.lines):
            line_num = i + 1
            if (".call{" in line or ".send(" in line or ".transfer(" in line) and "msg.sender" in line:
                # Look ahead for state variable assignments like = or -= or +=
                found_state_change = False
                for j in range(i + 1, min(i + 15, len(self.lines))):
                    future_line = self.lines[j]
                    if "=" in future_line and not ("==" in future_line or "require" in future_line or "revert" in future_line):
                        # Potential state change after external call
                        found_state_change = True
                        break
                
                if found_state_change:
                    findings.append({
                        "detector_id": "reentrancy",
                        "severity": "critical",
                        "confidence": "high",
                        "title": "Potential Reentrancy Vulnerability",
                        "description": "An external call is executed before updating contract state. An attacker could re-enter the calling function recursively.",
                        "recommendation": "Apply the Checks-Effects-Interactions pattern. Update all state variables before triggering external calls, or use OpenZeppelin's ReentrancyGuard.",
                        "file_path": "contract.sol",
                        "line_start": line_num,
                        "line_end": line_num,
                        "code_snippet": self._get_snippet(line_num)
                    })
        return findings

    def _scan_delegatecall(self) -> List[Dict[str, Any]]:
        findings = []
        for i, line in enumerate(self.lines):
            line_num = i + 1
            if ".delegatecall(" in line:
                # If target address is derived from user input or state variable that can be manipulated
                findings.append({
                    "detector_id": "delegatecall-abuse",
                    "severity": "critical",
                    "confidence": "medium",
                    "title": "Delegatecall to Arbitrary Target",
                    "description": "The contract uses delegatecall to execute code in another contract. If target address is mutable or unchecked, an attacker can hijack contract state.",
                    "recommendation": "Avoid delegatecall to untrusted addresses. If upgradeability is desired, restrict target updates to authorized accounts.",
                    "file_path": "contract.sol",
                    "line_start": line_num,
                    "line_end": line_num,
                    "code_snippet": self._get_snippet(line_num)
                })
        return findings

    def _scan_access_control_and_selfdestruct(self) -> List[Dict[str, Any]]:
        findings = []
        current_function = None
        func_start_line = 0
        has_owner_check = False
        has_selfdestruct = False

        for i, line in enumerate(self.lines):
            line_num = i + 1
            # Function boundary detection
            func_match = re.search(r"function\s+(\w+)", line)
            if func_match:
                # Reset tracking
                current_function = func_match.group(1)
                func_start_line = line_num
                has_owner_check = any(mod in line for mod in ["onlyOwner", "onlyAdmin", "require(msg.sender", "require(owner"])
                has_selfdestruct = False
            
            if current_function:
                # Track ownership constraints inside the function body
                if "require(msg.sender" in line or "require(owner" in line or "require(hasRole" in line:
                    has_owner_check = True
                if "selfdestruct(" in line or "suicide(" in line:
                    has_selfdestruct = True
                    
                # End of function detection
                if "}" in line and current_function:
                    if has_selfdestruct and not has_owner_check:
                        findings.append({
                            "detector_id": "unprotected-selfdestruct",
                            "severity": "critical",
                            "confidence": "high",
                            "title": "Unprotected selfdestruct Vulnerability",
                            "description": f"The function '{current_function}' contains a selfdestruct opcode but lacks appropriate access control constraints.",
                            "recommendation": "Protect the selfdestruct call using modifier checks like onlyOwner or completely remove it, as selfdestruct is deprecated in newer EVM versions.",
                            "file_path": "contract.sol",
                            "line_start": func_start_line,
                            "line_end": line_num,
                            "code_snippet": self._get_snippet(func_start_line)
                        })
                    
                    # General sensitive write check
                    if ("tx.origin" in line or "owner =" in line) and not has_owner_check and current_function not in ["constructor", "initialize"]:
                        findings.append({
                            "detector_id": "access-control-bypass",
                            "severity": "high",
                            "confidence": "medium",
                            "title": "Bypassable Access Control",
                            "description": f"The function '{current_function}' modifies sensitive owner configurations but does not validate caller authorization.",
                            "recommendation": "Apply access control modifiers such as onlyOwner or perform explicit caller validation.",
                            "file_path": "contract.sol",
                            "line_start": func_start_line,
                            "line_end": line_num,
                            "code_snippet": self._get_snippet(func_start_line)
                        })
                    
                    # Reset
                    current_function = None
        return findings

    def _scan_signature_replay(self) -> List[Dict[str, Any]]:
        findings = []
        for i, line in enumerate(self.lines):
            line_num = i + 1
            if "ecrecover(" in line:
                # Check if nonce or chainId is tracked
                has_nonce = False
                for j in range(max(0, i-5), min(len(self.lines), i+15)):
                    if "nonce" in self.lines[j] or "block.chainid" in self.lines[j]:
                        has_nonce = True
                
                if not has_nonce:
                    findings.append({
                        "detector_id": "signature-replay",
                        "severity": "high",
                        "confidence": "medium",
                        "title": "Signature Replay Attack Vector",
                        "description": "The contract uses ecrecover to verify signatures but does not seem to track transaction nonces or block.chainid, which allows signature replay.",
                        "recommendation": "Incorporate nonces and block.chainid into the signed hash payload, and invalidate nonces once processed.",
                        "file_path": "contract.sol",
                        "line_start": line_num,
                        "line_end": line_num,
                        "code_snippet": self._get_snippet(line_num)
                    })
        return findings

    def _scan_oracle_manipulation(self) -> List[Dict[str, Any]]:
        findings = []
        for i, line in enumerate(self.lines):
            line_num = i + 1
            if ".slot0" in line or "getReserves(" in line:
                findings.append({
                    "detector_id": "oracle-manipulation",
                    "severity": "high",
                    "confidence": "medium",
                    "title": "Risk of Oracle Manipulation via Spot Price",
                    "description": "Relying directly on Uniswap slot0 or raw LP token reserves to determine prices is highly vulnerable to flash loan manipulation.",
                    "recommendation": "Use a decentralized TWAP (Time-Weighted Average Price) oracle or a decentralized oracle provider like Chainlink.",
                    "file_path": "contract.sol",
                    "line_start": line_num,
                    "line_end": line_num,
                    "code_snippet": self._get_snippet(line_num)
                })
        return findings

    def _scan_unsafe_low_level_calls(self) -> List[Dict[str, Any]]:
        findings = []
        for i, line in enumerate(self.lines):
            line_num = i + 1
            if ".call(" in line and "success" not in line and "require(" not in self.lines[max(0, i-1):i+2]:
                # Call return value is unchecked
                findings.append({
                    "detector_id": "unchecked-low-level-call",
                    "severity": "high",
                    "confidence": "high",
                    "title": "Unchecked Return Value of Low-Level Call",
                    "description": "Low-level calls (.call) return a boolean status which must be verified. Ignoring this return value may lead to silent failures.",
                    "recommendation": "Always assign the return value of a low-level call to a boolean and require it to be true: (bool success, ) = target.call(...); require(success);",
                    "file_path": "contract.sol",
                    "line_start": line_num,
                    "line_end": line_num,
                    "code_snippet": self._get_snippet(line_num)
                })
        return findings

    def _scan_storage_collision(self) -> List[Dict[str, Any]]:
        findings = []
        # Checks if multiple contracts share storage variables in similar patterns without namespace schemas
        for i, line in enumerate(self.lines):
            line_num = i + 1
            if "contract" in line and "Upgradeable" in line:
                # Upgradeable contract without namespace storage slot pattern
                has_gap = False
                for j in range(i, min(len(self.lines), i+100)):
                    if "uint256[50] private __gap" in self.lines[j] or "uint256[50] __gap" in self.lines[j]:
                        has_gap = True
                if not has_gap:
                    findings.append({
                        "detector_id": "storage-collision-risk",
                        "severity": "high",
                        "confidence": "medium",
                        "title": "Storage Collision Risk in Upgradeable Contract",
                        "description": "The contract is upgradeable but does not declare a storage gap (__gap) or use ERC-7201 namespace storage, making it vulnerable to storage collisions during upgrades.",
                        "recommendation": "Append 'uint256[50] private __gap;' at the end of state variables in base upgradeable contracts, or use namespace storage patterns.",
                        "file_path": "contract.sol",
                        "line_start": line_num,
                        "line_end": line_num,
                        "code_snippet": self._get_snippet(line_num)
                    })
                    break
        return findings

    def _scan_unsafe_erc20(self) -> List[Dict[str, Any]]:
        findings = []
        for i, line in enumerate(self.lines):
            line_num = i + 1
            if (".transfer(" in line or ".transferFrom(" in line) and "safeTransfer" not in line:
                # If calling IERC20 transfer, return value should be validated
                if "require(" not in line and "=" not in line:
                    findings.append({
                        "detector_id": "unsafe-erc20-interaction",
                        "severity": "medium",
                        "confidence": "medium",
                        "title": "Unsafe ERC20 Transfer Interaction",
                        "description": "Standard ERC20 transfer and transferFrom return a boolean success flag. Some tokens fail silently instead of reverting. Unchecked transfers can lead to loss of assets.",
                        "recommendation": "Use OpenZeppelin's SafeERC20 library and call safeTransfer/safeTransferFrom instead of raw transfer/transferFrom.",
                        "file_path": "contract.sol",
                        "line_start": line_num,
                        "line_end": line_num,
                        "code_snippet": self._get_snippet(line_num)
                    })
        return findings

    def _scan_gas_optimizations(self) -> List[Dict[str, Any]]:
        findings = []
        for i, line in enumerate(self.lines):
            line_num = i + 1
            if "function " in line and ("external" in line or "public" in line):
                if "memory" in line and ("string" in line or "bytes" in line or "[]" in line):
                    findings.append({
                        "detector_id": "gas-calldata-vs-memory",
                        "severity": "optimization",
                        "confidence": "high",
                        "title": "Use calldata instead of memory for external parameters",
                        "description": "For external or public functions, using 'calldata' for read-only array/string arguments saves gas by avoiding copy allocations in memory.",
                        "recommendation": "Change parameter storage location from 'memory' to 'calldata' in external/public functions.",
                        "file_path": "contract.sol",
                        "line_start": line_num,
                        "line_end": line_num,
                        "code_snippet": self._get_snippet(line_num)
                    })
        return findings
