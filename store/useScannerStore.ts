import { create } from "zustand";

export interface Vulnerability {
  id: string;
  detector_id: string;
  severity: "critical" | "high" | "medium" | "low" | "optimization";
  confidence: "high" | "medium" | "low";
  title: string;
  description: string;
  recommendation: string;
  file_path: string;
  line_start: number;
  line_end: number;
  code_snippet: string;
  metadata?: any;
}

export interface ScanJob {
  id: string;
  name: string;
  address?: string;
  chain_id?: number;
  risk_score: number;
  status: "completed" | "scanning" | "queued" | "failed";
  vuln_counts: { critical: number; high: number; medium: number; low: number; optimization: number };
  timestamp: string;
}

export interface BlockEvent {
  id: string;
  chain_id: number;
  block_number: number;
  transaction_hash: string;
  contract_address: string;
  event_type: "contract_deployment" | "proxy_upgrade" | "admin_change";
  details: any;
  severity_flag: "info" | "warning" | "alert";
  timestamp: string;
}

interface ScannerState {
  scans: ScanJob[];
  activeScan: ScanJob | null;
  activeVulnerabilities: Vulnerability[];
  isScanning: boolean;
  scanProgress: number;
  scanLogs: string[];
  blockEvents: BlockEvent[];
  activeSimulationTrace: any[];
  activeSimulationStatus: "idle" | "running" | "success" | "failed";
  
  // Actions
  addScan: (scan: ScanJob) => void;
  triggerScan: (contractName: string, sourceCode: string) => Promise<void>;
  addBlockEvent: (event: BlockEvent) => void;
  runSimulation: (attackType: string, targetAddress: string) => Promise<void>;
  setActiveScanById: (id: string) => void;
}

// Rich mock data for direct UX display
const INITIAL_SCANS: ScanJob[] = [
  {
    id: "scan-1",
    name: "LendingPoolV2",
    address: "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D",
    chain_id: 1,
    risk_score: 8.7,
    status: "completed",
    vuln_counts: { critical: 1, high: 2, medium: 1, low: 3, optimization: 2 },
    timestamp: "2026-05-27 15:45:10"
  },
  {
    id: "scan-2",
    name: "TokenProxyUpgradeable",
    address: "0xb47e3cd837ddf8e4c57f05d70ab865de6e193bbb",
    chain_id: 56,
    risk_score: 4.2,
    status: "completed",
    vuln_counts: { critical: 0, high: 1, medium: 1, low: 2, optimization: 5 },
    timestamp: "2026-05-27 12:12:00"
  },
  {
    id: "scan-3",
    name: "StakingRewards",
    address: "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",
    chain_id: 137,
    risk_score: 1.5,
    status: "completed",
    vuln_counts: { critical: 0, high: 0, medium: 0, low: 1, optimization: 4 },
    timestamp: "2026-05-26 18:22:15"
  }
];

const INITIAL_VULNS: Record<string, Vulnerability[]> = {
  "scan-1": [
    {
      id: "v-1",
      detector_id: "reentrancy",
      severity: "critical",
      confidence: "high",
      title: "Reentrancy Vulnerability in withdraw()",
      description: "External ether transfers occur before user balances are updated in the internal state mapping. An attacker can deploy a re-entrant fallback contract to recursively invoke withdraw() and drain the pool.",
      recommendation: "Apply the checks-effects-interactions pattern. Update balances before initiating external transfers, or inherit OpenZeppelin's ReentrancyGuard.",
      file_path: "LendingPoolV2.sol",
      line_start: 42,
      line_end: 48,
      code_snippet: "balances[msg.sender] -= amount;\n(bool success, ) = msg.sender.call{value: amount}(\"\");\nrequire(success, \"Transfer failed\");"
    },
    {
      id: "v-2",
      detector_id: "oracle-manipulation",
      severity: "high",
      confidence: "medium",
      title: "Risk of Price Oracle Manipulation via Spot Price",
      description: "Direct reference to pair contract reserves (getReserves) allows flash loan attacks to artificially distort pricing valuations inside lending calls.",
      recommendation: "Replace reserve ratios with decentralized Time-Weighted Average Price (TWAP) oracles (e.g. Chainlink Data Feeds).",
      file_path: "LendingPoolV2.sol",
      line_start: 110,
      line_end: 115,
      code_snippet: "uint256 price = uniswapPair.getReserves() / tokenBalance;\nborrowLimit = price * collateralValue;"
    }
  ],
  "scan-2": [
    {
      id: "v-3",
      detector_id: "storage-collision-risk",
      severity: "high",
      confidence: "medium",
      title: "Missing Storage Gap in Upgradeable Base",
      description: "Upgradeable base contract does not reserve a storage gap array. Inherited upgrade variables will collide, corrupting proxy states.",
      recommendation: "Append uint256[50] private __gap; at the end of state variables in base schemas.",
      file_path: "TokenProxyUpgradeable.sol",
      line_start: 12,
      line_end: 12,
      code_snippet: "contract TokenProxyUpgradeable is Initializable {"
    }
  ]
};

