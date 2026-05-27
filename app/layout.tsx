import React from "react";
import "./globals.css";

export const metadata = {
  title: "Smart Contract Security Scanner - Web3 Security Audit Platform",
  description: "Automated vulnerability scanner, symbolic execution tracker, and attack simulation engine for Solidity smart contracts.",
  viewport: "width=device-width, initial-scale=1",
  icons: {
    icon: "/favicon.ico"
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-background text-text-primary antialiased selection:bg-brand-primary/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
