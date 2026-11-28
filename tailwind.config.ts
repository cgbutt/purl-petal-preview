import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: "#FCFBF9",
        charcoal: "#252421",
        "charcoal-muted": "#6E6B65",
        "charcoal-light": "#96928B",
        "brand-red": "#B51F2A",
        "brand-red-hover": "#981720",
        "brand-neutral": "#F0EFED",
        "brand-border": "#E7E5E0",
        "brand-border-subtle": "#F2F0EC",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Cormorant Garamond", "Garamond", "Georgia", "serif"],
        sans: ["var(--font-sans)", "Plus Jakarta Sans", "Inter", "system-ui", "sans-serif"],
      },
      borderRadius: {
        editorial: "16px",
      },
      boxShadow: {
        subtle: "0 2px 10px rgba(37, 36, 33, 0.04)",
        card: "0 4px 20px rgba(37, 36, 33, 0.03)",
        drawer: "-4px 0 30px rgba(37, 36, 33, 0.08)",
      },
    },
  },
  plugins: [],
} satisfies Config;
