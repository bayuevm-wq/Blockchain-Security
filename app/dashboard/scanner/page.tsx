"use client";

import React, { useState } from "react";
import { useScannerStore } from "@/store/useScannerStore";
import Editor from "@monaco-editor/react";
import { Play, FileCode, CheckCircle, Terminal, HelpCircle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

const DEFAULT_SOLIDITY = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract TokenPool {
    mapping(address => uint256) public balances;

    function deposit() external payable {
        balances[msg.sender] += msg.value;
    }

    // VULNERABLE: Reentrancy vector
    function withdraw(uint256 amount) external {
        require(balances[msg.sender] >= amount, "Low balance");
        
        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Failed");
        
        balances[msg.sender] -= amount;
      }
}`;

export default function ContractScanner() {
  const router = useRouter();
  const [contractName, setContractName] = useState("TokenPool");
  const [code, setCode] = useState(DEFAULT_SOLIDITY);
  const [compiler, setCompiler] = useState("0.8.20");
  
  // Zustand Store binding
  const { isScanning, scanProgress, scanLogs, triggerScan } = useScannerStore();

  const handleStartScan = async () => {
    await triggerScan(contractName, code);
    // Redirect to vulnerabilities dashboard after compilation completes
    router.push("/dashboard/vulnerabilities");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">Smart Contract Scanner</h2>
        <p className="text-xs text-text-secondary mt-1">
          Perform multi-layered audits by compiling source code directly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Editor and Logs (3 Columns) */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Editor Header */}
          <div className="bg-card border border-border rounded-xl overflow-hidden flex flex-col">
            <div className="border-b border-border bg-background/50 px-5 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCode className="w-4 h-4 text-brand-primary" />
                <input
                  type="text"
                  value={contractName}
                  onChange={(e) => setContractName(e.target.value)}
                  className="bg-transparent font-semibold text-xs text-white border-b border-transparent focus:border-brand-primary focus:outline-none py-0.5"
                  placeholder="ContractName"
                />
                <span className="text-[10px] text-text-muted">.sol</span>
              </div>
            </div>

            {/* Monaco Editor Canvas */}
            <div className="h-96 border-b border-border">
              <Editor
                height="100%"
                defaultLanguage="solidity"
                theme="vs-dark"
                value={code}
                onChange={(val) => setCode(val || "")}
                options={{
                  minimap: { enabled: false },
                  fontSize: 12,
                  fontFamily: "JetBrains Mono",
                  lineHeight: 20,
                  automaticLayout: true
                }}
                loading={
                  <div className="h-full flex items-center justify-center text-text-muted text-xs bg-card">
                    <Loader2 className="w-5 h-5 animate-spin mr-2" /> Initializing Monaco Editor...
                  </div>
                }
              />
            </div>
          </div>

          {/* Dynamic Compiler Logs Stream Console */}
          {isScanning && (
            <div className="bg-card border border-border rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Terminal className="w-4 h-4 text-brand-primary" />
                <span>Compiler Logs Console</span>
              </div>
              <div className="bg-background border border-border/60 rounded-lg p-4 h-40 overflow-y-auto font-mono text-[10px] text-text-secondary space-y-2">
                {scanLogs.map((log, idx) => (
                  <div key={idx} className="flex gap-2">
                    <span className="text-text-muted select-none">[{idx + 1}]</span>
                    <span>{log}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Configuration Panel (1 Column) */}
        <div className="space-y-6">
          <div className="bg-card border border-border rounded-xl p-6 space-y-5">
            <h3 className="text-sm font-semibold text-white">Configuration</h3>

            {/* Compiler select */}
            <div className="space-y-1.5">
              <label className="text-[10px] text-text-secondary font-mono uppercase tracking-wider">
                Solidity Version
              </label>
              <select
                value={compiler}
                onChange={(e) => setCompiler(e.target.value)}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-text-primary focus:outline-none focus:border-brand-primary/50"
              >
                <option value="0.8.20">0.8.20 (Default)</option>
                <option value="0.8.19">0.8.19</option>
                <option value="0.8.0">0.8.0</option>
                <option value="0.7.6">0.7.6</option>
              </select>
            </div>

            {/* Optimization options */}
            <div className="space-y-2">
              <div className="text-[10px] text-text-secondary font-mono uppercase tracking-wider mb-1">
                Optimizations
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="runs" defaultChecked className="rounded border-border bg-background focus:ring-brand-primary" />
                <label htmlFor="runs" className="text-xs text-text-secondary select-none">Runs: 200</label>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="via-ir" className="rounded border-border bg-background focus:ring-brand-primary" />
                <label htmlFor="via-ir" className="text-xs text-text-secondary select-none">via-IR Compilation</label>
              </div>
            </div>

            {/* Scanning Trigger Button */}
            {isScanning ? (
              <div className="space-y-2 pt-2">
                <div className="w-full bg-border rounded-full h-1.5 overflow-hidden">
                  <div 
                    className="bg-brand-primary h-full transition-all duration-300"
                    style={{ width: `${scanProgress}%` }}
                  ></div>
                </div>
                <div className="text-center text-[10px] text-text-muted font-mono uppercase">
                  Scanning... {scanProgress}%
                </div>
              </div>
            ) : (
              <button
                onClick={handleStartScan}
                className="w-full flex items-center justify-center gap-2 bg-brand-primary hover:bg-brand-primary/95 text-white text-xs font-semibold py-3 rounded-lg shadow-glow transition-all duration-200"
              >
                <Play className="w-3.5 h-3.5 fill-white" /> Initiate Security Audit
              </button>
            )}

            {/* Help guidelines */}
            <div className="pt-4 border-t border-border flex gap-2.5 text-[10px] text-text-muted leading-relaxed">
              <HelpCircle className="w-4 h-4 flex-shrink-0 text-text-secondary" />
              <span>
                Scanner executes AST compilation followed by Symbolic Exploration loops. Average time: ~3s.
              </span>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
