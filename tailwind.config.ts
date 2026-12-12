import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        // App surfaces, darkest to lightest
        canvas: "#07090e",
        surface: {
          DEFAULT: "#0c1018",
          raised: "#111622",
          overlay: "#161c2a",
        },
        line: {
          DEFAULT: "rgba(148, 163, 184, 0.10)",
          strong: "rgba(148, 163, 184, 0.18)",
        },
        // Brand accent (interactive elements, focus, selection)
        brand: {
          50: "#eef4ff",
          100: "#dbe6ff",
          200: "#bcd0ff",
          300: "#8eb0ff",
          400: "#5f8bff",
          500: "#3d69fa",
          600: "#2a4fe8",
          700: "#223fc4",
          800: "#22379c",
          900: "#21337b",
          950: "#141e4a",
        },
      },
      boxShadow: {
        panel: "0 1px 0 0 rgba(255,255,255,0.03) inset, 0 8px 24px -12px rgba(0,0,0,0.6)",
        glow: "0 0 0 1px rgba(61,105,250,0.35), 0 8px 30px -8px rgba(61,105,250,0.45)",
      },
      keyframes: {
        "fade-in": { from: { opacity: "0", transform: "translateY(4px)" }, to: { opacity: "1", transform: "none" } },
        "scale-in": { from: { opacity: "0", transform: "scale(0.98)" }, to: { opacity: "1", transform: "none" } },
        pulse_dot: { "0%,100%": { opacity: "1" }, "50%": { opacity: "0.35" } },
      },
      animation: {
        "fade-in": "fade-in 0.25s ease-out both",
        "scale-in": "scale-in 0.15s ease-out both",
        "pulse-dot": "pulse_dot 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
