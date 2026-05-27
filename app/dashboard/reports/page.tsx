"use client";

import React, { useRef } from "react";
import { useScannerStore } from "@/store/useScannerStore";
import { FileText, Printer, Download, Eye, ShieldAlert, Cpu } from "lucide-react";

export default function ReportsExporter() {
  const { scans, activeScan, activeVulnerabilities } = useScannerStore();
  const reportRef = useRef<HTMLDivElement>(null);

  const triggerBrowserPrint = () => {
    window.print();
  };

  const getChainName = (chainId?: number) => {
    if (chainId === 1) return "Ethereum";
    if (chainId === 56) return "BNB Chain";
    return "Polygon";
  };

  return (
    <div className="space-y-6">
      
      {/* Configuration Header controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-xl font-bold text-white">Security Audit Reports</h2>
          <p className="text-xs text-text-secondary mt-1">
            Export structured audits, remediation plans, and compliance declarations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={triggerBrowserPrint}
            className="flex items-center gap-2 bg-card hover:bg-border/30 border border-border text-text-primary px-4 py-2 rounded-lg text-xs font-semibold transition-colors"
          >
            <Printer className="w-4 h-4" /> Print / Export PDF
          </button>
        </div>
      </div>

      {activeScan ? (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* Main Printable Report Panel (3 Columns) */}
          <div className="lg:col-span-3 bg-white text-slate-900 rounded-xl p-8 shadow-xl font-sans" ref={reportRef} id="printable-report">
            
            {/* Report Brand Header */}
            <div className="border-b-2 border-slate-200 pb-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight">Smart Contract Security Audit</h1>
                <div className="grid grid-cols-2 gap-x-8 gap-y-1.5 text-xs text-slate-500 mt-4 font-mono">
                  <div><strong>TARGET_NAME:</strong> {activeScan.name}</div>
                  <div><strong>SCAN_ID:</strong> {activeScan.id}</div>
                  <div><strong>RPC_CHAIN:</strong> {getChainName(activeScan.chain_id)}</div>
                  <div><strong>TIMESTAMP:</strong> {activeScan.timestamp}</div>
                </div>
              </div>
              <div className="w-16 h-16 bg-slate-900 text-white rounded-xl flex flex-col items-center justify-center font-bold text-lg select-none">
                {activeScan.risk_score}
                <span className="text-[8px] uppercase tracking-widest font-mono text-slate-400">Index</span>
              </div>
            </div>

            {/* Executive summary details */}
            <div className="py-6 border-b border-slate-100 space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-slate-600" /> Executive Summary
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Sentinel Security engines analyzed the Smart Contract codebase. Deep audits identified dynamic constraints, compiling a threat model. Risk factors and remediation steps are detailed below.
              </p>
            </div>

            {/* Severity Counts Table */}
            <div className="py-6 border-b border-slate-100 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Threat Matrix Summary</h3>
              <div className="grid grid-cols-5 gap-4 text-center">
                <div className="bg-red-50 border border-red-200 rounded p-3">
                  <div className="text-xl font-bold text-red-600">{activeScan.vuln_counts.critical}</div>
                  <div className="text-[9px] font-mono text-red-500 uppercase tracking-wider mt-1">Critical</div>
                </div>
                <div className="bg-orange-50 border border-orange-200 rounded p-3">
                  <div className="text-xl font-bold text-orange-600">{activeScan.vuln_counts.high}</div>
                  <div className="text-[9px] font-mono text-orange-500 uppercase tracking-wider mt-1">High</div>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded p-3">
                  <div className="text-xl font-bold text-amber-600">{activeScan.vuln_counts.medium}</div>
                  <div className="text-[9px] font-mono text-amber-500 uppercase tracking-wider mt-1">Medium</div>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded p-3">
                  <div className="text-xl font-bold text-emerald-600">{activeScan.vuln_counts.low}</div>
                  <div className="text-[9px] font-mono text-emerald-500 uppercase tracking-wider mt-1">Low</div>
                </div>
                <div className="bg-sky-50 border border-sky-200 rounded p-3">
                  <div className="text-xl font-bold text-sky-600">{activeScan.vuln_counts.optimization}</div>
                  <div className="text-[9px] font-mono text-sky-500 uppercase tracking-wider mt-1">Opt</div>
                </div>
              </div>
            </div>

            {/* Vulnerability details section */}
            <div className="py-6 space-y-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-slate-600" /> Vulnerability Details
              </h3>
              
              {activeVulnerabilities.map((vuln) => (
                <div key={vuln.id} className="border-l-4 border-slate-300 pl-4 py-2 space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="text-[9px] font-mono font-bold uppercase bg-red-100 text-red-700 px-2 py-0.5 rounded">
                      {vuln.severity}
                    </span>
                    <h4 className="text-xs font-bold text-slate-800">{vuln.title}</h4>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{vuln.description}</p>
                  
                  <div className="text-[10px] text-slate-500 font-mono">Location: {vuln.file_path} (Lines {vuln.line_start}-{vuln.line_end})</div>
                  <pre className="bg-slate-50 border border-slate-200 rounded p-3 text-[10px] font-mono text-slate-700 overflow-x-auto leading-relaxed">
                    <code>{vuln.code_snippet}</code>
                  </pre>
                  
                  <p className="text-[11px] text-slate-600 italic">
                    <strong>Remediation:</strong> {vuln.recommendation.replace("**Remediation Suggestion:**", "")}
                  </p>
                </div>
              ))}
            </div>

            {/* Declaration signatures */}
            <div className="border-t border-slate-100 pt-8 mt-12 flex justify-between text-[10px] text-slate-400 font-mono uppercase">
              <div>Auditor Verification: Sentinel Automated Engine</div>
              <div>Authorized signature: Web3 Secure Protocol</div>
            </div>

          </div>

          {/* Guidelines Sidebar (1 Column) */}
          <div className="space-y-6 print:hidden">
            <div className="bg-card border border-border rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Cpu className="w-4 h-4 text-brand-primary" />
                <span>Export Checklist</span>
              </div>
              <ul className="text-[11px] text-text-secondary space-y-2 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-brand-primary font-bold">✓</span>
                  <span>Compliance audit logs mapped</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brand-primary font-bold">✓</span>
                  <span>AI summary report attached</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brand-primary font-bold">✓</span>
                  <span>Checks-Effects mitigation fixes appended</span>
                </li>
              </ul>
            </div>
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
