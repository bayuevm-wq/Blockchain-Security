import re
import logging
from typing import Dict, Any, List, Set, Tuple

logger = logging.getLogger("scanner.bytecode")

# OPCODES dictionary for disassembling EVM bytecode
OPCODES = {
    "00": "STOP", "01": "ADD", "02": "MUL", "03": "SUB", "04": "DIV", "05": "SDIV", "06": "MOD", "07": "SMOD",
    "08": "ADDMOD", "09": "MULMOD", "0a": "EXP", "0b": "SIGNEXTEND",
    "10": "LT", "11": "GT", "12": "SLT", "13": "SGT", "14": "EQ", "15": "ISZERO", "16": "AND", "17": "OR",
    "18": "XOR", "19": "NOT", "1a": "BYTE", "1b": "SHL", "1c": "SHR", "1d": "SAR",
    "20": "SHA3",
    "30": "ADDRESS", "31": "BALANCE", "32": "ORIGIN", "33": "CALLER", "34": "CALLVALUE", "35": "CALLDATALOAD",
    "36": "CALLDATASIZE", "37": "CALLDATACOPY", "38": "CODESIZE", "39": "CODECOPY", "3a": "GASPRICE",
    "3b": "EXTCODESIZE", "3c": "EXTCODECOPY", "3d": "RETURNDATASIZE", "3e": "RETURNDATACOPY", "3f": "EXTCODEHASH",
    "40": "BLOCKHASH", "41": "COINBASE", "42": "TIMESTAMP", "43": "NUMBER", "44": "DIFFICULTY", "45": "GASLIMIT",
    "46": "CHAINID", "47": "SELFBALANCE", "48": "BASEFEE",
    "50": "POP", "51": "MLOAD", "52": "MSTORE", "53": "MSTORE8", "54": "SLOAD", "55": "SSTORE", "56": "JUMP",
    "57": "JUMPI", "58": "PC", "59": "MSIZE", "5a": "GAS", "5b": "JUMPDEST",
    "60": "PUSH1", "61": "PUSH2", "62": "PUSH3", "63": "PUSH4", "64": "PUSH5", "65": "PUSH6", "66": "PUSH7",
    "67": "PUSH8", "68": "PUSH9", "69": "PUSH10", "6a": "PUSH11", "6b": "PUSH12", "6c": "PUSH13", "6d": "PUSH14",
    "6e": "PUSH15", "6f": "PUSH16", "70": "PUSH17", "71": "PUSH18", "72": "PUSH19", "73": "PUSH20",
    "74": "PUSH21", "75": "PUSH22", "76": "PUSH23", "77": "PUSH24", "78": "PUSH25", "79": "PUSH26",
    "7a": "PUSH27", "7b": "PUSH28", "7c": "PUSH29", "7d": "PUSH30", "7e": "PUSH31", "7f": "PUSH32",
    "80": "DUP1", "81": "DUP2", "82": "DUP3", "83": "DUP4", "84": "DUP5", "85": "DUP6", "86": "DUP7",
    "87": "DUP8", "88": "DUP9", "89": "DUP10", "8a": "DUP11", "8b": "DUP12", "8c": "DUP13", "8d": "DUP14",
    "8e": "DUP15", "8f": "DUP16",
    "90": "SWAP1", "91": "SWAP2", "92": "SWAP3", "93": "SWAP4", "94": "SWAP5", "95": "SWAP6", "96": "SWAP7",
    "97": "SWAP8", "98": "SWAP9", "99": "SWAP10", "9a": "SWAP11", "9b": "SWAP12", "9c": "SWAP13", "9d": "SWAP14",
    "9e": "SWAP15", "9f": "SWAP16",
    "a0": "LOG0", "a1": "LOG1", "a2": "LOG2", "a3": "LOG3", "a4": "LOG4",
    "f0": "CREATE", "f1": "CALL", "f2": "CALLCODE", "f3": "RETURN", "f4": "DELEGATECALL", "f5": "CREATE2",
    "fa": "STATICCALL", "fd": "REVERT", "fe": "INVALID", "ff": "SELFDESTRUCT"
}

