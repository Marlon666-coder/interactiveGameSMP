import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, fr, frs, rt } from '../../format';

const PI = `${fr(22, 7)}`;

export default topic('lingkaran', 8, 'Lingkaran', 'Unsur, keliling, luas, busur, juring, sudut, dan garis singgung.', [
  num('keliling', 'easy', (r) => {
    const R = r.int(1, 6) * 7;
    return { q: `Berapa keliling lingkaran pada gambar? Gunakan $π = ${PI}$.`, fig: { k: 'circle', radius: `${R} cm` }, a: 44 * (R / 7), unit: 'cm', ex: ['Keliling $= 2πr$.', `$2 × ${PI} × ${R} = ${44 * (R / 7)}$ cm.`] };
  }),
  mc('unsur', 'easy', (r) => {
    const parts: [string, string][] = [
      ['garis lurus dari pusat ke tepi lingkaran', 'jari-jari'],
      ['tali busur yang melalui titik pusat', 'diameter'],
      ['garis lurus yang menghubungkan dua titik pada lingkaran', 'tali busur'],
      ['daerah yang dibatasi dua jari-jari dan sebuah busur', 'juring'],
      ['daerah yang dibatasi tali busur dan busurnya', 'tembereng'],
      ['garis lengkung pada tepi lingkaran', 'busur'],
      ['jarak terpendek dari pusat ke tali busur', 'apotema'],
    ];
    const [desc, name] = r.pick(parts);
    return { q: `Nama untuk ${desc} adalah …`, a: name, x: r.shuffle(parts.map((x) => x[1]).filter((n) => n !== name)).slice(0, 3), ex: [`${name[0]!.toUpperCase()}${name.slice(1)} adalah ${desc}.`] };
  }),
  tf('diameter', 'easy', (r) => {
    const R = r.int(3, 25);
    const yes = r.bool();
    const d = yes ? 2 * R : r.pick([R + 2, R * 3, 2 * R + 1]);
    return { q: `Lingkaran dengan jari-jari ${R} cm memiliki diameter ${d} cm.`, a: d === 2 * R, ex: [`Diameter = 2 × jari-jari = $2 × ${R} = ${2 * R}$ cm.`] };
  }),
  speed('kilat-diameter', 'easy', (r) => {
    const R = r.int(1, 5) * 7;
    const v = (22 * R) / 7;
    return { q: `Diameter ${R} cm, $π = ${PI}$. Kelilingnya …`, a: `${v} cm`, x: [`${2 * v} cm`, `${v / 2} cm`, `${v + 7} cm`], ex: [`$πd = ${PI} × ${R} = ${v}$ cm.`] };
  }),
  num('luas', 'medium', (r) => {
    if (r.bool()) {
      const R = r.int(1, 4) * 7;
      const v = (22 * R * R) / 7;
      return { q: `Berapa luas lingkaran berjari-jari ${R} cm? Gunakan $π = ${PI}$.`, fig: { k: 'circle', radius: `${R} cm` }, a: v, unit: 'cm²', ex: ['Luas $= πr^2$.', `$${PI} × ${R} × ${R} = ${fmt(v)}$ cm².`] };
    }
    const R = r.pick([10, 20, 30]);
    return { q: `Berapa luas lingkaran berjari-jari ${R} cm? Gunakan $π = 3,14$.`, fig: { k: 'circle', radius: `${R} cm` }, a: 3.14 * R * R, unit: 'cm²', ex: ['Luas $= πr^2$.', `$3,14 × ${R} × ${R} = ${fmt(3.14 * R * R)}$ cm².`] };
  }),
  num('panjang-busur', 'medium', (r) => {
    const R = r.int(1, 4) * 21;
    const deg = r.pick([30, 60, 90, 120, 150, 240]);
    const v = (deg / 360) * 2 * (22 / 7) * R;
    return { q: `Sebuah busur menghadap sudut pusat ${deg}° pada lingkaran berjari-jari ${R} cm. Berapa panjang busurnya? Gunakan $π = ${PI}$.`, fig: { k: 'circle', radius: `${R} cm`, sector: deg, sectorLabel: `${deg}°` }, a: v, unit: 'cm', ex: ['Panjang busur = bagian sudut × keliling.', `$${fr(`${deg}°`, '360°')} = ${frs(deg, 360)}$, keliling $= 2 × ${PI} × ${R} = ${(44 * R) / 7}$ cm.`, `$${frs(deg, 360)} × ${(44 * R) / 7} = ${fmt(v)}$ cm.`] };
  }),
  num('luas-juring', 'medium', (r) => {
    const R = r.pick([6, 12, 14, 21, 28]);
    const useSeven = R % 7 === 0;
    const deg = useSeven ? r.pick([45, 90, 180]) : r.pick([60, 90, 120]);
    const pi = useSeven ? 22 / 7 : 3.14;
    const v = (deg / 360) * pi * R * R;
    const p = useSeven ? PI : '3,14';
    return { q: `Berapa luas juring dengan sudut pusat ${deg}° dan jari-jari ${R} cm? Gunakan $π = ${p}$.`, fig: { k: 'circle', radius: `${R} cm`, sector: deg, sectorLabel: `${deg}°` }, a: v, unit: 'cm²', tol: 0.05, ex: ['Luas juring = bagian sudut × luas lingkaran.', `Luas lingkaran: $${p} × ${R}^2 = ${fmt(pi * R * R)}$ cm².`, `$${frs(deg, 360)} × ${fmt(pi * R * R)} = ${fmt(v)}$ cm².`] };
  }),
  story('roda', 'medium', (r) => {
    const d = r.pick([42, 56, 70]);
    const n = r.int(2, 9) * 50;
    const v = (22 * d * n) / 7 / 100;
    return { q: `Roda sepeda berdiameter ${d} cm berputar ${n} kali. Berapa meter jarak yang ditempuh? Gunakan $π = ${PI}$.`, a: v, unit: 'm', ex: [`Sekali berputar = keliling roda: $${PI} × ${d} = ${(22 * d) / 7}$ cm.`, `${n} putaran: $${n} × ${(22 * d) / 7} = ${fmt((22 * d * n) / 7)}$ cm.`, `$= ${fmt(v)}$ m.`] };
  }),
  num('sudut-keliling', 'medium', (r) => {
    const v = r.int(18, 80);
    const ask = r.bool();
    return { q: ask ? `Sudut keliling dan sudut pusat menghadap busur yang sama. Sudut pusatnya ${2 * v}°. Berapa besar sudut kelilingnya?` : `Sudut keliling dan sudut pusat menghadap busur yang sama. Sudut kelilingnya ${v}°. Berapa besar sudut pusatnya?`, fig: { k: 'circle', sector: 2 * v, sectorLabel: ask ? `${2 * v}°` : '?', inscribed: ask ? '?' : `${v}°` }, a: ask ? v : 2 * v, unit: '°', ex: ['Sudut pusat besarnya dua kali sudut keliling yang menghadap busur sama.', ask ? `$${2 * v}° : 2 = ${v}°$.` : `$2 × ${v}° = ${2 * v}°$.`] };
  }),
  match('rumus', 'medium', () => ({
    q: 'Jodohkan besaran lingkaran dengan rumusnya.',
    pairs: [
      ['Keliling', '$2πr$'],
      ['Luas', '$πr^2$'],
      ['Diameter', '$2r$'],
      ['Luas setengah lingkaran', `$${fr(1, 2)}πr^2$`],
      ['Panjang busur 90°', `$${fr(1, 2)}πr$`],
    ],
    ex: [],
  })),
  num('singgung-luar', 'hard', (r) => {
    const [d, diff, len] = r.pick([[13, 5, 12], [17, 8, 15], [25, 7, 24], [26, 10, 24], [20, 12, 16], [15, 9, 12]] as [number, number, number][]);
    const small = r.int(2, 6);
    const big = small + diff;
    return { q: `Dua lingkaran berjari-jari ${big} cm dan ${small} cm. Jarak kedua pusatnya ${d} cm. Berapa panjang garis singgung persekutuan **luar**-nya?`, a: len, unit: 'cm', ex: ['$l^2 = d^2 − (R − r)^2$.', `$l^2 = ${d}^2 − ${diff}^2 = ${d * d} − ${diff * diff} = ${len * len}$.`, `$l = ${rt(len * len)} = ${len}$ cm.`] };
  }),
  num('singgung-dalam', 'hard', (r) => {
    const [d, s, len] = r.pick([[13, 5, 12], [17, 8, 15], [25, 7, 24], [26, 10, 24], [20, 12, 16], [15, 9, 12], [25, 15, 20]] as [number, number, number][]);
    const small = r.int(1, Math.floor((s - 1) / 2));
    return { q: `Dua lingkaran berjari-jari ${s - small} cm dan ${small} cm. Jarak kedua pusatnya ${d} cm. Berapa panjang garis singgung persekutuan **dalam**-nya?`, a: len, unit: 'cm', ex: ['$l^2 = d^2 − (R + r)^2$.', `$l^2 = ${d}^2 − (${s - small} + ${small})^2 = ${d * d} − ${s * s} = ${len * len}$.`, `$l = ${len}$ cm.`] };
  }),
  story('jalan-melingkar', 'hard', (r) => {
    const inner = r.pick([7, 14, 21]);
    const w = 7;
    const outer = inner + w;
    const v = (22 / 7) * (outer * outer - inner * inner);
    return { q: `Kolam lingkaran berjari-jari ${inner} m dikelilingi jalan selebar ${w} m. Berapa luas jalan itu? Gunakan $π = ${PI}$.`, fig: { k: 'circle', radius: `${inner} m`, ring: `${w} m` }, a: v, unit: 'm²', ex: [`Jari-jari luar: $${inner} + ${w} = ${outer}$ m.`, `Luas jalan $= π(R^2 − r^2) = ${PI} × (${outer * outer} − ${inner * inner})$.`, `$= ${PI} × ${outer * outer - inner * inner} = ${fmt(v)}$ m².`] };
  }),
]);
