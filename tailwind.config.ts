import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: { extend: { colors: { ink: "#15233b", muted: "#718096", brand: "#635bff", mint: "#c9f7e8" }, boxShadow: { soft: "0 12px 36px rgba(31,45,75,.08)" } } },
  plugins: []
};
export default config;
