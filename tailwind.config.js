/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Chakra Petch"', '"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        pitch: {
          950: '#040812',
          900: '#081022',
          800: '#0f1b38',
        },
        floodlight: {
          cyan: '#22d3ee',
          gold: '#fbbf24',
          emerald: '#10b981',
          crimson: '#f43f5e',
        },
      },
    },
  },
  plugins: [],
};
