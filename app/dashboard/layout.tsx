import React from "react";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar Layout */}
      <Sidebar />

      {/* Main Panel Content Container */}
      <div className="pl-64 pt-16 min-h-screen flex flex-col">
        <Header />
        <main className="p-8 flex-1 bg-background">
          {children}
        </main>
      </div>
    </div>
  );
}
