import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#1f2933",
        line: "#d9e2ec",
        mist: "#f5f7fa",
        pine: "#23675b",
        coral: "#d85b45",
        skywash: "#e9f4ff",
        honey: "#f5b94e"
      },
      boxShadow: {
        soft: "0 18px 50px rgba(31, 41, 51, 0.08)"
      }
    }
  },
  plugins: []
};

export default config;
