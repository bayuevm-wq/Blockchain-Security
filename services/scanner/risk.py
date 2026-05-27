import logging
from typing import Dict, Any, List

logger = logging.getLogger("scanner.risk")

class RiskScoringEngine:
    def __init__(self, vulnerabilities: List[Dict[str, Any]], metadata: Dict[str, Any]):
        self.vulnerabilities = vulnerabilities
        self.metadata = metadata

    def calculate_score(self) -> Dict[str, Any]:
        """Calculates a comprehensive security risk score from 0.0 (No Risk) to 10.0 (Critical Risk)."""
        if not self.vulnerabilities:
            return {
                "risk_score": 0.0,
                "rating": "Secure",
                "severity_distribution": {"critical": 0, "high": 0, "medium": 0, "low": 0, "optimization": 0},
                "attack_surface_rating": "Minimal",
                "factors": ["No vulnerabilities detected."]
            }

        severity_weights = {
            "critical": 5.0,
            "high": 3.0,
            "medium": 1.5,
            "low": 0.5,
            "optimization": 0.0
        }

        confidence_multipliers = {
            "high": 1.0,
            "medium": 0.8,
            "low": 0.5
        }

        severity_counts = {"critical": 0, "high": 0, "medium": 0, "low": 0, "optimization": 0}
        confidence_counts = {"high": 0, "medium": 0, "low": 0}
        
        raw_score = 0.0
        factors = []

        # 1. Accumulate vulnerability scores
        for vuln in self.vulnerabilities:
            sev = vuln.get("severity", "low").lower()
            conf = vuln.get("confidence", "medium").lower()

            severity_counts[sev] = severity_counts.get(sev, 0) + 1
            confidence_counts[conf] = confidence_counts.get(conf, 0) + 1

            weight = severity_weights.get(sev, 0.5)
            multiplier = confidence_multipliers.get(conf, 0.8)

            raw_score += weight * multiplier

        # Log main contributing vulnerability factors
        if severity_counts["critical"] > 0:
            factors.append(f"Contains {severity_counts['critical']} critical vulnerability/vulnerabilities.")
        if severity_counts["high"] > 0:
            factors.append(f"Contains {severity_counts['high']} high risk issue(s).")

        # 2. Adjust for structural and architectural risk factors (privileges, proxy upgradeability)
        struct_risk = 0.0
        
        # Upgradeability risk (Proxy patterns increase attack surface)
        is_proxy = self.metadata.get("is_proxy", False)
        if is_proxy:
            struct_risk += 1.0
            factors.append("Contract is a Proxy, introducing upgradeability risk.")

        # Privileged methods presence (centralization)
        has_owner = self.metadata.get("has_owner", False)
        if has_owner:
            struct_risk += 0.5
            factors.append("Centralization risk: Owner/Admin privileges detected.")

        # Large function counts (Attack Surface Area)
        func_count = self.metadata.get("function_count", 0)
        if func_count > 30:
            struct_risk += 0.5
            factors.append("Large attack surface area (high function count).")

        # Compile final score bounded between 0.0 and 10.0
        final_score = min(10.0, raw_score + struct_risk)
        
        # Round to 1 decimal place
        final_score = round(final_score, 1)

        # Determine ratings
        if final_score >= 8.0:
            rating = "Critical Risk"
            surface = "High"
        elif final_score >= 5.0:
            rating = "High Risk"
            surface = "Medium"
        elif final_score >= 2.0:
            rating = "Medium Risk"
            surface = "Medium"
        else:
            rating = "Low Risk"
            surface = "Low"

        return {
            "risk_score": final_score,
            "rating": rating,
            "severity_distribution": severity_counts,
            "confidence_distribution": confidence_counts,
            "attack_surface_rating": surface,
            "factors": factors
        }
