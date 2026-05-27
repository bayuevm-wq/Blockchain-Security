import asyncio
import logging
from datetime import datetime
from uuid import UUID
from shared.queue import event_bus
from shared.database import AsyncSessionLocal
from shared.models import Contract, Scan, Vulnerability
from services.scanner.parser import SolidityParser
from services.scanner.static import StaticAnalysisEngine
from services.scanner.symbolic import SymbolicExecutionEngine
from services.scanner.risk import RiskScoringEngine
from services.ai_explanation.main import AIExplanationService
from services.simulation.simulator import AttackSimulator

# Logger setup
logger = logging.getLogger("scanner.worker")
logging.basicConfig(level=logging.INFO)

class ScanWorkerOrchestrator:
    def __init__(self):
        self.ai_service = AIExplanationService()
        self.simulator = AttackSimulator()

    async def start(self):
        """Subscribes to scanner events and starts the main processing lifecycle."""
        logger.info("Initializing Scanner Worker Orchestrator...")
        
        # Subscribe to manual scanning request tasks
        await event_bus.subscribe(
            topic="scan-requests",
            group_id="scanner-worker-group",
            handler=self.handle_scan_request
        )
        
        # Subscribe to real-time blockchain monitoring events
        await event_bus.subscribe(
            topic="blockchain-events",
            group_id="scanner-monitor-group",
            handler=self.handle_blockchain_event
        )
        
        logger.info("Scanner Worker is listening for incoming event queues...")

    async def handle_scan_request(self, message: dict):
        """Processes manual source code scans requested via API."""
        scan_id_str = message.get("scan_id")
        contract_id_str = message.get("contract_id")
        
        if not scan_id_str or not contract_id_str:
            logger.error("Scan request message missing scan_id or contract_id.")
            return

        scan_id = UUID(scan_id_str)
        contract_id = UUID(contract_id_str)
        
        logger.info(f"Worker picked up scan task: {scan_id} for contract: {contract_id}")
        await self._execute_scan_pipeline(scan_id, contract_id)

    async def handle_blockchain_event(self, message: dict):
        """Reacts to real-time events, deploying dynamic scanning pipelines on newly found deployments."""
        event_type = message.get("event_type")
        contract_address = message.get("contract_address")
        chain_id = message.get("chain_id")
        
        if event_type == "contract_deployment":
            logger.info(f"Auto-Triggering scanner pipeline for new deployment {contract_address} on chain {chain_id}")
            
            # 1. Store contract in DB under auto-tracked project
            async with AsyncSessionLocal() as session:
                new_contract = Contract(
                    name=f"AutoDeployed_{contract_address[:8]}",
                    address=contract_address,
                    chain_id=chain_id,
                    is_verified=False
                )
                session.add(new_contract)
                await session.commit()
                await session.refresh(new_contract)
                
                # Create a new scan job record
                new_scan = Scan(
                    contract_id=new_contract.id,
                    status="scanning",
                    scanner_version="1.0.0"
                )
                session.add(new_scan)
                await session.commit()
                await session.refresh(new_scan)
                
                # Execute full scan pipeline
                # In real productions, bytecode would be pulled via JSON-RPC. Here we simulate scanning.
                asyncio.create_task(self._execute_scan_pipeline(new_scan.id, new_contract.id))

    async def _execute_scan_pipeline(self, scan_id: UUID, contract_id: UUID):
        """Coordinates the analysis sequence: compilation -> static -> symbolic -> scoring -> AI explanation."""
        async with AsyncSessionLocal() as session:
            # Update scan status to active
            scan = await session.get(Scan, scan_id)
            if not scan:
                logger.error(f"Scan ID {scan_id} not found in database.")
                return
            
            scan.status = "scanning"
            await session.commit()

            contract = await session.get(Contract, contract_id)
            if not contract:
                logger.error(f"Contract ID {contract_id} not found in database.")
                scan.status = "failed"
                await session.commit()
                return

            vulnerabilities_to_store = []
            
            try:
                # 1. PARSE / COMPILE
                source_code = contract.source_code or ""
                metadata = {"is_proxy": False, "has_owner": False, "function_count": 0}
                
                if source_code:
                    parser = SolidityParser(source_code)
                    ast_data = parser.parse()
                    
                    # Inspect AST details
                    metadata["function_count"] = sum([len(c.get("functions", [])) for c in ast_data["contracts"].values()])
                    metadata["has_owner"] = any(["owner" in c.get("state_variables", []) or "onlyOwner" in c.get("modifiers", []) for c in ast_data["contracts"].values()])
                    
                    # 2. STATIC ANALYSIS
                    static_engine = StaticAnalysisEngine(source_code)
                    static_findings = static_engine.run_scanners()
                    vulnerabilities_to_store.extend(static_findings)

                # 3. SYMBOLIC EXECUTION (if bytecode exists)
                if contract.bytecode:
                    symbolic_engine = SymbolicExecutionEngine(contract.bytecode)
                    symbolic_findings = symbolic_engine.explore_paths()
                    vulnerabilities_to_store.extend(symbolic_findings)

                # 4. RUN EXPLIOT SIMULATIONS & CONFIRM
                # If static/symbolic finds critical reentrancy or oracle flaws, verify it in the sandbox fork simulator
                is_proxy_detected = False
                for vuln in vulnerabilities_to_store:
                    det = vuln.get("detector_id", "")
                    if det == "reentrancy":
                        # Craft reentrancy simulation payload
                        payload = {"uses_reentrancy_guard": False, "exploit_amount": 10 * 10**18}
                        sim_res = await self.simulator.run_simulation(contract.address or "0xTarget", "reentrancy", payload)
                        
                        # Add simulation proof to vulnerability metadata
                        vuln["confidence"] = "high" if sim_res["success"] else "low"
                        vuln["metadata"] = {"simulation_proof": sim_res}

                    if det == "oracle-manipulation":
                        payload = {"rely_on_spot": True, "market_slippage": 0.08}
                        sim_res = await self.simulator.run_simulation(contract.address or "0xTarget", "oracle-manipulation", payload)
                        vuln["metadata"] = {"simulation_proof": sim_res}

                # 5. RUN RISK SCORING ENGINE
                scoring_engine = RiskScoringEngine(vulnerabilities_to_store, metadata)
                score_report = scoring_engine.calculate_score()
                
                scan.risk_score = score_report["risk_score"]

                # 6. ENRICH FINDINGS WITH AI SECURITY EXPLANATIONS
                for vuln in vulnerabilities_to_store:
                    snippet = vuln.get("code_snippet") or ""
                    # Call LLM pipeline asynchronously
                    ai_details = await self.ai_service.explain_vulnerability(
                        title=vuln.get("title", ""),
                        description=vuln.get("description", ""),
                        code_snippet=snippet,
                        severity=vuln.get("severity", "medium")
                    )
                    # Merge LLM suggestions back into report schemas
                    vuln["description"] = f"{vuln['description']} \n\n**AI Auditor Explanation:** {ai_details.get('explanation')}\n\n**Exploit Scenario:** {ai_details.get('exploit_scenario')}"
                    vuln["recommendation"] = f"**Remediation Suggestion:** {ai_details.get('remediation')}\n\n**AI Recommendation:** {ai_details.get('remediation')}"

                # 7. COMMIT RESULTS TO DATABASE
                for vuln_data in vulnerabilities_to_store:
                    v_model = Vulnerability(
                        scan_id=scan.id,
                        detector_id=vuln_data["detector_id"],
                        severity=vuln_data["severity"],
                        confidence=vuln_data["confidence"],
                        title=vuln_data["title"],
                        description=vuln_data["description"],
                        recommendation=vuln_data.get("recommendation"),
                        file_path=vuln_data.get("file_path"),
                        line_start=vuln_data.get("line_start"),
                        line_end=vuln_data.get("line_end"),
                        code_snippet=vuln_data.get("code_snippet"),
                        metadata=vuln_data.get("metadata")
                    )
                    session.add(v_model)

                scan.status = "completed"
                scan.completed_at = datetime.utcnow()
                await session.commit()
                logger.info(f"Scan {scan_id} completed successfully. Risk score: {scan.risk_score}")

                # Emit completion event notification
                await event_bus.publish(
                    topic="scan-results",
                    key=str(scan.id),
                    message={
                        "scan_id": str(scan.id),
                        "status": "completed",
                        "risk_score": scan.risk_score,
                        "vulnerability_count": len(vulnerabilities_to_store)
                    }
                )

            except Exception as e:
                logger.error(f"Critical error executing scanner pipeline: {e}")
                scan.status = "failed"
                await session.commit()
                
                await event_bus.publish(
                    topic="scan-results",
                    key=str(scan.id),
                    message={
                        "scan_id": str(scan.id),
                        "status": "failed",
                        "error": str(e)
                    }
                )
                
    async def close(self):
        await self.ai_service.close()
