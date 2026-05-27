"use client";

import React from "react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from "recharts";
import { Shield } from "lucide-react";

interface RiskData {
  subject: string;
  A: number; // Score out of 100
  fullMark: number;
}

const DATA: RiskData[] = [
  { subject: "Vulnerability Severity", A: 85, fullMark: 100 },
  { subject: "Access Control", A: 60, fullMark: 100 },
  { subject: "Upgradeability Risk", A: 90, fullMark: 100 },
  { subject: "Asset Exposure", A: 45, fullMark: 100 },
  { subject: "Code Complexity", A: 70, fullMark: 100 }
];

export default function RiskRadar() {
  return (
    <div className="bg-card border border-border rounded-xl p-6 h-72 flex flex-col justify-between">
      <div className="flex items-center gap-2 mb-2">
        <Shield className="w-4 h-4 text-brand-primary" />
        <h3 className="text-sm font-semibold">Security Assessment Dimensions</h3>
      </div>
      
      <div className="flex-1 w-full min-h-[180px]">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="70%" data={DATA}>
            <PolarGrid stroke="#1e293b" />
            <PolarAngleAxis 
              dataKey="subject" 
              tick={{ fill: "#94a3b8", fontSize: 9, fontFamily: "monospace" }} 
            />
            <PolarRadiusAxis 
              angle={30} 
              domain={[0, 100]} 
              tick={{ fill: "#64748b", fontSize: 8 }}
            />
            <Radar
              name="Security Score"
              dataKey="A"
              stroke="#6366f1"
              fill="#6366f1"
              fillOpacity={0.25}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
