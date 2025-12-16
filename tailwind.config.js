import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{svelte,js,ts}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#070812',
          900: '#0b0d1f',
          800: '#10142a'
        }
      },
      boxShadow: {
        neon: '0 0 0 1px rgba(56,189,248,.35), 0 0 30px rgba(168,85,247,.18)'
      }
    }
  },
  plugins: [forms]
};

