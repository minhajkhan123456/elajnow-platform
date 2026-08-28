import type { Config } from "tailwindcss";

const config: Config = {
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
        primary: {
          50: "#eef4ff",
          100: "#dae8ff",
          200: "#b7d2ff",
          300: "#84b1ff",
          400: "#4a85ff",
          500: "#1e5aef",
          600: "#0f3fc7",
          700: "#0d329e",
          800: "#0f2c7d",
          900: "#0b1f5c",
          950: "#08123a",
        },
        secondary: {
          50: "#ecfdf5",
          100: "#d1fae5",
          200: "#a7f3d0",
          300: "#6ee7b7",
          400: "#34d399",
          500: "#0d9f6e",
          600: "#047d57",
          700: "#036347",
          800: "#054e3b",
          900: "#054032",
          950: "#02231c",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
