/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: '#0a0e17',
          surface: '#0d1220',
          card: '#111827',
          border: 'rgba(0,245,196,0.15)',
          neon: '#00f5c4',
          blue: '#00c3ff',
          red: '#ff4d6d',
          amber: '#ffb347',
          purple: '#a78bfa',
          green: '#00f5c4',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'monospace'],
        heading: ['Syne', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
};
