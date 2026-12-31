import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef3ff",
          100: "#dce4ff",
          200: "#bcd0ff",
          300: "#8aa9ff",
          400: "#5e8ef7",
          500: "#4372f7",
          600: "#3568f5",
          700: "#2a59e6",
          800: "#214ccc",
          900: "#1a3fb8",
          950: "#13297a",
        },
        violet: "#7148f8",
        ink: {
          DEFAULT: "#1f2739",
          soft: "#52607b",
          mute: "#788197",
        },
        line: "#e9edf7",
        wash: "#f7f9fd",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(11,26,51,0.04), 0 8px 24px -12px rgba(11,26,51,0.12)",
        lift: "0 24px 60px -24px rgba(24,56,140,0.35)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
      maxWidth: {
        content: "1180px",
      },
    },
  },
  plugins: [],
};

export default config;
