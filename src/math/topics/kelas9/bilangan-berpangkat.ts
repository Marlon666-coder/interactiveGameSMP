import { fill, match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, fr, pw } from '../../format';

export default topic('bilangan-berpangkat', 9, 'Bilangan Berpangkat', 'Sifat perpangkatan, pangkat nol dan negatif, serta notasi ilmiah.', [
  num('hitung', 'easy', (r) => {
    const [a, n] = r.pick([[2, 5], [2, 6], [3, 3], [3, 4], [4, 3], [5, 3], [-2, 3], [-3, 3], [-2, 4], [-3, 2], [2, 7], [6, 3], [-5, 3]] as [number, number][]);
    return { q: `Berapa nilai dari $${pw(a, n)}$?`, a: a ** n, ex: [`$${pw(a, n)} = ${Array(n).fill(a < 0 ? `(${fmt(a)})` : a).join(' × ')}$.`, `$= ${fmt(a ** n)}$.${a < 0 ? ` Pangkat ${n % 2 ? 'ganjil' : 'genap'} dari bilangan negatif hasilnya ${n % 2 ? 'negatif' : 'positif'}.` : ''}`] };
  }),
  mc('kali-pangkat', 'easy', (r) => {
    const a = r.pick([2, 3, 5, 7]);
    const [m, n] = [r.int(3, 8), r.int(2, 6)];
    return { q: `Bentuk sederhana dari $${pw(a, m)} × ${pw(a, n)}$ adalah …`, a: `$${pw(a, m + n)}$`, x: [`$${pw(a, m * n)}$`, `$${pw(a * a, m + n)}$`, `$${pw(a, Math.abs(m - n) || 1)}$`, `$${pw(a, m + n + 1)}$`], ex: ['Bilangan pokok sama: pangkatnya dijumlahkan.', `$${a}^{${m} + ${n}} = ${pw(a, m + n)}$.`] };
  }),
  tf('pangkat-nol', 'easy', (r) => {
    const a = r.int(2, 99);
    const [text, v, why] = r.pick([
      [`$${a}^0 = 1$`, true, 'Setiap bilangan selain nol yang dipangkatkan nol hasilnya 1.'],
      [`$${a}^0 = 0$`, false, `Pangkat nol menghasilkan 1, bukan 0: $${a}^0 = 1$.`],
      [`$${a}^1 = 1$`, false, `Pangkat satu menghasilkan bilangan itu sendiri: $${a}^1 = ${a}$.`],
      [`$${a}^{−1} = ${fr(1, a)}$`, true, `Pangkat negatif berarti kebalikan: $${a}^{−1} = ${fr(1, a)}$.`],
    ] as [string, boolean, string][]);
    return { q: text, a: v, ex: [why] };
  }),
  speed('kilat-kuadrat', 'easy', (r) => {
    const n = r.int(11, 20);
    const v = n * n;
    return { q: `$${n}^2 = …$`, a: `${v}`, x: [`${v + 10}`, `${v - n}`, `${(n + 1) ** 2}`, `${2 * n}`], ex: [`$${n} × ${n} = ${v}$.`] };
  }),
  num('pangkat-negatif', 'medium', (r) => {
    const a = r.pick([2, 3, 5]);
    const n = r.int(3, 6);
    const m = n - r.int(1, Math.min(n - 1, a === 5 ? 2 : 4));
    return { q: `Berapa nilai dari $${pw(a, n)} × ${pw(a, -m)}$?`, a: a ** (n - m), ex: [`Jumlahkan pangkatnya: $${n} + (−${m}) = ${n - m}$.`, `$${pw(a, n - m)} = ${a ** (n - m)}$.`] };
  }),
  mc('bagi-variabel', 'medium', (r) => {
    const [a, b] = [r.int(5, 9), r.int(2, 4)];
    const [c, d] = [r.int(2, 4), r.int(5, 9)];
    const k = r.int(2, 4);
    const j = r.int(2, 5);
    return { q: `Bentuk sederhana dari $\\frac{${k * j}x^{${a}}y^{${c}}}{${k}x^{${b}}y^{${d}}}$ adalah …`, a: `$\\frac{${j}x^{${a - b}}}{y^{${d - c}}}$`, x: [`$${j}x^{${a - b}}y^{${d - c}}$`, `$\\frac{${j}x^{${a + b}}}{y^{${d + c}}}$`, `$\\frac{${k * j - k}x^{${a - b}}}{y^{${d - c}}}$`, `$\\frac{x^{${a - b}}}{${j}y^{${d - c}}}$`], ex: [`Koefisien: $${k * j} : ${k} = ${j}$.`, `$x^{${a} − ${b}} = x^{${a - b}}$ dan $y^{${c} − ${d}} = y^{−${d - c}}$.`, `Pangkat negatif pindah ke penyebut: $\\frac{${j}x^{${a - b}}}{y^{${d - c}}}$.`] };
  }),
  mc('notasi-ilmiah', 'medium', (r) => {
    const m = r.int(11, 98) / 10;
    const small = r.bool();
    const e = small ? -r.int(3, 7) : r.int(5, 9);
    const text = small ? `0,${'0'.repeat(-e - 1)}${String(m).replace('.', '')}` : fmt(Math.round(m * 10 ** e));
    const s = (x: number, k: number) => `$${fmt(x)} × 10^{${fmt(k)}}$`;
    return { q: `Notasi ilmiah dari ${text} adalah …`, a: s(m, e), x: [s(m, e + (small ? -1 : 1)), s(m, e - (small ? -1 : 1)), s(m * 10, e), s(m, -e)], ex: ['Bentuknya $a × 10^n$ dengan $1 ≤ a < 10$.', `Koma digeser ${Math.abs(e)} tempat ke ${small ? 'kanan' : 'kiri'}, jadi pangkatnya $${fmt(e)}$.`, `Hasilnya ${s(m, e)}.`] };
  }),
  fill('pangkat-pangkat', 'medium', (r) => {
    const a = r.pick([2, 3, 5]);
    const [m, n] = [r.int(2, 4), r.int(2, 5)];
    return { q: `Isilah titik-titik: $(${pw(a, m)})^{${n}} = ${a}^{…}$`, a: m * n, ex: ['Pangkat dari pangkat: pangkatnya dikalikan.', `$${m} × ${n} = ${m * n}$.`] };
  }),
  match('jodoh-nilai', 'medium', () => ({
    q: 'Jodohkan bentuk pangkat dengan nilainya.',
    pairs: [
      ['$2^{−3}$', `$${fr(1, 8)}$`],
      ['$3^{−2}$', `$${fr(1, 9)}$`],
      ['$(−2)^3$', '$−8$'],
      ['$(−3)^2$', '$9$'],
      ['$7^0$', '$1$'],
      ['$4^{−1}$', `$${fr(1, 4)}$`],
    ],
    ex: [],
  })),
  num('persamaan-pangkat', 'hard', (r) => {
    const a = r.pick([2, 3, 5]);
    const e = a === 5 ? r.int(2, 4) : r.int(3, 6);
    const b = r.int(1, 5);
    const k = r.pick([1, 1, 2]);
    const x = (e + b) / k;
    const ok = Number.isInteger(x);
    const K = ok ? k : 1;
    return { q: `Tentukan nilai $x$ dari $${a}^{${K === 1 ? '' : K}x − ${b}} = ${a ** e}$.`, a: (e + b) / K, ex: [`Tulis ruas kanan dengan bilangan pokok ${a}: $${a ** e} = ${pw(a, e)}$.`, `Samakan pangkatnya: $${K === 1 ? '' : K}x − ${b} = ${e}$.`, `$${K === 1 ? '' : K}x = ${e + b}$, jadi $x = ${(e + b) / K}$.`] };
  }),
  num('operasi-gabungan', 'hard', (r) => {
    const a = r.pick([2, 3]);
    const [m, n] = [r.int(4, 7), r.int(2, 5)];
    const res = r.int(1, 4);
    const k = m + n - res;
    return { q: `Berapa nilai dari $\\frac{${pw(a, m)} × ${pw(a, n)}}{${pw(a, k)}}$?`, a: a ** res, ex: [`Pembilang: $${pw(a, m)} × ${pw(a, n)} = ${pw(a, m + n)}$.`, `Dibagi: $${a}^{${m + n} − ${k}} = ${pw(a, res)}$.`, `$${pw(a, res)} = ${a ** res}$.`] };
  }),
  story('bakteri', 'hard', (r) => {
    const start = r.int(2, 9) * 10;
    const every = r.pick([10, 15, 20, 30]);
    const n = r.int(4, 7);
    const mins = every * n;
    const time = mins % 60 === 0 ? `${mins / 60} jam` : `${mins} menit`;
    return { q: `Sebuah koloni bakteri membelah menjadi dua kali lipat setiap ${every} menit. Mula-mula ada ${start} bakteri. Berapa banyak bakteri setelah ${time}?`, a: start * 2 ** n, unit: 'bakteri', ex: [`Banyak pembelahan: $${mins} : ${every} = ${n}$ kali.`, `Jumlah bakteri: $${start} × 2^${n} = ${start} × ${2 ** n} = ${fmt(start * 2 ** n)}$.`] };
  }),
]);
