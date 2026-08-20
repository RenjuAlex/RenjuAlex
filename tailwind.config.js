/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef8ff",
          100: "#d9eeff",
          200: "#bce1ff",
          300: "#8eceff",
          400: "#58b0ff",
          500: "#328dff",
          600: "#1b6ef5",
          700: "#1458e1",
          800: "#1748b6",
          900: "#193f8f",
        },
      },
      boxShadow: {
        card: "0 20px 50px -24px rgb(15 23 42 / 0.35)",
        glow: "0 0 0 4px rgb(27 110 245 / 0.12)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        pop: {
          from: { opacity: "0", transform: "scale(0.96)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.35s ease-out",
        pop: "pop 0.2s ease-out",
      },
    },
  },
  plugins: [],
};
