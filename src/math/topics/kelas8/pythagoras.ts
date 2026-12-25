import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, rad, radical, rt } from '../../format';
import type { Rng } from '@/systems/rng';

const TRIPLES: [number, number, number][] = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]];
const triple = (r: Rng, max = 40): [number, number, number] => {
  const [a, b, c] = r.pick(TRIPLES);
  const k = r.int(1, Math.max(1, Math.floor(max / c)));
  return r.bool() ? [a * k, b * k, c * k] : [b * k, a * k, c * k];
};
const tri = (a: number, b: number, la: string, lb: string, lc: string) => ({ k: 'poly' as const, pts: [[0, 0], [a, 0], [0, b]] as [number, number][], sides: [la, lc, lb], right: [0] });

export default topic('pythagoras', 8, 'Teorema Pythagoras', 'Hubungan ketiga sisi segitiga siku-siku dan pemakaiannya.', [
  num('sisi-miring', 'easy', (r) => {
    const [a, b, c] = triple(r, 30);
    return { q: 'Berapa panjang sisi miring $x$?', fig: tri(a, b, `${a} cm`, `${b} cm`, 'x'), a: c, unit: 'cm', ex: ['Sisi miring kuadrat = jumlah kuadrat kedua sisi siku-siku.', `$x^2 = ${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${c * c}$.`, `$x = ${rt(c * c)} = ${c}$ cm.`] };
  }),
  mc('tripel', 'easy', (r) => {
    const [a, b, c] = r.pick(TRIPLES);
    const k = r.int(1, 3);
    const s = (x: number, y: number, z: number) => `${x}, ${y}, ${z}`;
    const bad: [number, number, number][] = [[2, 3, 4], [4, 5, 6], [5, 6, 8], [6, 7, 9], [8, 9, 12], [7, 10, 12], [4, 6, 8]];
    return { q: 'Manakah yang merupakan tripel Pythagoras?', a: s(a * k, b * k, c * k), x: r.sample(bad, 3).map((t) => s(...t)), ex: ['Periksa apakah kuadrat bilangan terbesar sama dengan jumlah kuadrat dua lainnya.', `$${a * k}^2 + ${b * k}^2 = ${fmt((a * k) ** 2)} + ${fmt((b * k) ** 2)} = ${fmt((c * k) ** 2)} = ${c * k}^2$. Cocok.`] };
  }),
  tf('siku-siku', 'easy', (r) => {
    const [a, b, c] = triple(r, 26);
    const yes = r.bool();
    const z = yes ? c : c + r.pick([-1, 1]);
    return { q: `Segitiga dengan sisi ${a} cm, ${b} cm, dan ${z} cm adalah segitiga siku-siku.`, a: yes, ex: [`$${a}^2 + ${b}^2 = ${a * a + b * b}$ dan $${z}^2 = ${z * z}$.`, yes ? 'Keduanya sama, jadi siku-siku.' : 'Keduanya berbeda, jadi bukan siku-siku.'] };
  }),
  speed('kilat', 'easy', (r) => {
    const [a, b, c] = r.pick([[3, 4, 5], [6, 8, 10], [9, 12, 15], [5, 12, 13], [8, 15, 17], [12, 16, 20]] as [number, number, number][]);
    return { q: `Sisi siku-siku ${a} dan ${b}. Sisi miringnya …`, a: `${c}`, x: [`${a + b}`, `${c + 1}`, `${c - 1}`, `${b + 2}`], ex: [`$${rt(`${a}^2 + ${b}^2`)} = ${rt(c * c)} = ${c}$.`] };
  }),
  num('sisi-siku', 'medium', (r) => {
    const [a, b, c] = triple(r, 40);
    return { q: 'Berapa panjang sisi $x$?', fig: tri(a, b, 'x', `${b} cm`, `${c} cm`), a, unit: 'cm', ex: ['Sisi miring sudah diketahui, jadi kuadratnya dikurangi.', `$x^2 = ${c}^2 − ${b}^2 = ${c * c} − ${b * b} = ${a * a}$.`, `$x = ${a}$ cm.`] };
  }),
  story('tangga', 'medium', (r) => {
    const [a, b, c] = r.pick([[7, 24, 25], [15, 20, 25], [10, 24, 26], [9, 12, 15], [8, 15, 17], [5, 12, 13], [12, 16, 20]] as [number, number, number][]);
    return { q: `Tangga sepanjang ${fmt(c / 5)} m bersandar pada tembok. Jarak kaki tangga ke tembok ${fmt(a / 5)} m. Berapa meter tinggi ujung atas tangga dari tanah?`, a: b / 5, unit: 'm', hint: 'Boleh memakai koma, mis. 2,4', ex: ['Tangga menjadi sisi miring.', `$t^2 = ${fmt(c / 5)}^2 − ${fmt(a / 5)}^2 = ${fmt((c * c) / 25)} − ${fmt((a * a) / 25)} = ${fmt((b * b) / 25)}$.`, `$t = ${fmt(b / 5)}$ m.`] };
  }),
  num('diagonal', 'medium', (r) => {
    const [a, b, c] = triple(r, 35);
    return { q: `Sebuah lapangan persegi panjang berukuran ${Math.max(a, b)} m × ${Math.min(a, b)} m. Berapa panjang diagonalnya?`, a: c, unit: 'm', ex: ['Diagonal membagi persegi panjang menjadi dua segitiga siku-siku.', `$d = ${rt(`${a}^2 + ${b}^2`)} = ${rt(c * c)} = ${c}$ m.`] };
  }),
  match('jenis-segitiga', 'medium', () => ({
    q: 'Jodohkan panjang sisi dengan sifat segitiganya.',
    pairs: [
      ['6, 8, 10', 'siku-siku'],
      ['5, 6, 7', 'lancip, sisinya semua berbeda'],
      ['4, 5, 8', 'tumpul'],
      ['7, 7, 7', 'sama sisi'],
      ['2, 3, 6', 'tidak bisa membentuk segitiga'],
    ],
    ex: ['Bandingkan kuadrat sisi terpanjang dengan jumlah kuadrat dua sisi lain.', '$10^2 = 6^2 + 8^2$: siku-siku. $7^2 < 5^2 + 6^2$: lancip. $8^2 > 4^2 + 5^2$: tumpul.', 'Sisi 2, 3, 6 tidak bisa karena $2 + 3 < 6$.'],
  })),
  story('kapal', 'hard', (r) => {
    const [a, b, c] = triple(r, 85);
    const k = r.int(1, 2);
    const back = r.int(2, 5);
    return { q: `Kapal berlayar ${(a + back) * k} km ke timur, ${b * k} km ke utara, lalu ${back * k} km ke barat. Berapa km jarak kapal dari titik awal?`, a: c * k, unit: 'km', ex: [`Perpindahan mendatar: $${(a + back) * k} − ${back * k} = ${a * k}$ km.`, `Perpindahan tegak: ${b * k} km.`, `Jarak: $${rt(`${a * k}^2 + ${b * k}^2`)} = ${c * k}$ km.`] };
  }),
  mc('segitiga-khusus', 'hard', (r) => {
    const s = r.int(2, 9) * 2;
    if (r.bool()) {
      return { q: `Segitiga siku-siku memiliki sudut 30° dan 60°. Sisi miringnya ${s} cm. Panjang sisi di depan sudut 60° adalah …`, a: `$${rad(s / 2, 3)}$ cm`, x: [`$${s / 2}$ cm`, `$${rad(s, 3)}$ cm`, `$${rad(s / 2, 2)}$ cm`, `$${rad(s, 2)}$ cm`], ex: ['Perbandingan sisi segitiga 30°-60°-90° adalah $1 : ' + rt(3) + ' : 2$.', `Sisi miring 2 bagian = ${s} cm, jadi 1 bagian = ${s / 2} cm.`, `Sisi di depan 60°: $${rad(s / 2, 3)}$ cm.`] };
    }
    return { q: `Segitiga siku-siku sama kaki memiliki kaki ${s} cm. Panjang sisi miringnya adalah …`, a: `$${rad(s, 2)}$ cm`, x: [`$${2 * s}$ cm`, `$${rad(s, 3)}$ cm`, `$${rad(s / 2, 2)}$ cm`, `$${s}$ cm`], ex: ['Perbandingan sisi segitiga 45°-45°-90° adalah $1 : 1 : ' + rt(2) + '$.', `Sisi miring: $${rad(s, 2)}$ cm.`] };
  }),
  num('belah-ketupat', 'hard', (r) => {
    const [a, b, c] = triple(r, 30);
    return { q: `Diagonal sebuah belah ketupat ${2 * a} cm dan ${2 * b} cm. Berapa kelilingnya?`, a: 4 * c, unit: 'cm', ex: ['Diagonal belah ketupat berpotongan tegak lurus dan saling membagi dua.', `Setengah diagonal: ${a} cm dan ${b} cm, sisi $= ${rt(`${a}^2 + ${b}^2`)} = ${c}$ cm.`, `Keliling: $4 × ${c} = ${4 * c}$ cm.`] };
  }),
  mc('jarak-titik', 'hard', (r) => {
    const x = r.int(-5, 2);
    const y = r.int(-5, 2);
    let dx = r.int(2, 6);
    const dy = r.int(2, 6);
    while (dx === dy) dx = r.int(2, 6);
    const n = dx * dx + dy * dy;
    const show = (m: number) => `$${rad(...radical(m))}$`;
    const f = (v: number) => fmt(v);
    return { q: `Jarak antara titik $(${f(x)}, ${f(y)})$ dan $(${f(x + dx)}, ${f(y + dy)})$ adalah …`, a: show(n), x: [`$${dx + dy}$`, show(n + 1), show(Math.abs(dx * dx - dy * dy)), show(n + 4)], ex: [`Selisih mendatar ${dx}, selisih tegak ${dy}.`, `Jarak $= ${rt(`${dx}^2 + ${dy}^2`)} = ${rt(n)}$${radical(n)[0] > 1 ? `$ = ${rad(...radical(n))}$` : ''}.`] };
  }),
]);
