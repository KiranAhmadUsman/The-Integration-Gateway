/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#20252d',
        muted: '#667085',
        line: '#d8dee7',
        brand: '#167569',
      },
    },
  },
  plugins: [],
};
