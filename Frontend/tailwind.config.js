import flowbitePlugin from 'flowbite/plugin';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    'node_modules/flowbite-react/lib/esm/**/*.js',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'Noto Sans', 'sans-serif'],
        tangerine: ['Tangerine'],
        cinzel: ['Cinzel'],
        Lavish: ['sans-serif'],
      },
       colors: {
        primaryYellow: "#FAD007",   // for buttons
        primaryBlack: "#161616",  // for backgrounds
        lightgray:   "#2A2A2A",    
        textPrimary:"#EFF5FF",
        textSecondary:"#9CA3AF"
      },
    },
  },
  plugins: [flowbitePlugin],
};
