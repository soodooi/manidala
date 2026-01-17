/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2A3B4C',
          50: '#E8EBED',
          100: '#D1D7DB',
          200: '#A3AFB7',
          300: '#758793',
          400: '#475F6F',
          500: '#2A3B4C',
          600: '#222F3D',
          700: '#19232E',
          800: '#11171E',
          900: '#080B0F',
        },
        gray: {
          50: '#F5F5F5',
          100: '#E0E0E0',
          200: '#CCCCCC',
          300: '#999999',
          400: '#666666',
          500: '#333333',
          600: '#2A2A2A',
          700: '#1F1F1F',
          800: '#141414',
          900: '#0A0A0A',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
