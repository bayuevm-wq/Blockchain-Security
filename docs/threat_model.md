# Security Threat Model & Scalability Strategy

This document details the security threat model, architectural isolation design, and scalability framework for the **Smart Contract Security Scanner**.

---

## 1. Security Threat Model

As a security scanning platform, the system ingests untrusted code (Solidity files) and raw EVM bytecode. This introduces distinct threat vectors:

### Threat 1: Malicious Compiler Inputs (Arbitrary File Read & RCE)
- **Vector**: Solidity compilers (`solc`) can include local file system imports (e.g. `import "/etc/passwd"` or path traversal `/app/secrets`).
- **Impact**: Attacker reads environment secrets or local database connection strings.
- **Mitigation**:
  1. **Sandbox Compilation**: Execute `solc` only inside ephemeral Docker containers without network access and utilizing read-only file systems.
  2. **Compiler Flags**: Enforce strict path configurations (e.g., passing `--allow-paths` restrictively to temporary workdirs) and disable arbitrary system imports.

### Threat 2: Attack Simulation Sandbox Escape
- **Vector**: Executing attack simulations via Anvil/Hardhat forks calls EVM code. Although virtualized, vulnerabilities in node clients or JS runtime engines could permit guest-to-host escapes.
- **Impact**: Takeover of worker node operating system.
- **Mitigation**:
  1. **gVisor / Firecracker Isolation**: Deploy worker pods on container runtimes like gVisor or AWS Firecracker microVMs that enforce a virtualized kernel boundary.
  2. **Network Partitioning**: Ensure simulation nodes have zero egress network access to internal VPC resources.

### Threat 3: Denial of Service via Resource Exhaustion (DoS)
- **Vector**: Submitting extremely complex contracts containing massive dependency chains or infinite path complexity (path explosion in symbolic execution).
- **Impact**: Memory exhaustion, blocking queue consumers, and CPU starvation.
- **Mitigation**:
  1. **Strict Resource Quotas**: Enforce strict CPU/Memory limit allocations on Kubernetes pods.
  2. **Timeout Enforcement**: Enforce hard execution timeouts: Static analysis <= 2 mins, Symbolic analysis <= 5 mins.
  3. **Concurrency Limits**: Limit concurrent active scans per API key.

---

## 2. Scalability & Performance Strategy

To process thousands of contracts in parallel and handle high blockchain event throughput, the system employs the following scaling architecture:

```
[Kafka Topic: scan-requests] 
  ├── Partition 0 ──► Worker Replica 1 (Consumes Partition 0)
  ├── Partition 1 ──► Worker Replica 2 (Consumes Partition 1)
  └── Partition 2 ──► Worker Replica 3 (Consumes Partition 2)
```

### Event Streaming & Worker Partitioning
1. **Kafka Partitioning**: The `scan-requests` and `blockchain-events` topics are partitioned. Scans are keyed by `contract_address` or `project_id`. This guarantees:
   - Load balancing across multiple worker instances.
   - Sequential processing order for the same contract address (avoiding write race conditions).
2. **Horizontal Pod Autoscaling**: Kubernetes workers scale dynamically based on Kafka consumer lag metrics.

### Caching Strategy (Redis)
To optimize scanning pipelines and avoid duplicate computation, the system caches scan steps using Redis:
- **Bytecode Caching**: Prior to executing symbolic execution or bytecode decompilation, the worker hashes the bytecode (`keccak256`). If the hash exists in Redis, the scan immediately returns the cached findings.
- **AST Compiler Caching**: Compiled AST results of standard contract libraries (e.g. OpenZeppelin) are cached to avoid recompilation overhead.

### Real-Time WebSocket Scale (Redis Pub/Sub)
FastAPI servers broadcast live blockchain events and completed scans. Since clients are distributed across multiple core-api pods behind the load balancer, we use **Redis Pub/Sub** to synchronize broadcasts:
- When a pod receives an event from Kafka, it publishes it to a Redis pub/sub channel.
- All active core-api pods subscribe to the Redis channel and broadcast the message to their local WebSocket clients.
