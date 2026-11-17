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
          primary:   '#0f766e', // deep teal
          hover:     '#115e59', // deeper teal
          light:     '#f0fdfa', // soft mint/teal tint
          secondary: '#10b981', // clinical mint
          accent:    '#d97706', // restrained warm amber
          dark:      '#0f172a', // crisp dark readable text
        },
        teal: {
          50:  '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
          950: '#042f2e',
        },
        medical: {
          50:  '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
          950: '#042f2e',
        },
        mint: {
          50:  '#f7fbf9',
          100: '#e6f7f0',
          200: '#cbf0df',
          300: '#9ee3c4',
          400: '#64cea2',
          500: '#34b382',
          600: '#24956a',
          700: '#1e7756',
          800: '#1c5e46',
          900: '#194d3a',
        },
        warm: {
          50:  '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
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
        'soft': '0 2px 8px -1px rgba(15, 118, 110, 0.06), 0 1px 3px rgba(0, 0, 0, 0.04)',
        'card': '0 2px 12px -2px rgba(15, 23, 42, 0.05), 0 1px 3px rgba(15, 118, 110, 0.04)',
        'card-hover': '0 14px 34px -4px rgba(15, 118, 110, 0.12), 0 4px 12px -2px rgba(15, 23, 42, 0.06)',
        'drawer': '-8px 0 35px rgba(15, 23, 42, 0.18)',
        'elevated': '0 20px 40px -12px rgba(15, 118, 110, 0.15)',
      },
      borderRadius: {
        'xl': '0.875rem',
        '2xl': '1.125rem',
        '3xl': '1.5rem',
      }
    },
  },
  plugins: [],
}
