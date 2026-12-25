import { fill, match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, sum } from '../../format';
import type { Rng } from '@/systems/rng';

const asc = (xs: number[]) => [...xs].sort((a, b) => a - b);

/** Data acak dengan rata-rata bulat. */
function withMean(r: Rng, n: number, lo: number, hi: number) {
  for (;;) {
    const xs = Array.from({ length: n }, () => r.int(lo, hi));
    if (sum(xs) % n === 0) return xs;
  }
}

export default topic('statistika', 8, 'Statistika', 'Mean, median, modus, dan jangkauan dari sekumpulan data.', [
  num('mean', 'easy', (r) => {
    const xs = withMean(r, 5, 4, 15);
    return { q: `Berapa rata-rata (mean) dari data ${xs.join(', ')}?`, a: sum(xs) / 5, ex: ['Mean = jumlah data : banyak data.', `$(${xs.join(' + ')}) : 5 = ${sum(xs)} : 5 = ${sum(xs) / 5}$.`] };
  }),
  num('modus', 'easy', (r) => {
    const [m, ...rest] = r.sample([4, 5, 6, 7, 8, 9, 10], 5) as [number, number, number, number, number];
    const xs = r.shuffle([m, m, m, rest[0], rest[0], ...rest.slice(1)]);
    return { q: `Berapa modus dari data ${xs.join(', ')}?`, a: m, ex: ['Modus adalah nilai yang paling sering muncul.', `Nilai ${m} muncul 3 kali, paling banyak di antara yang lain.`] };
  }),
  num('median-ganjil', 'easy', (r) => {
    const xs = Array.from({ length: 7 }, () => r.int(2, 30));
    const s = asc(xs);
    return { q: `Berapa median dari data ${xs.join(', ')}?`, a: s[3]!, ex: [`Urutkan dulu: ${s.join(', ')}.`, `Data ke-4 dari 7 data berada tepat di tengah: ${s[3]}.`] };
  }),
  tf('urut-dulu', 'easy', (r) => {
    let xs: number[] = [];
    let s: number[] = [];
    do {
      xs = Array.from({ length: 5 }, () => r.int(3, 20));
      s = asc(xs);
    } while (xs[2] === s[2]);
    const yes = r.bool();
    return { q: `Median dari data ${xs.join(', ')} adalah ${yes ? s[2] : xs[2]}.`, a: yes, ex: ['Data harus diurutkan sebelum mencari median.', `Urutannya ${s.join(', ')}, jadi mediannya ${s[2]}.`] };
  }),
  speed('kilat-jangkauan', 'easy', (r) => {
    const xs = r.sample(Array.from({ length: 28 }, (_, i) => i + 3), 5);
    const v = Math.max(...xs) - Math.min(...xs);
    return { q: `Jangkauan data ${xs.join(', ')} adalah …`, a: `${v}`, x: [`${Math.max(...xs)}`, `${v + 1}`, `${v - 1}`, `${v + 2}`], ex: [`Data terbesar − data terkecil: $${Math.max(...xs)} − ${Math.min(...xs)} = ${v}$.`] };
  }),
  num('median-genap', 'medium', (r) => {
    const xs = Array.from({ length: 8 }, () => r.int(40, 95));
    const s = asc(xs);
    const v = (s[3]! + s[4]!) / 2;
    return { q: `Berapa median dari data ${xs.join(', ')}?`, a: v, hint: 'Boleh memakai koma, mis. 7,5', ex: [`Urutkan: ${s.join(', ')}.`, `Ada 8 data, jadi median di antara data ke-4 dan ke-5.`, `$(${s[3]} + ${s[4]}) : 2 = ${fmt(v)}$.`] };
  }),
  num('mean-tabel', 'medium', (r) => {
    const scores = [60, 70, 80, 90];
    let f: number[] = [];
    let total = 0;
    do {
      f = scores.map(() => r.int(2, 9));
      total = sum(scores.map((s, i) => s * f[i]!));
    } while (total % sum(f) !== 0);
    return { q: 'Berapa rata-rata nilai pada tabel?', fig: { k: 'table', head: ['Nilai', ...scores.map(String)], rows: [['Frekuensi', ...f.map(String)]] }, a: total / sum(f), ex: ['Kalikan tiap nilai dengan frekuensinya, lalu jumlahkan.', `$${scores.map((s, i) => `${s} × ${f[i]}`).join(' + ')} = ${fmt(total)}$.`, `Bagi banyak siswa: $${fmt(total)} : ${sum(f)} = ${total / sum(f)}$.`] };
  }),
  fill('data-hilang', 'medium', (r) => {
    const xs = withMean(r, 5, 5, 12);
    const m = sum(xs) / 5;
    const x = xs[4]!;
    return { q: `Rata-rata dari ${xs.slice(0, 4).join(', ')}, dan $x$ adalah ${m}. Nilai $x$ adalah …`, a: x, ex: [`Jumlah seluruh data: $5 × ${m} = ${5 * m}$.`, `Jumlah empat data: ${sum(xs.slice(0, 4))}.`, `$x = ${5 * m} − ${sum(xs.slice(0, 4))} = ${x}$.`] };
  }),
  match('istilah', 'medium', () => ({
    q: 'Untuk data 2, 3, 3, 5, 12, jodohkan ukuran dengan nilainya.',
    pairs: [
      ['Modus', '3 (paling sering muncul)'],
      ['Mean', '5'],
      ['Jangkauan', '10'],
      ['Data terbesar', '12'],
    ],
    ex: ['Modus: 3 muncul dua kali.', 'Mean: $25 : 5 = 5$.', 'Jangkauan: $12 − 2 = 10$.'],
  })),
  story('nilai-susulan', 'hard', (r) => {
    const n = r.pick([14, 19, 24]);
    const m = r.int(65, 98 - n);
    const score = (n + 1) * (m + 1) - n * m;
    return { q: `Rata-rata nilai ${n} siswa adalah ${m}. Setelah Tika ikut ulangan susulan, rata-rata ${n + 1} siswa menjadi ${m + 1}. Berapa nilai Tika?`, a: score, ex: [`Jumlah nilai ${n} siswa: $${n} × ${m} = ${fmt(n * m)}$.`, `Jumlah nilai ${n + 1} siswa: $${n + 1} × ${m + 1} = ${fmt((n + 1) * (m + 1))}$.`, `Nilai Tika: $${fmt((n + 1) * (m + 1))} − ${fmt(n * m)} = ${score}$.`] };
  }),
  story('rata-gabungan', 'hard', (r) => {
    let a = 0, b = 0, ma = 0, mb = 0;
    do {
      a = r.int(10, 20);
      b = r.int(10, 20);
      ma = r.int(70, 85);
      mb = r.int(70, 90);
    } while (ma === mb || a === b || (a * ma + b * mb) % (a + b) !== 0);
    const v = (a * ma + b * mb) / (a + b);
    return { q: `Rata-rata nilai ${a} siswa laki-laki ${ma} dan ${b} siswa perempuan ${mb}. Berapa rata-rata seluruh siswa?`, a: v, ex: ['Rata-rata gabungan bukan rata-rata dari dua rata-rata kalau banyak siswanya berbeda.', `Jumlah nilai: $${a} × ${ma} + ${b} × ${mb} = ${fmt(a * ma + b * mb)}$.`, `$${fmt(a * ma + b * mb)} : ${a + b} = ${v}$.`] };
  }),
  mc('tambah-tetap', 'hard', (r) => {
    const m = r.int(60, 75);
    const j = r.int(20, 35);
    const k = r.int(3, 10);
    return { q: `Rata-rata nilai kelas ${m} dan jangkauannya ${j}. Jika semua nilai ditambah ${k}, rata-rata dan jangkauannya menjadi …`, a: `${m + k} dan ${j}`, x: [`${m + k} dan ${j + k}`, `${m} dan ${j + k}`, `${m} dan ${j}`], ex: [`Semua data bergeser ${k}, jadi rata-rata ikut naik ${k}: $${m} + ${k} = ${m + k}$.`, `Selisih data terbesar dan terkecil tidak berubah, jadi jangkauan tetap ${j}.`] };
  }),
]);
