/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#080a0f",
        panel: "rgba(18, 22, 30, 0.72)",
        line: "rgba(255, 255, 255, 0.12)",
        signal: "#5eead4",
        amberline: "#f59e0b",
        rosewire: "#fb7185"
      },
      boxShadow: {
        glow: "0 0 45px rgba(94, 234, 212, 0.16)"
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "Segoe UI", "Arial"],
        mono: ["JetBrains Mono", "Consolas", "ui-monospace", "monospace"]
      }
    }
  },
  plugins: []
};

