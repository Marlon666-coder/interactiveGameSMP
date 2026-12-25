import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, fr, rad, rt } from '../../format';

export default topic('bangun-ruang-datar', 8, 'Bangun Ruang Sisi Datar', 'Kubus, balok, prisma, dan limas: unsur, luas permukaan, dan volume.', [
  num('volume-balok', 'easy', (r) => {
    const [p, l, t] = [r.int(5, 12), r.int(3, 8), r.int(3, 9)];
    return { q: 'Berapa volume balok pada gambar?', fig: { k: 'solid', shape: 'box', labels: { p: `${p} cm`, l: `${l} cm`, t: `${t} cm` } }, a: p * l * t, unit: 'cm³', ex: ['Volume balok = panjang × lebar × tinggi.', `$${p} × ${l} × ${t} = ${fmt(p * l * t)}$ cm³.`] };
  }),
  mc('unsur', 'easy', (r) => {
    const solids: [string, number, number, number][] = [['kubus', 6, 12, 8], ['prisma segitiga', 5, 9, 6], ['limas segi empat', 5, 8, 5], ['limas segitiga', 4, 6, 4], ['prisma segi lima', 7, 15, 10], ['prisma segi enam', 8, 18, 12]];
    const [name, f, e, v] = r.pick(solids);
    const [what, val] = r.pick([['sisi', f], ['rusuk', e], ['titik sudut', v]] as [string, number][]);
    return { q: `Banyak **${what}** pada ${name} adalah …`, a: `${val}`, x: [f, e, v, val + 1, val + 2, val - 1].filter((n) => n !== val).map(String), ex: [`${name[0]!.toUpperCase()}${name.slice(1)} memiliki ${f} sisi, ${e} rusuk, dan ${v} titik sudut.`, `Periksa dengan rumus Euler: $${f} + ${v} − ${e} = 2$.`] };
  }),
  tf('kubus-rusuk', 'easy', (r) => {
    const s = r.int(3, 9);
    const yes = r.bool();
    const v = yes ? s ** 3 : r.pick([6 * s * s, 12 * s, s ** 3 + s]);
    return { q: `Kubus dengan panjang rusuk ${s} cm memiliki volume ${v} cm³.`, a: v === s ** 3, ex: [`Volume kubus $= s^3 = ${s}^3 = ${s ** 3}$ cm³.`] };
  }),
  speed('kilat-kubus', 'easy', (r) => {
    const s = r.int(2, 6);
    return { q: `Luas permukaan kubus dengan rusuk ${s} cm adalah …`, a: `${6 * s * s} cm²`, x: [`${s ** 3 + (s === 6 ? 6 : 0)} cm²`, `${4 * s * s} cm²`, `${12 * s + 1} cm²`, `${6 * s} cm²`], ex: [`$6s^2 = 6 × ${s * s} = ${6 * s * s}$ cm².`] };
  }),
  num('permukaan-balok', 'medium', (r) => {
    const [p, l, t] = [r.int(6, 14), r.int(3, 8), r.int(3, 10)];
    const v = 2 * (p * l + p * t + l * t);
    return { q: 'Berapa luas permukaan balok pada gambar?', fig: { k: 'solid', shape: 'box', labels: { p: `${p} cm`, l: `${l} cm`, t: `${t} cm` } }, a: v, unit: 'cm²', ex: ['Luas permukaan $= 2(pl + pt + lt)$.', `$2 × (${p * l} + ${p * t} + ${l * t}) = 2 × ${p * l + p * t + l * t} = ${v}$ cm².`] };
  }),
  num('volume-prisma', 'medium', (r) => {
    const [a, b] = r.pick([[3, 4], [6, 8], [5, 12], [8, 15], [9, 12]] as [number, number][]);
    const t = r.int(6, 20);
    return { q: `Alas sebuah prisma berbentuk segitiga siku-siku dengan sisi siku-siku ${a} cm dan ${b} cm. Tinggi prisma ${t} cm. Berapa volumenya?`, fig: { k: 'solid', shape: 'prism', labels: { a: `${a} cm`, b: `${b} cm`, t: `${t} cm` } }, a: ((a * b) / 2) * t, unit: 'cm³', ex: ['Volume prisma = luas alas × tinggi.', `Luas alas: $${fr(1, 2)} × ${a} × ${b} = ${(a * b) / 2}$ cm².`, `Volume: $${(a * b) / 2} × ${t} = ${fmt(((a * b) / 2) * t)}$ cm³.`] };
  }),
  num('volume-limas', 'medium', (r) => {
    const s = r.int(2, 6) * 3;
    const t = r.int(4, 15);
    return { q: 'Berapa volume limas dengan alas persegi pada gambar?', fig: { k: 'solid', shape: 'pyramid', labels: { s: `${s} cm`, t: `${t} cm` } }, a: (s * s * t) / 3, unit: 'cm³', ex: [`Volume limas $= ${fr(1, 3)}$ × luas alas × tinggi.`, `$${fr(1, 3)} × ${s} × ${s} × ${t} = ${fmt((s * s * t) / 3)}$ cm³.`] };
  }),
  story('akuarium', 'medium', (r) => {
    const [p, l, t] = [r.int(5, 10) * 10, r.int(3, 5) * 10, r.int(3, 6) * 10];
    const part = r.pick([[1, 2], [3, 4], [4, 5], [2, 5]] as [number, number][]);
    const v = (p * l * t) / 1000;
    const a = (v * part[0]) / part[1];
    return { q: `Akuarium berukuran ${p} cm × ${l} cm × ${t} cm diisi air $${fr(...part)}$ bagian. Berapa liter air di dalamnya?`, a, unit: 'liter', ex: [`Volume akuarium: $${p} × ${l} × ${t} = ${fmt(p * l * t)}$ cm³ $= ${fmt(v)}$ liter (1 liter = 1.000 cm³).`, `Air: $${fr(...part)} × ${fmt(v)} = ${fmt(a)}$ liter.`] };
  }),
  match('jodoh-unsur', 'medium', () => ({
    q: 'Jodohkan bangun ruang dengan banyak rusuknya.',
    pairs: [
      ['Balok', '12 rusuk'],
      ['Prisma segitiga', '9 rusuk'],
      ['Limas segi empat', '8 rusuk'],
      ['Limas segitiga', '6 rusuk'],
      ['Prisma segi enam', '18 rusuk'],
    ],
    ex: ['Prisma segi-$n$ memiliki $3n$ rusuk.', 'Limas segi-$n$ memiliki $2n$ rusuk.'],
  })),
  num('permukaan-limas', 'hard', (r) => {
    const [half, h, slant] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]] as [number, number, number][]);
    const s = 2 * half;
    const v = s * s + 2 * s * slant;
    return { q: `Limas dengan alas persegi memiliki sisi alas ${s} cm dan tinggi limas ${h} cm. Berapa luas permukaannya?`, fig: { k: 'solid', shape: 'pyramid', labels: { s: `${s} cm`, t: `${h} cm` } }, a: v, unit: 'cm²', ex: [`Tinggi segitiga tegak: $${rt(`${h}^2 + ${half}^2`)} = ${slant}$ cm.`, `Luas alas: $${s}^2 = ${s * s}$ cm².`, `Empat segitiga: $4 × ${fr(1, 2)} × ${s} × ${slant} = ${2 * s * slant}$ cm².`, `Total: $${fmt(s * s)} + ${fmt(2 * s * slant)} = ${fmt(v)}$ cm².`] };
  }),
  mc('diagonal-ruang', 'hard', (r) => {
    if (r.bool()) {
      const s = r.int(3, 12);
      return { q: `Panjang diagonal ruang kubus dengan rusuk ${s} cm adalah …`, a: `$${rad(s, 3)}$ cm`, x: [`$${rad(s, 2)}$ cm`, `$${3 * s}$ cm`, `$${rad(3, s === 3 ? 5 : s)}$ cm`, `$${2 * s}$ cm`], ex: ['Diagonal sisi kubus $= s' + rt(2) + '$.', `Diagonal ruang $= ${rt(`${s}^2 + ${s}^2 + ${s}^2`)} = ${rad(s, 3)}$ cm.`] };
    }
    const [p, l, t, d] = r.pick([[4, 3, 12, 13], [6, 2, 3, 7], [8, 4, 1, 9], [12, 9, 8, 17], [6, 6, 7, 11], [12, 4, 3, 13]] as [number, number, number, number][]);
    return { q: `Balok berukuran ${p} cm × ${l} cm × ${t} cm memiliki diagonal ruang sepanjang …`, a: `${d} cm`, x: [`${d + 1} cm`, `${p + l + t} cm`, `${d - 1} cm`, `${d + 2} cm`], ex: [`$d = ${rt(`${p}^2 + ${l}^2 + ${t}^2`)}$.`, `$= ${rt(p * p + l * l + t * t)} = ${d}$ cm.`] };
  }),
  story('kerangka-kawat', 'hard', (r) => {
    const [p, l, t] = [r.int(8, 15), r.int(5, 9), r.int(4, 8)];
    const one = 4 * (p + l + t);
    const n = r.int(3, 6);
    const wire = Math.ceil((one * n + r.int(5, one - 5)) / 10) * 10;
    const made = Math.floor(wire / one);
    return { q: `Kawat sepanjang ${wire} cm dipakai untuk membuat kerangka balok berukuran ${p} cm × ${l} cm × ${t} cm. Paling banyak berapa kerangka yang bisa dibuat?`, a: made, unit: 'kerangka', ex: [`Kawat untuk satu kerangka: $4 × (${p} + ${l} + ${t}) = ${one}$ cm.`, `$${wire} : ${one} = ${made}$ sisa ${wire - made * one} cm.`, `Jadi paling banyak ${made} kerangka.`] };
  }),
]);
