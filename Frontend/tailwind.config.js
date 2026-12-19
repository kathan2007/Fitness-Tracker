/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#090E1A',
          900: '#0F172A',
          800: '#1E293B',
          700: '#334155',
        },
        brand: {
          orange: '#F97316',
          blue: '#2563EB',
        },
        hero: {
          goku: '#F59E0B',
          thor: '#EF4444',
          toji: '#94A3B8',
          hulk: '#22C55E',
          ironman: '#DC2626',
          saitama: '#EAB308',
        },
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'Oswald', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'glass-3d':
          '0 20px 45px -12px rgba(2, 6, 23, 0.78), 0 4px 14px -2px rgba(2, 6, 23, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.14)',
        'depth-btn':
          '0 10px 24px -6px rgba(249, 115, 22, 0.45), 0 4px 0 0 rgba(154, 52, 18, 0.95)',
      },
    },
  },
  plugins: [],
};
