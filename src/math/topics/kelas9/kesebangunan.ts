import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, fr, rt } from '../../format';

export default topic('kesebangunan', 9, 'Kesebangunan', 'Bangun dengan bentuk sama tetapi ukuran berbeda, dan perbandingan sisinya.', [
  num('sisi-bersesuaian', 'easy', (r) => {
    const [a, b] = [r.int(3, 9), r.int(4, 12)];
    const k = r.int(2, 5);
    return { q: `Persegi panjang ABCD berukuran ${a} cm × ${b} cm sebangun dengan PQRS. Sisi PQRS yang bersesuaian dengan ${a} cm adalah ${a * k} cm. Berapa panjang sisi lainnya?`, a: b * k, unit: 'cm', ex: [`Faktor perbandingannya $${a * k} : ${a} = ${k}$.`, `Sisi lainnya: $${b} × ${k} = ${b * k}$ cm.`] };
  }),
  tf('sebangun-tidak', 'easy', (r) => {
    const [a, b] = [r.int(3, 8), r.int(4, 9)];
    const k = r.int(2, 3);
    const yes = r.bool();
    const d = b * k + (yes ? 0 : r.pick([-1, 1, 2]));
    return { q: `Persegi panjang ${a} × ${b} sebangun dengan persegi panjang ${a * k} × ${d}.`, a: yes, ex: ['Dua persegi panjang sebangun kalau perbandingan sisinya sama.', `$${a * k} : ${a} = ${k}$, sedangkan $${d} : ${b} = ${fmt(d / b, 2)}$, jadi ${yes ? 'sebangun' : 'tidak sebangun'}.`] };
  }),
  mc('pasti-sebangun', 'easy', (r) => {
    const a = r.pick(['dua persegi', 'dua segitiga sama sisi', 'dua lingkaran', 'dua segi enam beraturan']);
    return { q: 'Pasangan bangun yang **pasti** sebangun adalah …', a, x: ['dua persegi panjang', 'dua segitiga sama kaki', 'dua belah ketupat', 'dua jajar genjang'], ex: ['Bangun pasti sebangun kalau semua sudutnya selalu sama dan perbandingan sisinya selalu sama.', `Itu berlaku untuk ${a}.`] };
  }),
  speed('kilat-skala', 'easy', (r) => {
    const x = r.int(2, 9);
    const k = r.int(2, 6);
    const y = r.int(2, 9);
    return { q: `$${fr(x, x * k)} = ${fr(y, 'n')}$, maka $n = …$`, a: `$${y * k}$`, x: [`$${y + k}$`, `$${y * k + 1}$`, `$${x * y}$`, `$${y * k - y}$`], ex: [`Penyebutnya ${k} kali pembilang: $n = ${y} × ${k} = ${y * k}$.`] };
  }),
  num('garis-sejajar', 'medium', (r) => {
    const [ad, db] = r.pick([[2, 1], [3, 2], [2, 3], [4, 2], [6, 3], [3, 1], [4, 6], [6, 4]] as [number, number][]);
    const k = r.int(1, 3);
    const total = ad + db;
    const bc = total * k;
    return { q: `Pada gambar, D terletak di AB dan E di AC sehingga DE sejajar BC. Diketahui AD = ${ad} cm, DB = ${db} cm, dan BC = ${bc} cm. Berapa panjang DE?`, fig: { k: 'poly', pts: [[0, 0], [9, 0], [3.4, 8]], sides: [`${bc} cm`, null, null], names: ['B', 'C', 'A'], extra: [{ from: [0 + (3.4 * db) / total, (8 * db) / total], to: [9 - (5.6 * db) / total, (8 * db) / total], label: '?', ends: ['D', 'E'] }] }, a: ad * k, unit: 'cm', ex: [`Segitiga ADE sebangun dengan ABC: $${fr('DE', 'BC')} = ${fr('AD', 'AB')} = ${fr(ad, total)}$.`, `DE $= ${fr(ad, total)} × ${bc} = ${ad * k}$ cm.`] };
  }),
  story('bayangan', 'medium', (r) => {
    const man = r.pick([150, 160, 165, 170]);
    const shade = r.pick([75, 80, 100, 120, 150, 200]);
    const tree = r.int(3, 9);
    const treeShade = tree * shade;
    const v = (man * treeShade) / shade / 100;
    return { q: `Galih yang tingginya ${man} cm memiliki bayangan ${shade} cm. Pada saat yang sama, bayangan pohon ${fmt(treeShade / 100)} m. Berapa meter tinggi pohon itu?`, a: v, unit: 'm', ex: ['Tinggi dan panjang bayangan berbanding senilai.', `$${fr('t', fmt(treeShade / 100))} = ${fr(man, shade)}$.`, `$t = ${fr(man, shade)} × ${fmt(treeShade / 100)} = ${fmt(v)}$ m.`] };
  }),
  num('foto-diperbesar', 'medium', (r) => {
    const [a, b] = r.pick([[4, 6], [2, 3], [3, 4], [6, 9], [5, 7]] as [number, number][]);
    const k = r.int(3, 9);
    return { q: `Foto berukuran ${a} cm × ${b} cm diperbesar sehingga lebarnya menjadi ${a * k} cm tanpa mengubah bentuk. Berapa cm² luas foto yang baru?`, a: a * b * k * k, unit: 'cm²', ex: [`Faktor perbesaran $${a * k} : ${a} = ${k}$.`, `Tinggi baru: $${b} × ${k} = ${b * k}$ cm.`, `Luas: $${a * k} × ${b * k} = ${fmt(a * b * k * k)}$ cm².`] };
  }),
  match('perbandingan', 'medium', (r) => {
    const k = r.int(2, 5);
    return {
      q: `Dua kubus memiliki perbandingan rusuk 1 : ${k}. Jodohkan besaran dengan perbandingannya.`,
      pairs: [
        ['Panjang rusuk', `1 : ${k}`],
        ['Luas permukaan', `1 : ${k * k}`],
        ['Volume', `1 : ${k ** 3}`],
        ['Banyak rusuk', '1 : 1'],
      ],
      ex: [`Panjang dikalikan ${k}, luas dikalikan $${k}^2 = ${k * k}$, volume dikalikan $${k}^3 = ${k ** 3}$.`, 'Banyak rusuk kedua kubus sama, yaitu 12.'],
    };
  }),
  num('tinggi-siku', 'hard', (r) => {
    const [p, q] = r.pick([[4, 9], [2, 8], [9, 16], [4, 16], [3, 12], [1, 9], [5, 20], [9, 25]] as [number, number][]);
    const h = Math.sqrt(p * q);
    return { q: `Segitiga ABC siku-siku di A. Garis tinggi AD membagi sisi miring BC menjadi BD = ${p} cm dan DC = ${q} cm. Berapa panjang AD?`, fig: { k: 'poly', pts: [[0, 0], [p + q, 0], [p, h]], names: ['B', 'C', 'A'], extra: [{ from: [p, 0], to: [p, h], label: '?', dashed: true, ends: ['D', null] }] }, a: h, unit: 'cm', ex: ['Segitiga ABD sebangun dengan CAD, sehingga $AD^2 = BD × DC$.', `$AD^2 = ${p} × ${q} = ${p * q}$.`, `$AD = ${rt(p * q)} = ${h}$ cm.`] };
  }),
  story('bingkai-foto', 'hard', (r) => {
    const [w, h, side, top] = r.pick([[24, 36, 2, 3], [20, 30, 2, 3], [30, 40, 3, 4], [40, 60, 4, 6], [24, 32, 3, 4], [30, 45, 2, 3]] as [number, number, number, number][]);
    const pw = w - 2 * side;
    const ph = (h * pw) / w;
    const v = h - ph - top;
    return { q: `Foto ditempel pada karton ${w} cm × ${h} cm. Sisa karton di kiri dan kanan masing-masing ${side} cm, di atas ${top} cm. Foto dan karton sebangun. Berapa cm sisa karton di bagian bawah?`, a: v, unit: 'cm', ex: [`Lebar foto: $${w} − 2 × ${side} = ${pw}$ cm.`, `Tinggi foto: $${fr(pw, w)} × ${h} = ${fmt(ph)}$ cm.`, `Sisa bawah: $${h} − ${fmt(ph)} − ${top} = ${fmt(v)}$ cm.`] };
  }),
  num('trapesium-sejajar', 'hard', (r) => {
    const [m, n] = r.pick([[1, 2], [2, 1], [2, 3], [3, 2], [1, 3], [3, 1]] as [number, number][]);
    const a = r.int(4, 12);
    const d = (m + n) * r.int(1, 3);
    const b = a + d;
    const v = a + (d * m) / (m + n);
    return { q: `Trapesium ABCD memiliki sisi sejajar DC = ${a} cm (atas) dan AB = ${b} cm (bawah). Garis EF sejajar AB dengan E pada AD, dan DE : EA = ${m} : ${n}. Berapa panjang EF?`, a: v, unit: 'cm', ex: [`Selisih sisi sejajar: $${b} − ${a} = ${d}$ cm.`, `Dari atas ke EF ditempuh $${fr(m, m + n)}$ bagian, jadi bertambah $${fr(m, m + n)} × ${d} = ${(d * m) / (m + n)}$ cm.`, `EF $= ${a} + ${(d * m) / (m + n)} = ${v}$ cm.`] };
  }),
]);
