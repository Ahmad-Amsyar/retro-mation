/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./*.html",
    "./_layouts/**/*.html",
    "./_includes/**/*.html",
    "./assets/js/**/*.js",
  ],
  theme: {
    extend: {
      colors: {
        "retro-bg": "#F9EECE",
        "retro-text": "#010002",
        "retro-neon-pink": "#D13328",
        "retro-neon-cyan": "#007AB3",
        "retro-neon-yellow": "#F6CB0B",
        "retro-accent": "#D13328",
      },
    },
  },
  plugins: [],
};
