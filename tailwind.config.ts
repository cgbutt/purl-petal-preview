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
        cream: "#FAEED8",
        charcoal: "#281C17",
        "charcoal-muted": "#594238",
        "charcoal-light": "#665045",
        "brand-red": "#852F27",
        "brand-red-hover": "#67241E",
        "brand-neutral": "#F2DFC0",
        "brand-border": "#BFA488",
        "brand-border-subtle": "#E7D4B8",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Cormorant Garamond", "Garamond", "Georgia", "serif"],
        sans: ["var(--font-sans)", "Plus Jakarta Sans", "Inter", "system-ui", "sans-serif"],
      },
      borderRadius: {
        editorial: "2px",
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
