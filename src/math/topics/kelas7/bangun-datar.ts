import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, fr, rp } from '../../format';

export default topic('bangun-datar', 7, 'Bangun Datar', 'Sifat, keliling, dan luas segitiga serta segi empat.', [
  num('luas-persegi-panjang', 'easy', (r) => {
    const p = r.int(6, 18);
    const l = r.int(3, p - 1);
    return { q: 'Berapa luas persegi panjang pada gambar?', fig: { k: 'poly', pts: [[0, 0], [p, 0], [p, l], [0, l]], sides: [`${p} cm`, `${l} cm`, null, null], right: [0, 1, 2, 3] }, a: p * l, unit: 'cm²', ex: ['Luas persegi panjang = panjang × lebar.', `$${p} × ${l} = ${p * l}$ cm².`] };
  }),
  num('sisi-persegi', 'easy', (r) => {
    const s = r.int(4, 20);
    return { q: `Keliling sebuah persegi ${4 * s} cm. Berapa panjang sisinya?`, a: s, unit: 'cm', ex: ['Keliling persegi = 4 × sisi.', `Sisi $= ${4 * s} : 4 = ${s}$ cm.`] };
  }),
  tf('sifat', 'easy', (r) => {
    const [text, v, why] = r.pick([
      ['Kedua diagonal persegi panjang sama panjang.', true, 'Diagonal persegi panjang memang sama panjang dan saling membagi dua.'],
      ['Semua sisi belah ketupat sama panjang.', true, 'Belah ketupat adalah segi empat dengan empat sisi sama panjang.'],
      ['Diagonal jajar genjang selalu sama panjang.', false, 'Diagonal jajar genjang saling membagi dua, tetapi umumnya tidak sama panjang.'],
      ['Trapesium memiliki dua pasang sisi sejajar.', false, 'Trapesium hanya punya satu pasang sisi sejajar.'],
      ['Kedua diagonal belah ketupat berpotongan tegak lurus.', true, 'Itu salah satu sifat belah ketupat.'],
      ['Layang-layang memiliki empat sudut siku-siku.', false, 'Layang-layang punya sepasang sudut berhadapan yang sama besar, tidak harus siku-siku.'],
      ['Jumlah besar sudut segi empat adalah 360°.', true, 'Segi empat bisa dipotong menjadi dua segitiga: $2 × 180° = 360°$.'],
    ] as [string, boolean, string][]);
    return { q: text, a: v, ex: [why] };
  }),
  speed('kilat-keliling', 'easy', (r) => {
    const p = r.int(5, 15);
    const l = r.int(2, p - 1);
    const v = 2 * (p + l);
    return { q: `Keliling persegi panjang ${p} cm × ${l} cm adalah …`, a: `${v} cm`, x: [`${p + l} cm`, `${p * l} cm`, `${v + 2} cm`, `${v - 2} cm`], ex: [`$2 × (${p} + ${l}) = ${v}$ cm.`] };
  }),
  num('luas-segitiga', 'medium', (r) => {
    const a = r.int(4, 10) * 2;
    const t = r.int(5, 15);
    const foot = r.int(2, a - 2);
    return { q: 'Berapa luas segitiga pada gambar?', fig: { k: 'poly', pts: [[0, 0], [a, 0], [foot, t]], sides: [`${a} cm`, null, null], extra: [{ from: [foot, 0], to: [foot, t], label: `${t} cm`, dashed: true }] }, a: (a * t) / 2, unit: 'cm²', ex: [`Luas segitiga $= ${fr(1, 2)}$ × alas × tinggi.`, `$${fr(1, 2)} × ${a} × ${t} = ${(a * t) / 2}$ cm².`] };
  }),
  num('luas-trapesium', 'medium', (r) => {
    const t = r.int(3, 8) * 2;
    const a = r.int(5, 10);
    const b = a + r.int(3, 9);
    const off = Math.floor((b - a) / 2);
    return { q: 'Berapa luas trapesium pada gambar?', fig: { k: 'poly', pts: [[0, 0], [b, 0], [off + a, t], [off, t]], sides: [`${b} cm`, null, `${a} cm`, null], extra: [{ from: [off, 0], to: [off, t], label: `${t} cm`, dashed: true }] }, a: ((a + b) * t) / 2, unit: 'cm²', ex: [`Luas trapesium $= ${fr(1, 2)}$ × jumlah sisi sejajar × tinggi.`, `$${fr(1, 2)} × (${a} + ${b}) × ${t} = ${((a + b) * t) / 2}$ cm².`] };
  }),
  num('belah-ketupat', 'medium', (r) => {
    const d1 = r.int(4, 10) * 2;
    const d2 = r.int(3, 12) * 2;
    return { q: `Panjang diagonal sebuah belah ketupat ${d1} cm dan ${d2} cm. Berapa luasnya?`, fig: { k: 'poly', pts: [[0, d2 / 2], [d1 / 2, 0], [d1, d2 / 2], [d1 / 2, d2]], extra: [{ from: [0, d2 / 2], to: [d1, d2 / 2], dashed: true, label: `${d1} cm` }, { from: [d1 / 2, 0], to: [d1 / 2, d2], dashed: true, label: `${d2} cm` }] }, a: (d1 * d2) / 2, unit: 'cm²', ex: ['Luas belah ketupat = setengah hasil kali kedua diagonalnya.', `$${fr(1, 2)} × ${d1} × ${d2} = ${(d1 * d2) / 2}$ cm².`] };
  }),
  story('ubin', 'medium', (r) => {
    const u = r.pick([20, 25, 30, 40, 50]);
    // Kelipatan meter yang membuat ubin pas tanpa dipotong.
    const step = u === 30 ? 3 : u === 40 ? 2 : 1;
    const P = step * r.int(Math.ceil(7 / step), Math.floor(12 / step));
    const L = step * r.int(Math.ceil(4 / step), Math.floor(7 / step));
    const n = (P * 100 * L * 100) / (u * u);
    return { q: `Lantai aula berukuran ${P} m × ${L} m akan dipasangi ubin persegi bersisi ${u} cm. Berapa ubin yang dibutuhkan?`, a: n, unit: 'ubin', ex: [`Ubin sepanjang lantai: $${fmt(P * 100)} : ${u} = ${fmt((P * 100) / u)}$.`, `Ubin selebar lantai: $${fmt(L * 100)} : ${u} = ${fmt((L * 100) / u)}$.`, `Total: $${fmt((P * 100) / u)} × ${fmt((L * 100) / u)} = ${fmt(n)}$ ubin.`] };
  }),
  match('rumus', 'medium', () => ({
    q: 'Jodohkan bangun datar dengan rumus luasnya.',
    pairs: [
      ['Persegi', '$s × s$'],
      ['Segitiga', `$${fr(1, 2)} × a × t$`],
      ['Jajar genjang', '$a × t$'],
      ['Layang-layang', `$${fr(1, 2)} × d_1 × d_2$`],
      ['Trapesium', `$${fr(1, 2)} × (a + b) × t$`],
    ],
    ex: [],
  })),
  num('gabungan-L', 'hard', (r) => {
    const w = r.int(8, 14);
    const h = r.int(8, 13);
    const a = r.int(3, w - 4);
    const b = r.int(3, h - 4);
    const v = w * h - (w - a) * (h - b);
    return { q: 'Berapa luas bangun pada gambar? Semua sudutnya siku-siku.', fig: { k: 'poly', pts: [[0, 0], [w, 0], [w, b], [a, b], [a, h], [0, h]], sides: [`${w} cm`, `${b} cm`, null, null, `${a} cm`, `${h} cm`] }, a: v, unit: 'cm²', ex: ['Bagi menjadi dua persegi panjang.', `Bagian bawah: $${w} × ${b} = ${w * b}$ cm².`, `Bagian atas: $${a} × (${h} − ${b}) = ${a * (h - b)}$ cm².`, `Total: $${w * b} + ${a * (h - b)} = ${v}$ cm².`] };
  }),
  story('jalan-taman', 'hard', (r) => {
    const p = r.int(12, 24);
    const l = r.int(8, p - 2);
    const w = r.int(1, 2);
    const area = (p + 2 * w) * (l + 2 * w) - p * l;
    const cost = r.int(4, 9) * 10000;
    return { q: `Kolam berukuran ${p} m × ${l} m dikelilingi jalan selebar ${w} m. Biaya pembuatan jalan ${rp(cost)} per m². Berapa biaya seluruhnya?`, a: area * cost, unit: 'rupiah', ex: [`Ukuran kolam beserta jalan: ${p + 2 * w} m × ${l + 2 * w} m.`, `Luas jalan: $${p + 2 * w} × ${l + 2 * w} − ${p} × ${l} = ${(p + 2 * w) * (l + 2 * w)} − ${p * l} = ${area}$ m².`, `Biaya: $${area} × ${fmt(cost)} = ${fmt(area * cost)}$ rupiah.`] };
  }),
  num('sudut-segitiga', 'hard', (r) => {
    const [a, b, c] = r.pick([[1, 2, 3], [2, 3, 4], [1, 3, 5], [2, 3, 5], [3, 4, 5], [1, 4, 5]] as [number, number, number][]);
    const x = 180 / (a + b + c);
    const which = r.pick(['terbesar', 'terkecil']);
    const v = which === 'terbesar' ? c * x : a * x;
    return { q: `Perbandingan ketiga sudut sebuah segitiga adalah ${a} : ${b} : ${c}. Berapa besar sudut yang **${which}**?`, a: v, unit: '°', ex: [`Jumlah bagian: $${a} + ${b} + ${c} = ${a + b + c}$.`, `Satu bagian: $180° : ${a + b + c} = ${fmt(x)}°$.`, `Sudut ${which}: $${which === 'terbesar' ? c : a} × ${fmt(x)}° = ${fmt(v)}°$.`] };
  }),
  mc('luas-tetap', 'hard', (r) => {
    const k = r.pick([2, 3, 4, 5]);
    return { q: `Jika panjang dan lebar sebuah persegi panjang sama-sama dikalikan ${k}, luasnya menjadi … kali semula.`, a: `${k * k}`, x: [`${k}`, `${2 * k}`, `${k * k * k}`, `${k + 2}`], ex: [`Luas baru: $(${k}p) × (${k}l) = ${k * k} × (p × l)$.`, `Jadi luasnya ${k * k} kali semula.`] };
  }),
]);
