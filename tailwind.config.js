module.exports = {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./pages/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#2F3A4A',
        'accent-blue': '#2A5DB0',
        'light-bg': '#FFFCF6',
        'dark-bg': '#0B0F14',
        'muted-text': '#5F6B76',
        'light-border': '#E4DECF',
      }
    },
  },
  plugins: [],
}
