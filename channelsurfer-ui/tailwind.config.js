/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        whatsapp: {
          bg: '#0B141A',
          sidebar: '#111B21',
          chatbg: '#0B141A',
          green: '#00A884',
          'green-hover': '#008069',
          input: '#2A3942',
          'input-text': '#E9EDEF',
          bubble: '#005C4B',
          'bubble-sent': '#005C4B',
          'bubble-received': '#1F2C33',
          text: '#E9EDEF',
          'text-secondary': '#8696A0',
          'icon-green': '#00A884',
          header: '#202C33',
          'online-dot': '#31A24C',
        }
      },
      fontFamily: {
        'whatsapp': ['Segoe UI', 'Helvetica Neue', 'sans-serif']
      }
    },
  },
  plugins: [],
}
