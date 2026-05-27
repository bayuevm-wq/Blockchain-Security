"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { 
  LayoutDashboard, 
  ShieldAlert, 
  Cpu, 
  Terminal, 
  Activity, 
  BarChart3, 
  FileText, 
  Settings, 
  Zap 
} from "lucide-react";

interface SidebarItem {
  name: string;
  href: string;
  icon: React.ComponentType<any>;
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { name: "Code Scanner", href: "/dashboard/scanner", icon: ShieldAlert },
  { name: "Vulnerabilities", href: "/dashboard/vulnerabilities", icon: Cpu },
  { name: "Attack Simulator", href: "/dashboard/simulation", icon: Terminal },
  { name: "Live Monitor", href: "/dashboard/monitor", icon: Activity },
  { name: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
  { name: "Audit Reports", href: "/dashboard/reports", icon: FileText }
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-card border-r border-border h-screen flex flex-col justify-between fixed left-0 top-0 z-40">
      <div className="flex flex-col">
        {/* Brand Header */}
        <div className="p-6 border-b border-border flex items-center gap-3">
          <div className="w-8 h-8 bg-brand-primary rounded-lg flex items-center justify-center shadow-glow">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-wide text-text-primary">SENTINEL SEC</h1>
            <p className="text-[10px] text-brand-secondary font-mono tracking-widest uppercase">EVM SCANNER</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="p-4 space-y-1.5 flex-1">
          {SIDEBAR_ITEMS.map((item) => {
            const isActive = pathname === item.icon || pathname === item.href;
            
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 relative group ${
                  isActive 
                    ? "text-white" 
                    : "text-text-secondary hover:text-text-primary hover:bg-border/30"
                }`}
              >
                {isActive && (
                  <motion.div 
                    layoutId="active-nav-indicator" 
                    className="absolute inset-0 bg-brand-primary/10 border-l-2 border-brand-primary rounded-lg"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                <item.icon className={`w-4 h-4 z-10 transition-colors ${isActive ? "text-brand-primary" : "text-text-muted group-hover:text-text-secondary"}`} />
                <span className="z-10">{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer / Settings link */}
      <div className="p-4 border-t border-border">
        <Link 
          href="/dashboard/settings"
          className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 text-text-secondary hover:text-text-primary hover:bg-border/30 ${
            pathname === "/dashboard/settings" ? "text-white bg-border/20" : ""
          }`}
        >
          <Settings className="w-4 h-4 text-text-muted" />
          <span>System Settings</span>
        </Link>
      </div>
    </aside>
  );
}
