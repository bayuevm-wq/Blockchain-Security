"use client";

import React from "react";
import { useScannerStore } from "@/store/useScannerStore";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { ShieldAlert, Activity, FileText, CheckCircle, ArrowUpRight, Cpu } from "lucide-react";
import Link from "next/link";

export default function DashboardOverview() {
  const scans = useScannerStore((s) => s.scans);
  const blockEvents = useScannerStore((s) => s.blockEvents);
  
  // Compute analytics totals
  const totalScans = scans.length;
  const criticalThreats = scans.reduce((acc, curr) => acc + curr.vuln_counts.critical, 0);
  const averageRisk = parseFloat((scans.reduce((acc, curr) => acc + curr.risk_score, 0) / totalScans).toFixed(1));

  // Data format for Recharts threat distribution
  const chartData = scans.map((s) => ({
    name: s.name,
    critical: s.vuln_counts.critical,
    high: s.vuln_counts.high,
    medium: s.vuln_counts.medium
  }));

  return (
    <div className="space-y-8">
      {/* Page Title Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Security Operation Center</h2>
          <p className="text-xs text-text-secondary mt-1">Autonomous blockchain monitoring and vulnerability scanning dashboard.</p>
        </div>
      </div>

      {/* Quick Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        
        {/* Metric 1 */}
        <div className="bg-card border border-border rounded-xl p-5 flex items-center justify-between glow-card">
          <div className="space-y-1">
            <span className="text-[10px] text-text-secondary font-mono uppercase tracking-wider">Total Scans</span>
            <h3 className="text-2xl font-bold text-white">{totalScans}</h3>
          </div>
          <div className="p-3 bg-brand-primary/10 rounded-lg text-brand-primary">
            <Cpu className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-card border border-border rounded-xl p-5 flex items-center justify-between glow-card">
          <div className="space-y-1">
            <span className="text-[10px] text-text-secondary font-mono uppercase tracking-wider">Critical Alerts</span>
            <h3 className="text-2xl font-bold text-vuln-critical">{criticalThreats}</h3>
          </div>
          <div className="p-3 bg-red-500/10 rounded-lg text-vuln-critical">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-card border border-border rounded-xl p-5 flex items-center justify-between glow-card">
          <div className="space-y-1">
            <span className="text-[10px] text-text-secondary font-mono uppercase tracking-wider">Avg Risk Index</span>
            <h3 className="text-2xl font-bold text-amber-500">{averageRisk}/10</h3>
          </div>
          <div className="p-3 bg-amber-500/10 rounded-lg text-amber-500">
            <Activity className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-card border border-border rounded-xl p-5 flex items-center justify-between glow-card">
          <div className="space-y-1">
            <span className="text-[10px] text-text-secondary font-mono uppercase tracking-wider">System State</span>
            <h3 className="text-2xl font-bold text-emerald-500">SECURE</h3>
          </div>
          <div className="p-3 bg-emerald-500/10 rounded-lg text-emerald-500">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* Charts & Graphs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Vulnerability Distribution Bar Chart */}
        <div className="bg-card border border-border rounded-xl p-6 lg:col-span-2">
          <h3 className="text-sm font-semibold mb-4">Vulnerability Distribution by Contract</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid stroke="#1e293b" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#0b1329", borderColor: "#1e293b" }}
                  labelStyle={{ color: "#ffffff", fontWeight: "bold" }}
                />
                <Bar dataKey="critical" fill="#ef4444" stackId="a" />
                <Bar dataKey="high" fill="#f97316" stackId="a" />
                <Bar dataKey="medium" fill="#f59e0b" stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Live Block Event Tracker Ticker */}
        <div className="bg-card border border-border rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold mb-3">Live Blockchain Feed</h3>
            <div className="space-y-3.5 max-h-56 overflow-y-auto pr-1">
              {blockEvents.map((evt) => (
                <div key={evt.id} className="border-b border-border/40 pb-2.5 flex justify-between items-start text-[11px]">
                  <div>
                    <span className="text-text-muted font-mono">{evt.block_number}</span>
                    <p className="font-semibold text-white mt-0.5 uppercase tracking-wider">
                      {evt.event_type.replace("_", " ")}
                    </p>
                    <span className="text-text-secondary font-mono block mt-0.5">{evt.contract_address}</span>
                  </div>
                  <span className={`text-[8px] font-mono px-2 py-0.5 rounded ${
                    evt.severity_flag === "warning" ? "bg-amber-500/10 text-amber-500" : "bg-blue-500/10 text-brand-secondary"
                  }`}>
                    {evt.severity_flag.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <Link href="/dashboard/monitor" className="text-xs text-brand-primary hover:text-brand-primary/80 font-medium flex items-center gap-1 mt-4">
            View Live Stream <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>

      {/* Scanned Contracts Data Grid */}
      <div className="bg-card border border-border rounded-xl p-6">
        <h3 className="text-sm font-semibold mb-4">Scanned Contracts Database</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-border text-text-muted">
                <th className="pb-3 font-mono uppercase tracking-wider">Contract Name</th>
                <th className="pb-3 font-mono uppercase tracking-wider">Address</th>
                <th className="pb-3 font-mono uppercase tracking-wider">Chain</th>
                <th className="pb-3 font-mono uppercase tracking-wider text-center">Threats (C/H/M)</th>
                <th className="pb-3 font-mono uppercase tracking-wider">Risk Index</th>
                <th className="pb-3 font-mono uppercase tracking-wider">Timestamp</th>
                <th className="pb-3 font-mono uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {scans.map((scan) => (
                <tr key={scan.id} className="border-b border-border/40 hover:bg-border/10 transition-colors">
                  <td className="py-4 font-semibold text-white">{scan.name}</td>
                  <td className="py-4 font-mono text-text-secondary">{scan.address || "Unverified"}</td>
                  <td className="py-4 text-text-secondary">{scan.chain_id === 1 ? "Ethereum" : scan.chain_id === 56 ? "BSC" : "Polygon"}</td>
                  <td className="py-4 text-center">
                    <span className="text-vuln-critical font-bold">{scan.vuln_counts.critical}</span>
                    <span className="text-text-muted mx-1">/</span>
                    <span className="text-vuln-high font-bold">{scan.vuln_counts.high}</span>
                    <span className="text-text-muted mx-1">/</span>
                    <span className="text-vuln-medium font-bold">{scan.vuln_counts.medium}</span>
                  </td>
                  <td className="py-4">
                    <span className={`font-mono font-bold px-2 py-0.5 rounded ${
                      scan.risk_score > 7.0 
                        ? "bg-red-500/10 text-vuln-critical" 
                        : scan.risk_score > 3.0 
                        ? "bg-amber-500/10 text-amber-500" 
                        : "bg-emerald-500/10 text-vuln-low"
                    }`}>
                      {scan.risk_score}
                    </span>
                  </td>
                  <td className="py-4 text-text-muted">{scan.timestamp}</td>
                  <td className="py-4 text-right">
                    <Link 
                      href={`/dashboard/vulnerabilities?scan=${scan.id}`}
                      className="text-xs text-brand-primary hover:text-brand-primary/80 font-medium inline-flex items-center gap-0.5"
                    >
                      Audit Reports <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
