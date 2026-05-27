"use client";

import React, { useState } from "react";
import { Cpu, ShieldAlert, ArrowRight } from "lucide-react";

interface Node {
  id: string;
  label: string;
  type: "entry" | "internal" | "library" | "vulnerable";
  x: number;
  y: number;
}

interface Edge {
  from: string;
  to: string;
}

const NODES: Node[] = [
  { id: "1", label: "withdraw(uint256)", type: "vulnerable", x: 120, y: 150 },
  { id: "2", label: "balances[msg.sender]", type: "internal", x: 260, y: 90 },
  { id: "3", label: "msg.sender.call", type: "entry", x: 260, y: 210 },
  { id: "4", label: "SafeMath.sub", type: "library", x: 400, y: 90 },
  { id: "5", label: "fallback()", type: "entry", x: 400, y: 210 }
];

const EDGES: Edge[] = [
  { from: "1", to: "2" },
  { from: "1", to: "3" },
  { from: "2", to: "4" },
  { from: "3", to: "5" }
];

export default function CallGraph() {
  const [selectedNode, setSelectedNode] = useState<Node | null>(NODES[0]);

  return (
    <div className="bg-card border border-border rounded-xl p-6 relative">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-brand-primary" />
          <h3 className="text-sm font-semibold">Contract Call Graph / Exploitation Path</h3>
        </div>
        <span className="text-[10px] text-text-muted font-mono uppercase bg-border px-2 py-0.5 rounded">
          Interactive SVG Map
        </span>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* SVG Graph Canvas */}
        <div className="col-span-2 bg-background/50 border border-border/50 rounded-lg p-2 h-72 relative overflow-hidden flex items-center justify-center">
          <svg className="w-full h-full" viewBox="0 0 500 300">
            {/* Draw Edge Paths */}
            {EDGES.map((edge, idx) => {
              const fromNode = NODES.find((n) => n.id === edge.from)!;
              const toNode = NODES.find((n) => n.id === edge.to)!;
              const isVulnPath = fromNode.type === "vulnerable" && toNode.type === "entry";

              return (
                <g key={idx}>
                  <path
                    d={`M ${fromNode.x} ${fromNode.y} L ${toNode.x} ${toNode.y}`}
                    stroke={isVulnPath ? "#ef4444" : "#1e293b"}
                    strokeWidth={isVulnPath ? "2.5" : "1.5"}
                    strokeDasharray={isVulnPath ? "5, 5" : "none"}
                    className={isVulnPath ? "animate-[dash_10s_linear_infinite]" : ""}
                  />
                  {/* Arrow marker */}
                  <circle
                    cx={(fromNode.x + toNode.x) / 2}
                    cy={(fromNode.y + toNode.y) / 2}
                    r="3"
                    fill={isVulnPath ? "#ef4444" : "#475569"}
                  />
                </g>
              );
            })}

            {/* Draw Nodes */}
            {NODES.map((node) => {
              const isSelected = selectedNode?.id === node.id;
              let fill = "#1e293b";
              let stroke = "#475569";
              
              if (node.type === "vulnerable") {
                fill = "#7f1d1d";
                stroke = "#ef4444";
              } else if (node.type === "entry") {
                fill = "#1e1b4b";
                stroke = "#6366f1";
              } else if (node.type === "library") {
                fill = "#064e3b";
                stroke = "#10b981";
              }

              return (
                <g 
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onClick={() => setSelectedNode(node)}
                  className="cursor-pointer group"
                >
                  <circle
                    r={isSelected ? "12" : "9"}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isSelected ? "3" : "1.5"}
                    className="transition-all duration-300 group-hover:scale-110"
                  />
                  <text
                    y="-16"
                    textAnchor="middle"
                    fill={isSelected ? "#ffffff" : "#94a3b8"}
                    fontSize="10"
                    fontWeight={isSelected ? "600" : "400"}
                    className="select-none font-mono"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Node Details Panel */}
        <div className="bg-background/40 border border-border/50 rounded-lg p-4 flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
              Node Details
            </h4>
            {selectedNode ? (
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-bold font-mono text-text-primary">
                    {selectedNode.label}
                  </div>
                  <span className={`inline-block text-[9px] font-mono px-2 py-0.5 rounded mt-1.5 uppercase ${
                    selectedNode.type === "vulnerable" 
                      ? "bg-red-500/10 text-red-500 border border-red-500/20"
                      : selectedNode.type === "entry"
                      ? "bg-indigo-500/10 text-brand-primary border border-brand-primary/20"
                      : "bg-emerald-500/10 text-vuln-low border border-vuln-low/20"
                  }`}>
                    {selectedNode.type}
                  </span>
                </div>
                <p className="text-[11px] text-text-secondary leading-relaxed">
                  {selectedNode.type === "vulnerable"
                    ? "Violates Check-Effects-Interactions. Direct execution permits external state hijack reentrancy."
                    : selectedNode.type === "entry"
                    ? "EVM low-level call execution route. Relies on call returns success status verification."
                    : "State manipulation block tracking arithmetic variables."}
                </p>
              </div>
            ) : (
              <div className="text-xs text-text-muted">Select a call node to inspect.</div>
            )}
          </div>

          {selectedNode?.type === "vulnerable" && (
            <div className="border border-red-500/20 bg-red-500/5 p-2 rounded flex items-center gap-2 text-[10px] text-red-400">
              <ShieldAlert className="w-3.5 h-3.5 flex-shrink-0" />
              <span>Exploitation path solved.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
