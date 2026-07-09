/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Paleta acolhedora: amarelo (primaria), branco e cinza claro.
        // Os tons 700/800/900 tem contraste >= 4.5:1 com branco (WCAG AA),
        // usados para texto e fundo de botao. Os tons 50-400 sao decorativos.
        amenm: {
          50: '#fffdf2',
          100: '#fff9d6',
          200: '#fff0a8',
          300: '#ffe470',
          400: '#ffd432',
          500: '#f5bd0a', // amarelo vivo (decorativo, nao para texto)
          600: '#c98e07',
          700: '#8f6205', // texto sobre fundo claro (>= 4.5:1)
          800: '#7a4d10', // fundo de botao com texto branco (>= 4.5:1)
          900: '#5f3c0c', // texto/titulo forte
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
      },
    },
  },
  plugins: [],
}
