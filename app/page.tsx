"use client";

import React from "react";
import Link from "next/link";
import { Shield, Zap, Terminal, Activity, FileText, Cpu, ArrowRight } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-text-primary flex flex-col justify-between overflow-x-hidden">
      {/* Top Navbar */}
      <nav className="max-w-7xl mx-auto w-full px-6 py-6 flex items-center justify-between border-b border-border/40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-brand-primary rounded-lg flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-sm tracking-wide">SENTINEL SEC</span>
        </div>
        <div className="flex items-center gap-6">
          <Link href="/login" className="text-xs text-text-secondary hover:text-white transition-colors">
            Login
          </Link>
          <Link href="/login" className="bg-brand-primary hover:bg-brand-primary/95 text-white text-xs px-4 py-2 rounded-lg font-medium shadow-glow transition-all duration-200">
            Launch Dashboard
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-20 flex flex-col items-center justify-center text-center relative">
        {/* Decorative Grid background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#0b1329_1px,transparent_1px),linear-gradient(to_bottom,#0b1329_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-30 z-0"></div>

        <div className="z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 bg-brand-primary/10 border border-brand-primary/20 text-brand-primary px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider">
            <Shield className="w-3 h-3" /> Autonomous Smart Contract Guard
          </div>
          
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] bg-gradient-to-r from-white via-text-primary to-text-secondary bg-clip-text text-transparent">
            Automated Audits & <span className="text-brand-primary">Attack Simulations</span> For EVM Contracts.
          </h1>

          <p className="text-text-secondary text-base max-w-xl mx-auto leading-relaxed">
            Scan Solidity smart contracts, resolve constraint graphs with symbolic engines, simulate vulnerabilities against forks, and extract AI explanations in one unified SOC.
          </p>

          <div className="flex items-center justify-center gap-4 pt-4">
            <Link href="/login" className="flex items-center gap-2 bg-brand-primary hover:bg-brand-primary/90 text-white text-sm px-6 py-3 rounded-lg font-medium shadow-glow transition-all duration-200">
              Get Started for Free <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Live System Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-5xl mt-24 z-10 border border-border bg-card/40 backdrop-blur-sm rounded-xl p-8">
          <div>
            <div className="text-3xl font-extrabold text-white">42,800+</div>
            <div className="text-[10px] text-text-muted font-mono uppercase tracking-wider mt-1">Contracts Scanned</div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-brand-primary">125ms</div>
            <div className="text-[10px] text-text-muted font-mono uppercase tracking-wider mt-1">Average AST Parse</div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-emerald-500">99.8%</div>
            <div className="text-[10px] text-text-muted font-mono uppercase tracking-wider mt-1">Simulation Accuracy</div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-amber-500">2,410+</div>
            <div className="text-[10px] text-text-muted font-mono uppercase tracking-wider mt-1">Vulns Prevented</div>
          </div>
        </div>

        {/* Key Features Section */}
        <div className="w-full max-w-5xl mt-24 text-left space-y-8 z-10">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Security Auditing Redefined</h2>
            <p className="text-text-secondary text-xs mt-1">Four layers of deep validation protecting Web3 systems.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="border border-border bg-card/20 rounded-xl p-5 hover:border-brand-primary/40 transition-colors">
              <Shield className="w-6 h-6 text-brand-primary mb-3" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">AST Static Engine</h4>
              <p className="text-[11px] text-text-secondary mt-2 leading-relaxed">
                Automated detection of reentrancy, access bypasses, and upgrade patterns.
              </p>
            </div>
            
            <div className="border border-border bg-card/20 rounded-xl p-5 hover:border-brand-primary/40 transition-colors">
              <Cpu className="w-6 h-6 text-brand-secondary mb-3" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Symbolic Paths</h4>
              <p className="text-[11px] text-text-secondary mt-2 leading-relaxed">
                Tracks state changes across basic code blocks to verify execution constraints.
              </p>
            </div>

            <div className="border border-border bg-card/20 rounded-xl p-5 hover:border-brand-primary/40 transition-colors">
              <Terminal className="w-6 h-6 text-emerald-500 mb-3" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Sandbox Replays</h4>
              <p className="text-[11px] text-text-secondary mt-2 leading-relaxed">
                Fork mainnet states and simulate exploits locally before deploy operations.
              </p>
            </div>

            <div className="border border-border bg-card/20 rounded-xl p-5 hover:border-brand-primary/40 transition-colors">
              <FileText className="w-6 h-6 text-indigo-400 mb-3" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">AI Remediation</h4>
              <p className="text-[11px] text-text-secondary mt-2 leading-relaxed">
                Instant audit reports, attack summaries, and secure patched code snippets.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/40 py-8 text-center text-text-muted text-[10px] font-mono uppercase tracking-wider">
        © 2026 Sentinel Sec. All rights reserved.
      </footer>
    </div>
  );
}
