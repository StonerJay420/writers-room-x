/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          default: '#0B0C10',
          panel: 'rgba(13,14,20,0.7)',
        },
        text: {
          primary: '#E6E6F0',
          muted: '#A0A3B1',
        },
        accent: {
          primary: '#8A2BE2',
          secondary: '#00FFFF',
        },
        success: '#39FF14',
        error: '#E0115F',
        warning: '#FFB000',
      },
    },
  },
  plugins: [],
};