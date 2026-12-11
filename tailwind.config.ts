import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Legacy names used by older components, mapped onto the slate theme
        warmgray: {
          DEFAULT: "#e2e8f0",
        },
        plum: {
          500: "#64748b",
          600: "#475569",
          700: "#334155",
          750: "#273449",
          800: "#1e293b",
          900: "#0f172a",
        },
      },
    },
  },
  plugins: [],
};

export default config;
