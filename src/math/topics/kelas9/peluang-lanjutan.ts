import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fr, frs, gcd } from '../../format';

const f = (n: number, d: number) => `$${frs(n, d)}$`;

export default topic('peluang-lanjutan', 9, 'Peluang Kejadian Majemuk', 'Kaidah pencacahan, kejadian saling lepas, saling bebas, dan komplemen.', [
  num('kaidah-kali', 'easy', (r) => {
    const [a, b, c] = [r.int(3, 6), r.int(2, 5), r.int(2, 4)];
    return { q: `Arman punya ${a} kaos, ${b} celana, dan ${c} pasang sepatu. Berapa banyak setelan berbeda yang bisa ia pakai?`, a: a * b * c, unit: 'setelan', ex: ['Setiap pilihan kaos bisa dipasangkan dengan setiap celana dan sepatu.', `$${a} × ${b} × ${c} = ${a * b * c}$ setelan.`] };
  }),
  num('ruang-sampel', 'easy', (r) => {
    const [text, v, how] = r.pick([
      ['sebuah dadu dan sebuah koin', 12, '6 × 2'],
      ['dua buah dadu', 36, '6 × 6'],
      ['sebuah dadu dan dua koin', 24, '6 × 2 × 2'],
      ['tiga buah koin', 8, '2 × 2 × 2'],
      ['dua dadu dan sebuah koin', 72, '6 × 6 × 2'],
    ] as [string, number, string][]);
    return { q: `Berapa banyak anggota ruang sampel dari pelemparan ${text} bersamaan?`, a: v, ex: ['Kalikan banyak kemungkinan tiap benda.', `$${how} = ${v}$.`] };
  }),
  tf('lepas-bebas', 'easy', (r) => {
    const [text, v, why] = r.pick([
      ['Pada satu kali pelemparan dadu, muncul angka genap dan muncul angka ganjil adalah kejadian saling lepas.', true, 'Keduanya tidak mungkin terjadi bersamaan pada satu lemparan.'],
      ['Hasil pelemparan koin pertama memengaruhi hasil pelemparan koin kedua.', false, 'Kedua lemparan saling bebas, hasilnya tidak saling memengaruhi.'],
      ['Peluang suatu kejadian ditambah peluang komplemennya selalu 1.', true, '$P(A) + P(A^c) = 1$.'],
      ['Mengambil dua kartu tanpa pengembalian adalah dua kejadian yang saling bebas.', false, 'Setelah kartu pertama diambil, banyak kartu berkurang sehingga peluang kedua berubah.'],
    ] as [string, boolean, string][]);
    return { q: text, a: v, ex: [why] };
  }),
  speed('kilat-komplemen', 'easy', (r) => {
    const n = r.int(1, 8);
    return { q: `Peluang hujan $${fr(n, 9)}$. Peluang tidak hujan …`, a: `$${fr(9 - n, 9)}$`, x: [`$${fr(n, 9)}$`, `$${fr(9, n)}$`, `$${fr(n === 4 ? 6 : Math.min(8, 10 - n), 9)}$`, `$${fr(1, 9)}$`, `$${fr(8, 9)}$`, `$${fr(2, 9)}$`], ex: [`$1 − ${fr(n, 9)} = ${fr(9 - n, 9)}$.`] };
  }),
  mc('dadu-koin', 'medium', (r) => {
    const [text, n] = r.pick([['angka genap', 3], ['angka 6', 1], ['bilangan prima', 3], ['angka lebih dari 4', 2], ['angka kurang dari 5', 4]] as [string, number][]);
    return { q: `Sebuah dadu dan sebuah koin dilempar bersamaan. Peluang muncul ${text} pada dadu **dan** gambar pada koin adalah …`, a: f(n, 12), x: [f(n, 6), f(n + 6 > 11 ? 11 : n + 6, 12), f(1, 2), f(n + 1, 12), f(1, 8)], ex: ['Kejadian pada dadu dan koin saling bebas, jadi peluangnya dikalikan.', `$${fr(n, 6)} × ${fr(1, 2)} = ${fr(n, 12)}${gcd(n, 12) > 1 ? ` = ${frs(n, 12)}` : ''}$.`] };
  }),
  mc('saling-lepas', 'medium', (r) => {
    const s = r.pick([3, 4, 5, 6, 8, 9]);
    const ways = 6 - Math.abs(7 - s);
    const n = ways + 2;
    return { q: `Dua dadu dilempar bersamaan. Peluang jumlah kedua mata dadu ${s} **atau** 11 adalah …`, a: f(n, 36), x: [f(ways, 36), f(n - 1, 36), f(n + 1, 36), f(2 * ways, 36 * 36), f(1, 2)], ex: ['Kedua kejadian saling lepas, jadi peluangnya dijumlahkan.', `Jumlah ${s}: ${ways} pasang. Jumlah 11: 2 pasang, yaitu (5,6) dan (6,5).`, `Peluang: $${fr(ways, 36)} + ${fr(2, 36)} = ${fr(n, 36)}${gcd(n, 36) > 1 ? ` = ${frs(n, 36)}` : ''}$.`] };
  }),
  mc('dengan-pengembalian', 'medium', (r) => {
    const m = r.int(2, 6);
    const b = r.int(2, 6);
    const t = m + b;
    return { q: `Kotak berisi ${m} bola merah dan ${b} bola biru. Satu bola diambil, **dikembalikan**, lalu diambil satu lagi. Peluang keduanya merah adalah …`, a: f(m * m, t * t), x: [f(m * (m - 1), t * (t - 1)), f(m, t), f(2 * m, t * t), f(b * b, t * t), f(m * b, t * t), f(m * m + 1, t * t), f(1, t * t)], ex: ['Karena dikembalikan, isi kotak tetap dan kedua pengambilan saling bebas.', `$${fr(m, t)} × ${fr(m, t)} = ${fr(m * m, t * t)}${gcd(m * m, t * t) > 1 ? ` = ${frs(m * m, t * t)}` : ''}$.`] };
  }),
  num('susunan-huruf', 'medium', (r) => {
    const word = r.pick(['BUKU', 'KUDA', 'PENA', 'TIGA', 'LIMA', 'DUA', 'SATU', 'KUBUS', 'RUMUS', 'ANGKA', 'KELAS']);
    const n = word.length;
    const counts = [...word].reduce<Record<string, number>>((acc, ch) => ({ ...acc, [ch]: (acc[ch] ?? 0) + 1 }), {});
    const fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));
    const rep = Object.entries(counts).filter(([, c]) => c > 1);
    const div = rep.reduce((acc, [, c]) => acc * fact(c), 1);
    return { q: `Berapa banyak susunan huruf berbeda yang bisa dibuat dari kata **${word}** (semua huruf dipakai)?`, a: fact(n) / div, unit: 'susunan', ex: [`Ada ${n} huruf: $${n}! = ${fact(n)}$ susunan.`, rep.length ? `Huruf ${rep.map(([c, k]) => `${c} muncul ${k} kali`).join(', ')}, jadi dibagi $${rep.map(([, k]) => `${k}!`).join(' × ')}$: $${fact(n)} : ${div} = ${fact(n) / div}$.` : 'Semua hurufnya berbeda, jadi tidak perlu dibagi.'] };
  }),
  match('jodoh', 'medium', () => ({
    q: 'Sebuah dadu dilempar dua kali. Jodohkan kejadian dengan peluangnya.',
    pairs: [
      ['Keduanya angka 6', f(1, 36)],
      ['Keduanya genap', f(1, 4)],
      ['Jumlahnya 7', f(1, 6)],
      ['Jumlahnya 13', '0'],
      ['Jumlahnya 4', f(1, 12)],
      ['Tidak ada angka 6', f(25, 36)],
    ],
    ex: ['Ruang sampelnya $6 × 6 = 36$.', 'Keduanya genap: $3 × 3 = 9$. Jumlah 7: 6 pasang. Jumlah 4: 3 pasang.', 'Tidak ada angka 6: $5 × 5 = 25$. Jumlah 13 tidak mungkin.'],
  })),
  mc('tanpa-pengembalian', 'hard', (r) => {
    const m = r.int(3, 6);
    const b = r.int(2, 5);
    const t = m + b;
    return { q: `Kotak berisi ${m} kelereng merah dan ${b} kelereng biru. Dua kelereng diambil satu per satu **tanpa pengembalian**. Peluang keduanya merah adalah …`, a: f(m * (m - 1), t * (t - 1)), x: [f(m * m, t * t), f(m - 1, t - 1), f(m * b, t * (t - 1)), f(b * (b - 1), t * (t - 1)), f(m * (m - 1), t * t), f(m, t)], ex: [`Pengambilan pertama: $${fr(m, t)}$.`, `Pengambilan kedua: tersisa ${m - 1} merah dari ${t - 1} kelereng, peluangnya $${fr(m - 1, t - 1)}$.`, `$${fr(m, t)} × ${fr(m - 1, t - 1)} = ${fr(m * (m - 1), t * (t - 1))}${gcd(m * (m - 1), t * (t - 1)) > 1 ? ` = ${frs(m * (m - 1), t * (t - 1))}` : ''}$.`] };
  }),
  mc('paling-sedikit-satu', 'hard', (r) => {
    const n = r.int(3, 5);
    const t = 2 ** n;
    return { q: `${n} koin dilempar bersamaan. Peluang muncul **paling sedikit satu** gambar adalah …`, a: f(t - 1, t), x: [f(1, t), f(n, t), f(1, 2), f(t - 2, t), f(n - 1, n)], ex: ['Lebih mudah memakai komplemen: tidak ada gambar sama sekali berarti semuanya angka.', `Peluang semuanya angka: $${fr(1, t)}$.`, `$1 − ${fr(1, t)} = ${fr(t - 1, t)}$.`] };
  }),
  story('kode-sandi', 'hard', (r) => {
    const d = r.int(5, 8);
    const odd = Array.from({ length: d }, (_, i) => i + 1).filter((x) => x % 2 === 1).length;
    const v = odd * (d - 1) * (d - 2);
    return { q: `Kode loker terdiri dari 3 angka **berbeda** yang dipilih dari angka 1 sampai ${d}, dan harus berupa bilangan ganjil. Berapa banyak kode yang mungkin?`, a: v, unit: 'kode', ex: [`Angka satuan harus ganjil: ${odd} pilihan.`, `Angka lain harus berbeda: ${d - 1} pilihan, lalu ${d - 2} pilihan.`, `$${odd} × ${d - 1} × ${d - 2} = ${v}$ kode.`] };
  }),
]);
