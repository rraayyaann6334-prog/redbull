/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#050505',
        carbon: '#111111',
        crimson: '#E31837',
        electric: '#064DFF',
        cream: '#E8DFC9',
        silver: '#C8C8C8',
      },
      fontFamily: {
        display: ['"Anton"', '"Oswald"', 'sans-serif'],
        editorial: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Space Grotesk"', '"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};

