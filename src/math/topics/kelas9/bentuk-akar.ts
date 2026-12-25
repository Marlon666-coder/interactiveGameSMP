import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, fr, frs, gcd, rad, radical, rt } from '../../format';

const FREE = [2, 3, 5, 6, 7];
/** Bilangan di bawah akar untuk pengecoh. */
const OTHER: Record<number, number> = { 2: 3, 3: 5, 5: 6, 6: 7, 7: 10 };

export default topic('bentuk-akar', 9, 'Bentuk Akar', 'Menyederhanakan, mengoperasikan, dan merasionalkan bentuk akar.', [
  num('akar-kuadrat', 'easy', (r) => {
    const n = r.int(11, 30);
    return { q: `Berapa nilai dari $${rt(n * n)}$?`, a: n, ex: [`Cari bilangan positif yang kuadratnya ${fmt(n * n)}.`, `$${n} × ${n} = ${fmt(n * n)}$, jadi hasilnya ${n}.`] };
  }),
  mc('sederhana', 'easy', (r) => {
    const b = r.pick(FREE);
    const a = r.int(2, 6);
    return { q: `Bentuk sederhana dari $${rt(a * a * b)}$ adalah …`, a: `$${rad(a, b)}$`, x: [`$${rad(b, a === 1 || a === 4 ? a + 1 : a)}$`, `$${rad(a * a, b)}$`, `$${rad(a + 1, b)}$`, `$${rad(a, b + 1)}$`], ex: [`Cari faktor kuadrat terbesar: $${a * a * b} = ${a * a} × ${b}$.`, `$${rt(a * a * b)} = ${rt(a * a)} × ${rt(b)} = ${rad(a, b)}$.`] };
  }),
  tf('antara', 'easy', (r) => {
    const lo = r.int(3, 11);
    const n = r.int(lo * lo + 1, (lo + 1) ** 2 - 1);
    const yes = r.bool();
    const k = yes ? lo : lo + r.pick([-1, 1]);
    return { q: `Nilai $${rt(n)}$ terletak di antara ${k} dan ${k + 1}.`, a: yes, ex: [`$${lo}^2 = ${lo * lo}$ dan $${lo + 1}^2 = ${(lo + 1) ** 2}$.`, `${n} berada di antara keduanya, jadi $${rt(n)}$ di antara ${lo} dan ${lo + 1}.`] };
  }),
  speed('kilat', 'easy', (r) => {
    const n = r.int(4, 15);
    return { q: `$${rt(n * n)} = …$`, a: `${n}`, x: [`${n + 1}`, `${n - 1}`, `${n + 2}`], ex: [`$${n}^2 = ${n * n}$.`] };
  }),
  mc('jumlah-kurang', 'medium', (r) => {
    const b = r.pick(FREE);
    const p = r.int(3, 6);
    const q = r.int(2, p - 1);
    const plus = r.bool();
    const v = plus ? p + q : p - q;
    return { q: `Hasil dari $${rt(p * p * b)} ${plus ? '+' : '−'} ${rt(q * q * b)}$ adalah …`, a: `$${rad(v, b)}$`, x: [`$${rad(...radical(Math.abs(plus ? p * p * b + q * q * b : p * p * b - q * q * b)))}$`, `$${rad(plus ? p - q : p + q, b)}$`, `$${rad(v + 1, b)}$`, `$${rad(p * q, b)}$`], ex: ['Sederhanakan dulu supaya bentuk akarnya sama.', `$${rt(p * p * b)} = ${rad(p, b)}$ dan $${rt(q * q * b)} = ${rad(q, b)}$.`, `$${rad(p, b)} ${plus ? '+' : '−'} ${rad(q, b)} = ${rad(v, b)}$.`] };
  }),
  mc('kali-akar', 'medium', (r) => {
    let a = r.pick([2, 3, 5, 6, 10]);
    let b = r.pick([6, 8, 10, 12, 15]);
    while (radical(a * b)[0] === 1 || a === b) {
      a = r.pick([2, 3, 5, 6, 10]);
      b = r.pick([6, 8, 10, 12, 15]);
    }
    const [m, n] = radical(a * b);
    return { q: `Hasil dari $${rt(a)} × ${rt(b)}$ adalah …`, a: `$${rad(m, n)}$`, x: [`$${rad(...radical(a + b))}$`, `$${rad(m + 1, n)}$`, `$${a * b}$`, `$${rad(m * m, n)}$`, `$${rad(m + 2, n)}$`], ex: [`$${rt(a)} × ${rt(b)} = ${rt(a * b)}$.`, n === 1 ? `$${rt(a * b)} = ${m}$.` : `$${rt(a * b)} = ${rt(`${m * m} × ${n}`)} = ${rad(m, n)}$.`] };
  }),
  num('akar-pangkat-tiga', 'medium', (r) => {
    const a = r.int(3, 10);
    const b = r.int(5, 15);
    return { q: `Hitung $\\sqrt[3]{${fmt(a ** 3)}} + ${rt(b * b)}$.`, a: a + b, ex: [`$${a} × ${a} × ${a} = ${fmt(a ** 3)}$, jadi akar pangkat tiganya ${a}.`, `$${rt(b * b)} = ${b}$.`, `$${a} + ${b} = ${a + b}$.`] };
  }),
  num('pangkat-pecahan', 'medium', (r) => {
    const [base, root, k, v] = r.pick([[8, 3, 2, 4], [27, 3, 2, 9], [16, 4, 3, 8], [64, 3, 2, 16], [25, 2, 3, 125], [9, 2, 3, 27], [32, 5, 2, 4], [81, 4, 3, 27], [125, 3, 2, 25], [4, 2, 5, 32]] as [number, number, number, number][]);
    const inner = Math.round(base ** (1 / root));
    return { q: `Berapa nilai dari $${base}^{${fr(k, root)}}$?`, a: v, ex: [`Penyebut ${root} berarti akar pangkat ${root}, pembilang ${k} berarti pangkat ${k}.`, `Akar pangkat ${root} dari ${base} adalah ${inner}.`, `$${inner}^${k} = ${v}$.`] };
  }),
  match('jodoh-sederhana', 'medium', (r) => ({
    q: 'Jodohkan bentuk akar dengan bentuk sederhananya.',
    pairs: r.sample([8, 12, 18, 20, 27, 32, 45, 48, 50, 75], 4).map((n): [string, string] => [`$${rt(n)}$`, `$${rad(...radical(n))}$`]),
    ex: [],
  })),
  mc('rasional', 'hard', (r) => {
    const b = r.pick(FREE);
    const a = r.int(2, 12);
    const g = gcd(a, b);
    const show = (n: number, d: number, inner: number) => {
      const k = gcd(n, d);
      const top = n / k;
      const bottom = d / k;
      return bottom === 1 ? `$${rad(top, inner)}$` : `$\\frac{${rad(top, inner)}}{${bottom}}$`;
    };
    return { q: `Bentuk rasional dari $\\frac{${a}}{${rt(b)}}$ adalah …`, a: show(a, b, b), x: [show(a, 1, b), show(b, a, b), show(a, b * b, b), show(1, b, OTHER[b]!), show(a + b, b, b)], ex: [`Kalikan pembilang dan penyebut dengan $${rt(b)}$.`, `$\\frac{${a}}{${rt(b)}} × \\frac{${rt(b)}}{${rt(b)}} = \\frac{${rad(a, b)}}{${b}}$.`, g > 1 ? `Sederhanakan: ${show(a, b, b)}.` : 'Bentuk ini sudah sederhana.'] };
  }),
  mc('rasional-sekawan', 'hard', (r) => {
    const [a, b] = r.pick([[2, 3], [3, 2], [3, 5], [3, 7], [4, 3], [5, 3], [3, 6], [4, 5], [4, 7]] as [number, number][]);
    const d = a * a - b;
    const k = d * r.int(1, 3);
    const m = k / d;
    const show = (x: number, y: number) => `$${fmt(x)} ${y < 0 ? '−' : '+'} ${rad(Math.abs(y), b)}$`;
    return { q: `Bentuk rasional dari $\\frac{${k}}{${a} + ${rt(b)}}$ adalah …`, a: show(m * a, -m), x: [show(m * a, m), show(k * a, -k === -m ? -m - 1 : -k), show(a, -1 === -m ? -m - 2 : -1), show(m * a + 1, -m)], ex: [`Kalikan dengan sekawannya, $${a} − ${rt(b)}$.`, `Penyebut: $(${a} + ${rt(b)})(${a} − ${rt(b)}) = ${a * a} − ${b} = ${d}$.`, `Hasil: $\\frac{${k}(${a} − ${rt(b)})}{${d}}$ = ${show(m * a, -m)}.`] };
  }),
  num('kali-sekawan', 'hard', (r) => {
    const [a, b] = r.pick([[7, 3], [11, 5], [13, 6], [10, 3], [15, 7], [14, 5], [17, 6]] as [number, number][]);
    return { q: `Hitung $(${rt(a)} + ${rt(b)})(${rt(a)} − ${rt(b)})$.`, a: a - b, ex: ['Gunakan $(p + q)(p − q) = p^2 − q^2$.', `$${a} − ${b} = ${a - b}$.`] };
  }),
  story('sisi-persegi', 'hard', (r) => {
    const b = r.pick([2, 3, 5]);
    const a = r.int(3, 7);
    const area = a * a * b;
    return { q: `Sebuah kebun persegi luasnya ${area} m². Keliling kebun itu adalah …`, a: `$${rad(4 * a, b)}$ m`, x: [`$${rad(a, b)}$ m`, `$${rad(2 * a, b)}$ m`, `$${4 * a * b}$ m`, `$${frs(area, 4)}$ m`], ex: [`Sisi kebun: $${rt(area)} = ${rad(a, b)}$ m.`, `Keliling: $4 × ${rad(a, b)} = ${rad(4 * a, b)}$ m.`] };
  }),
]);