const INITIAL_EVENTS: BlockEvent[] = [
  {
    id: "e-1",
    chain_id: 1,
    block_number: 19842100,
    transaction_hash: "0x12a3d4...b56ef",
    contract_address: "0xbc503...12ab4",
    event_type: "contract_deployment",
    details: { deployer: "0x123...456", bytecode_size: 4200 },
    severity_flag: "info",
    timestamp: "2026-05-27 16:59:00"
  },
  {
    id: "e-2",
    chain_id: 1,
    block_number: 19842105,
    transaction_hash: "0x98b42f...c2a11",
    contract_address: "0x7a250...f2488",
    event_type: "proxy_upgrade",
    details: { topic: "EIP-1967 Upgraded", new_implementation: "0xab4...cde" },
    severity_flag: "warning",
    timestamp: "2026-05-27 17:01:10"
  }
];

export const useScannerStore = create<ScannerState>((set, get) => ({
  scans: INITIAL_SCANS,
  activeScan: INITIAL_SCANS[0],
  activeVulnerabilities: INITIAL_VULNS["scan-1"] || [],
  isScanning: false,
  scanProgress: 0,
  scanLogs: [],
  blockEvents: INITIAL_EVENTS,
  activeSimulationTrace: [],
  activeSimulationStatus: "idle",

  addScan: (scan) => set((state) => ({ scans: [scan, ...state.scans] })),

  setActiveScanById: (id) => {
    const scan = get().scans.find((s) => s.id === id) || null;
    const vulns = INITIAL_VULNS[id] || [];
    set({ activeScan: scan, activeVulnerabilities: vulns });
  },

  triggerScan: async (contractName, sourceCode) => {
    set({ isScanning: true, scanProgress: 0, scanLogs: ["Initializing compilation pipelines...", "Detecting compiler pragma..."] });
    
    // Simulate compilation log ticks
    await new Promise((r) => setTimeout(r, 800));
    set((s) => ({ scanProgress: 20, scanLogs: [...s.scanLogs, "Compiler: Solidity ^0.8.20 selected.", "Parsing AST tree configurations..."] }));
    
    await new Promise((r) => setTimeout(r, 1000));
    set((s) => ({ scanProgress: 50, scanLogs: [...s.scanLogs, "AST successfully constructed.", "Spawning Static Analysis checkers...", "Reentrancy detector: ACTIVE", "AccessControl checker: ACTIVE"] }));
    
    await new Promise((r) => setTimeout(r, 1200));
    set((s) => ({ scanProgress: 80, scanLogs: [...s.scanLogs, "Static check complete: 1 Reentrancy found.", "Spawning Symbolic solver...", "Solving path constraint models (Z3)...", "Exploit trace verified."] }));
    
    await new Promise((r) => setTimeout(r, 1000));
    
    const newId = `scan-${Date.now()}`;
    const newScan: ScanJob = {
      id: newId,
      name: contractName,
      address: `0x${Math.random().toString(16).substring(2, 10)}...${Math.random().toString(16).substring(2, 6)}`,
      chain_id: 1,
      risk_score: 9.2,
      status: "completed",
      vuln_counts: { critical: 1, high: 1, medium: 0, low: 1, optimization: 2 },
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19)
    };

    const newVulns: Vulnerability[] = [
      {
        id: `v-new-${Date.now()}`,
        detector_id: "reentrancy",
        severity: "critical",
        confidence: "high",
        title: "Critical Reentrancy Vulnerability",
        description: "External ether send executes prior to balancing ledger updates. Safe conditions are violated.",
        recommendation: "Employ OpenZeppelin ReentrancyGuard.",
        file_path: `${contractName}.sol`,
        line_start: 24,
        line_end: 28,
        code_snippet: "msg.sender.call{value: balance}(\"\");\nbalances[msg.sender] = 0;"
      }
    ];

    INITIAL_VULNS[newId] = newVulns;
    
    set((state) => ({
      scans: [newScan, ...state.scans],
      activeScan: newScan,
      activeVulnerabilities: newVulns,
      isScanning: false,
      scanProgress: 100,
      scanLogs: [...state.scanLogs, "Scan complete. Syncing database records.", "Finished scan job successfully."]
    }));
  },

  addBlockEvent: (event) => set((state) => ({ blockEvents: [event, ...state.blockEvents.slice(0, 19)] })),

  runSimulation: async (attackType, targetAddress) => {
    set({ activeSimulationStatus: "running", activeSimulationTrace: [] });
    
    const steps = [
      { step: 1, action: "Launch isolated Ethereum mainnet fork...", info: "Anvil node connected" },
      { step: 2, action: "Deploy exploit attacker contract...", info: "Exploit address: 0xAttacker" },
      { step: 3, action: `Execute ${attackType} exploit parameters against target...`, info: "Gas target set: 3,000,000" },
      { step: 4, action: "Trace transaction balance modifications...", info: "State change: Attacker balance +50 ETH" },
      { step: 5, action: "Exploit validation: SUCCESS", info: "Probability rating: 98%" }
    ];

    for (const step of steps) {
      await new Promise((r) => setTimeout(r, 900));
      set((s) => ({ activeSimulationTrace: [...s.activeSimulationTrace, step] }));
    }
    
    set({ activeSimulationStatus: "success" });
  }
}));
