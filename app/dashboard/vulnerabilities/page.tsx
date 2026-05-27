"use client";

import React, { useState, useEffect } from "react";
import { useScannerStore } from "@/store/useScannerStore";
import CallGraph from "@/components/visualizations/CallGraph";
import RiskRadar from "@/components/visualizations/RiskRadar";
import { ShieldAlert, AlertTriangle, Info, BookOpen, User, CheckSquare } from "lucide-react";

export default function VulnerabilityExplorer() {
  const { scans, activeScan, activeVulnerabilities, setActiveScanById } = useScannerStore();
  const [selectedSeverityFilter, setSelectedSeverityFilter] = useState<string>("all");
  const [selectedVulnId, setSelectedVulnId] = useState<string | null>(null);

  // Sync default selected vulnerability when active vulnerabilities change
  useEffect(() => {
    if (activeVulnerabilities.length > 0) {
      setSelectedVulnId(activeVulnerabilities[0].id);
    } else {
      setSelectedVulnId(null);
    }
  }, [activeVulnerabilities]);

  const handleScanChange = (id: string) => {
    setActiveScanById(id);
  };

  const filteredVulns = activeVulnerabilities.filter((v) => {
    if (selectedSeverityFilter === "all") return true;
    return v.severity === selectedSeverityFilter;
  });

  const activeVuln = activeVulnerabilities.find((v) => v.id === selectedVulnId) || null;

  return (
    <div className="space-y-6">
      {/* Header bar with scanner target dropdown selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Vulnerability Explorer</h2>
          <p className="text-xs text-text-secondary mt-1">
            Deep dive into compilation AST vulnerabilities and solver traces.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-[10px] text-text-muted font-mono uppercase tracking-wider">
            Target Scan
          </label>
          <select
            value={activeScan?.id || ""}
            onChange={(e) => handleScanChange(e.target.value)}
            className="bg-card border border-border rounded-lg text-xs px-3 py-2 text-text-primary focus:outline-none focus:border-brand-primary/50"
          >
            {scans.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.timestamp.split(" ")[0]})</option>
            ))}
          </select>
        </div>
      </div>

      {activeScan ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left panel: list of issues and filters (1 Column) */}
          <div className="space-y-4">
            
            {/* Filter buttons */}
            <div className="flex items-center gap-1.5 bg-card border border-border p-1.5 rounded-lg">
              {["all", "critical", "high", "medium"].map((s) => (
                <button
                  key={s}
                  onClick={() => setSelectedSeverityFilter(s)}
                  className={`flex-1 text-[10px] font-mono py-1 rounded-md uppercase tracking-wider transition-colors ${
                    selectedSeverityFilter === s
                      ? "bg-brand-primary text-white font-bold"
                      : "text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            {/* List */}
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {filteredVulns.length > 0 ? (
                filteredVulns.map((vuln) => {
                  const isSelected = selectedVulnId === vuln.id;
                  let badgeColor = "bg-vuln-low/10 text-vuln-low";
                  if (vuln.severity === "critical") badgeColor = "bg-vuln-critical/10 text-vuln-critical";
                  else if (vuln.severity === "high") badgeColor = "bg-vuln-high/10 text-vuln-high";
                  else if (vuln.severity === "medium") badgeColor = "bg-vuln-medium/10 text-vuln-medium";

                  return (
                    <div
                      key={vuln.id}
                      onClick={() => setSelectedVulnId(vuln.id)}
                      className={`p-4 border rounded-xl cursor-pointer transition-all duration-200 ${
                        isSelected
                          ? "border-brand-primary bg-brand-primary/5 shadow-glow"
                          : "border-border bg-card/60 hover:bg-border/20"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-[9px] font-mono px-2 py-0.5 rounded uppercase ${badgeColor}`}>
                          {vuln.severity}
                        </span>
                        <span className="text-[10px] text-text-muted font-mono">Lines {vuln.line_start}-{vuln.line_end}</span>
                      </div>
                      <h4 className="text-xs font-semibold text-white leading-snug">{vuln.title}</h4>
                      <p className="text-[11px] text-text-secondary line-clamp-2 mt-1.5 leading-relaxed">
                        {vuln.description}
                      </p>
                    </div>
                  );
                })
              ) : (
                <div className="border border-border bg-card/25 rounded-xl p-8 text-center text-xs text-text-muted">
                  No vulnerabilities match the filter.
                </div>
              )}
            </div>

            {/* Risk radar visualization widget */}
            <RiskRadar />

          </div>

          {/* Right panel: details view and call graph mapping (2 Columns) */}
          <div className="lg:col-span-2 space-y-6">
            {activeVuln ? (
              <div className="space-y-6">
                
                {/* Vulnerability Title & Severity Info banner */}
                <div className="bg-card border border-border rounded-xl p-6 space-y-4">
                  <div className="flex items-center gap-2 text-vuln-critical">
                    <ShieldAlert className="w-5 h-5" />
                    <h3 className="font-bold text-base text-white">{activeVuln.title}</h3>
                  </div>

                  <p className="text-xs text-text-secondary leading-relaxed border-l-2 border-border pl-3">
                    {activeVuln.description}
                  </p>

                  {/* Code snippet showing syntax wrapper */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] text-text-muted font-mono uppercase">
                      Code Snippet Location: {activeVuln.file_path}
                    </div>
                    <pre className="bg-background border border-border rounded-lg p-4 text-[11px] font-mono text-emerald-400 overflow-x-auto leading-relaxed">
                      <code>{activeVuln.code_snippet}</code>
                    </pre>
                  </div>
                </div>

                {/* Call Graph mapping visual */}
                <CallGraph />

                {/* AI Auditing Patch Recommendations */}
                <div className="bg-card border border-border rounded-xl p-6 space-y-4">
                  <div className="flex items-center gap-2 text-brand-primary">
                    <BookOpen className="w-4 h-4" />
                    <h4 className="text-sm font-semibold text-white">AI Remediation Plan</h4>
                  </div>
                  
                  <div className="text-xs text-text-secondary leading-relaxed bg-background/40 border border-border/50 rounded-lg p-4">
                    <p className="font-semibold text-white mb-2">Remediation Guidelines:</p>
                    <p className="mb-4">{activeVuln.recommendation}</p>

                    <p className="font-semibold text-white mb-2">Example Fixed Solidity Code:</p>
                    <pre className="bg-background border border-border/80 rounded p-3 text-[10px] font-mono text-brand-secondary overflow-x-auto leading-relaxed">
                      <code>{`// Safe implementation using checks-effects-interactions
function withdraw(uint256 amount) external {
    require(balances[msg.sender] >= amount, "Low balance");
    
    // 1. Effects: update state variables first
    balances[msg.sender] -= amount;
    
    // 2. Interactions: trigger external call
    (bool success, ) = msg.sender.call{value: amount}("");
    require(success, "Transfer failed");
}`}</code>
                    </pre>
                  </div>
                </div>

              </div>
            ) : (
              <div className="bg-card border border-border rounded-xl p-12 text-center text-xs text-text-muted h-96 flex items-center justify-center">
                Select a vulnerability from the explorer panel to inspect audit traces.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl p-12 text-center text-xs text-text-muted">
          No scanning jobs compiled. Please upload a contract in the scanner panel first.
        </div>
      )}
    </div>
  );
}
