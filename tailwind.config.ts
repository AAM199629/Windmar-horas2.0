import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: { "2xl": "1400px" },
    },
    extend: {
      colors: {
        // ── Windmar brand palette ──────────────────────────────────────────────
        windmar: {
          navy:   "#0D1654",
          blue:   "#1565C0",
          sky:    "#2196F3",
          orange: "#E88B0C",
          gold:   "#F5A623",
          light:  "#F4F6FB",
          gray:   "#5A6070",
        },

        // Brand primary — Windmar orange
        brand: {
          DEFAULT: "#E88B0C",
          50:  "#FEF4E3",
          100: "#FDE9C7",
          200: "#FBD28F",
          300: "#F9BB57",
          400: "#F5A623",
          500: "#E88B0C",
          600: "#C4730A",
          700: "#A05A08",
          800: "#7C4206",
          900: "#582A04",
        },

        // Sidebar — Windmar navy
        sidebar: {
          DEFAULT:    "#0D1654",
          foreground: "#FFFFFF",
          active:     "#E88B0C",
          hover:      "#131d6e",
          border:     "#1e2a7a",
        },

        // Stage colors
        stage: {
          won:         "#22C55E",
          engineering: "#2196F3",
          ntp:         "#E88B0C",
          warning:     "#EF4444",
        },

        // shadcn/ui CSS variable tokens
        border:     "hsl(var(--border))",
        input:      "hsl(var(--input))",
        ring:       "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT:    "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT:    "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT:    "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT:    "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT:    "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT:    "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT:    "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },

      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },

      fontFamily: {
        sans: [
          "var(--font-barlow)",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          '"Helvetica Neue"',
          "Arial",
          "sans-serif",
        ],
        bebas:     ["var(--font-bebas)", "sans-serif"],
        condensed: ["var(--font-barlow-condensed)", "sans-serif"],
      },

      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to:   { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to:   { height: "0" },
        },
        "slide-in-from-top": {
          from: { transform: "translateY(-100%)", opacity: "0" },
          to:   { transform: "translateY(0)",     opacity: "1" },
        },
        "rank-up": {
          "0%":   { transform: "translateY(8px)", opacity: "0" },
          "100%": { transform: "translateY(0)",   opacity: "1" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up":   "accordion-up 0.2s ease-out",
        "slide-in":       "slide-in-from-top 0.3s ease-out",
        "rank-up":        "rank-up 0.4s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
