import type { Config } from "tailwindcss";

// Apple-inspired minimalist light theme design system.
// Monochromatic canvas (#F5F5F7), elevated white surfaces (#FFFFFF), near-black ink (#1D1D1F),
// muted secondary text (#6E6E73), subtle dividers (#D2D2D7), and Apple Blue (#0071E3) reserved
// strictly for primary CTAs, links (#0066CC), and active selection states.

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
          50: "#F5F5F7",
          100: "#E8E8ED",
          200: "#D2D2D7",
          500: "#0077ED",
          600: "#0071E3",
          700: "#0077ED",
          800: "#0066CC",
          900: "#0055B3",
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
          primary: "#0071E3",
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
