import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, fr, frs, rt } from '../../format';

const PI = fr(22, 7);

export default topic('bangun-ruang-lengkung', 9, 'Bangun Ruang Sisi Lengkung', 'Luas dan volume tabung, kerucut, dan bola.', [
  num('volume-tabung', 'easy', (r) => {
    const R = r.pick([7, 14]);
    const t = r.int(3, 15);
    const v = (22 * R * R * t) / 7;
    return { q: `Berapa volume tabung pada gambar? Gunakan $π = ${PI}$.`, fig: { k: 'solid', shape: 'cylinder', labels: { r: `${R} cm`, t: `${t} cm` } }, a: v, unit: 'cm³', ex: ['Volume tabung $= πr^2t$.', `$${PI} × ${R} × ${R} × ${t} = ${fmt(v)}$ cm³.`] };
  }),
  mc('banyak-sisi', 'easy', (r) => {
    const [name, n, why] = r.pick([
      ['tabung', 3, 'Tabung punya alas, tutup, dan selimut.'],
      ['kerucut', 2, 'Kerucut punya alas dan selimut.'],
      ['bola', 1, 'Bola hanya punya satu sisi lengkung.'],
    ] as [string, number, string][]);
    return { q: `Banyak sisi pada bangun ${name} adalah …`, a: `${n}`, x: ['1', '2', '3', '4'].filter((x) => x !== `${n}`), ex: [why] };
  }),
  tf('perbandingan-volume', 'easy', (r) => {
    const [text, v, why] = r.pick([
      ['Volume kerucut sepertiga volume tabung dengan alas dan tinggi yang sama.', true, `$V_{\\t{kerucut}} = ${fr(1, 3)}πr^2t$, sedangkan $V_{\\t{tabung}} = πr^2t$.`],
      ['Tabung memiliki dua rusuk lengkung.', true, 'Rusuknya berupa tepi lingkaran alas dan tepi lingkaran tutup.'],
      ['Bola memiliki satu titik sudut.', false, 'Bola tidak punya rusuk maupun titik sudut.'],
      ['Kerucut memiliki satu titik puncak.', true, 'Semua garis pelukis kerucut bertemu di titik puncak.'],
    ] as [string, boolean, string][]);
    return { q: text, a: v, ex: [why] };
  }),
  speed('kilat-pi', 'easy', (r) => {
    const R = r.int(2, 9);
    const t = r.int(2, 9);
    return { q: `Tabung dengan $r = ${R}$ dan $t = ${t}$ memiliki volume …`, a: `$${R * R * t}π$`, x: [`$${R * t}π$`, `$${2 * R * t}π$`, `$${R * R * t + R}π$`, `$${R + t}π$`], ex: [`$πr^2t = π × ${R * R} × ${t} = ${R * R * t}π$.`] };
  }),
  num('selimut-tabung', 'medium', (r) => {
    const R = r.pick([7, 14, 21]);
    const t = r.int(5, 20);
    const v = (44 * R * t) / 7;
    return { q: `Berapa luas **selimut** tabung dengan jari-jari ${R} cm dan tinggi ${t} cm? Gunakan $π = ${PI}$.`, a: v, unit: 'cm²', ex: ['Selimut tabung kalau dibuka berbentuk persegi panjang.', 'Luas selimut $= 2πrt$.', `$2 × ${PI} × ${R} × ${t} = ${fmt(v)}$ cm².`] };
  }),
  num('volume-kerucut', 'medium', (r) => {
    const R = r.pick([7, 14, 21]);
    const t = r.int(1, 5) * 3;
    const v = (22 * R * R * t) / 21;
    return { q: `Berapa volume kerucut pada gambar? Gunakan $π = ${PI}$.`, fig: { k: 'solid', shape: 'cone', labels: { r: `${R} cm`, t: `${t} cm` } }, a: v, unit: 'cm³', ex: [`Volume kerucut $= ${fr(1, 3)}πr^2t$.`, `$${fr(1, 3)} × ${PI} × ${R} × ${R} × ${t} = ${fmt(v)}$ cm³.`] };
  }),
  num('volume-bola', 'medium', (r) => {
    const R = r.pick([3, 6, 9, 12]);
    const k = (4 * R ** 3) / 3;
    return { q: `Volume bola berjari-jari ${R} cm adalah $kπ$ cm³. Berapa nilai $k$?`, fig: { k: 'solid', shape: 'sphere', labels: { r: `${R} cm` } }, a: k, ex: [`Volume bola $= ${fr(4, 3)}πr^3$.`, `$${fr(4, 3)} × ${R}^3 = ${fr(4, 3)} × ${fmt(R ** 3)} = ${fmt(k)}$, jadi $k = ${fmt(k)}$.`] };
  }),
  story('kaleng-susu', 'medium', (r) => {
    const R = 7;
    const t = r.int(5, 12) * 2;
    const v = (22 * R * R * t) / 7;
    const n = r.int(2, 6);
    return { q: `Sebuah kaleng berbentuk tabung berdiameter ${2 * R} cm dan tinggi ${t} cm. Berapa liter isi ${n * 5} kaleng penuh? Gunakan $π = ${PI}$.`, a: (v * n * 5) / 1000, unit: 'liter', ex: [`Volume satu kaleng: $${PI} × 7 × 7 × ${t} = ${fmt(v)}$ cm³.`, `${n * 5} kaleng: $${n * 5} × ${fmt(v)} = ${fmt(v * n * 5)}$ cm³.`, `$= ${fmt((v * n * 5) / 1000)}$ liter.`] };
  }),
  match('rumus', 'medium', () => ({
    q: 'Jodohkan besaran dengan rumusnya.',
    pairs: [
      ['Volume tabung', '$πr^2t$'],
      ['Volume kerucut', `$${fr(1, 3)}πr^2t$`],
      ['Volume bola', `$${fr(4, 3)}πr^3$`],
      ['Luas permukaan bola', '$4πr^2$'],
      ['Luas selimut kerucut', '$πrs$'],
      ['Luas selimut tabung', '$2πrt$'],
    ],
    ex: [],
  })),
  num('permukaan-kerucut', 'hard', (r) => {
    const [R, t, s] = r.pick([[7, 24, 25], [14, 48, 50], [21, 28, 35], [21, 72, 75], [28, 21, 35]] as [number, number, number][]);
    const v = (22 / 7) * R * (R + s);
    return { q: `Kerucut memiliki jari-jari ${R} cm dan tinggi ${t} cm. Berapa luas permukaannya? Gunakan $π = ${PI}$.`, fig: { k: 'solid', shape: 'cone', labels: { r: `${R} cm`, t: `${t} cm`, s: 's' } }, a: v, unit: 'cm²', ex: [`Garis pelukis: $s = ${rt(`${R}^2 + ${t}^2`)} = ${s}$ cm.`, 'Luas permukaan $= πr(r + s)$.', `$${PI} × ${R} × (${R} + ${s}) = ${fmt(v)}$ cm².`] };
  }),
  story('tuang-air', 'hard', (r) => {
    const k = r.int(2, 4);
    const m = r.int(2, 4);
    const n = 3 * k * k * m;
    const R = r.int(2, 4);
    const t = r.int(5, 12);
    return { q: `Wadah tabung penuh air dituang ke gelas-gelas kerucut. Jari-jari tabung ${R * k} cm dan tingginya ${t * m} cm. Jari-jari gelas ${R} cm dan tingginya ${t} cm. Berapa gelas yang terisi penuh?`, a: n, unit: 'gelas', ex: [`Volume tabung: $π × ${(R * k) ** 2} × ${t * m} = ${fmt((R * k) ** 2 * t * m)}π$.`, `Volume satu gelas: $${fr(1, 3)}π × ${R * R} × ${t} = ${frs(R * R * t, 3)}π$.`, `Banyak gelas: $${fmt((R * k) ** 2 * t * m)} : ${frs(R * R * t, 3)} = ${n}$.`] };
  }),
  mc('efek-jari-jari', 'hard', (r) => {
    const k = r.int(2, 4);
    const [what, p] = r.pick([['volume bola', 3], ['luas permukaan bola', 2], ['volume tabung (tinggi tetap)', 2], ['luas selimut tabung (tinggi tetap)', 1]] as [string, number][]);
    const v = k ** p;
    return { q: `Jika jari-jari dikalikan ${k}, maka ${what} menjadi … kali semula.`, a: `${v}`, x: [k, k * k, k ** 3, 2 * k, v + 1, 3 * k].filter((x) => x !== v).map(String), ex: [p === 1 ? 'Jari-jari muncul sekali di rumusnya.' : `Rumusnya memuat $r^${p}$.`, p === 1 ? `Jadi hasilnya ${k} kali semula.` : `$${k}^${p} = ${v}$ kali semula.`] };
  }),
  num('bola-dalam-tabung', 'hard', (r) => {
    const R = r.pick([3, 6, 9]);
    const k = (2 / 3) * R ** 3;
    return { q: `Sebuah bola berjari-jari ${R} cm dimasukkan tepat ke dalam tabung (menyentuh alas, tutup, dan sisi tabung). Volume ruang di luar bola adalah $kπ$ cm³. Berapa nilai $k$?`, a: k, ex: [`Tabungnya berjari-jari ${R} cm dan tinggi ${2 * R} cm: volume $${R * R} × ${2 * R}π = ${fmt(2 * R ** 3)}π$.`, `Volume bola: $${fr(4, 3)} × ${fmt(R ** 3)}π = ${fmt((4 / 3) * R ** 3)}π$.`, `Sisanya: $${fmt(2 * R ** 3)}π − ${fmt((4 / 3) * R ** 3)}π = ${fmt(k)}π$.`] };
  }),
]);
