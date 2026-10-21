/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"Space Grotesk"', 'monospace'],
      },
      colors: {
        ink: {
          950: '#070b14',
          900: '#0a1120',
          800: '#0f1828',
          700: '#16203a',
          600: '#1e2c4a',
          500: '#2a3a5c',
          400: '#3a4d72',
        },
        brand: {
          50: '#ecfdf9',
          100: '#d1faf0',
          200: '#a6f2e0',
          300: '#6ee6cb',
          400: '#34d3ad',
          500: '#10b889',
          600: '#059267',
          700: '#047851',
          800: '#065f43',
          900: '#064e3b',
        },
        accent: {
          400: '#fbbf6a',
          500: '#f59e2c',
          600: '#d97a13',
        },
        signal: {
          up: '#34d3ad',
          down: '#fb7185',
          warn: '#fbbf6a',
          info: '#60a5fa',
        },
      },
      boxShadow: {
        glass: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 8px 30px -8px rgba(0,0,0,0.6)',
        glow: '0 0 0 1px rgba(52,211,173,0.18), 0 0 28px -6px rgba(52,211,173,0.35)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-right': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'grow-width': {
          '0%': { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.4s ease-out',
        'slide-in-right': 'slide-in-right 0.35s cubic-bezier(0.22,1,0.36,1)',
        'grow-width': 'grow-width 0.6s cubic-bezier(0.22,1,0.36,1)',
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
