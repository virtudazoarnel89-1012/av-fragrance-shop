/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { fontFamily: { serif: ["'Cormorant Garamond'", "Georgia", "serif"], sans: ["Inter", "system-ui", "sans-serif"] } } },
  plugins: [],
};
