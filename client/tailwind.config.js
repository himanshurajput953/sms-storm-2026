/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        cyber: {
          obsidian: '#04070f',
          navy: '#0a1124',
          surface: '#0f172a',
          cyan: '#22d3ee',
          blue: '#3b82f6',
          purple: '#a855f7',
        },
      },
      boxShadow: {
        'neon-cyan': '0 0 24px -4px rgba(34, 211, 238, 0.35)',
        'neon-purple': '0 0 24px -4px rgba(168, 85, 247, 0.35)',
        'neon-blue': '0 0 24px -4px rgba(59, 130, 246, 0.35)',
      },
    },
  },
  plugins: [],
};
