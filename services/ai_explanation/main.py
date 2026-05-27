import os
import json
import logging
from typing import Dict, Any, Optional
import httpx

# Logger configuration
logger = logging.getLogger("ai_explanation.main")

# Environment configurations
VLLM_URL = os.getenv("VLLM_URL", "http://localhost:8000/v1/chat/completions")
VLLM_MODEL = os.getenv("VLLM_MODEL", "meta-llama/Meta-Llama-3.1-8B-Instruct")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

SYSTEM_PROMPT = """
You are a Senior Blockchain Security Auditor and Smart Contract Engineer.
Analyze the provided smart contract vulnerability and generate a comprehensive security report.
Respond in a structured JSON format containing:
{
  "explanation": "Beginner friendly explanation of the vulnerability, explaining why it occurs.",
  "impact": "Detail the worst case impact of this exploit (asset drainage, lockup, admin takeover).",
  "remediation": "Corrected code snippet with explanations showing how to fix it.",
  "exploit_scenario": "A step-by-step hypothetical attack scenario illustrating how an attacker exploits this."
}
Do NOT wrap your JSON response in markdown blocks or write any text outside of the JSON schema.
"""

class AIExplanationService:
    def __init__(self):
        self.client = httpx.AsyncClient(timeout=30.0)

    async def explain_vulnerability(self, title: str, description: str, code_snippet: str, severity: str) -> Dict[str, Any]:
        """Explains a vulnerability using the primary vLLM endpoint, falling back to OpenAI or Gemini on failure."""
        prompt = f"""
        Vulnerability: {title}
        Severity: {severity}
        Description: {description}
        Code Snippet:
        ```solidity
        {code_snippet}
        ```
        """
        
        # 1. Try Primary: vLLM (Meta Llama 3.1)
        try:
            logger.info("Attempting vulnerability analysis using primary vLLM Llama 3.1...")
            payload = {
                "model": VLLM_MODEL,
                "messages": [
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": prompt}
                ],
                "temperature": 0.2,
                "response_format": {"type": "json_object"}
            }
            response = await self.client.post(VLLM_URL, json=payload)
            if response.status_code == 200:
                data = response.json()
                content = data["choices"][0]["message"]["content"]
                return json.loads(content)
            else:
                logger.warning(f"vLLM primary failed with status code {response.status_code}. Retrying with fallbacks...")
        except Exception as e:
            logger.warning(f"Failed to communicate with vLLM: {e}. Attempting fallbacks...")

        # 2. Try Fallback: OpenAI
        if OPENAI_API_KEY:
            try:
                logger.info("Attempting fallback analysis using OpenAI API...")
                url = "https://api.openai.com/v1/chat/completions"
                headers = {
                    "Authorization": f"Bearer {OPENAI_API_KEY}",
                    "Content-Type": "application/json"
                }
                payload = {
                    "model": "gpt-4o-mini",
                    "messages": [
                        {"role": "system", "content": SYSTEM_PROMPT},
                        {"role": "user", "content": prompt}
                    ],
                    "temperature": 0.2,
                    "response_format": {"type": "json_object"}
                }
                response = await self.client.post(url, headers=headers, json=payload)
                if response.status_code == 200:
                    data = response.json()
                    content = data["choices"][0]["message"]["content"]
                    return json.loads(content)
                else:
                    logger.warning(f"OpenAI fallback failed with status: {response.status_code}")
            except Exception as e:
                logger.warning(f"Failed to communicate with OpenAI: {e}")

        # 3. Try Fallback: Gemini API
        if GEMINI_API_KEY:
            try:
                logger.info("Attempting fallback analysis using Gemini API...")
                # Using Gemini Developer API endpoint
                url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={GEMINI_API_KEY}"
                headers = {"Content-Type": "application/json"}
                payload = {
                    "contents": [{
                        "parts": [{
                            "text": f"{SYSTEM_PROMPT}\n\nInput vulnerability data:\n{prompt}"
                        }]
                    }],
                    "generationConfig": {
                        "responseMimeType": "application/json"
                    }
                }
                response = await self.client.post(url, headers=headers, json=payload)
                if response.status_code == 200:
                    data = response.json()
                    content = data["candidates"][0]["content"]["parts"][0]["text"]
                    return json.loads(content)
                else:
                    logger.warning(f"Gemini fallback failed with status: {response.status_code}")
            except Exception as e:
                logger.warning(f"Failed to communicate with Gemini: {e}")

        # 4. Final Fallback: Rule-Based Explanation (to prevent service failure)
        logger.warning("All LLM providers failed. Falling back to rule-based static explanations.")
        return self._generate_rule_based_fallback(title, description, code_snippet, severity)

    def _generate_rule_based_fallback(self, title: str, description: str, code_snippet: str, severity: str) -> Dict[str, Any]:
        """Provides a safe deterministic explanation fallback when all external models are offline."""
        explanation = f"Vulnerability '{title}' was detected. This issues a potential risk classified as {severity} severity."
        impact = "Exploitation could result in loss of funds, unauthorized state mutation, or access bypass."
        
        # Simple heuristics for remediation templates
        remediation = "// Apply access modifiers or revert on error.\nrequire(msg.sender == owner, 'Unauthorized');"
        if "reentrancy" in title.lower():
            remediation = """// OpenZeppelin ReentrancyGuard implementation
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract SafeContract is ReentrancyGuard {
    mapping(address => uint256) public balances;

    function withdraw() external nonReentrant {
        uint256 amount = balances[msg.sender];
        require(amount > 0, "No balance");
        balances[msg.sender] = 0;
        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Transfer failed");
    }
}"""
            impact = "An attacker can drain the contract's entire balance by recursively calling the withdraw function before their balance state is updated."
            explanation = "This contract triggers an external call to msg.sender before updating the internal ledger. This violates the Checks-Effects-Interactions pattern and permits recursive re-entrancy."

        return {
            "explanation": explanation,
            "impact": impact,
            "remediation": remediation,
            "exploit_scenario": "1. Attacker deploys malicious contract. 2. Attacker invokes deposit. 3. Attacker triggers withdrawal, which calls attacker fallback. 4. Attacker fallback calls withdraw again, loop drains funds."
        }

    async def close(self):
        await self.client.aclose()
