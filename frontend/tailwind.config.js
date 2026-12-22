import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    path.resolve(__dirname, 'index.html'),
    path.resolve(__dirname, 'src/**/*.{js,jsx}'),
  ],
  theme: {
    extend: {
      colors: {
        ink: '#11100D',
        mist: '#F5F1E8',
        gold: {
          50: '#FBF7EC',
          100: '#F4EBD5',
          200: '#E8D8B5',
          300: '#D8C08A',
          400: '#C6A86B',
          500: '#AF8D4F',
          600: '#8E6D39',
          700: '#6E512B',
          800: '#4B391F',
          900: '#2F2416',
        },
        slate: {
          50: '#FBFAF7',
          100: '#F4F1EA',
          200: '#E6E0D4',
          300: '#D5CCBC',
          400: '#B6AA96',
          500: '#8E8270',
          600: '#716656',
          700: '#574E42',
          800: '#3E382F',
          900: '#28241E',
          950: '#171510',
        },
      },
      fontFamily: {
        sans: ['Manrope', 'Segoe UI', 'sans-serif'],
        display: ['Playfair Display', 'Cormorant Garamond', 'Georgia', 'serif'],
      },
      boxShadow: {
        glow: '0 0 48px rgba(198, 168, 107, 0.28)',
      },
    },
  },
  plugins: [],
}
