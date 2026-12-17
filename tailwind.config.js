/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        lavender: {
          mist: '#FAF6FF',
          soft: '#EDE2FF',
          bloom: '#D8BFFF',
          royal: '#A67CE2',
        },
        plum: {
          velvet: '#4A2B5F',
          deep: '#2C163E',
        },
        champagne: {
          cream: '#FBF6EE',
          gold: '#D8B15A',
        },
      },
    },
  },
  plugins: [],
};
