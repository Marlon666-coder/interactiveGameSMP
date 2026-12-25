import { match, mc, num, speed, tf, topic } from '../../dsl';
import { fmt, lin } from '../../format';

/** Label 8 sudut pada dua garis sejajar: 0-3 persilangan atas, 4-7 persilangan bawah (kanan-atas, kiri-atas, kiri-bawah, kanan-bawah). */
const at = (entries: Record<number, string>) => Array.from({ length: 8 }, (_, i) => entries[i] ?? '');

export default topic('garis-sudut', 7, 'Garis dan Sudut', 'Jenis sudut, hubungan antarsudut, dan garis sejajar yang dipotong garis lain.', [
  num('pelurus', 'easy', (r) => {
    const d = r.int(25, 155);
    return { q: 'Kedua sudut pada gambar saling berpelurus. Berapa besar sudut $x$?', fig: { k: 'angles', mode: 'straight', labels: [`${d}°`, 'x'], deg: d }, a: 180 - d, unit: '°', ex: ['Sudut yang berpelurus berjumlah 180°.', `$x = 180° − ${d}° = ${180 - d}°$.`] };
  }),
  num('penyiku', 'easy', (r) => {
    const d = r.int(15, 75);
    return { q: 'Kedua sudut pada gambar saling berpenyiku. Berapa besar sudut $x$?', fig: { k: 'angles', mode: 'right', labels: [`${d}°`, 'x'], deg: d }, a: 90 - d, unit: '°', ex: ['Sudut yang berpenyiku berjumlah 90°.', `$x = 90° − ${d}° = ${90 - d}°$.`] };
  }),
  mc('jenis-sudut', 'easy', (r) => {
    const [name, d] = r.pick([['lancip', r.int(12, 88)], ['siku-siku', 90], ['tumpul', r.int(95, 175)], ['refleks', r.int(185, 350)]] as [string, number][]);
    return { q: `Sudut sebesar ${d}° termasuk sudut …`, a: name, x: ['lancip', 'siku-siku', 'tumpul', 'refleks', 'lurus'].filter((x) => x !== name), ex: ['Lancip < 90°, siku-siku = 90°, tumpul antara 90° dan 180°, lurus = 180°, refleks > 180°.', `${d}° termasuk sudut ${name}.`] };
  }),
  tf('jumlah-segitiga', 'easy', (r) => {
    const a = r.int(35, 80);
    const b = r.int(35, 80);
    const yes = r.bool();
    const c = 180 - a - b + (yes ? 0 : r.pick([-10, 10, 20]));
    return { q: `Sebuah segitiga bisa memiliki sudut ${a}°, ${b}°, dan ${c}°.`, a: yes, ex: ['Jumlah ketiga sudut segitiga selalu 180°.', `$${a}° + ${b}° + ${c}° = ${a + b + c}°$, jadi ${yes ? 'bisa' : 'tidak bisa'}.`] };
  }),
  speed('kilat-penyiku', 'easy', (r) => {
    const d = r.int(11, 79);
    return { q: `Penyiku dari sudut ${d}° adalah …`, a: `${90 - d}°`, x: [`${180 - d}°`, `${90 - d + 10}°`, `${100 - d}°`, `${80 - d > 0 ? 80 - d : 95 - d}°`], ex: [`$90° − ${d}° = ${90 - d}°$.`] };
  }),
  num('bertolak-belakang', 'medium', (r) => {
    const x = r.int(8, 25);
    const a = r.int(2, 4);
    const b = r.int(5, 25);
    const d = a * x + b;
    return { q: `Dua garis berpotongan seperti pada gambar. Berapa nilai $x$?`, fig: { k: 'angles', mode: 'cross', labels: [`${d}°`, '', `${lin(a, b)}°`, ''], deg: d }, a: x, ex: ['Sudut yang bertolak belakang sama besar.', `$${lin(a, b)} = ${d}$, maka $${lin(a, 0)} = ${d - b}$.`, `$x = ${x}$.`] };
  }),
  num('sejajar', 'medium', (r) => {
    const d = r.int(48, 78);
    const [i, j, name] = r.pick([[0, 4, 'sehadap'], [1, 5, 'sehadap'], [2, 4, 'dalam berseberangan'], [3, 5, 'dalam berseberangan'], [0, 6, 'luar berseberangan']] as [number, number, string][]);
    const v = i % 2 === 0 ? d : 180 - d;
    return { q: `Garis $k$ sejajar dengan garis $l$. Berapa besar sudut $x$?`, fig: { k: 'angles', mode: 'parallel', labels: at({ [i]: `${v}°`, [j]: 'x' }), deg: d }, a: v, unit: '°', ex: [`Kedua sudut itu sudut **${name}**.`, `Pada garis sejajar, sudut ${name} sama besar, jadi $x = ${v}°$.`] };
  }),
  num('jarum-jam', 'medium', (r) => {
    const h = r.pick([1, 2, 3, 4, 5, 7, 8, 9, 10, 11]);
    const raw = 30 * h;
    const v = Math.min(raw, 360 - raw);
    return { q: `Berapa besar sudut **terkecil** yang dibentuk kedua jarum jam pada pukul ${h}.00?`, fig: { k: 'clock', hour: h, minute: 0 }, a: v, unit: '°', ex: ['Jarak antarangka pada jam adalah $360° : 12 = 30°$.', `Jarum pendek di angka ${h}, jarum panjang di angka 12: ${Math.min(h, 12 - h)} jarak.`, `$${Math.min(h, 12 - h)} × 30° = ${v}°$.`] };
  }),
  match('hubungan', 'medium', () => ({
    q: 'Jodohkan hubungan sudut dengan sifatnya.',
    pairs: [
      ['Berpelurus', 'berjumlah 180°'],
      ['Berpenyiku', 'berjumlah 90°'],
      ['Bertolak belakang', 'sama besar, titik sudutnya sama'],
      ['Satu putaran penuh', 'berjumlah 360°'],
    ],
    ex: [],
  })),
  num('pelurus-aljabar', 'hard', (r) => {
    let a = 0, b = 0, c = 0, d = 0, x = 0;
    do {
      x = r.int(10, 30);
      a = r.int(2, 5);
      c = r.int(1, 4);
      b = r.int(-10, 30);
      d = 180 - (a + c) * x - b;
    } while (d < -20 || d > 60 || b === 0 || d === 0 || a * x + b < 25 || c * x + d < 25);
    return { q: 'Kedua sudut pada gambar saling berpelurus. Berapa nilai $x$?', fig: { k: 'angles', mode: 'straight', labels: [`(${lin(a, b)})°`, `(${lin(c, d)})°`], deg: a * x + b }, a: x, ex: ['Jumlah kedua sudut 180°.', `$${lin(a, b)} + ${lin(c, d)} = 180$, disederhanakan menjadi $${lin(a + c, b + d)} = 180$.`, `$${lin(a + c, 0)} = ${180 - b - d}$, jadi $x = ${x}$.`] };
  }),
  num('sepihak', 'hard', (r) => {
    const x = r.int(12, 24);
    const a = r.int(2, 4);
    const big = a * x;
    const other = 180 - big;
    const c = r.int(1, 2);
    const e = other - c * x;
    return { q: 'Garis $k$ sejajar dengan garis $l$. Berapa nilai $x$?', fig: { k: 'angles', mode: 'parallel', labels: at({ 3: `(${lin(c, e)})°`, 4: `${lin(a, 0)}°` }), deg: Math.min(80, Math.max(45, big)) }, a: x, ex: ['Kedua sudut itu sudut **dalam sepihak**, jumlahnya 180°.', `$${lin(a, 0)} + ${lin(c, e)} = 180$.`, `$${lin(a + c, 0)} = ${180 - e}$, jadi $x = ${x}$.`] };
  }),
  num('jam-setengah', 'hard', (r) => {
    const h = r.int(1, 11);
    const raw = Math.abs(30 * h + 15 - 180);
    const v = Math.min(raw, 360 - raw);
    return { q: `Berapa besar sudut terkecil yang dibentuk kedua jarum jam pada pukul ${h}.30?`, fig: { k: 'clock', hour: h, minute: 30 }, a: v, unit: '°', ex: ['Jarum panjang di angka 6, yaitu 180° dari angka 12.', `Jarum pendek ikut bergerak: $${h} × 30° + 15° = ${fmt(30 * h + 15)}°$.`, `Selisihnya $${raw}°$${raw > 180 ? `, sudut terkecilnya $360° − ${raw}° = ${v}°$` : ''}.`] };
  }),
]);
