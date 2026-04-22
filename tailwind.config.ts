import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./emails/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          base: "#0f172a",
          panel: "#1e293b",
        },
        accent: {
          teal: "#14b8a6",
        },
        flag: {
          phaseup: "#14b8a6",
          pivotal: "#f59e0b",
          ind: "#6366f1",
          large: "#64748b",
          multisite: "#64748b",
          firstus: "#f43f5e",
          faststart: "#10b981",
        },
      },
      fontFamily: {
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
        sans: ["ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
