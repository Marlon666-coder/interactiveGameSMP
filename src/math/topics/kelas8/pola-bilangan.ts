import { fill, match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, lin, sum } from '../../format';

const seq = (f: (n: number) => number, n = 5) => Array.from({ length: n }, (_, i) => f(i + 1));
const show = (xs: number[]) => xs.map((x) => fmt(x)).join(', ');

export default topic('pola-bilangan', 8, 'Pola Bilangan', 'Menemukan aturan barisan dan menentukan suku ke-n.', [
  num('berikutnya', 'easy', (r) => {
    const a = r.int(-6, 15);
    const b = r.pick([-7, -5, -4, -3, 3, 4, 5, 6, 7, 8, 9]);
    const xs = seq((n) => a + b * (n - 1), 4);
    return { q: `Berapa suku berikutnya dari barisan ${show(xs)}, …?`, a: a + 4 * b, ex: [`Selisih antarsuku selalu $${fmt(b)}$.`, `Suku berikutnya: $${fmt(xs[3]!)} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${fmt(a + 4 * b)}$.`] };
  }),
  num('kali-tetap', 'easy', (r) => {
    const a = r.int(2, 5);
    const k = r.int(2, 3);
    const xs = seq((n) => a * k ** (n - 1), 4);
    return { q: `Berapa suku berikutnya dari barisan ${show(xs)}, …?`, a: a * k ** 4, ex: [`Setiap suku dikalikan ${k} untuk mendapat suku berikutnya.`, `$${fmt(xs[3]!)} × ${k} = ${fmt(a * k ** 4)}$.`] };
  }),
  tf('termasuk', 'easy', (r) => {
    const a = r.int(1, 6);
    const b = r.int(3, 7);
    const yes = r.bool();
    const n = r.int(8, 14);
    const v = a + b * (n - 1) + (yes ? 0 : r.int(1, b - 1));
    return { q: `Bilangan ${v} termasuk dalam barisan ${show(seq((i) => a + b * (i - 1), 4))}, …`, a: yes, ex: [`Suku barisan ini berbentuk ${a} ditambah kelipatan ${b}.`, `$${v} − ${a} = ${v - a}$, ${yes ? `habis dibagi ${b}, jadi termasuk (suku ke-${n}).` : `tidak habis dibagi ${b}, jadi tidak termasuk.`}`] };
  }),
  speed('kilat', 'easy', (r) => {
    const a = r.int(2, 20);
    const b = r.int(3, 9);
    const v = a + 3 * b;
    return { q: `${a}, ${a + b}, ${a + 2 * b}, …`, a: `${v}`, x: [`${v + 1}`, `${v - 1}`, `${v + b}`, `${v - 2}`], ex: [`Bertambah ${b} setiap langkah: $${a + 2 * b} + ${b} = ${v}$.`] };
  }),
  mc('rumus-suku', 'medium', (r) => {
    const b = r.pick([-5, -4, -3, 2, 3, 4, 5, 6, 7]);
    const a = r.int(1, 12);
    const c = a - b;
    const f = lin(b, c, 'n');
    return { q: `Rumus suku ke-$n$ dari barisan ${show(seq((n) => a + b * (n - 1)))}, … adalah …`, a: `$U_n = ${f}$`, x: [`$U_n = ${lin(b, a, 'n')}$`, `$U_n = ${lin(a, b, 'n')}$`, `$U_n = ${lin(b, -c, 'n')}$`, `$U_n = ${lin(-b, c, 'n')}$`, `$U_n = ${lin(b + 1, c, 'n')}$`], ex: [`Beda barisan $${fmt(b)}$, jadi rumusnya memuat $${lin(b, 0, 'n')}$.`, `Untuk $n = 1$ hasilnya harus ${a}: $${lin(b, 0, '(1)')} ${c < 0 ? '−' : '+'} ${Math.abs(c)} = ${a}$.`, `Jadi $U_n = ${f}$.`] };
  }),
  num('suku-ke-n', 'medium', (r) => {
    const a = r.int(2, 15);
    const b = r.int(3, 9);
    const n = r.pick([15, 20, 25, 30, 40]);
    return { q: `Diketahui barisan ${show(seq((i) => a + b * (i - 1), 4))}, … Berapa suku ke-${n}?`, a: a + (n - 1) * b, ex: [`Suku pertama $a = ${a}$ dan beda $b = ${b}$.`, `$U_{${n}} = a + (n − 1)b = ${a} + ${n - 1} × ${b}$.`, `$= ${a} + ${(n - 1) * b} = ${a + (n - 1) * b}$.`] };
  }),
  num('pola-gambar', 'medium', (r) => {
    const n = r.int(7, 12);
    const kind = r.pick(['segitiga', 'persegi', 'persegi panjang']);
    const f = kind === 'segitiga' ? (k: number) => (k * (k + 1)) / 2 : kind === 'persegi' ? (k: number) => k * k : (k: number) => k * (k + 1);
    const rows = [1, 2, 3, 4].map((k) => (kind === 'segitiga' ? Array.from({ length: k }, (_, i) => i + 1) : Array.from({ length: k }, () => (kind === 'persegi' ? k : k + 1))));
    return { q: `Gambar menunjukkan pola ke-1 sampai ke-4. Berapa banyak titik pada pola ke-${n}?`, fig: { k: 'dots', rows }, a: f(n), ex: [`Banyak titik: ${[1, 2, 3, 4].map(f).join(', ')}. Ini pola ${kind}.`, kind === 'segitiga' ? `Rumusnya $\\frac{n(n + 1)}{2}$, untuk $n = ${n}$: $\\frac{${n} × ${n + 1}}{2} = ${f(n)}$.` : kind === 'persegi' ? `Rumusnya $n^2$, untuk $n = ${n}$: $${n}^2 = ${f(n)}$.` : `Rumusnya $n(n + 1)$, untuk $n = ${n}$: $${n} × ${n + 1} = ${f(n)}$.`] };
  }),
  fill('suku-hilang', 'medium', (r) => {
    const a = r.int(1, 6);
    const d = r.int(1, 4);
    // Selisihnya bertambah satu demi satu.
    const xs = [a];
    for (let i = 0; i < 5; i++) xs.push(xs.at(-1)! + d + i);
    const hide = 4;
    return { q: `Isilah titik-titik: ${xs.map((x, i) => (i === hide ? '…' : x)).join(', ')}`, a: xs[hide]!, ex: [`Selisihnya bertambah: ${[0, 1, 2].map((i) => `+${d + i}`).join(', ')}, lalu +${d + 3}.`, `$${xs[3]} + ${d + 3} = ${xs[4]}$. Periksa: $${xs[4]} + ${d + 4} = ${xs[5]}$.`] };
  }),
  match('jodoh-rumus', 'medium', () => ({
    q: 'Jodohkan barisan dengan rumus suku ke-$n$.',
    pairs: [
      ['1, 4, 9, 16, …', '$n^2$'],
      ['2, 4, 6, 8, …', '$2n$'],
      ['1, 3, 5, 7, …', '$2n − 1$'],
      ['3, 9, 27, 81, …', '$3^n$'],
      ['2, 6, 12, 20, …', '$n(n + 1)$'],
      ['5, 8, 11, 14, …', '$3n + 2$'],
    ],
    ex: [],
  })),
  num('dua-suku', 'hard', (r) => {
    const a = r.int(2, 14);
    const b = r.int(2, 8);
    const m = r.int(3, 5);
    const n = m + r.int(3, 6);
    const k = n + r.int(5, 12);
    const u = (i: number) => a + (i - 1) * b;
    return { q: `Pada barisan aritmetika, suku ke-${m} adalah ${u(m)} dan suku ke-${n} adalah ${u(n)}. Berapa suku ke-${k}?`, a: u(k), ex: [`Dari suku ke-${m} ke suku ke-${n} ada ${n - m} langkah: $${u(n)} − ${u(m)} = ${u(n) - u(m)}$.`, `Beda: $${u(n) - u(m)} : ${n - m} = ${b}$.`, `Suku ke-${k}: $${u(n)} + ${k - n} × ${b} = ${u(k)}$.`] };
  }),
  story('kursi-aula', 'hard', (r) => {
    const a = r.int(8, 16);
    const b = r.int(2, 4);
    const n = r.pick([8, 10, 12]);
    const rows = seq((i) => a + b * (i - 1), n);
    return { q: `Baris pertama sebuah aula berisi ${a} kursi, dan setiap baris di belakangnya bertambah ${b} kursi. Aula itu punya ${n} baris. Berapa jumlah seluruh kursi?`, a: sum(rows), unit: 'kursi', ex: [`Baris terakhir: $${a} + ${n - 1} × ${b} = ${rows.at(-1)}$ kursi.`, `Pasangkan baris pertama dan terakhir: $${a} + ${rows.at(-1)} = ${a + rows.at(-1)!}$, ada ${n / 2} pasang.`, `Jumlah: $${n / 2} × ${a + rows.at(-1)!} = ${sum(rows)}$ kursi.`] };
  }),
  story('batang-korek', 'hard', (r) => {
    const side = r.pick([3, 4, 5]);
    const name = { 3: 'segitiga', 4: 'persegi', 5: 'segi lima' }[side as 3 | 4 | 5];
    const n = r.int(12, 40);
    const step = side - 1;
    return { q: `Rangkaian ${name} dibuat berderet dari batang korek api, setiap dua ${name} bersebelahan memakai satu sisi bersama. Satu ${name} butuh ${side} batang, dua ${name} butuh ${side + step} batang. Berapa batang untuk ${n} ${name}?`, a: step * n + 1, unit: 'batang', ex: [`Setiap tambahan ${name} butuh ${step} batang baru.`, `Rumusnya $${step}n + 1$.`, `Untuk $n = ${n}$: $${step} × ${n} + 1 = ${step * n + 1}$ batang.`] };
  }),
]);
