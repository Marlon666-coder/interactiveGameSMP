import { fill, match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, fr, frText, frs, gcd, lcm, mixed, rp, simplify } from '../../format';

/** Pecahan sejati acak dalam bentuk paling sederhana. */
const PROPER: [number, number][] = [
  [1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 6], [5, 6], [3, 8], [5, 8], [7, 8],
];

export default topic('pecahan', 7, 'Pecahan', 'Menyederhanakan, membandingkan, dan mengoperasikan pecahan.', [
  fill('sederhana', 'easy', (r) => {
    const [n, d] = r.pick(PROPER.filter(([, d]) => d <= 6));
    const k = r.int(3, 9);
    return {
      q: `Tulis bentuk paling sederhana dari $${fr(n * k, d * k)}$.`,
      a: [frText(n, d)],
      hint: 'Contoh penulisan: 2/3',
      ex: [`FPB dari ${n * k} dan ${d * k} adalah ${k}.`, `Bagi pembilang dan penyebut dengan ${k}: $${fr(`${n * k} : ${k}`, `${d * k} : ${k}`)} = ${fr(n, d)}$.`],
    };
  }),
  mc('senilai', 'easy', (r) => {
    const [n, d] = r.pick(PROPER.filter(([n]) => n > 1));
    const k = r.int(2, 5);
    return {
      q: `Pecahan yang senilai dengan $${fr(n, d)}$ adalah …`,
      a: `$${fr(n * k, d * k)}$`,
      x: [`$${fr(n + k, d + k)}$`, `$${fr(n * k, d * k + d)}$`, `$${fr(n * k + n, d * k)}$`],
      ex: [
        'Pecahan senilai didapat dengan mengalikan pembilang dan penyebut dengan bilangan yang sama.',
        `$${fr(n, d)} = ${fr(`${n} × ${k}`, `${d} × ${k}`)} = ${fr(n * k, d * k)}$.`,
      ],
    };
  }),
  tf('banding', 'easy', (r) => {
    let p = r.pick(PROPER);
    let q = r.pick(PROPER);
    while (p[0] * q[1] === q[0] * p[1]) q = r.pick(PROPER);
    if (r.bool()) [p, q] = [q, p];
    const l = lcm(p[1], q[1]);
    const pn = (p[0] * l) / p[1];
    const qn = (q[0] * l) / q[1];
    return {
      q: `$${fr(...p)}$ **lebih besar** daripada $${fr(...q)}$.`,
      a: pn > qn,
      ex: [
        `Samakan penyebutnya menjadi ${l}: $${fr(...p)} = ${fr(pn, l)}$ dan $${fr(...q)} = ${fr(qn, l)}$.`,
        `Karena ${pn} ${pn > qn ? 'lebih besar' : 'lebih kecil'} daripada ${qn}, maka $${fr(...p)} ${pn > qn ? '>' : '<'} ${fr(...q)}$.`,
      ],
    };
  }),
  speed('kilat-bagian', 'easy', (r) => {
    const [n, d] = r.pick([[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [1, 3], [2, 3]] as [number, number][]);
    const total = d * r.int(4, 12);
    const v = (total * n) / d;
    return {
      q: `$${fr(n, d)}$ dari ${total} adalah …`,
      a: `$${v}$`,
      x: [`$${total / d + n}$`, `$${total - v}$`, `$${v + d}$`, `$${v - 1}$`],
      ex: [n === 1 ? `$${total} : ${d} = ${v}$.` : `$${total} : ${d} = ${total / d}$, lalu dikali ${n} menjadi ${v}.`],
    };
  }),
  mc('jumlah', 'medium', (r) => {
    const [a, b] = r.pick(PROPER);
    let [c, d] = r.pick(PROPER);
    while (d === b) [c, d] = r.pick(PROPER);
    const l = lcm(b, d);
    const top = (a * l) / b + (c * l) / d;
    return {
      q: `Hasil dari $${fr(a, b)} + ${fr(c, d)}$ adalah …`,
      a: `$${mixed(top, l)}$`,
      x: [`$${mixed(a + c, b + d)}$`, `$${mixed(top + 1, l)}$`, `$${mixed(a + c, l)}$`, `$${mixed(top - 1, l)}$`],
      ex: [
        `KPK dari ${b} dan ${d} adalah ${l}.`,
        `$${fr(a, b)} + ${fr(c, d)} = ${fr((a * l) / b, l)} + ${fr((c * l) / d, l)} = ${fr(top, l)}$.`,
        ...(mixed(top, l) === fr(top, l) ? [] : [`Bentuk sederhananya $${mixed(top, l)}$.`]),
      ],
    };
  }),
  fill('ke-desimal', 'medium', (r) => {
    const [n, d] = r.pick([[1, 4], [3, 4], [2, 5], [4, 5], [3, 8], [5, 8], [7, 20], [9, 20], [11, 25], [7, 8]] as [number, number][]);
    const k = 1000 / d;
    return {
      q: `Ubah $${fr(n, d)}$ menjadi bilangan desimal.`,
      a: n / d,
      hint: 'Boleh memakai koma atau titik, mis. 0,5',
      ex: [`Ubah penyebutnya menjadi 1.000: $${fr(n, d)} = ${fr(`${n} × ${fmt(k)}`, `${d} × ${fmt(k)}`)} = ${fr(n * k, 1000)}$.`, `Jadi nilainya ${fmt(n / d)}.`],
    };
  }),
  story('gula', 'medium', (r) => {
    const [a, b] = r.pick([[3, 4], [4, 5], [5, 6], [7, 8]] as [number, number][]);
    const [c, d] = r.pick([[1, 3], [1, 2], [2, 5], [1, 4]].filter(([c, d]) => d !== b && c! / d! < a / b) as [number, number][]);
    const l = lcm(b, d);
    const top = (a * l) / b - (c * l) / d;
    return {
      q: `Ibu mempunyai $${fr(a, b)}$ kg gula, lalu memakai $${fr(c, d)}$ kg untuk membuat kue. Berapa kg sisa gula Ibu?`,
      a: `$${frs(top, l)}$ kg`,
      x: [`$${frs(Math.abs(a - c) || 1, Math.abs(b - d))}$ kg`, `$${frs((a * l) / b + (c * l) / d, l)}$ kg`, `$${frs(top + 1, l)}$ kg`, `$${frs(top + 2, l)}$ kg`],
      ex: [`Sisa gula: $${fr(a, b)} − ${fr(c, d)}$.`, `Samakan penyebut: $${fr((a * l) / b, l)} − ${fr((c * l) / d, l)} = ${fr(top, l)}$${gcd(top, l) > 1 ? `$ = ${frs(top, l)}$` : ''} kg.`],
    };
  }),
  num('kali-bulat', 'medium', (r) => {
    const [n, d] = r.pick(PROPER.filter(([n]) => n > 1));
    const k = r.int(3, 9);
    const m = r.int(2, 4);
    return {
      q: `Hitung $${fr(n, d)} × ${d * k} + ${m}$.`,
      a: n * k + m,
      ex: [`$${fr(n, d)} × ${d * k} = ${fr(n * d * k, d)} = ${n * k}$.`, `$${n * k} + ${m} = ${n * k + m}$.`],
    };
  }),
  match('persen', 'medium', () => ({
    q: 'Jodohkan pecahan dengan persentasenya.',
    pairs: [
      [`$${fr(1, 2)}$`, '50%'],
      [`$${fr(1, 4)}$`, '25%'],
      [`$${fr(3, 4)}$`, '75%'],
      [`$${fr(1, 5)}$`, '20%'],
      [`$${fr(2, 5)}$`, '40%'],
      [`$${fr(1, 8)}$`, '12,5%'],
      [`$${fr(3, 10)}$`, '30%'],
    ],
    ex: [],
  })),
  mc('bagi-campuran', 'hard', (r) => {
    const w = r.int(1, 3);
    const [n, d] = r.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]] as [number, number][]);
    const [p, q] = r.pick([[3, 4], [2, 3], [5, 6], [3, 5]] as [number, number][]);
    const top = w * d + n;
    const [a, b] = simplify(top * q, d * p);
    return {
      q: `Hasil dari $${w}${fr(n, d)} : ${fr(p, q)}$ adalah …`,
      a: `$${mixed(a, b)}$`,
      x: [`$${mixed(top * p, d * q)}$`, `$${mixed(a + 1, b)}$`, `$${mixed(top * q, d * p + 1)}$`, `$${mixed(a + b, b)}$`],
      ex: [
        `Ubah ke pecahan biasa: $${w}${fr(n, d)} = ${fr(top, d)}$.`,
        `Membagi dengan pecahan sama dengan mengalikan kebalikannya: $${fr(top, d)} × ${fr(q, p)} = ${fr(top * q, d * p)}$.`,
        `Sederhanakan menjadi $${mixed(a, b)}$.`,
      ],
    };
  }),
  story('uang-saku', 'hard', (r) => {
    const [a, b] = r.pick([[3, 4], [2, 3], [3, 5], [4, 5]] as [number, number][]);
    // 1/a untuk makan, 1/b untuk transportasi, sisanya ditabung.
    const l = lcm(a, b);
    const rest = l - l / a - l / b;
    const unit = r.int(2, 6) * 1000;
    const saved = rest * unit;
    return {
      q: `Dari uang saku mingguannya, Bayu memakai $${fr(1, a)}$ bagian untuk makan dan $${fr(1, b)}$ bagian untuk transportasi. Sisanya, ${rp(saved)}, ditabung. Berapa uang saku mingguan Bayu?`,
      a: l * unit,
      unit: 'rupiah',
      ex: [
        `Bagian yang ditabung: $1 − ${fr(1, a)} − ${fr(1, b)} = ${fr(rest, l)}$.`,
        `$${fr(rest, l)}$ bagian = ${rp(saved)}, jadi $${fr(1, l)}$ bagian = ${rp(unit)}.`,
        `Uang saku seluruhnya: $${l} × ${fmt(unit)} = ${fmt(l * unit)}$ rupiah.`,
      ],
    };
  }),
  mc('urutkan', 'hard', (r) => {
    const set = r.pick([
      [[1, 2], [3, 5], [5, 8]],
      [[2, 3], [3, 4], [5, 8]],
      [[2, 5], [3, 8], [1, 3]],
      [[3, 4], [4, 5], [7, 10]],
      [[5, 6], [3, 4], [7, 9]],
    ] as [number, number][][]);
    const sorted = [...set].sort((p, q) => p[0] / p[1] - q[0] / q[1]);
    const l = set.reduce((acc, [, d]) => lcm(acc, d), 1);
    const show = (xs: [number, number][]) => xs.map((f) => `$${fr(...f)}$`).join(', ');
    const [s0, s1, s2] = sorted as [[number, number], [number, number], [number, number]];
    return {
      q: `Urutan dari yang **terkecil** untuk ${show(r.shuffle(set))} adalah …`,
      a: show(sorted),
      x: [show([s2, s1, s0]), show([s1, s0, s2]), show([s0, s2, s1])],
      ex: [
        `Samakan penyebutnya menjadi ${l}.`,
        sorted.map(([n, d]) => `$${fr(n, d)} = ${fr((n * l) / d, l)}$`).join(', ') + '.',
        `Bandingkan pembilangnya, lalu urutkan: ${show(sorted)}.`,
      ],
    };
  }),
]);
