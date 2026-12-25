import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, fr, pt } from '../../format';

const quadrant = (x: number, y: number) => (x > 0 ? (y > 0 ? 'I' : 'IV') : y > 0 ? 'II' : 'III');
const p = (x: number, y: number) => `$${pt(x, y)}$`;

export default topic('koordinat-kartesius', 8, 'Koordinat Kartesius', 'Membaca titik, kuadran, jarak, dan bangun pada bidang koordinat.', [
  mc('kuadran', 'easy', (r) => {
    const x = r.nonZero(-9, 9);
    const y = r.nonZero(-9, 9);
    const q = quadrant(x, y);
    return { q: `Titik ${p(x, y)} terletak di kuadran …`, a: q, x: ['I', 'II', 'III', 'IV'].filter((k) => k !== q), ex: [`Nilai $x$ ${x > 0 ? 'positif (kanan)' : 'negatif (kiri)'}, nilai $y$ ${y > 0 ? 'positif (atas)' : 'negatif (bawah)'}.`, `Kuadran I (+,+), II (−,+), III (−,−), IV (+,−). Jadi kuadran ${q}.`] };
  }),
  mc('baca-titik', 'easy', (r) => {
    let x = r.nonZero(-5, 5);
    const y = r.nonZero(-5, 5);
    while (Math.abs(x) === Math.abs(y)) x = r.nonZero(-5, 5);
    return { q: 'Koordinat titik A pada gambar adalah …', fig: { k: 'plane', points: [{ x, y, label: 'A' }], range: 6 }, a: p(x, y), x: [p(y, x), p(-x, y), p(x, -y), p(-x, -y)], ex: [`Dari titik asal, bergerak ${Math.abs(x)} satuan ke ${x > 0 ? 'kanan' : 'kiri'}: $x = ${fmt(x)}$.`, `Lalu ${Math.abs(y)} satuan ke ${y > 0 ? 'atas' : 'bawah'}: $y = ${fmt(y)}$.`, `Jadi A${p(x, y)}.`] };
  }),
  tf('jarak-sumbu', 'easy', (r) => {
    const x = r.nonZero(-9, 9);
    let y = r.nonZero(-9, 9);
    while (Math.abs(x) === Math.abs(y)) y = r.nonZero(-9, 9);
    const axis = r.pick(['X', 'Y']);
    const real = axis === 'X' ? Math.abs(y) : Math.abs(x);
    const yes = r.bool();
    const said = yes ? real : axis === 'X' ? Math.abs(x) : Math.abs(y);
    return { q: `Jarak titik ${p(x, y)} ke sumbu-${axis} adalah ${said} satuan.`, a: yes, ex: [`Jarak ke sumbu-X dilihat dari nilai $y$, jarak ke sumbu-Y dilihat dari nilai $x$.`, `Jarak ke sumbu-${axis}: ${real} satuan.`] };
  }),
  speed('kilat-kuadran', 'easy', (r) => {
    const x = r.nonZero(-9, 9);
    const y = r.nonZero(-9, 9);
    const said = r.pick(['I', 'II', 'III', 'IV']);
    const q = quadrant(x, y);
    return { q: `${p(x, y)} ada di kuadran ${said}.`, a: q === said, ex: [`Titik itu ada di kuadran ${q}.`] };
  }),
  mc('posisi-relatif', 'medium', (r) => {
    const a = r.nonZero(-6, 6);
    const b = r.nonZero(-6, 6);
    const c = r.nonZero(-6, 6);
    const d = r.nonZero(-6, 6);
    return { q: `Posisi titik P${p(a, b)} terhadap titik Q${p(c, d)} adalah …`, a: p(a - c, b - d), x: [p(c - a, d - b), p(a + c, b + d), p(a - c, d - b), p(c - a, b - d), p(a - c + 1, b - d)], ex: ['Posisi relatif = koordinat P dikurangi koordinat Q.', `$(${fmt(a)} − ${c < 0 ? `(${fmt(c)})` : c}, ${fmt(b)} − ${d < 0 ? `(${fmt(d)})` : d}) = ${pt(a - c, b - d)}$.`] };
  }),
  num('panjang-mendatar', 'medium', (r) => {
    const y = r.int(-6, 6);
    const a = r.int(-9, -1);
    const b = r.int(1, 9);
    const vertical = r.bool();
    return { q: `Berapa satuan jarak titik A${vertical ? p(y, a) : p(a, y)} dan B${vertical ? p(y, b) : p(b, y)}?`, a: b - a, unit: 'satuan', ex: [`Kedua titik punya nilai $${vertical ? 'x' : 'y'}$ yang sama, jadi garisnya ${vertical ? 'tegak' : 'mendatar'}.`, `Jarak: $${b} − (${fmt(a)}) = ${b - a}$ satuan.`] };
  }),
  story('peta-harta', 'medium', (r) => {
    const x = r.int(-5, 3);
    const y = r.int(-5, 3);
    const e = r.int(3, 7);
    const n = r.int(3, 7);
    const w = r.int(1, e - 1);
    return { q: `Raka berdiri di titik ${p(x, y)}. Ia berjalan ${e} langkah ke timur, ${n} langkah ke utara, lalu ${w} langkah ke barat. Di titik mana ia sekarang?`, a: p(x + e - w, y + n), x: [p(x + e + w, y + n), p(x + e - w, y - n), p(x + n, y + e - w), p(x - e + w, y + n)], ex: [`Timur menambah $x$, barat mengurangi $x$: $${fmt(x)} + ${e} − ${w} = ${fmt(x + e - w)}$.`, `Utara menambah $y$: $${fmt(y)} + ${n} = ${fmt(y + n)}$.`, `Posisinya ${p(x + e - w, y + n)}.`] };
  }),
  match('jodoh-letak', 'easy', (r) => ({
    q: 'Jodohkan titik dengan letaknya.',
    pairs: [
      [p(r.int(1, 9), r.int(1, 9)), 'kuadran I'],
      [p(-r.int(1, 9), r.int(1, 9)), 'kuadran II'],
      [p(-r.int(1, 9), -r.int(1, 9)), 'kuadran III'],
      [p(r.int(1, 9), -r.int(1, 9)), 'kuadran IV'],
      [p(r.int(1, 9), 0), 'sumbu-X'],
      [p(0, r.int(1, 9)), 'sumbu-Y'],
    ],
    ex: [],
  })),
  num('luas-segitiga', 'hard', (r) => {
    const x1 = r.int(-5, -1);
    const base = r.int(2, 5) * 2;
    const y1 = r.int(-4, 0);
    const h = r.int(3, 6);
    const x3 = x1 + r.int(0, base);
    return { q: `Berapa luas segitiga dengan titik sudut A${p(x1, y1)}, B${p(x1 + base, y1)}, dan C${p(x3, y1 + h)}?`, fig: { k: 'plane', polys: [[[x1, y1], [x1 + base, y1], [x3, y1 + h]]], points: [{ x: x1, y: y1, label: 'A' }, { x: x1 + base, y: y1, label: 'B' }, { x: x3, y: y1 + h, label: 'C' }], range: 9 }, a: (base * h) / 2, unit: 'satuan luas', ex: [`Alas AB mendatar: $${x1 + base} − (${fmt(x1)}) = ${base}$.`, `Tinggi dari C ke AB: $${fmt(y1 + h)} − ${y1 < 0 ? `(${fmt(y1)})` : y1} = ${h}$.`, `Luas: $${fr(1, 2)} × ${base} × ${h} = ${(base * h) / 2}$.`] };
  }),
  mc('titik-keempat', 'hard', (r) => {
    const x = r.int(-5, 0);
    const y = r.int(-5, 0);
    const w = r.int(3, 6);
    const h = r.int(2, 5);
    const s = r.int(1, 3);
    const A = [x, y] as const;
    const B = [x + w, y] as const;
    const C = [x + w + s, y + h] as const;
    const D = [x + s, y + h] as const;
    return { q: `ABCD adalah jajar genjang dengan A${p(...A)}, B${p(...B)}, dan C${p(...C)}. Koordinat titik D adalah …`, a: p(...D), x: [p(x - s, y + h), p(x + s, y - h), p(x, y + h), p(x + s + 1, y + h)], ex: ['Pada jajar genjang ABCD, sisi AD sejajar dan sama panjang dengan BC.', `Dari B ke C: ${s} ke kanan dan ${h} ke atas.`, `Dari A dengan langkah yang sama: $(${fmt(x)} + ${s}, ${fmt(y)} + ${h}) = ${pt(...D)}$.`] };
  }),
  num('keliling-persegi-panjang', 'hard', (r) => {
    const x = r.int(-6, -1);
    const y = r.int(-6, -1);
    const w = r.int(4, 10);
    const h = r.int(3, 9);
    return { q: `Persegi panjang KLMN memiliki titik K${p(x, y)} dan M${p(x + w, y + h)} yang berhadapan, sisinya sejajar sumbu koordinat. Berapa kelilingnya?`, a: 2 * (w + h), unit: 'satuan', ex: [`Panjang mendatar: $${fmt(x + w)} − (${fmt(x)}) = ${w}$.`, `Panjang tegak: $${fmt(y + h)} − (${fmt(y)}) = ${h}$.`, `Keliling: $2 × (${w} + ${h}) = ${2 * (w + h)}$ satuan.`] };
  }),
]);
