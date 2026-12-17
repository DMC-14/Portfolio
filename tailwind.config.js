/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
      },
      colors: {
        surface: 'var(--surface)',
        'surface-card': 'var(--surface-card)',
        'surface-low': 'var(--surface-low)',
        'surface-mid': 'var(--surface-mid)',
        'on-surface': 'var(--on-surface)',
        'on-surface-variant': 'var(--on-surface-variant)',
        accent: '#FF7A00',
        'accent-text': 'var(--accent-text)',
        'action-inverse': 'var(--action-inverse)',
        'on-action-inverse': 'var(--on-action-inverse)',
      },
      borderRadius: {
        DEFAULT: '12px',
        lg: '24px',
        xl: '32px',
      },
      transitionTimingFunction: {
        editorial: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
