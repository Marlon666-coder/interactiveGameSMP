import { fill, match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, gcd, rp } from '../../format';

const COPRIME: [number, number][] = [[1, 2], [2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6], [3, 7], [4, 7], [5, 8]];

export default topic('perbandingan', 7, 'Perbandingan', 'Rasio, perbandingan senilai dan berbalik nilai, serta skala.', [
  fill('sederhana', 'easy', (r) => {
    const [a, b] = r.pick(COPRIME);
    const k = r.int(3, 9);
    return {
      q: `Bentuk paling sederhana dari ${a * k} : ${b * k} adalah …`,
      a: [`${a}:${b}`, `${a}/${b}`],
      hint: 'Contoh penulisan: 2:3',
      ex: [`FPB dari ${a * k} dan ${b * k} adalah ${k}.`, `Bagi keduanya dengan ${k}: ${a * k} : ${b * k} = ${a} : ${b}.`],
    };
  }),
  num('nilai-x', 'easy', (r) => {
    const [a, b] = r.pick(COPRIME);
    const k = r.int(3, 9);
    return {
      q: `Jika ${a} : ${b} = ${a * k} : $x$, berapa nilai $x$?`,
      a: b * k,
      ex: [`Dari ${a} menjadi ${a * k} dikalikan ${k}.`, `Maka $x = ${b} × ${k} = ${b * k}$.`],
    };
  }),
  tf('senilai', 'easy', (r) => {
    const [a, b] = r.pick(COPRIME);
    const k = r.int(2, 6);
    const yes = r.bool();
    const c = a * k;
    const d = b * k + (yes ? 0 : r.pick([-1, 1]));
    return { q: `Perbandingan ${a} : ${b} senilai dengan ${c} : ${d}.`, a: yes, ex: [`Periksa dengan perkalian silang: $${a} × ${d} = ${a * d}$ dan $${b} × ${c} = ${b * c}$.`, yes ? 'Hasilnya sama, jadi senilai.' : 'Hasilnya berbeda, jadi tidak senilai.'] };
  }),
  speed('kilat', 'easy', (r) => {
    const p = r.int(2, 9) * 1000;
    const n = r.int(3, 9);
    return { q: `Harga 1 buku ${rp(p)}. Harga ${n} buku adalah …`, a: rp(p * n), x: [rp(p * (n - 1)), rp(p * (n + 1)), rp(p + n * 1000), rp(p * n + 500), rp(p * n - 1000)], ex: [`$${n} × ${fmt(p)} = ${fmt(p * n)}$.`] };
  }),
  story('harga-senilai', 'medium', (r) => {
    const n = r.int(3, 6);
    const unit = r.int(3, 12) * 500;
    const m = n + r.int(2, 6);
    return {
      q: `Harga ${n} kg jeruk adalah ${rp(n * unit)}. Berapa harga ${m} kg jeruk yang sama?`,
      a: m * unit,
      unit: 'rupiah',
      ex: ['Makin banyak jeruk, makin mahal: ini perbandingan **senilai**.', `Harga 1 kg: $${fmt(n * unit)} : ${n} = ${fmt(unit)}$.`, `Harga ${m} kg: $${m} × ${fmt(unit)} = ${fmt(m * unit)}$ rupiah.`],
    };
  }),
  story('pekerja', 'medium', (r) => {
    const [w1, d1, w2] = r.pick([[6, 10, 5], [8, 15, 10], [12, 10, 8], [9, 8, 6], [4, 15, 6], [10, 12, 8]] as [number, number, number][]);
    const v = (w1 * d1) / w2;
    return {
      q: `Sebuah tembok selesai dicat oleh ${w1} pekerja dalam ${d1} hari. Berapa hari yang dibutuhkan ${w2} pekerja dengan kecepatan yang sama?`,
      a: v,
      unit: 'hari',
      ex: ['Makin sedikit pekerja, makin lama: ini perbandingan **berbalik nilai**.', `Total pekerjaan: $${w1} × ${d1} = ${w1 * d1}$ hari-pekerja.`, `Waktu: $${w1 * d1} : ${w2} = ${v}$ hari.`],
    };
  }),
  num('skala-peta', 'medium', (r) => {
    const s = r.pick([200000, 500000, 1000000, 1500000]);
    const cm = r.int(3, 12);
    const km = (s * cm) / 100000;
    return {
      q: `Pada peta berskala 1 : ${fmt(s)}, jarak dua kota adalah ${cm} cm. Berapa jarak sebenarnya?`,
      a: km,
      unit: 'km',
      ex: [`Jarak sebenarnya: $${cm} × ${fmt(s)} = ${fmt(cm * s)}$ cm.`, `Karena 1 km = 100.000 cm, maka $${fmt(cm * s)} : 100.000 = ${fmt(km)}$ km.`],
    };
  }),
  mc('jenis', 'medium', (r) => {
    const [text, inverse] = r.pick([
      ['banyak bensin dan jarak yang ditempuh sepeda motor', false],
      ['kecepatan mobil dan waktu tempuh untuk jarak yang sama', true],
      ['banyak hewan ternak dan lama persediaan pakan habis', true],
      ['banyak buku yang dibeli dan total harganya', false],
      ['banyak pekerja dan lama pekerjaan selesai', true],
      ['lama menabung dan jumlah tabungan', false],
    ] as [string, boolean][]);
    return {
      q: `Hubungan antara ${text} termasuk …`,
      a: inverse ? 'perbandingan berbalik nilai' : 'perbandingan senilai',
      x: [inverse ? 'perbandingan senilai' : 'perbandingan berbalik nilai', 'skala', 'bukan perbandingan'],
      ex: [inverse ? 'Kalau yang satu bertambah, yang lain berkurang dengan hasil kali tetap.' : 'Kalau yang satu bertambah, yang lain ikut bertambah dengan hasil bagi tetap.', `Jadi termasuk perbandingan ${inverse ? 'berbalik nilai' : 'senilai'}.`],
    };
  }),
  match('jodoh-rasio', 'medium', (r) => ({
    q: 'Jodohkan perbandingan dengan bentuk paling sederhananya.',
    pairs: r.sample(COPRIME, 4).map(([a, b]): [string, string] => {
      const k = r.int(3, 9);
      return [`${a * k} : ${b * k}`, `${a} : ${b}`];
    }),
    ex: [],
  })),
  story('selisih-kelereng', 'hard', (r) => {
    const [a, b] = r.pick([[3, 5], [2, 5], [4, 7], [5, 8], [3, 7]] as [number, number][]);
    const k = r.int(4, 9);
    const ask = r.bool();
    return {
      q: `Perbandingan kelereng Dimas dan Bayu adalah ${a} : ${b}. Kelereng Bayu lebih banyak ${(b - a) * k} butir. Berapa ${ask ? 'jumlah kelereng mereka berdua' : 'kelereng Dimas'}?`,
      a: ask ? (a + b) * k : a * k,
      unit: 'butir',
      ex: [`Selisih bagian: $${b} − ${a} = ${b - a}$ bagian = ${(b - a) * k} butir, jadi 1 bagian = ${k} butir.`, ask ? `Jumlah: $(${a} + ${b}) × ${k} = ${(a + b) * k}$ butir.` : `Dimas: $${a} × ${k} = ${a * k}$ butir.`],
    };
  }),
  story('proyek-tambah', 'hard', (r) => {
    const [w, total, done, add] = r.pick([[12, 20, 5, 3], [10, 24, 6, 2], [15, 16, 4, 3], [8, 30, 6, 4], [20, 18, 6, 4]] as [number, number, number, number][]);
    const left = total - done;
    const v = (w * left) / (w + add);
    return {
      q: `Sebuah jembatan direncanakan selesai dalam ${total} hari oleh ${w} pekerja. Setelah bekerja ${done} hari, ditambah ${add} pekerja. Berapa hari lagi pekerjaan itu selesai?`,
      a: v,
      unit: 'hari',
      ex: [`Sisa pekerjaan kalau pekerjanya tetap: $${total} − ${done} = ${left}$ hari untuk ${w} pekerja.`, `Sisa beban: $${w} × ${left} = ${w * left}$ hari-pekerja.`, `Dengan ${w + add} pekerja: $${w * left} : ${w + add} = ${v}$ hari.`],
    };
  }),
  fill('rasio-berantai', 'hard', (r) => {
    const [a, b1] = r.pick([[2, 3], [3, 4], [1, 2], [2, 5]] as [number, number][]);
    const [b2, c] = r.pick(([[4, 5], [6, 7], [5, 6], [3, 8]] as [number, number][]).filter(([x]) => x !== b1));
    const g1 = a * b2;
    const g2 = c * b1;
    const g = gcd(g1, g2);
    return {
      q: `Diketahui A : B = ${a} : ${b1} dan B : C = ${b2} : ${c}. Tentukan A : C dalam bentuk paling sederhana.`,
      a: [`${g1 / g}:${g2 / g}`, `${g1 / g}/${g2 / g}`],
      hint: 'Contoh penulisan: 2:3',
      ex: ['Samakan bagian B pada kedua perbandingan.', `A : B = ${a * b2} : ${b1 * b2} dan B : C = ${b1 * b2} : ${c * b1}.`, `Jadi A : C = ${g1} : ${g2}${g > 1 ? ` = ${g1 / g} : ${g2 / g}` : ''}.`],
    };
  }),
]);
