"use client";

import React, { useState } from "react";
import { Search, Wallet, Radio, Bell, ArrowRightLeft } from "lucide-react";
import { useWebSocket } from "@/hooks/useWebSocket";

export default function Header() {
  const { isConnected } = useWebSocket();
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  const connectWallet = async () => {
    setIsConnecting(true);
    // Simulate Metamask provider binding delay
    await new Promise((r) => setTimeout(r, 1000));
    setWalletAddress("0x7a25...f2488");
    setIsConnecting(false);
  };

  const disconnectWallet = () => {
    setWalletAddress(null);
  };

  return (
    <header className="h-16 border-b border-border bg-background/50 backdrop-blur-md px-8 flex items-center justify-between fixed top-0 right-0 left-64 z-30">
      {/* Search Input Widget */}
      <div className="relative w-80">
        <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
        <input 
          type="text" 
          placeholder="Global search contracts, hashes..."
          className="w-full bg-card border border-border text-xs rounded-lg pl-9 pr-4 py-2 text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-primary/50 transition-colors"
        />
      </div>

      {/* Control Widgets */}
      <div className="flex items-center gap-6">
        {/* Real-time Status Badge */}
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isConnected ? "bg-emerald-400" : "bg-amber-400"}`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${isConnected ? "bg-emerald-500" : "bg-amber-500"}`}></span>
          </span>
          <span className="text-[10px] text-text-secondary font-mono">
            {isConnected ? "WS_LIVE" : "WS_STANDALONE"}
          </span>
        </div>

        {/* Web3 Wallet Trigger */}
        {walletAddress ? (
          <button 
            onClick={disconnectWallet}
            className="flex items-center gap-2 bg-brand-primary/10 border border-brand-primary/30 hover:border-brand-primary/50 text-brand-primary px-4 py-1.5 rounded-lg text-xs font-mono transition-colors"
          >
            <Wallet className="w-3.5 h-3.5" />
            {walletAddress}
          </button>
        ) : (
          <button 
            onClick={connectWallet}
            disabled={isConnecting}
            className="flex items-center gap-2 bg-brand-primary hover:bg-brand-primary/90 text-white px-4 py-1.5 rounded-lg text-xs font-medium shadow-glow transition-all duration-200"
          >
            <Wallet className="w-3.5 h-3.5" />
            {isConnecting ? "Connecting..." : "Connect Wallet"}
          </button>
        )}

        {/* Quick notification bells */}
        <button className="relative p-1.5 hover:bg-border/30 rounded-lg text-text-muted hover:text-text-secondary transition-colors">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-vuln-critical rounded-full"></span>
        </button>
      </div>
    </header>
  );
}
