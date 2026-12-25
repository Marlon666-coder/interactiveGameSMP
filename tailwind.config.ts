import type { Config } from 'tailwindcss';

/**
 * Identitas visual MATHVERSE: buku kotak-kotak matematika yang hidup.
 * Biru = seragam putih-biru SMP, kapur = kapur tulis/koin, koreksi = pena merah guru.
 */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        tinta: { DEFAULT: '#13215C', soft: '#4A5A94', deep: '#0B1540' },
        biru: {
          50: '#EEF3FF', 100: '#DDE7FF', 200: '#BCCEFF', 300: '#8FACFF', 400: '#5F83F8',
          500: '#365CE8', 600: '#2645C6', 700: '#1E379B', 800: '#192D7C', 900: '#142360',
        },
        kapur: { 100: '#FFF4D1', 200: '#FFE596', 300: '#FFD554', 400: '#FFC524', 500: '#F0A800', 600: '#B87900' },
        daun: { 100: '#D9F6E6', 200: '#A9E9C6', 400: '#37C680', 500: '#1BAF68', 600: '#0F8650' },
        koreksi: { 100: '#FFE2E6', 200: '#FFBCC5', 400: '#FA6478', 500: '#E83F57', 600: '#BD2740' },
        langit: { 100: '#DDF4FF', 200: '#B2E5FF', 300: '#7FD2FB', 400: '#43BAF0', 500: '#189BD8', 600: '#0F79AC' },
        ungu: { 100: '#ECE4FF', 400: '#9B78F8', 500: '#7C52EC', 600: '#5F37C9' },
        kertas: { DEFAULT: '#F8FBFF', garis: '#D8E5F9', tepi: '#C3D3EF' },
      },
      fontFamily: {
        judul: ['"Unbounded Variable"', 'system-ui', 'sans-serif'],
        sans: ['"Lexend Variable"', 'system-ui', 'sans-serif'],
        rumus: ['"STIX Two Text"', '"Cambria Math"', 'Georgia', 'serif'],
      },
      boxShadow: {
        blok: '0 4px 0 0 var(--tepi, #C3D3EF)',
        'blok-lg': '0 7px 0 0 var(--tepi, #C3D3EF)',
        'blok-tekan': '0 1px 0 0 var(--tepi, #C3D3EF)',
      },
      borderRadius: { blok: '10px', papan: '16px' },
      keyframes: {
        muncul: { from: { opacity: '0', transform: 'translateY(10px) scale(.985)' }, to: { opacity: '1', transform: 'none' } },
        pudar: { from: { opacity: '0' }, to: { opacity: '1' } },
        pantul: { '0%': { transform: 'scale(.6)', opacity: '0' }, '60%': { transform: 'scale(1.08)', opacity: '1' }, '100%': { transform: 'scale(1)' } },
        goyang: { '0%,100%': { transform: 'translateX(0)' }, '20%,60%': { transform: 'translateX(-7px)' }, '40%,80%': { transform: 'translateX(7px)' } },
        tulis: { from: { clipPath: 'inset(0 100% 0 0)' }, to: { clipPath: 'inset(0 0 0 0)' } },
        jatuh: { from: { transform: 'translateY(-20px) rotate(0)', opacity: '1' }, to: { transform: 'translateY(var(--y,70vh)) translateX(var(--x,0)) rotate(var(--r,360deg))', opacity: '0' } },
        putar: { to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        muncul: 'muncul .28s cubic-bezier(.2,.8,.2,1) both',
        pudar: 'pudar .2s ease-out both',
        pantul: 'pantul .45s cubic-bezier(.2,.8,.2,1) both',
        goyang: 'goyang .4s ease-in-out',
        tulis: 'tulis .55s ease-out both',
        jatuh: 'jatuh 1.6s ease-in forwards',
        putar: 'putar 1s linear infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
