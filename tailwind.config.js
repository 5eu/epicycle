/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        blueprint: {
          bg: '#0a1628',
          paper: '#0d2137',
          grid: '#1a3a5c',
          line: '#4a9eff',
          accent: '#00e5ff',
          white: '#e8f0ff',
          dim: '#3d6a99',
          warm: '#ff9f43',
        }
      },
      fontFamily: {
        display: ['"Cutive Mono"', 'monospace'],
        body: ['"Source Code Pro"', 'monospace'],
        math: ['"Crimson Pro"', 'serif'],
      }
    }
  },
  plugins: []
}
