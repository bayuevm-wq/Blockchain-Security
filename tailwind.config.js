/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#020617",      // Vercel/Linear slate-950 dark mode background
        card: "#0b1329",            // Deep premium navy card
        border: "#1e293b",          // Slate-800 borders
        text: {
          primary: "#f8fafc",       // Slate-50
          secondary: "#94a3b8",     // Slate-400
          muted: "#64748b"          // Slate-500
        },
        brand: {
          primary: "#6366f1",       // Indigo-500
          secondary: "#06b6d4"      // Cyan-500
        },
        vuln: {
          critical: "#ef4444",      // Red-500
          high: "#f97316",          // Orange-500
          medium: "#f59e0b",        // Amber-500
          low: "#10b981",           // Emerald-500
          info: "#3b82f6"           // Blue-500
        }
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"]
      },
      boxShadow: {
        glow: "0 0 15px rgba(99, 102, 241, 0.15)",
        critGlow: "0 0 15px rgba(239, 68, 68, 0.25)"
      }
    },
  },
  plugins: [],
}
