import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { expr, fmt, lin, par, quad } from '../../format';

const m = (s: string) => `$${s}$`;

export default topic('bentuk-aljabar', 7, 'Bentuk Aljabar', 'Variabel, koefisien, suku sejenis, dan operasi bentuk aljabar.', [
  num('koefisien', 'easy', (r) => {
    const a = r.nonZero(-9, 9);
    const b = r.nonZero(-9, 9);
    const c = r.nonZero(-12, 12);
    return { q: `Pada bentuk aljabar $${expr([a, 'x'], [b, 'y'], [c, ''])}$, berapa koefisien dari $y$?`, a: b, ex: ['Koefisien adalah bilangan yang mengalikan variabel.', `Suku yang memuat $y$ adalah $${expr([b, 'y'])}$, jadi koefisiennya $${fmt(b)}$.`] };
  }),
  mc('suku-sejenis', 'easy', (r) => {
    const a = r.int(3, 9);
    const b = r.int(2, 8);
    const c = r.int(1, a + b - 1);
    const v = a + b - c;
    return { q: `Bentuk sederhana dari $${a}x + ${b}x − ${c === 1 ? '' : c}x$ adalah …`, a: m(lin(v, 0)), x: [m(lin(a + b + c, 0)), m(`${v}x^3`), m(lin(v + 1, 0)), m(lin(v, 3))], ex: ['Suku sejenis dijumlahkan koefisiennya.', `$(${a} + ${b} − ${c})x = ${lin(v, 0)}$.`] };
  }),
  num('substitusi', 'easy', (r) => {
    const a = r.int(2, 9);
    const b = r.nonZero(-9, 9);
    const x = r.nonZero(-5, 6);
    return { q: `Jika $x = ${fmt(x)}$, berapa nilai $${lin(a, b)}$?`, a: a * x + b, ex: [`Ganti $x$ dengan $${fmt(x)}$: $${a} × ${par(x)} ${b < 0 ? '−' : '+'} ${Math.abs(b)}$.`, `$= ${fmt(a * x)} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${fmt(a * x + b)}$.`] };
  }),
  tf('sejenis', 'easy', (r) => {
    const [p, q, same] = r.pick([['3x', '−5x', true], ['2x^2', '7x', false], ['4ab', '9ba', true], ['6xy', '6x', false], ['5p^2', '−p^2', true], ['8m', '8n', false]] as [string, string, boolean][]);
    return { q: `$${p}$ dan $${q}$ adalah suku sejenis.`, a: same, ex: ['Suku sejenis punya variabel dan pangkat variabel yang sama.', same ? 'Variabel dan pangkatnya sama, hanya koefisiennya yang berbeda.' : 'Variabel atau pangkatnya berbeda, jadi tidak sejenis.'] };
  }),
  speed('kilat', 'easy', (r) => {
    const a = r.int(4, 9);
    const b = r.int(1, a - 1);
    return { q: `$${a}a − ${b === 1 ? '' : b}a = …$`, a: m(lin(a - b, 0, 'a')), x: [m(`${a - b}`), m(lin(a + b, 0, 'a')), m(lin(a - b + 1, 0, 'a')), m(`${a - b}a^2`)], ex: [`$(${a} − ${b})a = ${lin(a - b, 0, 'a')}$.`] };
  }),
  mc('jumlah-kurung', 'medium', (r) => {
    const a = r.int(3, 9);
    const b = r.nonZero(-9, 9);
    const c = r.int(1, a - 1);
    const d = r.nonZero(-9, 9);
    const right = lin(a - c, b - d);
    return {
      q: `Hasil dari $(${lin(a, b)}) − (${lin(c, d)})$ adalah …`,
      a: m(right),
      x: [m(lin(a - c, b + d)), m(lin(a + c, b - d)), m(lin(a - c, d - b)), m(lin(a + c, b + d)), m(lin(a - c + 1, b - d))],
      ex: ['Tanda kurang membalik semua tanda di dalam kurung kedua.', `$${lin(a, b)} ${expr([-c, 'x'], [-d, '']).replace(/^−/, '− ')}$.`, `Gabungkan suku sejenis: $${right}$.`],
    };
  }),
  mc('distributif', 'medium', (r) => {
    const k = r.pick([-5, -4, -3, -2, 2, 3, 4, 5, 6]);
    const a = r.int(2, 7);
    const b = r.nonZero(-8, 8);
    return { q: `Bentuk $${fmt(k)}(${lin(a, b)})$ sama dengan …`, a: m(lin(k * a, k * b)), x: [m(lin(k * a, b)), m(lin(k * a, -k * b)), m(lin(k + a, k + b)), m(lin(-k * a, k * b))], ex: ['Kalikan bilangan di depan kurung dengan tiap suku di dalamnya.', `$${par(k)} × ${lin(a, 0)} = ${lin(k * a, 0)}$ dan $${par(k)} × ${par(b)} = ${fmt(k * b)}$.`, `Hasilnya $${lin(k * a, k * b)}$.`] };
  }),
  num('substitusi-dua', 'medium', (r) => {
    const a = r.int(2, 6);
    const b = r.int(2, 6);
    const p = r.nonZero(-4, 5);
    const q = r.nonZero(-4, 5);
    const v = a * p * p - b * q;
    return { q: `Jika $p = ${fmt(p)}$ dan $q = ${fmt(q)}$, berapa nilai $${a}p^2 − ${b}q$?`, a: v, ex: [`$p^2 = ${par(p)}^2 = ${p * p}$, jadi $${a}p^2 = ${a * p * p}$.`, `$${b}q = ${b} × ${par(q)} = ${fmt(b * q)}$.`, `$${a * p * p} − ${par(b * q)} = ${fmt(v)}$.`] };
  }),
  match('sederhanakan', 'medium', (r) => {
    const a = r.int(2, 5);
    return {
      q: 'Jodohkan bentuk aljabar dengan bentuk sederhananya.',
      pairs: [
        [m(`${a}x + 3x`), m(lin(a + 3, 0))],
        [m(`${a} × 3x`), m(lin(3 * a, 0))],
        [m(`3(x + ${a})`), m(lin(3, 3 * a))],
        [m(`${a}x − (x − 1)`), m(lin(a - 1, 1))],
        [m(`x + x + ${a}`), m(lin(2, a))],
      ],
      ex: [],
    };
  }),
  mc('kali-binomial', 'hard', (r) => {
    const a = r.nonZero(-7, 7);
    let b = r.nonZero(-7, 7);
    while (b === -a) b = r.nonZero(-7, 7);
    return {
      q: `Hasil dari $(${lin(1, a)})(${lin(1, b)})$ adalah …`,
      a: m(quad(1, a + b, a * b)),
      x: [m(quad(1, a * b, a + b)), m(quad(1, 0, a * b)), m(quad(1, a - b, -a * b)), m(quad(1, a + b, -a * b)), m(quad(1, -(a + b), a * b))],
      ex: ['Kalikan setiap suku kurung pertama dengan setiap suku kurung kedua.', `$x × x = x^2$, lalu $${expr([b, 'x'], [a, 'x'])} = ${expr([a + b, 'x'])}$, dan $${par(a)} × ${par(b)} = ${fmt(a * b)}$.`, `Hasilnya $${quad(1, a + b, a * b)}$.`],
    };
  }),
  mc('kurung-ganda', 'hard', (r) => {
    const a = r.int(2, 5);
    const b = r.int(2, 5);
    const c = r.int(1, 6);
    const d = r.int(2, 4);
    const e = r.int(1, 6);
    const x = a * b - d;
    const k = -a * c + d * e;
    return {
      q: `Bentuk sederhana dari $${a}(${b}x − ${c}) − ${d}(x − ${e})$ adalah …`,
      a: m(lin(x, k)),
      x: [m(lin(x, -a * c - d * e)), m(lin(a * b + d, k)), m(lin(x, a * c + d * e)), m(lin(x, -k)), m(lin(x + 1, k))],
      ex: [`Buka kurung pertama: $${a * b}x − ${a * c}$.`, `Buka kurung kedua (perhatikan tandanya): $− ${d}x + ${d * e}$.`, `Gabungkan: $${lin(x, k)}$.`],
    };
  }),
  story('keliling-aljabar', 'hard', (r) => {
    const a = r.int(2, 5);
    const b = r.int(1, 8);
    const c = r.int(1, 4);
    const d = r.int(1, 8);
    return {
      q: `Sebuah taman berbentuk persegi panjang dengan panjang $(${lin(a, b)})$ m dan lebar $(${lin(c, d)})$ m. Kelilingnya adalah …`,
      a: `${m(`(${lin(2 * (a + c), 2 * (b + d))})`)} m`,
      x: [`${m(`(${lin(a + c, b + d)})`)} m`, `${m(`(${lin(2 * a + c, 2 * b + d)})`)} m`, `${m(`(${lin(2 * (a + c), b + d)})`)} m`, `${m(`(${lin(a * c, b * d)})`)} m`],
      ex: ['Keliling = 2 × (panjang + lebar).', `Panjang + lebar $= ${lin(a, b)} + ${lin(c, d)} = ${lin(a + c, b + d)}$.`, `Keliling $= 2(${lin(a + c, b + d)}) = ${lin(2 * (a + c), 2 * (b + d))}$ m.`],
    };
  }),
]);
