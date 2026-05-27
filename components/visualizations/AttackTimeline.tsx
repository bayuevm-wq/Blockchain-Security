"use client";

import React from "react";
import { Play, CheckCircle, AlertTriangle, HelpCircle } from "lucide-react";

interface Step {
  step: number;
  action: string;
  info: string;
  status: "completed" | "active" | "pending" | "failed";
}

interface Props {
  steps: Step[];
  status: "idle" | "running" | "success" | "failed";
}

export default function AttackTimeline({ steps, status }: Props) {
  if (status === "idle") {
    return (
      <div className="bg-card border border-border rounded-xl p-8 flex flex-col items-center justify-center h-[340px] text-center">
        <div className="w-12 h-12 bg-border rounded-full flex items-center justify-center mb-4">
          <Play className="w-5 h-5 text-text-secondary" />
        </div>
        <h4 className="text-sm font-semibold text-text-primary mb-1">Simulator Ready</h4>
        <p className="text-xs text-text-muted max-w-[240px]">
          Configure simulation parameters and click Run to trigger the exploit timeline.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-xl p-6 h-[340px] flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold">Fork Simulation Timeline</h3>
        <span className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase ${
          status === "success"
            ? "bg-emerald-500/10 text-vuln-low border border-vuln-low/20"
            : status === "running"
            ? "bg-indigo-500/10 text-brand-primary border border-brand-primary/20 animate-pulse"
            : "bg-red-500/10 text-vuln-critical border border-vuln-critical/20"
        }`}>
          {status}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
        {steps.map((s, idx) => {
          const isLast = idx === steps.length - 1;
          return (
            <div key={idx} className="flex gap-4 relative">
              {/* Connector line */}
              {!isLast && (
                <div className="w-[2px] bg-border absolute left-[9px] top-6 bottom-[-16px]"></div>
              )}
              
              {/* Step indicator */}
              <div className="w-5 h-5 rounded-full flex items-center justify-center z-10 bg-background border border-border">
                {s.status === "completed" && (
                  <CheckCircle className="w-3.5 h-3.5 text-vuln-low fill-emerald-500/10" />
                )}
                {s.status === "active" && (
                  <div className="w-2 h-2 bg-brand-primary rounded-full animate-ping"></div>
                )}
                {s.status === "pending" && (
                  <HelpCircle className="w-3.5 h-3.5 text-text-muted" />
                )}
                {s.status === "failed" && (
                  <AlertTriangle className="w-3.5 h-3.5 text-vuln-critical" />
                )}
              </div>

              {/* Action content */}
              <div>
                <div className="text-xs font-semibold text-text-primary">{s.action}</div>
                <div className="text-[10px] text-text-secondary font-mono mt-0.5">{s.info}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
