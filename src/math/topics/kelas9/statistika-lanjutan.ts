import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, sum } from '../../format';
import type { Rng } from '@/systems/rng';

const asc = (xs: number[]) => [...xs].sort((a, b) => a - b);
const data = (r: Rng, n: number, lo: number, hi: number) => Array.from({ length: n }, () => r.int(lo, hi));

export default topic('statistika-lanjutan', 9, 'Statistika Lanjutan', 'Kuartil, jangkauan interkuartil, diagram kotak garis, dan pengaruh pencilan.', [
  num('kuartil-bawah', 'easy', (r) => {
    const s = asc(r.sample(Array.from({ length: 30 }, (_, i) => i + 2), 7));
    const xs = r.shuffle(s);
    const [name, i] = r.pick([['bawah (Q₁)', 1], ['atas (Q₃)', 5]] as [string, number][]);
    return { q: `Berapa kuartil ${name} dari data ${xs.join(', ')}?`, a: s[i]!, ex: [`Urutkan: ${s.join(', ')}. Mediannya ${s[3]}.`, i === 1 ? `Separuh bawah: ${s.slice(0, 3).join(', ')}. Tengahnya ${s[1]}.` : `Separuh atas: ${s.slice(4).join(', ')}. Tengahnya ${s[5]}.`] };
  }),
  num('jangkauan', 'easy', (r) => {
    const xs = data(r, 8, 12, 60);
    return { q: `Berapa jangkauan data ${xs.join(', ')}?`, a: Math.max(...xs) - Math.min(...xs), ex: ['Jangkauan = data terbesar − data terkecil.', `$${Math.max(...xs)} − ${Math.min(...xs)} = ${Math.max(...xs) - Math.min(...xs)}$.`] };
  }),
  tf('bagian-kuartil', 'easy', (r) => {
    const [text, v, why] = r.pick([
      ['Kuartil membagi data terurut menjadi empat bagian yang sama banyak.', true, 'Tiga kuartil (Q₁, Q₂, Q₃) memotong data menjadi empat bagian.'],
      ['Kuartil kedua sama dengan median.', true, 'Q₂ berada tepat di tengah data, jadi sama dengan median.'],
      ['Sekitar 75% data berada di bawah Q₁.', false, 'Di bawah Q₁ hanya sekitar 25% data.'],
      ['Mean tidak pernah terpengaruh oleh data yang sangat besar.', false, 'Mean ikut naik kalau ada data yang sangat besar. Yang tahan adalah median.'],
    ] as [string, boolean, string][]);
    return { q: text, a: v, ex: [why] };
  }),
  speed('kilat-interkuartil', 'easy', (r) => {
    const q1 = r.int(10, 40);
    const d = r.int(5, 25);
    return { q: `$Q_1 = ${q1}$ dan $Q_3 = ${q1 + d}$. Jangkauan interkuartilnya …`, a: `${d}`, x: [`${2 * q1 + d}`, `${d + 1}`, `${d - 1}`, `${d + 5}`], ex: [`$Q_3 − Q_1 = ${q1 + d} − ${q1} = ${d}$.`] };
  }),
  num('kuartil-genap', 'medium', (r) => {
    const s = asc(data(r, 8, 20, 70));
    const xs = r.shuffle(s);
    const q1 = (s[1]! + s[2]!) / 2;
    const q3 = (s[5]! + s[6]!) / 2;
    const up = r.bool();
    return { q: `Berapa kuartil ${up ? 'atas (Q₃)' : 'bawah (Q₁)'} dari data ${xs.join(', ')}?`, a: up ? q3 : q1, hint: 'Boleh memakai koma, mis. 27,5', ex: [`Urutkan: ${s.join(', ')}.`, up ? `Separuh atas: ${s.slice(4).join(', ')}.` : `Separuh bawah: ${s.slice(0, 4).join(', ')}.`, up ? `$Q_3 = (${s[5]} + ${s[6]}) : 2 = ${fmt(q3)}$.` : `$Q_1 = (${s[1]} + ${s[2]}) : 2 = ${fmt(q1)}$.`] };
  }),
  num('boxplot', 'medium', (r) => {
    const min = r.int(20, 35);
    const q1 = min + r.int(6, 12);
    const q2 = q1 + r.int(5, 12);
    const q3 = q2 + r.int(5, 12);
    const max = q3 + r.int(6, 14);
    const [text, v, why] = r.pick([
      ['jangkauan interkuartil', q3 - q1, `$Q_3 − Q_1 = ${q3} − ${q1} = ${q3 - q1}$`],
      ['median', q2, `garis di dalam kotak menunjukkan ${q2}`],
      ['jangkauan', max - min, `$${max} − ${min} = ${max - min}$`],
    ] as [string, number, string][]);
    return { q: `Berapa **${text}** data pada diagram kotak garis berikut?`, fig: { k: 'boxplot', min, q1, q2, q3, max }, a: v, ex: ['Ujung garis = data terkecil dan terbesar, tepi kotak = Q₁ dan Q₃, garis di dalam kotak = median.', `${text[0]!.toUpperCase()}${text.slice(1)}: ${why}.`] };
  }),
  num('median-tabel', 'medium', (r) => {
    const vals = [5, 6, 7, 8, 9];
    let f: number[] = [];
    let n = 0;
    do {
      f = vals.map(() => r.int(2, 9));
      n = sum(f);
    } while (n % 2 === 0);
    const mid = (n + 1) / 2;
    let acc = 0;
    let v = 0;
    const cum: number[] = [];
    vals.forEach((x, i) => {
      acc += f[i]!;
      cum.push(acc);
      if (!v && acc >= mid) v = x;
    });
    return { q: 'Berapa median nilai pada tabel?', fig: { k: 'table', head: ['Nilai', ...vals.map(String)], rows: [['Frekuensi', ...f.map(String)]] }, a: v, ex: [`Banyak data: ${n}, jadi median adalah data ke-${mid}.`, `Frekuensi kumulatif: ${cum.join(', ')}.`, `Data ke-${mid} bernilai ${v}.`] };
  }),
  match('istilah', 'medium', () => ({
    q: 'Untuk data 2, 4, 5, 7, 8, 10, 13, jodohkan ukuran dengan nilainya.',
    pairs: [
      ['Median (Q₂)', '7'],
      ['Kuartil bawah (Q₁)', '4'],
      ['Kuartil atas (Q₃)', '10'],
      ['Jangkauan', '11'],
      ['Jangkauan interkuartil', '6'],
    ],
    ex: ['Median data ke-4: 7. Separuh bawah 2, 4, 5 bertengah 4. Separuh atas 8, 10, 13 bertengah 10.', 'Jangkauan $13 − 2 = 11$. Interkuartil $10 − 4 = 6$.'],
  })),
  num('simpangan-kuartil', 'hard', (r) => {
    const s = asc(data(r, 10, 30, 90));
    const q1 = s[2]!;
    const q3 = s[7]!;
    return { q: `Berapa simpangan kuartil dari data ${r.shuffle(s).join(', ')}?`, a: (q3 - q1) / 2, hint: 'Boleh memakai koma, mis. 6,5', ex: [`Urutkan: ${s.join(', ')}.`, `$Q_1 = ${q1}$ (tengah lima data pertama) dan $Q_3 = ${q3}$ (tengah lima data terakhir).`, `Simpangan kuartil $= \\frac{1}{2}(Q_3 − Q_1) = \\frac{1}{2} × ${q3 - q1} = ${fmt((q3 - q1) / 2)}$.`] };
  }),
  mc('pencilan', 'hard', (r) => {
    const base = r.int(5, 9);
    const xs = [base, base + 1, base + 1, base + 2, base + 3];
    const big = r.pick([60, 80, 100]);
    return { q: `Uang jajan lima siswa (ribu rupiah): ${xs.join(', ')}. Lalu satu siswa dengan uang jajan ${big} ikut didata. Ukuran yang **paling sedikit** berubah adalah …`, a: 'median', x: ['mean', 'jangkauan', 'data terbesar'], ex: [`Mean berubah dari ${fmt(sum(xs) / 5)} menjadi ${fmt((sum(xs) + big) / 6, 2)}.`, `Jangkauan berubah dari 3 menjadi ${big - base}.`, `Median hanya bergeser dari ${xs[2]} menjadi ${fmt((xs[2]! + xs[3]!) / 2)}. Median tahan terhadap pencilan.`] };
  }),
  story('keluar-satu', 'hard', (r) => {
    let n = 0, m = 0, k = 0, x = 0;
    do {
      n = r.int(8, 15);
      m = r.int(150, 160);
      k = r.pick([-1, 1]);
      // Setelah satu anggota keluar, rata-rata n − 1 orang menjadi m + k.
      x = n * m - (n - 1) * (m + k);
    } while (x < 140 || x > 175);
    return { q: `Rata-rata tinggi ${n} pemain voli adalah ${m} cm. Setelah satu pemain keluar, rata-rata tinggi pemain yang tersisa menjadi ${m + k} cm. Berapa tinggi pemain yang keluar?`, a: x, unit: 'cm', ex: [`Jumlah tinggi awal: $${n} × ${m} = ${fmt(n * m)}$ cm.`, `Jumlah tinggi sisa: $${n - 1} × ${m + k} = ${fmt((n - 1) * (m + k))}$ cm.`, `Selisihnya $${fmt(n * m)} − ${fmt((n - 1) * (m + k))} = ${x}$ cm.`] };
  }),
]);
