/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./app/components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        glamora: {
          primary: "#7a0019",
          accent: "#d4af37",
          soft: "#f8f6f4",
          dark: "#1a1a1a",
        },
      },
    },
  },
  plugins: [],
};
