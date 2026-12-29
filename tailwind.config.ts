import type { Config } from "tailwindcss";

// Institutional civic / editorial utility design system.
// Optimized for low-RAM Android phones, outdoor 720p screens, and poor connections.
// - Passive borders (#CBD5E1 / #D4D4D8) ONLY for dividers, card edges, and table gridlines.
// - Interactive borders (#64748B) meet WCAG 3:1+ contrast for inputs, option cards, and secondary buttons.
// - Dedicated non-fatal warning token (#92400E on #FFFBEB / #FEF3C7) keeps #B91C1C for real errors only.
// - Zero box-shadows, zero gradients, zero decorative animations.

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        serif: ["var(--font-source-serif-4)", "Georgia", "serif"],
        sans: ["var(--font-be-vietnam-pro)", "system-ui", "sans-serif"],
      },
      fontSize: {
        sm: ["0.9375rem", { lineHeight: "1.6" }],
        base: ["1rem", { lineHeight: "1.65" }],
      },
      colors: {
        surface: {
          page: "#F8F8F6",
          card: "#FFFFFF",
          sunken: "#F1F5F9",
        },
        border: {
          passive: "#CBD5E1",
          subtle: "#D4D4D8",
          interactive: "#64748B",
        },
        brand: {
          50: "#F1F5F9",
          100: "#E2E8F0",
          200: "#CBD5E1",
          500: "#2B507A",
          600: "#1E3A5F",
          700: "#162D4A",
          800: "#0F2036",
          900: "#0A1524",
        },
        ink: {
          50: "#F8F8F6",
          100: "#F1F5F9",
          200: "#E2E8F0",
          300: "#CBD5E1",
          400: "#52525B",
          500: "#3F3F46",
          hint: "#52525B",
          600: "#27272A",
          700: "#18181B",
          800: "#18181B",
          900: "#09090B",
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
          secondary: "#64748B",
          muted: "#94A3B8",
          track: "#E2E8F0",
        },
      },
      borderRadius: {
        sm: "0.125rem",
        DEFAULT: "0.25rem",
        md: "0.25rem",
        lg: "0.25rem",
      },
    },
  },
  plugins: [],
};

export default config;
