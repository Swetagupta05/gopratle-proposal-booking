/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
    './features/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#0D1117',
          900: '#141923',
          800: '#1F2733',
          700: '#333C4A',
          600: '#495261',
          500: '#646E7D',
        },
        ivory: {
          50: '#FCFBF8',
          100: '#F6F3EC',
          200: '#ECE7DC',
          300: '#DDD6C8',
        },
        signal: {
          coral: '#D94326',
          'coral-soft': '#FCECE8',
          emerald: '#116B43',
          'emerald-soft': '#E7F4ED',
          amber: '#A86209',
          'amber-soft': '#FDF3E1',
          cobalt: '#1D4ED8',
          'cobalt-soft': '#EBF1FD',
        },
      },
      fontFamily: {
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
    },
  },
  plugins: [],
};
