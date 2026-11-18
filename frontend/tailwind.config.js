/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        brand: {
          50:  '#F2F9FF',
          100: '#E8F4FF', // Reference soft light blue
          200: '#C8E6FE',
          300: '#93D2FD',
          400: '#5CC0FB',
          500: '#35ADFA', // Reference primary bright blue
          600: '#1D96E8',
          700: '#107AC8',
          800: '#1263A1',
          900: '#144F80',
          950: '#0E2E4D',
        },
        aqua: {
          100: '#E1F6F8',
          200: '#BCEBF0',
          300: '#8ADCE4',
          400: '#78D2DB', // Reference hero aqua banner
          500: '#49BECB',
        },
        ink: {
          DEFAULT: '#292B31', // Reference crisp dark charcoal text
          muted:   '#666C78',
          light:   '#949BA8',
        },
        pharmacy: {
          primary:   '#35ADFA',
          hover:     '#1D96E8',
          light:     '#E8F4FF',
          secondary: '#10B981',
          accent:    '#F59E0B',
          dark:      '#292B31',
        },
        mint: {
          50:  '#F4FAFF',
          100: '#E8F4FF',
          200: '#C8E6FE',
        },
      },
      boxShadow: {
        'soft': '0 2px 10px -2px rgba(41, 43, 49, 0.05), 0 1px 3px rgba(53, 173, 250, 0.06)',
        'card': '0 4px 16px -4px rgba(41, 43, 49, 0.06), 0 1px 4px rgba(41, 43, 49, 0.03)',
        'card-hover': '0 14px 32px -6px rgba(53, 173, 250, 0.18), 0 4px 12px -2px rgba(41, 43, 49, 0.06)',
        'drawer': '-8px 0 36px rgba(41, 43, 49, 0.16)',
        'elevated': '0 20px 44px -12px rgba(53, 173, 250, 0.22)',
      },
      borderRadius: {
        'xl': '0.75rem',
        '2xl': '1rem',
        '3xl': '1.375rem',
      }
    },
  },
  plugins: [],
}
