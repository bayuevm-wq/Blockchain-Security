"use client";

import React, { useState } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { BarChart3, TrendingUp, ShieldAlert, Award } from "lucide-react";

const TREND_DATA = [
  { name: "May 21", scans: 12, critical: 1, high: 2 },
  { name: "May 22", scans: 18, critical: 0, high: 4 },
  { name: "May 23", scans: 15, critical: 2, high: 1 },
  { name: "May 24", scans: 24, critical: 1, high: 3 },
  { name: "May 25", scans: 30, critical: 0, high: 5 },
  { name: "May 26", scans: 28, critical: 3, high: 2 },
  { name: "May 27", scans: 35, critical: 1, high: 4 }
];

const SEVERITY_DATA = [
  { name: "Critical", value: 8, color: "#ef4444" },
  { name: "High", value: 15, color: "#f97316" },
  { name: "Medium", value: 22, color: "#f59e0b" },
  { name: "Low", value: 45, color: "#10b981" }
];

export default function AnalyticsView() {
  const [timeRange, setTimeRange] = useState("7d");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Security Analytics</h2>
          <p className="text-xs text-text-secondary mt-1">
            Historical vulnerability trends and risk score distributions.
          </p>
        </div>

        <select
          value={timeRange}
          onChange={(e) => setTimeRange(e.target.value)}
          className="bg-card border border-border rounded-lg text-xs px-3 py-2 text-text-primary focus:outline-none focus:border-brand-primary/50"
        >
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
          <option value="90d">Last 30 Days</option>
        </select>
      </div>

      {/* Analytics Summary stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-4 glow-card">
          <div className="p-3 bg-brand-primary/10 rounded-lg text-brand-primary">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-text-secondary font-mono uppercase tracking-wider block">Average Scan TVL</span>
            <h4 className="text-xl font-bold text-white">$145.2M</h4>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-4 glow-card">
          <div className="p-3 bg-red-500/10 rounded-lg text-vuln-critical">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-text-secondary font-mono uppercase tracking-wider block">Avg Vulns per Contract</span>
            <h4 className="text-xl font-bold text-white">2.8</h4>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-4 glow-card">
          <div className="p-3 bg-emerald-500/10 rounded-lg text-emerald-500">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-text-secondary font-mono uppercase tracking-wider block">Overall Platform Health</span>
            <h4 className="text-xl font-bold text-white">94.8%</h4>
          </div>
        </div>

      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Scans and threat findings area chart (2 Columns) */}
        <div className="bg-card border border-border rounded-xl p-6 lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-brand-primary" />
            <h3 className="text-sm font-semibold">Security Trend Timeline</h3>
          </div>
          
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={TREND_DATA}>
                <defs>
                  <linearGradient id="colorScans" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorCritical" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#1e293b" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: "#0b1329", borderColor: "#1e293b" }} />
                <Area type="monotone" dataKey="scans" stroke="#6366f1" fillOpacity={1} fill="url(#colorScans)" />
                <Area type="monotone" dataKey="critical" stroke="#ef4444" fillOpacity={1} fill="url(#colorCritical)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Severity distribution pie chart (1 Column) */}
        <div className="bg-card border border-border rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold mb-4">Severity Breakdown</h3>
            <div className="h-44 w-full relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={SEVERITY_DATA}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {SEVERITY_DATA.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: "#0b1329", borderColor: "#1e293b" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Pie Chart Legend indicators */}
          <div className="grid grid-cols-2 gap-3.5 pt-4 border-t border-border/40 text-[10px] font-mono">
            {SEVERITY_DATA.map((entry, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }}></span>
                <span className="text-text-secondary">{entry.name}: {entry.value}%</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
