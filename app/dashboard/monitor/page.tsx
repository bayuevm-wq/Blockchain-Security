"use client";

import React, { useState } from "react";
import { useScannerStore } from "@/store/useScannerStore";
import { Activity, ShieldAlert, Cpu, Layers, ExternalLink, Filter } from "lucide-react";

export default function BlockchainMonitor() {
  const { blockEvents } = useScannerStore();
  const [selectedChainFilter, setSelectedChainFilter] = useState<number | "all">("all");

  const filteredEvents = blockEvents.filter((evt) => {
    if (selectedChainFilter === "all") return true;
    return evt.chain_id === selectedChainFilter;
  });

  const getChainName = (chainId: number) => {
    if (chainId === 1) return "Ethereum";
    if (chainId === 56) return "BNB Chain";
    if (chainId === 137) return "Polygon";
    return "Arbitrum";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Live Blockchain Monitoring</h2>
          <p className="text-xs text-text-secondary mt-1">
            Real-time tracking of new contract deployments, EIP-1967 proxy updates, and transaction alerts.
          </p>
        </div>

        {/* Chain Filters */}
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-text-muted" />
          <div className="flex gap-1 bg-card border border-border p-1 rounded-lg">
            {["all", "1", "56", "137"].map((c) => (
              <button
                key={c}
                onClick={() => setSelectedChainFilter(c === "all" ? "all" : parseInt(c))}
                className={`text-[9px] font-mono px-3 py-1 rounded transition-colors uppercase ${
                  selectedChainFilter === (c === "all" ? "all" : parseInt(c))
                    ? "bg-brand-primary text-white"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {c === "all" ? "All Chains" : c === "1" ? "Ethereum" : c === "56" ? "BSC" : "Polygon"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Monitoring Stream Container */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="border-b border-border bg-background/50 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-brand-secondary animate-pulse" />
            <span className="font-semibold text-xs text-white">Live Event Stream</span>
          </div>
          <span className="text-[10px] text-text-muted font-mono uppercase">
            Streaming active connections...
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-border text-text-muted bg-background/20">
                <th className="p-4 font-mono uppercase tracking-wider">Chain</th>
                <th className="p-4 font-mono uppercase tracking-wider">Block</th>
                <th className="p-4 font-mono uppercase tracking-wider">Event Type</th>
                <th className="p-4 font-mono uppercase tracking-wider">Contract Address</th>
                <th className="p-4 font-mono uppercase tracking-wider">Details</th>
                <th className="p-4 font-mono uppercase tracking-wider">Severity</th>
                <th className="p-4 font-mono uppercase tracking-wider">Time</th>
                <th className="p-4 font-mono uppercase tracking-wider text-right">Explorer</th>
              </tr>
            </thead>
            <tbody>
              {filteredEvents.length > 0 ? (
                filteredEvents.map((evt) => (
                  <tr key={evt.id} className="border-b border-border/40 hover:bg-border/10 transition-colors">
                    <td className="p-4 font-medium text-white">{getChainName(evt.chain_id)}</td>
                    <td className="p-4 font-mono text-text-secondary">{evt.block_number}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        {evt.event_type === "contract_deployment" ? (
                          <Layers className="w-3.5 h-3.5 text-brand-secondary" />
                        ) : (
                          <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                        )}
                        <span className="font-semibold uppercase text-text-primary text-[10px] tracking-wide">
                          {evt.event_type.replace("_", " ")}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 font-mono text-brand-secondary">{evt.contract_address}</td>
                    <td className="p-4 text-text-secondary">
                      {evt.event_type === "contract_deployment" ? (
                        <span className="text-[10px] font-mono text-text-muted">
                          Deployer: {evt.details.deployer} (Size: {evt.details.bytecode_size}b)
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-text-muted">
                          New Impl: {evt.details.new_implementation}
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <span className={`text-[8px] font-mono px-2 py-0.5 rounded uppercase ${
                        evt.severity_flag === "warning"
                          ? "bg-amber-500/10 text-amber-500"
                          : "bg-blue-500/10 text-brand-secondary"
                      }`}>
                        {evt.severity_flag}
                      </span>
                    </td>
                    <td className="p-4 text-text-muted font-mono">{evt.timestamp.split(" ")[1]}</td>
                    <td className="p-4 text-right">
                      <a 
                        href={`https://etherscan.io/address/${evt.contract_address}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-text-muted hover:text-text-secondary inline-flex items-center gap-0.5"
                      >
                        Scan <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-xs text-text-muted">
                    No block events found for the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
