/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        pharmacy: {
          primary:   '#0284c7', // trustworthy clinical blue
          secondary: '#10b981', // healing emerald/mint
          accent:    '#f43f5e', // rx red
          dark:      '#0f172a',
        },
        medical: {
          50:  '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
          950: '#082f49',
        },
        mint: {
          50:  '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        sage: {
          50:  '#f4f7f5',
          100: '#e3ece6',
          200: '#c7d9cc',
          300: '#a3beaa',
          500: '#6b8f78',
          600: '#557460',
          700: '#455d4d',
        },
        rx: {
          50:  '#fff1f2',
          100: '#ffe4e6',
          500: '#f43f5e',
          600: '#e11d48',
          700: '#be123c',
        }
      },
      boxShadow: {
        'card': '0 2px 10px rgba(15, 23, 42, 0.05)',
        'card-hover': '0 14px 34px -4px rgba(15, 23, 42, 0.12)',
        'drawer': '-8px 0 35px rgba(15, 23, 42, 0.18)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      }
    },
  },
  plugins: [],
}
