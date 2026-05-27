import asyncio
import logging
import uuid
import random
from typing import Dict, Any, List
from shared.queue import event_bus

logger = logging.getLogger("monitoring.tracker")

# Standard EVM EIP-1967 Log Topics
EIP1967_UPGRADED_TOPIC = "0xbc7cd75a20ee27fd9adebab32041f755214dbc2947599e9613f189f852900145"
EIP1967_ADMIN_CHANGED_TOPIC = "0x7e6447402c0711aa4c779752b8544318487e3f2ec2587b12b199d9d4533036c0"

# Target Chains Config
SUPPORTED_CHAINS = {
    1: "Ethereum Mainnet",
    56: "BNB Smart Chain",
    137: "Polygon PoS",
    42161: "Arbitrum One"
}

class BlockchainMonitor:
    def __init__(self):
        self.running = False
        self.tasks = []

    async def start(self):
        """Starts real-time monitoring loops across all configured blockchains."""
        self.running = True
        logger.info("Initializing Blockchain Monitoring Service...")
        
        # Spawn listening task loops for each chain
        for chain_id, chain_name in SUPPORTED_CHAINS.items():
            task = asyncio.create_task(self._monitor_chain_loop(chain_id, chain_name))
            self.tasks.append(task)
            logger.info(f"Monitoring thread spawned for chain: {chain_name} (ID: {chain_id})")

    async def stop(self):
        self.running = False
        for task in self.tasks:
            task.cancel()
        logger.info("Blockchain Monitoring Service stopped.")

    async def _monitor_chain_loop(self, chain_id: int, chain_name: str):
        """Asynchronous execution block polling loop simulating WebSocket block subscription."""
        current_block = random.randint(18000000, 20000000)
        
        while self.running:
            try:
                # Simulate typical block times (Ethereum ~12s, Arbitrum ~1s)
                # For demo speed, we check/tick block times dynamically every 3-5 seconds
                await asyncio.sleep(random.uniform(3.0, 5.0))
                current_block += 1
                
                # Check for deployments and occurrences in the block
                await self._process_simulated_block(chain_id, current_block)
                
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Error in monitor loop for {chain_name}: {e}")
                await asyncio.sleep(10.0) # Fault tolerance cool down

    async def _process_simulated_block(self, chain_id: int, block_number: int):
        """Processes block contents, isolating contract deployments and proxy admin modifications."""
        # Randomly generate transactions in this block (0-3 transactions)
        tx_count = random.randint(0, 3)
        for _ in range(tx_count):
            tx_hash = f"0x{uuid.uuid4().hex}{uuid.uuid4().hex}"[:66]
            
            # Probability distributions: 40% contract deployment, 20% proxy upgrade, 40% other
            tx_type = random.choices(["deploy", "upgrade", "other"], weights=[0.4, 0.2, 0.4])[0]
            contract_address = f"0x{uuid.uuid4().hex}"[:42]

            if tx_type == "deploy":
                logger.info(f"[{SUPPORTED_CHAINS[chain_id]}] New Contract Creation: {contract_address} at block {block_number}")
                
                event_payload = {
                    "chain_id": chain_id,
                    "block_number": block_number,
                    "transaction_hash": tx_hash,
                    "contract_address": contract_address,
                    "event_type": "contract_deployment",
                    "details": {
                        "deployer": f"0x{uuid.uuid4().hex}"[:42],
                        "bytecode_size": random.randint(1500, 8000)
                    },
                    "severity_flag": "info"
                }
                
                # Publish deployment event to Kafka topic 'blockchain-events'
                await event_bus.publish(
                    topic="blockchain-events",
                    key=contract_address,
                    message=event_payload
                )

            elif tx_type == "upgrade":
                logger.info(f"[{SUPPORTED_CHAINS[chain_id]}] EIP-1967 Proxy Upgrade event on contract {contract_address}")
                
                event_payload = {
                    "chain_id": chain_id,
                    "block_number": block_number,
                    "transaction_hash": tx_hash,
                    "contract_address": contract_address,
                    "event_type": "proxy_upgrade",
                    "details": {
                        "topic": EIP1967_UPGRADED_TOPIC,
                        "new_implementation": f"0x{uuid.uuid4().hex}"[:42],
                        "proxy_admin": f"0x{uuid.uuid4().hex}"[:42]
                    },
                    "severity_flag": "warning"
                }
                
                await event_bus.publish(
                    topic="blockchain-events",
                    key=contract_address,
                    message=event_payload
                )
