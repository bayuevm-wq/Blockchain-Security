"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Shield, Lock, Mail, Wallet, ArrowRight, Zap } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [walletLoading, setWalletLoading] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    
    setLoading(true);
    // Simulate API authorization response
    await new Promise((r) => setTimeout(r, 800));
    router.push("/dashboard");
  };

  const handleWalletLogin = async () => {
    setWalletLoading(true);
    await new Promise((r) => setTimeout(r, 1000));
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center relative px-6">
      {/* Background radial glow */}
      <div className="absolute w-[400px] h-[400px] bg-brand-primary/10 rounded-full blur-[100px] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-0"></div>

      <div className="w-full max-w-md bg-card border border-border rounded-xl p-8 z-10 shadow-glow">
        
        {/* Brand Header */}
        <div className="text-center space-y-2 mb-8">
          <div className="w-10 h-10 bg-brand-primary rounded-lg flex items-center justify-center mx-auto mb-4 shadow-glow">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-xl font-bold text-white">Access Security Dashboard</h2>
          <p className="text-xs text-text-secondary">Sentinel Sec Smart Contract Auditing Portal</p>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] text-text-secondary font-mono uppercase tracking-wider">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                placeholder="developer@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-background border border-border rounded-lg pl-10 pr-4 py-2.5 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-primary/50 transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] text-text-secondary font-mono uppercase tracking-wider">
              Secret Passphrase
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-background border border-border rounded-lg pl-10 pr-4 py-2.5 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-primary/50 transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-brand-primary hover:bg-brand-primary/95 disabled:bg-brand-primary/50 text-white text-xs font-semibold py-3 rounded-lg mt-6 shadow-glow transition-all duration-200"
          >
            {loading ? "Authorizing Session..." : "Verify Identity"} 
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-6 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-border/80"></div>
          </div>
          <span className="relative bg-card px-3 text-[9px] font-mono text-text-muted uppercase tracking-wider">
            Or Connect Web3
          </span>
        </div>

        {/* Web3 wallet login Option */}
        <button
          onClick={handleWalletLogin}
          disabled={walletLoading}
          className="w-full flex items-center justify-center gap-3 bg-background border border-border hover:border-text-muted/40 text-text-primary text-xs font-medium py-3 rounded-lg transition-colors"
        >
          <Wallet className="w-4 h-4 text-brand-secondary" />
          {walletLoading ? "Connecting MetaMask..." : "Connect MetaMask Wallet"}
        </button>

      </div>
    </div>
  );
}
