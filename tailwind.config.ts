import type { Config } from "tailwindcss";

// Minimalist light theme design system with extracted logo brand colors.
// Light canvas (#F5F5F7), elevated white surfaces (#FFFFFF), near-black ink (#1D1D1F),
// muted secondary text (#6E6E73), subtle dividers (#D2D2D7), deep navy primary (#1E3A5F),
// and burnt-orange accent (#B45309) for notable highlights (error red #B91C1C kept strictly for errors).

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Display"',
          '"SF Pro Text"',
          '"Inter"',
          "sans-serif",
        ],
        serif: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Display"',
          '"SF Pro Text"',
          '"Inter"',
          "sans-serif",
        ],
      },
      fontSize: {
        sm: ["0.9375rem", { lineHeight: "1.6" }],
        base: ["1rem", { lineHeight: "1.65" }],
      },
      colors: {
        surface: {
          page: "#F5F5F7",
          card: "#FFFFFF",
          sunken: "#F5F5F7",
        },
        border: {
          passive: "#D2D2D7",
          subtle: "#D2D2D7",
          interactive: "#D2D2D7",
        },
        brand: {
          50: "#F1F5F9",
          100: "#E2E8F0",
          200: "#CBD5E1",
          500: "#2B507A",
          600: "#1E3A5F", // Extracted logo deep navy (10.82:1 on #F8F8F6, 11.50:1 on #FFFFFF)
          700: "#162D4A",
          800: "#0F2036",
          900: "#0A1524",
        },
        accent: {
          50: "#FFFBEB",
          100: "#FEF3C7",
          600: "#B45309", // Extracted logo burnt orange (4.72:1 on #F8F8F6, 5.02:1 on #FFFFFF)
          700: "#92400E",
        },
        ink: {
          50: "#F5F5F7",
          100: "#F5F5F7",
          200: "#E8E8ED",
          300: "#D2D2D7",
          400: "#6E6E73",
          500: "#6E6E73",
          hint: "#6E6E73",
          600: "#6E6E73",
          700: "#1D1D1F",
          800: "#1D1D1F",
          900: "#1D1D1F",
        },
        status: {
          error: "#B91C1C",
          "error-deep": "#991B1B",
          "error-wash": "#FEF2F2",
          warning: "#92400E",
          "warning-surface": "#FFFBEB",
          "warning-wash": "#FEF3C7",
          success: "#166534",
          "success-deep": "#14532D",
          "success-wash": "#F0FDF4",
        },
        chart: {
          primary: "#1E3A5F",
          accent: "#B45309",
          secondary: "#6E6E73",
          muted: "#86868B",
          track: "#E8E8ED",
        },
      },
    },
  },
  plugins: [],
};

export default config;
