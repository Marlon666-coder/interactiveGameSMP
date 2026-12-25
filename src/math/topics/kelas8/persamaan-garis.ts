import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { expr, fmt, frs, gcd, lin, par, pt } from '../../format';

const eq = (m: number, c: number) => `$y = ${lin(m, c)}$`;
/** y = (n/d)x + c dengan gradien pecahan. */
const eqf = (n: number, d: number, c: number) => {
  const [a, b] = [n / gcd(n, d), d / gcd(n, d)];
  if (b === 1) return eq(a, c);
  return `$y = ${frs(a, b)}x${c ? ` ${c < 0 ? '−' : '+'} ${fmt(Math.abs(c))}` : ''}$`;
};

export default topic('persamaan-garis', 8, 'Persamaan Garis Lurus', 'Gradien, titik potong, dan persamaan garis.', [
  num('gradien', 'easy', (r) => {
    const m = r.nonZero(-9, 9);
    const c = r.nonZero(-9, 9);
    return { q: `Berapa gradien garis ${eq(m, c)}?`, a: m, ex: ['Pada bentuk $y = mx + c$, gradiennya adalah $m$.', `Koefisien $x$ adalah $${fmt(m)}$, jadi gradiennya $${fmt(m)}$.`] };
  }),
  num('potong-y', 'easy', (r) => {
    const m = r.nonZero(-3, 3);
    const c = r.nonZero(-4, 4);
    return { q: 'Garis pada gambar memotong sumbu-Y di $(0, c)$. Berapa nilai $c$?', fig: { k: 'plane', lines: [{ m, c }], range: 6 }, a: c, ex: ['Titik potong dengan sumbu-Y terjadi saat $x = 0$.', `Garis memotong sumbu-Y di $(0, ${fmt(c)})$, jadi $c = ${fmt(c)}$.`] };
  }),
  tf('melalui-titik', 'easy', (r) => {
    const m = r.nonZero(-4, 5);
    const c = r.nonZero(-7, 7);
    const x = r.nonZero(-4, 5);
    const yes = r.bool();
    const y = m * x + c + (yes ? 0 : r.pick([-2, -1, 1, 2]));
    return { q: `Garis ${eq(m, c)} melalui titik $${pt(x, y)}$.`, a: yes, ex: [`Masukkan $x = ${fmt(x)}$: $y = ${fmt(m)} × ${par(x)} ${c < 0 ? '−' : '+'} ${Math.abs(c)} = ${fmt(m * x + c)}$.`, yes ? 'Sama dengan ordinat titiknya, jadi benar.' : `Ordinat titiknya ${fmt(y)}, tidak sama, jadi salah.`] };
  }),
  speed('kilat-arah', 'easy', (r) => {
    const m = r.nonZero(-6, 6);
    const c = r.nonZero(-9, 9);
    const says = r.bool();
    return { q: `Garis ${eq(m, c)} ${says ? 'naik' : 'turun'} dari kiri ke kanan.`, a: m > 0 === says, ex: [`Gradiennya $${fmt(m)}$ (${m > 0 ? 'positif' : 'negatif'}), jadi garisnya ${m > 0 ? 'naik' : 'turun'}.`] };
  }),
  num('gradien-dua-titik', 'medium', (r) => {
    const m = r.nonZero(-5, 5);
    const dx = r.int(2, 5);
    const x = r.int(-4, 3);
    const y = r.int(-6, 6);
    return { q: `Berapa gradien garis yang melalui A$${pt(x, y)}$ dan B$${pt(x + dx, y + m * dx)}$?`, a: m, ex: ['Gradien $= \\frac{y_2 − y_1}{x_2 − x_1}$.', `$= \\frac{${fmt(y + m * dx)} − ${par(y)}}{${fmt(x + dx)} − ${par(x)}} = \\frac{${fmt(m * dx)}}{${dx}} = ${fmt(m)}$.`] };
  }),
  mc('titik-gradien', 'medium', (r) => {
    const m = r.pick([-4, -3, -2, 2, 3, 4, 5]);
    const x = r.nonZero(-4, 4);
    const y = r.nonZero(-7, 7);
    const c = y - m * x;
    return { q: `Persamaan garis dengan gradien $${fmt(m)}$ yang melalui titik $${pt(x, y)}$ adalah …`, a: eq(m, c), x: [eq(m, -c || 3), eq(m, y), eq(-m, c), eq(m, y + m * x), eq(m, c + 1)], ex: ['Gunakan $y − y_1 = m(x − x_1)$.', `$y − ${par(y)} = ${fmt(m)}(x − ${par(x)})$.`, `Setelah dirapikan: ${eq(m, c)}.`] };
  }),
  mc('gradien-umum', 'medium', (r) => {
    let a = r.int(2, 9);
    const b = r.int(2, 6);
    while (gcd(a, b) !== 1) a = r.int(2, 9);
    const s = r.pick([-1, 1]);
    const c = r.nonZero(-12, 12);
    return { q: `Gradien garis $${expr([a, 'x'], [s * b, 'y'], [c, ''])} = 0$ adalah …`, a: `$${frs(-a, s * b)}$`, x: [`$${frs(a, s * b)}$`, `$${frs(-b, s * a)}$`, `$${frs(b, s * a)}$`, `$${frs(c, b)}$`], ex: ['Ubah ke bentuk $y = mx + c$, atau gunakan $m = −\\frac{a}{b}$ untuk $ax + by + c = 0$.', `Di sini $a = ${a}$ dan $b = ${fmt(s * b)}$.`, `$m = ${frs(-a, s * b)}$.`] };
  }),
  match('jodoh-gradien', 'medium', (r) => ({
    q: 'Jodohkan persamaan garis dengan gradiennya.',
    pairs: r.sample([-5, -4, -3, -2, 2, 3, 4, 5, 6], 4).map((m, i): [string, string] => {
      const c = r.nonZero(-9, 9);
      return [i % 2 ? `$${expr([-m, 'x'], [1, 'y'])} = ${fmt(c)}$` : eq(m, c), `$${fmt(m)}$`];
    }),
    ex: [],
  })),
  mc('sejajar', 'hard', (r) => {
    const m = r.pick([-3, -2, 2, 3, 4]);
    const c0 = r.nonZero(-9, 9);
    const x = r.nonZero(-4, 4);
    const y = r.nonZero(-7, 7);
    const c = y - m * x;
    return { q: `Persamaan garis yang **sejajar** dengan ${eq(m, c0)} dan melalui $${pt(x, y)}$ adalah …`, a: eq(m, c), x: [eqf(-1, m, y), eq(-m, y + m * x), eq(m, c0 === c ? c + 2 : c0), eq(m, c + m)], ex: ['Garis yang sejajar punya gradien yang sama.', `Gradiennya $${fmt(m)}$ dan melalui $${pt(x, y)}$: $c = ${fmt(y)} − ${par(m)} × ${par(x)} = ${fmt(c)}$.`, `Persamaannya ${eq(m, c)}.`] };
  }),
  mc('tegak-lurus', 'hard', (r) => {
    const m = r.pick([-4, -3, -2, 2, 3, 4]);
    const c0 = r.nonZero(-9, 9);
    const c = r.nonZero(-6, 6);
    return { q: `Persamaan garis yang **tegak lurus** dengan ${eq(m, c0)} dan melalui $(0, ${fmt(c)})$ adalah …`, a: eqf(-1, m, c), x: [eqf(1, m, c), eq(m, c), eq(-m, c), eqf(-1, m, c0 === c ? c + 1 : c0)], ex: ['Hasil kali gradien dua garis yang tegak lurus adalah $−1$.', `Gradiennya $−1 : ${par(m)} = ${frs(-1, m)}$.`, `Karena melalui $(0, ${fmt(c)})$, persamaannya ${eqf(-1, m, c)}.`] };
  }),
  num('ordinat-hilang', 'hard', (r) => {
    const m = r.nonZero(-4, 4);
    const x1 = r.int(-3, 1);
    const y1 = r.int(-6, 6);
    const d1 = r.int(1, 3);
    const d2 = d1 + r.int(1, 4);
    return { q: `Titik $${pt(x1, y1)}$, $${pt(x1 + d1, y1 + m * d1)}$, dan $(${fmt(x1 + d2)}, k)$ terletak pada satu garis lurus. Berapa nilai $k$?`, a: y1 + m * d2, ex: [`Gradien dari dua titik pertama: $\\frac{${fmt(y1 + m * d1)} − ${par(y1)}}{${d1}} = ${fmt(m)}$.`, `Dari titik pertama ke titik ketiga $x$ bertambah ${d2}.`, `$k = ${fmt(y1)} + ${par(m)} × ${d2} = ${fmt(y1 + m * d2)}$.`] };
  }),
  story('tangki-air', 'hard', (r) => {
    const rate = r.int(3, 8);
    const start = r.int(4, 9) * 10;
    const t = r.int(5, 12);
    return { q: `Tangki berisi ${start + rate * 2} liter air setelah keran dibuka 2 menit dan ${start + rate * 5} liter setelah 5 menit. Volume air bertambah secara linear. Berapa liter air setelah ${t} menit?`, a: start + rate * t, unit: 'liter', ex: [`Laju: $\\frac{${start + rate * 5} − ${start + rate * 2}}{5 − 2} = ${rate}$ liter per menit.`, `Isi awal: $${start + rate * 2} − 2 × ${rate} = ${start}$ liter, jadi $V = ${rate}t + ${start}$.`, `Setelah ${t} menit: $${rate} × ${t} + ${start} = ${start + rate * t}$ liter.`] };
  }),
]);
