import re
import logging
from typing import Dict, Any, List, Optional

logger = logging.getLogger("scanner.parser")

class SolidityParser:
    """Parses Solidity smart contracts and extracts AST-like metadata, symbols, and structural representations."""

    def __init__(self, source_code: str):
        self.source_code = source_code
        self.metadata = {
            "compiler_version": None,
            "contracts": {}
        }

    def parse(self) -> Dict[str, Any]:
        """Runs lexical analysis to extract contract architecture, interfaces, and function specifications."""
        self.metadata["compiler_version"] = self._detect_version()
        contracts = self._find_contracts()

        for name, start, end in contracts:
            contract_body = self.source_code[start:end]
            self.metadata["contracts"][name] = {
                "type": self._determine_type(name),
                "inheritance": self._extract_inheritance(name),
                "state_variables": self._extract_state_variables(contract_body),
                "modifiers": self._extract_modifiers(contract_body),
                "events": self._extract_events(contract_body),
                "functions": self._extract_functions(contract_body),
                "dependencies": self._extract_dependencies()
            }
        
        return self.metadata

    def _detect_version(self) -> Optional[str]:
        match = re.search(r"pragma\s+solidity\s+([^;]+);", self.source_code)
        if match:
            return match.group(1).strip()
        return None

    def _find_contracts(self) -> List[tuple]:
        """Locates all contract, library, and interface blocks in the source."""
        pattern = re.compile(r"\b(contract|library|interface|abstract\s+contract)\s+(\w+)")
        matches = []
        for match in pattern.finditer(self.source_code):
            name = match.group(2)
            start = match.start()
            
            # Simple bracket matcher to find the contract block boundaries
            brace_count = 0
            end = len(self.source_code)
            started = False
            for i in range(match.end(), len(self.source_code)):
                char = self.source_code[i]
                if char == '{':
                    brace_count += 1
                    started = True
                elif char == '}':
                    brace_count -= 1
                
                if started and brace_count == 0:
                    end = i + 1
                    break
            
            matches.append((name, start, end))
        return matches

    def _determine_type(self, name: str) -> str:
        pattern = rf"\b(contract|library|interface)\s+{name}"
        match = re.search(pattern, self.source_code)
        if match:
            return match.group(1)
        return "contract"

    def _extract_inheritance(self, contract_name: str) -> List[str]:
        pattern = rf"\b(contract|abstract\s+contract|interface)\s+{contract_name}\s+is\s+([^{{\n]+)"
        match = re.search(pattern, self.source_code)
        if match:
            bases = match.group(2).split(",")
            return [b.strip() for b in bases]
        return []

    def _extract_state_variables(self, body: str) -> List[Dict[str, Any]]:
        # Matches typical state variables: type [public|private|internal|constant|immutable] name;
        pattern = re.compile(
            r"\b([\w\d\[\]\(\)=>]+)\s+(public|private|internal|external)?\s*(constant|immutable)?\s*(\w+)\s*(?:=\s*[^;]+)?;"
        )
        vars_list = []
        for match in pattern.finditer(body):
            var_type, visibility, modifier, name = match.groups()
            # Ignore function statements or return statements that resemble definitions
            if var_type in ["return", "emit", "require", "revert", "if", "for", "while"]:
                continue
            vars_list.append({
                "name": name,
                "type": var_type,
                "visibility": visibility or "internal",
                "is_constant": modifier == "constant",
                "is_immutable": modifier == "immutable"
            })
        return vars_list

    def _extract_modifiers(self, body: str) -> List[str]:
        pattern = re.compile(r"\bmodifier\s+(\w+)")
        return pattern.findall(body)

    def _extract_events(self, body: str) -> List[Dict[str, Any]]:
        pattern = re.compile(r"\bevent\s+(\w+)\(([^)]*)\)")
        events = []
        for match in pattern.finditer(body):
            name, params_str = match.groups()
            params = [p.strip() for p in params_str.split(",") if p.strip()]
            events.append({
                "name": name,
                "parameters": params
            })
        return events

    def _extract_functions(self, body: str) -> List[Dict[str, Any]]:
        # Matches: function name(params) [public|private|...] [view|pure|payable] [returns (types)] {
        pattern = re.compile(
            r"\bfunction\s+(\w+)\s*\(([^)]*)\)\s*([^{;]*)"
        )
        funcs = []
        for match in pattern.finditer(body):
            name, params_str, attrs_str = match.groups()
            params = [p.strip() for p in params_str.split(",") if p.strip()]
            
            # Parsing attributes
            visibility = "public"
            state_mutability = "nonpayable"
            if "private" in attrs_str:
                visibility = "private"
            elif "internal" in attrs_str:
                visibility = "internal"
            elif "external" in attrs_str:
                visibility = "external"
                
            if "view" in attrs_str:
                state_mutability = "view"
            elif "pure" in attrs_str:
                state_mutability = "pure"
            elif "payable" in attrs_str:
                state_mutability = "payable"
                
            funcs.append({
                "name": name,
                "parameters": params,
                "visibility": visibility,
                "state_mutability": state_mutability,
                "attributes": attrs_str.strip()
            })
        return funcs

    def _extract_dependencies(self) -> List[str]:
        pattern = re.compile(r"import\s+[\"']([^\"']+)[\"'];")
        return pattern.findall(self.source_code)


def build_dependency_graph(contracts: Dict[str, Any]) -> Dict[str, List[str]]:
    """Generates an inheritance & dependency adjacency list for static analysis sequencing."""
    graph = {}
    for name, data in contracts.items():
        graph[name] = data.get("inheritance", [])
    return graph
