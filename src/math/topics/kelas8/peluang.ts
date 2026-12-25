import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fr, frs, gcd } from '../../format';

const f = (n: number, d: number) => `$${frs(n, d)}$`;

export default topic('peluang', 8, 'Peluang', 'Ruang sampel, peluang teoretis, peluang empiris, dan frekuensi harapan.', [
  mc('dadu', 'easy', (r) => {
    const [text, n, list] = r.pick([
      ['bilangan prima', 3, '2, 3, 5'],
      ['bilangan genap', 3, '2, 4, 6'],
      ['kelipatan 3', 2, '3, 6'],
      ['bilangan lebih dari 4', 2, '5, 6'],
      ['bilangan kurang dari 5', 4, '1, 2, 3, 4'],
      ['faktor dari 6', 4, '1, 2, 3, 6'],
      ['bilangan 5', 1, '5'],
    ] as [string, number, string][]);
    return { q: `Sebuah dadu dilempar satu kali. Peluang muncul ${text} adalah …`, a: f(n, 6), x: [f(n + 1, 6), f(6 - n === n ? 1 : 6 - n, 6), f(1, 6), f(5, 6), f(2, 3)], ex: ['Ruang sampel dadu: 1, 2, 3, 4, 5, 6 (6 kemungkinan).', `Yang memenuhi: ${list} (${n} kemungkinan).`, `Peluang: $${fr(n, 6)}${gcd(n, 6) > 1 ? ` = ${frs(n, 6)}` : ''}$.`] };
  }),
  tf('batas-peluang', 'easy', (r) => {
    const [text, v, why] = r.pick([
      ['Peluang suatu kejadian bisa bernilai 1,2.', false, 'Nilai peluang selalu dari 0 sampai 1.'],
      ['Kejadian yang pasti terjadi memiliki peluang 1.', true, 'Peluang 1 berarti pasti terjadi.'],
      ['Kejadian yang mustahil memiliki peluang 0.', true, 'Peluang 0 berarti tidak mungkin terjadi.'],
      ['Peluang muncul angka 7 pada sebuah dadu biasa adalah 0.', true, 'Dadu biasa hanya memiliki angka 1 sampai 6.'],
      ['Jika peluang hujan 0,3, peluang tidak hujan adalah 0,3.', false, 'Peluang tidak hujan $= 1 − 0,3 = 0,7$.'],
      ['Peluang muncul gambar pada pelemparan sekeping koin adalah setengah.', true, 'Ada dua kemungkinan yang sama: angka dan gambar.'],
    ] as [string, boolean, string][]);
    return { q: text, a: v, ex: [why] };
  }),
  num('ruang-sampel-koin', 'easy', (r) => {
    const n = r.int(2, 5);
    return { q: `Berapa banyak anggota ruang sampel pada pelemparan ${n} koin sekaligus?`, a: 2 ** n, ex: ['Setiap koin punya 2 kemungkinan: angka atau gambar.', `$${Array(n).fill(2).join(' × ')} = 2^${n} = ${2 ** n}$.`] };
  }),
  speed('kilat-bola', 'easy', (r) => {
    const a = r.int(2, 6);
    const b = r.int(2, 6);
    return { q: `Kotak berisi ${a} bola merah dan ${b} bola biru. Peluang terambil bola merah …`, a: `$${fr(a, a + b)}$`, x: ([[a, b], [b, a + b], [1, a + b], [1, a], [a + 1, a + b], [a, a + b + 1]] as [number, number][]).filter(([n, d]) => n * (a + b) !== a * d).map(([n, d]) => `$${fr(n, d)}$`), ex: [`Bola merah ${a} dari ${a + b} bola: $${fr(a, a + b)}$.`] };
  }),
  mc('kelereng', 'medium', (r) => {
    const [m, k, h] = [r.int(3, 8), r.int(3, 8), r.int(2, 7)];
    const t = m + k + h;
    return { q: `Kantong berisi ${m} kelereng merah, ${k} kuning, dan ${h} hijau. Satu kelereng diambil acak. Peluang terambil yang **bukan** kuning adalah …`, a: f(m + h, t), x: [f(k, t), f(m, t), f(h, t), f(m + h - 1, t), f(m + h + 1, t)], ex: [`Jumlah kelereng: $${m} + ${k} + ${h} = ${t}$.`, `Yang bukan kuning: $${m} + ${h} = ${m + h}$.`, `Peluang: $${fr(m + h, t)}${gcd(m + h, t) > 1 ? ` = ${frs(m + h, t)}` : ''}$.`] };
  }),
  num('frekuensi-harapan', 'medium', (r) => {
    const [text, n, d] = r.pick([
      ['muncul bilangan prima pada sebuah dadu', 1, 2],
      ['muncul angka 6 pada sebuah dadu', 1, 6],
      ['muncul kelipatan 3 pada sebuah dadu', 1, 3],
      ['muncul gambar pada sekeping koin', 1, 2],
      ['muncul bilangan kurang dari 5 pada sebuah dadu', 2, 3],
    ] as [string, number, number][]);
    const times = r.int(5, 30) * 6;
    return { q: `Pelemparan dilakukan ${times} kali. Berapa frekuensi harapan ${text}?`, a: (times * n) / d, unit: 'kali', ex: ['Frekuensi harapan = peluang × banyak percobaan.', `Peluangnya $${fr(n, d)}$, jadi $${fr(n, d)} × ${times} = ${(times * n) / d}$ kali.`] };
  }),
  mc('empiris', 'medium', (r) => {
    const total = r.pick([40, 50, 60, 80]);
    const head = total / 2 + r.pick([-6, -4, -2, 2, 4, 6]);
    return { q: `Sebuah koin dilempar ${total} kali dan muncul angka sebanyak ${head} kali. Peluang **empiris** muncul angka adalah …`, a: f(head, total), x: [f(1, 2), f(total - head, total), f(1, total), f(head + 1, total)], ex: ['Peluang empiris dihitung dari hasil percobaan, bukan dari teori.', `$${fr(head, total)}${gcd(head, total) > 1 ? ` = ${frs(head, total)}` : ''}$.`] };
  }),
  match('jodoh-peluang', 'medium', () => ({
    q: 'Jodohkan kejadian dengan peluangnya.',
    pairs: [
      ['Muncul gambar pada satu koin', f(1, 2)],
      ['Muncul angka 4 pada satu dadu', f(1, 6)],
      ['Muncul angka lebih dari 4 pada satu dadu', f(1, 3)],
      ['Muncul dua gambar pada dua koin', f(1, 4)],
      ['Muncul angka 8 pada satu dadu', '0'],
      ['Muncul angka kurang dari 5 pada satu dadu', f(2, 3)],
    ],
    ex: [],
  })),
  mc('dua-dadu', 'hard', (r) => {
    const s = r.int(3, 11);
    const n = 6 - Math.abs(7 - s);
    const list: string[] = [];
    for (let a = 1; a <= 6; a++) if (s - a >= 1 && s - a <= 6) list.push(`(${a},${s - a})`);
    return { q: `Dua dadu dilempar bersamaan. Peluang jumlah kedua mata dadu **${s}** adalah …`, a: f(n, 36), x: [f(n + 1, 36), f(Math.max(1, n - 1), 36), f(s, 36), f(1, 12), f(n, 12)], ex: ['Ruang sampel dua dadu: $6 × 6 = 36$.', `Pasangan yang berjumlah ${s}: ${list.join(', ')} (${n} pasang).`, `Peluang: $${fr(n, 36)}${gcd(n, 36) > 1 ? ` = ${frs(n, 36)}` : ''}$.`] };
  }),
  mc('tiga-koin', 'hard', (r) => {
    const [text, n, list] = r.pick([
      ['tepat dua gambar', 3, 'GGA, GAG, AGG'],
      ['tepat satu angka', 3, 'AGG, GAG, GGA'],
      ['paling sedikit satu gambar', 7, 'semua kecuali AAA'],
      ['ketiganya sama', 2, 'AAA, GGG'],
      ['paling sedikit dua angka', 4, 'AAA, AAG, AGA, GAA'],
    ] as [string, number, string][]);
    return { q: `Tiga koin dilempar bersamaan. Peluang muncul ${text} adalah …`, a: f(n, 8), x: [f(1, 8), f(3, 8), f(1, 2), f(7, 8), f(1, 4), f(5, 8)], ex: ['Ruang sampel: AAA, AAG, AGA, GAA, AGG, GAG, GGA, GGG (8 kemungkinan).', `Yang memenuhi: ${list} (${n}).`, `Peluang: $${fr(n, 8)}${gcd(n, 8) > 1 ? ` = ${frs(n, 8)}` : ''}$.`] };
  }),
  story('undian', 'hard', (r) => {
    const n = r.pick([20, 24, 25, 30, 40, 50]);
    const [p, q] = r.pick([[3, 5], [2, 5], [2, 3], [4, 6]] as [number, number][]);
    const l = (p * q) / gcd(p, q);
    const count = Math.floor(n / p) + Math.floor(n / q) - Math.floor(n / l);
    return { q: `Kartu bernomor 1 sampai ${n} dikocok, lalu diambil satu. Dari ${n} kartu, berapa kartu yang bernomor kelipatan ${p} **atau** kelipatan ${q}?`, a: count, unit: 'kartu', ex: [`Kelipatan ${p}: ${Math.floor(n / p)} kartu. Kelipatan ${q}: ${Math.floor(n / q)} kartu.`, `Kelipatan keduanya (kelipatan ${l}): ${Math.floor(n / l)} kartu, terhitung dua kali.`, `$${Math.floor(n / p)} + ${Math.floor(n / q)} − ${Math.floor(n / l)} = ${count}$ kartu, sehingga peluangnya $${frs(count, n)}$.`] };
  }),
]);
