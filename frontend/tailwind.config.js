/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: '#0f172a',      // Rich slate background
          card: '#1e293b',      // Slate card background
          accent: '#10b981',    // Vibrant emerald green
          rose: '#ef4444',      // Soft red/rose for low attendance alerts
          amber: '#f59e0b'      // Warm amber for late markings
        }
      }
    },
  },
  plugins: [],
}