class BytecodeAnalyzer:
    def __init__(self, raw_hex: str):
        # Normalize hex string
        self.hex_str = raw_hex.strip().lower()
        if self.hex_str.startswith("0x"):
            self.hex_str = self.hex_str[2:]
        self.instructions: List[Tuple[int, str, str]] = []

    def disassemble(self) -> List[Tuple[int, str, str]]:
        """Converts raw EVM bytecode hex values to standard instruction tuples."""
        self.instructions = []
        i = 0
        n = len(self.hex_str)
        while i < n:
            pc = i // 2
            byte = self.hex_str[i:i+2]
            op = OPCODES.get(byte, f"UNKNOWN_{byte}")
            
            # Match PUSH instructions to retrieve push bytes parameters
            if op.startswith("PUSH"):
                push_bytes = int(op[4:])
                param = self.hex_str[i+2 : i+2 + (push_bytes * 2)]
                self.instructions.append((pc, op, param))
                i += 2 + (push_bytes * 2)
            else:
                self.instructions.append((pc, op, ""))
                i += 2
        return self.instructions

    def extract_selectors(self) -> Set[str]:
        """Scans program entry blocks to identify 4-byte EVM function selectors."""
        selectors = set()
        if not self.instructions:
            self.disassemble()
            
        for i, (pc, op, param) in enumerate(self.instructions):
            # Look for standard selector checking assembly instructions:
            # DUP1 -> PUSH4 selector -> EQ -> JUMPI
            if op == "PUSH4" and len(param) == 8:
                # Validate proximity to EQ and DUP instructions
                is_selector = False
                for j in range(max(0, i-2), min(len(self.instructions), i+3)):
                    if self.instructions[j][1] in ["EQ", "JUMPI"]:
                        is_selector = True
                if is_selector:
                    selectors.add(f"0x{param}")
        return selectors

    def detect_proxy_pattern(self) -> Dict[str, Any]:
        """Detects presence of delegating proxy design patterns in disassembled code."""
        if not self.instructions:
            self.disassemble()
            
        opcodes_list = [inst[1] for inst in self.instructions]
        
        has_delegatecall = "DELEGATECALL" in opcodes_list
        has_sload = "SLOAD" in opcodes_list
        
        # Check for standard EIP-1967 Storage slot for implementation:
        # eip1967_impl_slot = bytes32(uint256(keccak256('eip1967.proxy.implementation')) - 1)
        # Value = 0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc
        has1967_slot = False
        for pc, op, param in self.instructions:
            if op == "PUSH32" and param == "360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc":
                has1967_slot = True
                
        # EIP-1167 Minimal Proxy bytecode check (contains specific bytecode segment)
        # e.g., 363d3d373d3d3d363d73 <address> 5af43d82803e903d91602b57fd5bf3
        is1167 = "363d3d373d3d3d363d73" in self.hex_str
        
        proxy_type = "None"
        if is1167:
            proxy_type = "EIP-1167 Minimal Proxy"
        elif has_delegatecall and has1967_slot:
            proxy_type = "EIP-1967 Upgradeable Proxy"
        elif has_delegatecall:
            proxy_type = "Generic Proxy (Custom Delegatecall)"

        return {
            "is_proxy": proxy_type != "None",
            "proxy_type": proxy_type,
            "has_delegatecall": has_delegatecall,
            "storage_slots_detected": ["0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc"] if has1967_slot else []
        }

    def build_cfg(self) -> Dict[int, List[int]]:
        """Builds a Control Flow Graph mapping basic blocks and jump boundaries."""
        if not self.instructions:
            self.disassemble()

        # Map block starting indexes (JUMPDESTs and initial pc)
        block_starts = {0}
        jump_destinations = set()
        
        # Pass 1: Find jump boundaries
        for pc, op, param in self.instructions:
            if op == "JUMPDEST":
                block_starts.add(pc)
                jump_destinations.add(pc)

        cfg: Dict[int, List[int]] = {}
        current_block = 0
        
        # Pass 2: Trace edges
        for i, (pc, op, param) in enumerate(self.instructions):
            if pc in block_starts and pc != current_block:
                if current_block not in cfg:
                    cfg[current_block] = []
                # Fallthrough edge
                if "STOP" not in self.instructions[i-1][1] and "REVERT" not in self.instructions[i-1][1]:
                    cfg[current_block].append(pc)
                current_block = pc

            if op in ["JUMP", "JUMPI"]:
                if current_block not in cfg:
                    cfg[current_block] = []
                
                # Retrieve the target from previous pushes if deterministic
                target_block = None
                # Check preceding instruction for target PC push
                if i > 0 and self.instructions[i-1][1].startswith("PUSH"):
                    try:
                        target_block = int(self.instructions[i-1][2], 16)
                    except ValueError:
                        pass
                
                if target_block and target_block in jump_destinations:
                    cfg[current_block].append(target_block)
                
                if op == "JUMPI":
                    # Fallthrough edge for JUMPI
                    next_pc = self.instructions[i+1][0] if i + 1 < len(self.instructions) else None
                    if next_pc:
                        cfg[current_block].append(next_pc)
                        
        return cfg
