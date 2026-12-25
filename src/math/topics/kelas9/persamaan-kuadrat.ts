import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, fr, frs, gcd, lin, par, quad } from '../../format';

/** Faktor (x − p) dengan tanda yang rapi. */
const factor = (p: number) => `(${lin(1, -p)})`;
const roots = (p: number, q: number) => `$x = ${fmt(Math.min(p, q))}$ atau $x = ${fmt(Math.max(p, q))}$`;

export default topic('persamaan-kuadrat', 9, 'Persamaan Kuadrat', 'Akar persamaan, pemfaktoran, diskriminan, dan pemakaiannya.', [
  tf('cek-akar', 'easy', (r) => {
    const p = r.nonZero(-6, 6);
    const q = r.nonZero(-6, 6);
    const yes = r.bool();
    let x = p;
    if (!yes) do x = r.nonZero(-7, 7); while (x === p || x === q);
    const [b, c] = [-(p + q), p * q];
    const v = x * x + b * x + c;
    return { q: `$x = ${fmt(x)}$ adalah salah satu akar dari $${quad(1, b, c)} = 0$.`, a: yes, ex: [`Masukkan $x = ${fmt(x)}$: $${par(x)}^2 ${b < 0 ? '−' : '+'} ${Math.abs(b)} × ${par(x)} ${c < 0 ? '−' : '+'} ${Math.abs(c)} = ${fmt(v)}$.`, v === 0 ? 'Hasilnya 0, jadi benar akarnya.' : 'Hasilnya bukan 0, jadi bukan akar.'] };
  }),
  mc('faktor-sederhana', 'easy', (r) => {
    const p = r.nonZero(-6, 6);
    let q = r.nonZero(-6, 6);
    while (q === p || q === -p) q = r.nonZero(-6, 6);
    return { q: `Akar-akar dari $${factor(p)}${factor(q)} = 0$ adalah …`, a: roots(p, q), x: [roots(-p, -q), roots(p, -q), roots(-p, q)], ex: ['Hasil kali nol berarti salah satu faktornya nol.', `$${lin(1, -p)} = 0$ memberi $x = ${fmt(p)}$, dan $${lin(1, -q)} = 0$ memberi $x = ${fmt(q)}$.`] };
  }),
  num('akar-positif', 'easy', (r) => {
    const n = r.int(3, 15);
    return { q: `Berapa akar **positif** dari $x^2 = ${n * n}$?`, a: n, ex: [`$x = ±${fmt(n)}$ karena $${n}^2 = (−${n})^2 = ${n * n}$.`, `Akar positifnya ${n}.`] };
  }),
  speed('kilat-hasil-kali', 'easy', (r) => {
    const p = r.int(1, 7);
    const q = r.int(1, 7);
    return { q: `Hasil kali akar-akar $${quad(1, -(p + q), p * q)} = 0$ adalah …`, a: `$${p * q}$`, x: [`$${p + q}$`, `$${fmt(-p * q)}$`, `$${fmt(-p - q)}$`, `$${p * q + 1}$`], ex: ['Hasil kali akar $= \\frac{c}{a}$.', `$= ${p * q}$.`] };
  }),
  num('akar-terbesar', 'medium', (r) => {
    const p = r.nonZero(-8, 9);
    let q = r.nonZero(-8, 9);
    while (q === p) q = r.nonZero(-8, 9);
    return { q: `Berapa akar yang **lebih besar** dari $${quad(1, -(p + q), p * q)} = 0$?`, a: Math.max(p, q), ex: [`Cari dua bilangan yang hasil kalinya $${fmt(p * q)}$ dan jumlahnya $${fmt(-(p + q))}$: $${fmt(-p)}$ dan $${fmt(-q)}$.`, `Faktornya $${factor(p)}${factor(q)} = 0$.`, `Akarnya ${roots(p, q)}. Yang lebih besar $${fmt(Math.max(p, q))}$.`] };
  }),
  num('diskriminan', 'medium', (r) => {
    const a = r.int(1, 4);
    const b = r.nonZero(-9, 9);
    const c = r.nonZero(-6, 6);
    const D = b * b - 4 * a * c;
    return { q: `Berapa nilai diskriminan dari $${quad(a, b, c)} = 0$?`, a: D, ex: ['$D = b^2 − 4ac$.', `$D = ${par(b)}^2 − 4 × ${a} × ${par(c)} = ${b * b} − ${par(4 * a * c)} = ${fmt(D)}$.`] };
  }),
  mc('sifat-akar', 'medium', (r) => {
    const kind = r.pick(['dua akar real berbeda', 'dua akar real kembar', 'tidak punya akar real']);
    let a = 1, b = 0, c = 0, D = 0;
    do {
      a = r.int(1, 3);
      b = r.nonZero(-8, 8);
      c = r.nonZero(-8, 12);
      if (kind.includes('kembar')) {
        const p = r.nonZero(-6, 6);
        a = 1;
        b = -2 * p;
        c = p * p;
      }
      D = b * b - 4 * a * c;
    } while (kind.includes('berbeda') ? D <= 0 : kind.includes('tidak') ? D >= 0 : D !== 0);
    return { q: `Persamaan $${quad(a, b, c)} = 0$ memiliki sifat …`, a: kind, x: ['dua akar real berbeda', 'dua akar real kembar', 'tidak punya akar real', 'tiga akar real'].filter((k) => k !== kind), ex: [`$D = ${par(b)}^2 − 4 × ${a} × ${par(c)} = ${fmt(D)}$.`, '$D > 0$: dua akar berbeda. $D = 0$: akar kembar. $D < 0$: tidak punya akar real.', `Jadi ${kind}.`] };
  }),
  mc('susun-persamaan', 'medium', (r) => {
    const p = r.nonZero(-7, 7);
    let q = r.nonZero(-7, 7);
    while (q === p || q === -p) q = r.nonZero(-7, 7);
    const s = p + q;
    const eq = (b: number, c: number) => `$${quad(1, b, c)} = 0$`;
    return { q: `Persamaan kuadrat yang akar-akarnya $${fmt(p)}$ dan $${fmt(q)}$ adalah …`, a: eq(-s, p * q), x: [eq(s, p * q), eq(-s, -p * q), eq(s, -p * q), eq(-p * q, s)], ex: ['Bentuknya $x^2 − (\\t{jumlah akar})x + \\t{hasil kali akar} = 0$.', `Jumlah: $${fmt(s)}$. Hasil kali: $${fmt(p * q)}$.`, `Jadi ${eq(-s, p * q)}.`] };
  }),
  match('jodoh-akar', 'medium', (r) => {
    const sets = r.sample([[1, 2], [2, 3], [-1, 4], [-2, 5], [-3, -1], [-4, 2], [3, 5], [-6, 1]] as [number, number][], 4);
    return { q: 'Jodohkan persamaan kuadrat dengan akar-akarnya.', pairs: sets.map(([p, q]): [string, string] => [`$${quad(1, -(p + q), p * q)} = 0$`, `$${fmt(p)}$ dan $${fmt(q)}$`]), ex: [] };
  }),
  num('jumlah-kuadrat', 'hard', (r) => {
    const s = r.nonZero(-7, 8);
    const k = r.nonZero(-9, 9);
    return { q: `Akar-akar $${quad(1, -s, k)} = 0$ adalah $x_1$ dan $x_2$. Berapa nilai $x_1^2 + x_2^2$?`, a: s * s - 2 * k, ex: [`$x_1 + x_2 = ${fmt(s)}$ dan $x_1x_2 = ${fmt(k)}$.`, '$x_1^2 + x_2^2 = (x_1 + x_2)^2 − 2x_1x_2$.', `$= ${par(s)}^2 − 2 × ${par(k)} = ${fmt(s * s - 2 * k)}$.`] };
  }),
  mc('koefisien-a', 'hard', (r) => {
    const a = r.pick([2, 3, 5]);
    let n = r.nonZero(-7, 7);
    while (gcd(n, a) !== 1) n = r.nonZero(-7, 7);
    const q = r.nonZero(-5, 5);
    // (ax − n)(x − q)
    const b = -(a * q + n);
    const c = n * q;
    const show = (x: number, y: number, d: number) => `$${frs(x, d)}$ dan $${fmt(y)}$`;
    return { q: `Akar-akar dari $${quad(a, b, c)} = 0$ adalah …`, a: show(n, q, a), x: [show(-n, -q, a), show(n, -q, a), show(-n, q, a), show(n, q, 1)], ex: [`Faktorkan: $(${lin(a, -n)})(${lin(1, -q)}) = 0$.`, `$${lin(a, -n)} = 0$ memberi $x = ${frs(n, a)}$.`, `$${lin(1, -q)} = 0$ memberi $x = ${fmt(q)}$.`] };
  }),
  num('akar-kembar', 'hard', (r) => {
    const p = r.int(2, 9);
    const sign = r.pick([-1, 1]);
    return { q: `Persamaan $${quad(1, sign * 2 * p, 0)} + k = 0$ memiliki akar kembar. Berapa nilai $k$?`, a: p * p, ex: ['Akar kembar terjadi saat $D = 0$, yaitu $b^2 = 4ac$.', `$${par(sign * 2 * p)}^2 = 4k$, jadi $4k = ${4 * p * p}$.`, `$k = ${p * p}$.`] };
  }),
  story('taman', 'hard', (r) => {
    const w = r.int(5, 14);
    const d = r.int(2, 8);
    const askLen = r.bool();
    return { q: `Panjang sebuah taman ${d} m lebih dari lebarnya. Luas taman ${w * (w + d)} m². Berapa ${askLen ? 'panjang' : 'lebar'} taman itu?`, a: askLen ? w + d : w, unit: 'm', ex: [`Misalkan lebar $x$, maka $x(x + ${d}) = ${w * (w + d)}$.`, `$${quad(1, d, -w * (w + d))} = 0$ difaktorkan menjadi $(x − ${w})(x + ${w + d}) = 0$.`, `Lebar tidak mungkin negatif, jadi $x = ${w}$ m${askLen ? ` dan panjangnya ${w + d} m` : ''}.`] };
  }),
  mc('rumus-abc', 'hard', (r) => {
    const [a, b, c, D] = r.pick([[1, 3, 1, 5], [1, 5, 3, 13], [2, 3, -1, 17], [1, -3, -1, 13], [1, 1, -3, 13], [2, 5, 1, 17], [1, -5, 2, 17]] as [number, number, number, number][]);
    const s = (x: number, y: number, z: number) => `$${fr(`${fmt(x)} ± \\sqrt{${y}}`, z)}$`;
    return { q: `Dengan rumus abc, akar-akar $${quad(a, b, c)} = 0$ adalah …`, a: s(-b, D, 2 * a), x: [s(b, D, 2 * a), s(-b, D + 4, 2 * a), s(-b, D, a === 1 ? 1 : a), s(-b, Math.abs(b * b + 4 * a * c) === D ? D + 8 : Math.abs(b * b + 4 * a * c), 2 * a)], ex: ['$x = \\frac{−b ± \\sqrt{b^2 − 4ac}}{2a}$.', `$b^2 − 4ac = ${b * b} − ${par(4 * a * c)} = ${D}$.`, `Jadi $x = ${fr(`${fmt(-b)} ± \\sqrt{${D}}`, 2 * a)}$.`] };
  }),
]);
