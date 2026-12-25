import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { col, fmt, pt } from '../../format';
import type { Rng } from '@/systems/rng';

const p = (x: number, y: number) => `$${pt(x, y)}$`;
/** Titik yang |x| dan |y|-nya berbeda supaya semua pengecoh berbeda. */
function point(r: Rng, max = 8): [number, number] {
  let x = 0, y = 0;
  do {
    x = r.nonZero(-max, max);
    y = r.nonZero(-max, max);
  } while (Math.abs(x) === Math.abs(y));
  return [x, y];
}

export default topic('transformasi', 9, 'Transformasi Geometri', 'Translasi, refleksi, rotasi, dan dilatasi titik pada bidang.', [
  mc('translasi', 'easy', (r) => {
    const [x, y] = point(r);
    const [a, b] = point(r, 6);
    return { q: `Titik A${p(x, y)} ditranslasikan oleh $T = ${col(a, b)}$. Bayangannya adalah …`, a: p(x + a, y + b), x: [p(x - a, y - b), p(x + b, y + a), p(x + a, y - b), p(x - a, y + b), p(x * a, y * b)], ex: ['Translasi menggeser titik: tambahkan komponennya.', `$(${fmt(x)} + ${a < 0 ? `(${fmt(a)})` : a}, ${fmt(y)} + ${b < 0 ? `(${fmt(b)})` : b}) = ${pt(x + a, y + b)}$.`] };
  }),
  mc('refleksi-sumbu', 'easy', (r) => {
    const [x, y] = point(r);
    const axis = r.pick(['X', 'Y']);
    const img: [number, number] = axis === 'X' ? [x, -y] : [-x, y];
    return { q: `Bayangan titik ${p(x, y)} oleh pencerminan terhadap **sumbu-${axis}** adalah …`, a: p(...img), x: [p(...(axis === 'X' ? [-x, y] : [x, -y]) as [number, number]), p(-x, -y), p(y, x)], ex: [axis === 'X' ? 'Terhadap sumbu-X: $x$ tetap, $y$ berubah tanda.' : 'Terhadap sumbu-Y: $y$ tetap, $x$ berubah tanda.', `Bayangannya ${p(...img)}.`] };
  }),
  tf('sifat', 'easy', (r) => {
    const [text, v, why] = r.pick([
      ['Pencerminan mengubah ukuran bangun.', false, 'Pencerminan hanya membalik letak, ukuran dan bentuknya tetap.'],
      ['Translasi mempertahankan bentuk dan ukuran bangun.', true, 'Translasi hanya menggeser posisi.'],
      ['Dilatasi dengan faktor skala 2 menghasilkan bangun yang kongruen.', false, 'Ukurannya menjadi 2 kali, jadi sebangun tetapi tidak kongruen.'],
      ['Rotasi 360° mengembalikan bangun ke posisi semula.', true, '360° adalah satu putaran penuh.'],
      ['Dilatasi dengan faktor skala 1 tidak mengubah bangun.', true, 'Semua jarak dikalikan 1, jadi tetap.'],
    ] as [string, boolean, string][]);
    return { q: text, a: v, ex: [why] };
  }),
  speed('kilat-dilatasi', 'easy', (r) => {
    const [x, y] = point(r, 6);
    const k = r.int(2, 5);
    return { q: `Dilatasi pusat O, faktor skala ${k}: ${p(x, y)} menjadi …`, a: p(k * x, k * y), x: [p(x + k, y + k), p(k * x, y), p(x, k * y)], ex: [`Kalikan kedua koordinat dengan ${k}.`] };
  }),
  mc('rotasi', 'medium', (r) => {
    const [x, y] = point(r);
    const [name, img, rule] = r.pick([
      ['90° berlawanan arah jarum jam', [-y, x], '$(x, y) → (−y, x)$'],
      ['90° searah jarum jam', [y, -x], '$(x, y) → (y, −x)$'],
      ['180°', [-x, -y], '$(x, y) → (−x, −y)$'],
    ] as [string, [number, number], string][]);
    return { q: `Titik ${p(x, y)} dirotasikan **${name}** dengan pusat O(0, 0). Bayangannya adalah …`, a: p(...img), x: [p(-y, x), p(y, -x), p(-x, -y), p(y, x), p(x, -y)], ex: [`Aturannya ${rule}.`, `Bayangan ${p(x, y)} adalah ${p(...img)}.`] };
  }),
  mc('refleksi-garis', 'medium', (r) => {
    const [x, y] = point(r);
    const neg = r.bool();
    const img: [number, number] = neg ? [-y, -x] : [y, x];
    return { q: `Bayangan titik ${p(x, y)} oleh pencerminan terhadap garis $y = ${neg ? '−' : ''}x$ adalah …`, a: p(...img), x: [p(y, x), p(-y, -x), p(-x, -y), p(-y, x), p(x, -y)], ex: [neg ? 'Terhadap $y = −x$: tukar kedua koordinat dan ubah tandanya.' : 'Terhadap $y = x$: tukar kedua koordinat.', `Bayangannya ${p(...img)}.`] };
  }),
  num('komponen-translasi', 'medium', (r) => {
    const [x, y] = point(r);
    const [a, b] = point(r, 7);
    const askA = r.bool();
    return { q: `Titik P${p(x, y)} ditranslasikan oleh $T = \\vec{a}{b}$ menjadi P'${p(x + a, y + b)}. Berapa nilai $${askA ? 'a' : 'b'}$?`, a: askA ? a : b, ex: ['Komponen translasi = koordinat bayangan − koordinat asal.', askA ? `$a = ${fmt(x + a)} − ${x < 0 ? `(${fmt(x)})` : x} = ${fmt(a)}$.` : `$b = ${fmt(y + b)} − ${y < 0 ? `(${fmt(y)})` : y} = ${fmt(b)}$.`] };
  }),
  match('jodoh-transformasi', 'medium', (r) => {
    const [x, y] = point(r, 7);
    return {
      q: `Titik asalnya ${p(x, y)}. Jodohkan transformasi dengan bayangannya.`,
      pairs: [
        ['Refleksi terhadap sumbu-X', p(x, -y)],
        ['Refleksi terhadap sumbu-Y', p(-x, y)],
        ['Rotasi 180° pusat O', p(-x, -y)],
        ['Refleksi terhadap $y = x$', p(y, x)],
        ['Dilatasi pusat O, skala 2', p(2 * x, 2 * y)],
      ],
      ex: [],
    };
  }),
  mc('komposisi', 'hard', (r) => {
    const [x, y] = point(r);
    const [a, b] = point(r, 5);
    const [x1, y1] = [x + a, y + b];
    const axis = r.pick(['X', 'Y']);
    const f = (u: number, v: number): [number, number] => (axis === 'X' ? [u, -v] : [-u, v]);
    const [ax, ay] = f(x1, y1);
    const [wx, wy] = f(x, y);
    return { q: `Titik ${p(x, y)} ditranslasikan oleh $${col(a, b)}$, lalu dicerminkan terhadap sumbu-${axis}. Bayangan akhirnya adalah …`, a: p(ax, ay), x: [p(wx + a, wy + b), p(x1, y1), p(-ax, -ay), p(ax + 1, ay), p(ax, ay + 1)], ex: [`Setelah translasi: ${p(x1, y1)}.`, `Setelah pencerminan terhadap sumbu-${axis}: ${p(ax, ay)}.`, 'Urutannya penting: kerjakan translasi lebih dulu.'] };
  }),
  mc('refleksi-garis-sejajar', 'hard', (r) => {
    const [x, y] = point(r);
    let h = r.nonZero(-5, 6);
    const vertical = r.bool();
    while (h === (vertical ? x : y)) h = r.nonZero(-5, 6);
    const img: [number, number] = vertical ? [2 * h - x, y] : [x, 2 * h - y];
    return { q: `Bayangan titik ${p(x, y)} oleh pencerminan terhadap garis $${vertical ? 'x' : 'y'} = ${fmt(h)}$ adalah …`, a: p(...img), x: [p(...((vertical ? [h - x, y] : [x, h - y]) as [number, number])), p(...((vertical ? [x, 2 * h - y] : [2 * h - x, y]) as [number, number])), p(...((vertical ? [-x, y] : [x, -y]) as [number, number])), p(img[0] + 1, img[1] + 1)], ex: [`Aturannya: $${vertical ? 'x' : 'y'}$ baru $= 2 × ${h < 0 ? `(${fmt(h)})` : h} − ${vertical ? 'x' : 'y'}$, koordinat lain tetap.`, `$2 × ${h < 0 ? `(${fmt(h)})` : h} − ${(vertical ? x : y) < 0 ? `(${fmt(vertical ? x : y)})` : vertical ? x : y} = ${fmt(vertical ? img[0] : img[1])}$.`, `Bayangannya ${p(...img)}.`] };
  }),
  num('luas-dilatasi', 'hard', (r) => {
    const a = r.int(3, 8);
    const b = r.int(3, 8);
    const k = r.int(2, 4);
    return { q: `Persegi panjang berukuran ${a} cm × ${b} cm didilatasikan dengan faktor skala ${k}. Berapa luas bayangannya?`, a: a * b * k * k, unit: 'cm²', ex: [`Panjang sisi menjadi ${k} kali: ${a * k} cm × ${b * k} cm.`, `Luasnya $${a * k} × ${b * k} = ${a * b * k * k}$ cm², yaitu $${k}^2$ kali luas semula.`] };
  }),
  story('robot', 'hard', (r) => {
    const [x, y] = point(r, 5);
    const k = r.int(2, 3);
    const [rx, ry] = [-y, x];
    return { q: `Robot berada di titik ${p(x, y)}. Programnya: rotasi 90° berlawanan arah jarum jam terhadap O, lalu dilatasi pusat O dengan faktor skala ${k}. Posisi akhir robot adalah …`, a: p(k * rx, k * ry), x: [p(k * y, -k * x), p(k * x, k * y), p(-k * x, -k * y), p(rx + k, ry + k)], ex: [`Rotasi: $(x, y) → (−y, x)$ memberi ${p(rx, ry)}.`, `Dilatasi: kalikan dengan ${k} menjadi ${p(k * rx, k * ry)}.`] };
  }),
]);
