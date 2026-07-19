/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: {
          950: "#0A1418",
          900: "#0F1E22",
          800: "#17282D",
        },
        brand: {
          blue: "#17C7B4", // teal — secondary accent (dispatch, links)
          indigo: "#FF6452", // coral — primary gradient start
          violet: "#FFB238", // amber/gold — primary gradient end
          fuchsia: "#E84393", // magenta — tertiary accent
        },
      },
      backgroundImage: {
        "app-gradient":
          "radial-gradient(1200px 600px at 10% -10%, rgba(255,100,82,0.20), transparent), radial-gradient(1000px 500px at 100% 0%, rgba(23,199,180,0.16), transparent), linear-gradient(180deg, #0A1418 0%, #0F1E22 50%, #142226 100%)",
      },
      boxShadow: {
        glass: "0 8px 32px rgba(0,0,0,0.35)",
        glow: "0 0 0 1px rgba(255,100,82,0.4), 0 0 24px rgba(255,140,60,0.25)",
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
