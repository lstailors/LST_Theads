import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        surface: "#141820",
        card: "#1A1F2B",
        border: "#252B3B",
        gold: "#C9A96E",
        "gold-bright": "#E4C98A",
        "text-primary": "#E8E4DC",
        "text-dim": "#7A7568",
        accent: {
          green: "#34D399",
          red: "#F87171",
          blue: "#60A5FA",
          amber: "#FBBF24",
          purple: "#A78BFA",
        },
      },
      fontFamily: {
        serif: ["Playfair Display", "Georgia", "serif"],
        sans: ["DM Sans", "system-ui", "sans-serif"],
        mono: ["IBM Plex Mono", "monospace"],
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
