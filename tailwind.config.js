import plugin from 'tailwindcss/plugin';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      // Animaciones de la Landing
      keyframes: {
        // Rosco de rubros: onda que sale de la foto al cambiar de rubro
        onda: {
          '0%': { transform: 'scale(1)', opacity: '0.8' },
          '100%': { transform: 'scale(1.5)', opacity: '0' },
        },
        // Carteles de "Lo que vas a saber": el ícono aparece con un rebote y
        // después cada animación se mueve al principio de la vuelta (4,5 s) y descansa
        pop: {
          '0%': { transform: 'scale(0.4)', opacity: '0' },
          '60%': { transform: 'scale(1.12)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        saltito: {
          '0%, 30%, 100%': { transform: 'translateY(0) scale(1, 1)' },
          '6%': { transform: 'translateY(0) scale(1.14, 0.86)' },
          '14%': { transform: 'translateY(-9px) scale(0.92, 1.1)' },
          '22%': { transform: 'translateY(0) scale(1.1, 0.9)' },
          '26%': { transform: 'translateY(-1px) scale(1, 1)' },
        },
        ingrediente: {
          '0%, 9%': { transform: 'translate(0, 4px) scale(0.3)', opacity: '0' },
          '16%': { opacity: '1' },
          '30%': { transform: 'translate(var(--tx), var(--ty)) scale(1)', opacity: '1' },
          '42%, 100%': { transform: 'translate(var(--tx), calc(var(--ty) + 8px)) scale(0.8)', opacity: '0' },
        },
        balanceo: {
          '0%, 30%, 100%': { transform: 'rotate(0deg)' },
          '5%': { transform: 'rotate(-20deg)' },
          '11%': { transform: 'rotate(15deg)' },
          '17%': { transform: 'rotate(-9deg)' },
          '23%': { transform: 'rotate(4deg)' },
        },
        giro: {
          '0%': { transform: 'rotate(0deg)' },
          '28%, 100%': { transform: 'rotate(360deg)' },
        },
        moneda: {
          '0%, 3%': { transform: 'translateY(-6px)', opacity: '0' },
          '9%': { transform: 'translateY(0)', opacity: '1' },
          '20%': { transform: 'translateY(13px)', opacity: '1' },
          '25%, 100%': { transform: 'translateY(15px)', opacity: '0' },
        },
        chanchito: {
          '0%, 20%, 34%, 100%': { transform: 'scale(1, 1)' },
          '24%': { transform: 'scale(1.15, 0.88)' },
          '29%': { transform: 'scale(0.95, 1.06)' },
        },
        avion: {
          '0%, 6%': { transform: 'translate(-6px, 6px) scale(0.5)', opacity: '0' },
          '12%': { transform: 'translate(0, 0) scale(1)', opacity: '1' },
          '32%, 100%': { transform: 'translate(22px, -22px) scale(0.9)', opacity: '0' },
        },
        hoja: {
          '0%, 4%, 22%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '9%': { transform: 'translateY(-3px) rotate(-6deg)' },
          '15%': { transform: 'translateY(0) rotate(3deg)' },
        },
        // Rosco: íconos de los costados que flotan
        flotar: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        // Login y Registro: entrada del formulario y cambio de paso (rápidas, no hacen esperar)
        entrada: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        paso: {
          '0%': { opacity: '0', transform: 'translateX(16px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        pasoAtras: {
          '0%': { opacity: '0', transform: 'translateX(-16px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        // Chat de la comunidad: puntitos de "escribiendo…"
        escribiendo: {
          '0%, 60%, 100%': { transform: 'translateY(0)', opacity: '0.45' },
          '30%': { transform: 'translateY(-3px)', opacity: '1' },
        },
      },
      animation: {
        onda: 'onda 900ms ease-out forwards',
        pop: 'pop 600ms cubic-bezier(0.34, 1.56, 0.64, 1) both',
        saltito: 'saltito 4.5s ease-in-out infinite',
        ingrediente: 'ingrediente 4.5s ease-out infinite',
        balanceo: 'balanceo 4.5s ease-in-out infinite',
        giro: 'giro 4.5s cubic-bezier(0.65, 0, 0.35, 1) infinite',
        moneda: 'moneda 4.5s ease-in infinite',
        chanchito: 'chanchito 4.5s ease-in-out infinite',
        avion: 'avion 4.5s ease-out infinite',
        hoja: 'hoja 4.5s ease-in-out infinite',
        escribiendo: 'escribiendo 1.2s ease-in-out infinite',
        flotar: 'flotar 6s ease-in-out infinite',
        entrada: 'entrada 350ms cubic-bezier(0.23, 1, 0.32, 1) both',
        paso: 'paso 280ms cubic-bezier(0.23, 1, 0.32, 1) both',
        pasoAtras: 'pasoAtras 280ms cubic-bezier(0.23, 1, 0.32, 1) both',
      },
      colors: {
        // Colores dinámicos que cambiarán según el tema
        primary: {
          50: 'rgb(var(--color-primary-50) / <alpha-value>)',
          100: 'rgb(var(--color-primary-100) / <alpha-value>)',
          200: 'rgb(var(--color-primary-200) / <alpha-value>)',
          300: 'rgb(var(--color-primary-300) / <alpha-value>)',
          400: 'rgb(var(--color-primary-400) / <alpha-value>)',
          500: 'rgb(var(--color-primary-500) / <alpha-value>)',
          600: 'rgb(var(--color-primary-600) / <alpha-value>)',
          700: 'rgb(var(--color-primary-700) / <alpha-value>)',
          800: 'rgb(var(--color-primary-800) / <alpha-value>)',
          900: 'rgb(var(--color-primary-900) / <alpha-value>)',
        },
        secondary: {
          50: 'rgb(var(--color-secondary-50) / <alpha-value>)',
          100: 'rgb(var(--color-secondary-100) / <alpha-value>)',
          200: 'rgb(var(--color-secondary-200) / <alpha-value>)',
          300: 'rgb(var(--color-secondary-300) / <alpha-value>)',
          400: 'rgb(var(--color-secondary-400) / <alpha-value>)',
          500: 'rgb(var(--color-secondary-500) / <alpha-value>)',
          600: 'rgb(var(--color-secondary-600) / <alpha-value>)',
          700: 'rgb(var(--color-secondary-700) / <alpha-value>)',
          800: 'rgb(var(--color-secondary-800) / <alpha-value>)',
          900: 'rgb(var(--color-secondary-900) / <alpha-value>)',
        }
      }
    },
  },
  plugins: [
    // Login y Registro: tamaños según el alto de la pantalla, para que nunca haya que scrollear.
    // Van como variantes propias y no en theme.screens: si se agregan pantallas "raw" ahí,
    // Tailwind deja de generar min-[...] y max-[...], que usa la barra de la Landing.
    plugin(({ addVariant }) => {
      // Compu o notebook con poca altura (ej. 1366x768 con las barras del navegador): todo un poco más compacto
      addVariant('pcbaja', '@media (min-width: 1024px) and (max-height: 780px)');
      // Celular bajito (ej. un Android chico): idem
      addVariant('celbajo', '@media (max-width: 1023px) and (max-height: 700px)');
      // Celular muy bajito (iPhone SE con las barras de Safari abiertas): todavía más compacto
      addVariant('celmuybajo', '@media (max-width: 1023px) and (max-height: 600px)');
      // Pantalla grande y alta: todo más grande
      addVariant('grande', '@media (min-width: 1536px) and (min-height: 980px)');
    }),
  ],
}