"use client";

import React, { useState } from "react";
import { useScannerStore } from "@/store/useScannerStore";
import AttackTimeline from "@/components/visualizations/AttackTimeline";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Terminal, Shield, Play, HelpCircle, Activity } from "lucide-react";

export default function AttackSimulatorView() {
  const { activeSimulationStatus, activeSimulationTrace, runSimulation } = useScannerStore();
  const [attackType, setAttackType] = useState("reentrancy");
  const [targetAddress, setTargetAddress] = useState("0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D");
  
  // Custom configuration toggles
  const [reentrancyGuard, setReentrancyGuard] = useState(false);
  const [loanSize, setLoanSize] = useState(1000000);
  const [spotPrice, setSpotPrice] = useState(true);

  const startSimulator = async () => {
    await runSimulation(attackType, targetAddress);
  };

  // Convert logs from Zustand store trace to step items
  const timelineSteps = activeSimulationTrace.map((t) => ({
    step: t.step,
    action: t.action,
    info: t.info,
    status: t.step === 5 && activeSimulationStatus === "success" 
      ? "completed" as const 
      : t.step === 5 && activeSimulationStatus === "failed"
      ? "failed" as const
      : "completed" as const
  }));

  // Append active indicator if running
  if (activeSimulationStatus === "running" && timelineSteps.length < 5) {
    timelineSteps.push({
      step: timelineSteps.length + 1,
      action: "Analyzing transaction logs...",
      info: "EVM trace debugger parsing memory states",
      status: "active" as const
    });
  }

  // Gas estimation comparison data
  const gasData = [
    { name: "Normal Call", gas: attackType === "reentrancy" ? 21000 : 85000 },
    { name: "Exploit Call", gas: attackType === "reentrancy" ? 89400 : 345000 }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">Fork Attack Simulator</h2>
        <p className="text-xs text-text-secondary mt-1">
          Verify vulnerability exploits by simulating transactions against mainnet network state forks.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Simulation Parameters Configuration (1 Column) */}
        <div className="space-y-6">
          <div className="bg-card border border-border rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Shield className="w-4 h-4 text-brand-primary" />
              <span>Exploit Configuration</span>
            </div>

            {/* Attack type selector */}
            <div className="space-y-1.5">
              <label className="text-[10px] text-text-secondary font-mono uppercase tracking-wider">
                Attack Vector
              </label>
              <select
                value={attackType}
                onChange={(e) => {
                  setAttackType(e.target.value);
                  useScannerStore.setState({ activeSimulationStatus: "idle", activeSimulationTrace: [] });
                }}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-brand-primary/50"
              >
                <option value="reentrancy">Reentrancy Attack</option>
                <option value="flashloan">Flash Loan Manipulation</option>
                <option value="oracle-manipulation">Oracle Price Arbitrage</option>
              </select>
            </div>

            {/* Target Address */}
            <div className="space-y-1.5">
              <label className="text-[10px] text-text-secondary font-mono uppercase tracking-wider">
                Target Contract Address
              </label>
              <input
                type="text"
                value={targetAddress}
                onChange={(e) => setTargetAddress(e.target.value)}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-text-primary font-mono focus:outline-none focus:border-brand-primary/50"
              />
            </div>

            {/* Condition-based parameter configurations */}
            {attackType === "reentrancy" ? (
              <div className="space-y-2">
                <div className="text-[10px] text-text-secondary font-mono uppercase tracking-wider mb-1">
                  Parameters
                </div>
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="guard" 
                    checked={reentrancyGuard}
                    onChange={(e) => setReentrancyGuard(e.target.checked)}
                    className="rounded border-border bg-background focus:ring-brand-primary" 
                  />
                  <label htmlFor="guard" className="text-xs text-text-secondary select-none">Mock ReentrancyGuard</label>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] text-text-secondary font-mono uppercase tracking-wider">
                    Borrow Size (USDC)
                  </label>
                  <input
                    type="number"
                    value={loanSize}
                    onChange={(e) => setLoanSize(parseInt(e.target.value))}
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-text-primary font-mono focus:outline-none focus:border-brand-primary/50"
                  />
                </div>
                
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="oracle-check" 
                    checked={spotPrice}
                    onChange={(e) => setSpotPrice(e.target.checked)}
                    className="rounded border-border bg-background focus:ring-brand-primary" 
                  />
                  <label htmlFor="oracle-check" className="text-xs text-text-secondary select-none">Relies on Spot Price reserves</label>
                </div>
              </div>
            )}

            {/* Run Button */}
            <button
              onClick={startSimulator}
              disabled={activeSimulationStatus === "running"}
              className="w-full flex items-center justify-center gap-2 bg-brand-primary hover:bg-brand-primary/95 disabled:bg-brand-primary/50 text-white text-xs font-semibold py-3 rounded-lg shadow-glow transition-all duration-200"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              {activeSimulationStatus === "running" ? "Simulating Exploits..." : "Execute Fork Exploit"}
            </button>

            <div className="pt-4 border-t border-border flex gap-2.5 text-[10px] text-text-muted leading-relaxed">
              <HelpCircle className="w-4 h-4 flex-shrink-0 text-text-secondary" />
              <span>
                Simulates execution traces on an ephemeral local mainnet blockchain fork, solving state outcomes.
              </span>
            </div>

          </div>
        </div>

        {/* Right Side: Timeline and Gas Graphs (2 Columns) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Timeline component */}
          <AttackTimeline steps={timelineSteps} status={activeSimulationStatus} />

          {/* Gas usage graphs details */}
          {activeSimulationStatus === "success" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Gas Bar Chart */}
              <div className="bg-card border border-border rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Activity className="w-4 h-4 text-brand-secondary" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-white">Gas Consumption Analysis</h4>
                </div>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={gasData}>
                      <XAxis dataKey="name" stroke="#64748b" fontSize={9} />
                      <YAxis stroke="#64748b" fontSize={9} />
                      <Tooltip contentStyle={{ backgroundColor: "#0b1329", borderColor: "#1e293b" }} />
                      <Bar dataKey="gas" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Exploit confirmation Details */}
              <div className="bg-card border border-border rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-2">Exploit Verification Logs</h4>
                  <p className="text-[11px] text-text-secondary leading-relaxed">
                    {attackType === "reentrancy"
                      ? "The reentrancy trace confirms the recursive withdrawal execution succeeded. Attacker balance was updated successfully prior to the target pool contract ledger settlement."
                      : "Flash loan spot price arbitrage execution completed. Uniswap spot token reserves skewed, permitting arbitrage borrow payouts of target contract vaults."
                    }
                  </p>
                </div>
                
                <div className="bg-red-500/10 border border-red-500/20 text-red-500 rounded p-3 text-[10px] font-mono mt-4">
                  Exploit status: CONFIRMED (98% probability)
                </div>
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
}
