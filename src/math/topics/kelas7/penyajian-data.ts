import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fr, sum } from '../../format';

const SETS: [string, string[]][] = [
  ['Buku yang dipinjam di perpustakaan', ['Sen', 'Sel', 'Rab', 'Kam', 'Jum']],
  ['Ekstrakurikuler pilihan siswa', ['Pramuka', 'Basket', 'Tari', 'PMR', 'Paduan suara']],
  ['Buah kesukaan siswa', ['Mangga', 'Jeruk', 'Pisang', 'Apel', 'Semangka']],
  ['Cara siswa pergi ke sekolah', ['Jalan', 'Sepeda', 'Motor', 'Angkot', 'Mobil']],
];

export default topic('penyajian-data', 7, 'Penyajian Data', 'Membaca tabel, diagram batang, diagram garis, dan diagram lingkaran.', [
  num('baca-batang', 'easy', (r) => {
    const [title, labels] = r.pick(SETS);
    const values = labels.map(() => r.int(3, 14) * 2);
    const i = r.int(0, labels.length - 1);
    const j = (i + r.int(1, labels.length - 1)) % labels.length;
    const [hi, lo] = values[i]! >= values[j]! ? [i, j] : [j, i];
    return { q: `Berapa selisih data **${labels[hi]}** dan **${labels[lo]}**?`, fig: { k: 'bars', labels, values, title }, a: values[hi]! - values[lo]!, ex: [`Tinggi batang ${labels[hi]}: ${values[hi]}. Tinggi batang ${labels[lo]}: ${values[lo]}.`, `Selisihnya $${values[hi]} − ${values[lo]} = ${values[hi]! - values[lo]!}$.`] };
  }),
  mc('terbanyak', 'easy', (r) => {
    const [title, labels] = r.pick(SETS);
    const values = r.sample([6, 9, 12, 15, 18, 21, 24, 27], labels.length);
    const most = r.bool();
    const target = most ? Math.max(...values) : Math.min(...values);
    const a = labels[values.indexOf(target)]!;
    return { q: `Kategori yang paling **${most ? 'banyak' : 'sedikit'}** pada diagram adalah …`, fig: { k: 'bars', labels, values, title }, a, x: labels.filter((l) => l !== a), ex: [`Cari batang yang paling ${most ? 'tinggi' : 'pendek'}.`, `Batang ${a} bernilai ${target}, ${most ? 'tertinggi' : 'terpendek'} di antara semuanya.`] };
  }),
  tf('naik-turun', 'easy', (r) => {
    const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei'];
    const values = [r.int(10, 20)];
    while (values.length < 5) values.push(Math.max(4, values.at(-1)! + r.nonZero(-6, 7)));
    const i = r.int(1, 4);
    const says = r.bool();
    const up = values[i]! > values[i - 1]!;
    return { q: `Dari ${labels[i - 1]} ke ${labels[i]}, jumlah pengunjung **${says ? 'naik' : 'turun'}**.`, fig: { k: 'line', labels, values, title: 'Pengunjung museum (ratus orang)' }, a: up === says, ex: [`${labels[i - 1]}: ${values[i - 1]}, ${labels[i]}: ${values[i]}.`, `Garisnya bergerak ${up ? 'naik' : 'turun'}.`] };
  }),
  speed('kilat-total', 'easy', (r) => {
    const v = [r.int(4, 12), r.int(4, 12), r.int(4, 12)];
    const t = sum(v);
    return { q: `Data: merah ${v[0]}, biru ${v[1]}, hijau ${v[2]}. Jumlah seluruhnya …`, a: `${t}`, x: [`${t + 1}`, `${t - 1}`, `${t + 10}`, `${t - 2}`], ex: [`$${v.join(' + ')} = ${t}$.`] };
  }),
  num('total-batang', 'medium', (r) => {
    const [title, labels] = r.pick(SETS);
    const values = labels.map(() => r.int(3, 12) * 2);
    return { q: 'Berapa jumlah seluruh data pada diagram?', fig: { k: 'bars', labels, values, title }, a: sum(values), ex: ['Jumlahkan semua tinggi batang.', `$${values.join(' + ')} = ${sum(values)}$.`] };
  }),
  num('lingkaran-derajat', 'medium', (r) => {
    const total = r.pick([120, 180, 240, 360, 720]);
    const degs = r.pick([[90, 120, 60, 90], [150, 90, 45, 75], [120, 100, 80, 60], [135, 90, 75, 60]]);
    const names = ['Bulu tangkis', 'Sepak bola', 'Voli', 'Renang'];
    // Pilih sektor yang jumlah siswanya bulat.
    const ok = r.pick([0, 1, 2, 3].filter((j) => (degs[j]! * total) % 360 === 0));
    return { q: `Diagram menunjukkan olahraga kesukaan ${total} siswa. Berapa siswa yang memilih **${names[ok]}**?`, fig: { k: 'pie', parts: names.map((label, j) => ({ label, value: degs[j]!, text: `${degs[j]}°` })) }, a: (degs[ok]! * total) / 360, unit: 'siswa', ex: ['Satu lingkaran penuh 360° mewakili semua siswa.', `$${fr(`${degs[ok]}°`, '360°')} × ${total} = ${(degs[ok]! * total) / 360}$ siswa.`] };
  }),
  num('garis-kenaikan', 'medium', (r) => {
    const labels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    let values: number[] = [];
    let diffs: number[] = [];
    let top = 0;
    do {
      values = [r.int(8, 16)];
      while (values.length < 6) values.push(Math.max(3, values.at(-1)! + r.nonZero(-7, 9)));
      diffs = values.slice(1).map((v, i) => v - values[i]!);
      top = Math.max(...diffs);
    } while (top <= 0 || diffs.filter((d) => d === top).length > 1);
    const i = diffs.indexOf(top);
    return { q: 'Berapa kenaikan **terbesar** yang terjadi dalam satu hari?', fig: { k: 'line', labels, values, title: 'Penjualan es kelapa (gelas)' }, a: top, unit: 'gelas', ex: ['Bandingkan tiap dua hari berurutan.', `Kenaikan terbesar terjadi dari ${labels[i]} ke ${labels[i + 1]}: $${values[i + 1]} − ${values[i]} = ${top}$ gelas.`] };
  }),
  match('fungsi-diagram', 'medium', () => ({
    q: 'Jodohkan jenis penyajian dengan kegunaannya.',
    pairs: [
      ['Diagram batang', 'membandingkan nilai antarkategori'],
      ['Diagram garis', 'melihat perubahan dari waktu ke waktu'],
      ['Diagram lingkaran', 'melihat bagian terhadap keseluruhan'],
      ['Tabel', 'menampilkan angka secara rinci'],
    ],
    ex: [],
  })),
  num('lingkaran-persen', 'hard', (r) => {
    const parts = r.pick([[40, 25, 20, 15], [35, 30, 20, 15], [45, 25, 20, 10], [30, 25, 25, 20]]);
    const names = ['IPA', 'Bahasa', 'IPS', 'Seni'];
    const per = r.int(2, 6);
    const known = r.int(0, 3);
    let ask = r.int(0, 3);
    while (ask === known) ask = r.int(0, 3);
    return {
      q: `Diagram menunjukkan mata pelajaran kesukaan siswa. Jika **${names[known]}** dipilih ${parts[known]! * per} siswa, berapa siswa yang memilih **${names[ask]}**?`,
      fig: { k: 'pie', parts: names.map((label, i) => ({ label, value: parts[i]!, text: i === ask ? '?' : `${parts[i]}%` })) },
      a: parts[ask]! * per,
      unit: 'siswa',
      ex: [`Persentase ${names[ask]}: $100\\% − ${parts.filter((_, i) => i !== ask).map((p) => `${p}\\%`).join(' − ')} = ${parts[ask]}\\%$.`, `1% mewakili $${parts[known]! * per} : ${parts[known]} = ${per}$ siswa.`, `${names[ask]}: $${parts[ask]} × ${per} = ${parts[ask]! * per}$ siswa.`],
    };
  }),
  story('tabel-nilai', 'hard', (r) => {
    const freq = [r.int(2, 5), r.int(4, 8), r.int(5, 9), r.int(3, 7), r.int(2, 5)];
    const scores = [60, 70, 80, 90, 100];
    const limit = r.pick([70, 80]);
    const pass = sum(freq.filter((_, i) => scores[i]! > limit));
    const add = (10 - (sum(freq) % 10)) % 10;
    freq[0]! += add;
    const total = sum(freq);
    return {
      q: `Tabel berikut memuat nilai ulangan. Siswa lulus jika nilainya **lebih dari ${limit}**. Berapa siswa yang **tidak** lulus?`,
      fig: { k: 'table', head: ['Nilai', ...scores.map(String)], rows: [['Banyak siswa', ...freq.map(String)]] },
      a: total - pass,
      unit: 'siswa',
      ex: [`Jumlah seluruh siswa: $${freq.join(' + ')} = ${total}$.`, `Yang lulus (nilai di atas ${limit}): ${pass} siswa.`, `Tidak lulus: $${total} − ${pass} = ${total - pass}$ siswa. Nilai tepat ${limit} belum lulus.`],
    };
  }),
  mc('derajat-sektor', 'hard', (r) => {
    const total = r.pick([40, 60, 72, 80, 90, 120]);
    const n = r.pick([10, 12, 15, 18, 20, 24, 30].filter((n) => n < total && (n * 360) % total === 0));
    const v = (n * 360) / total;
    return { q: `Dari ${total} siswa, ${n} siswa memilih batik. Pada diagram lingkaran, besar sudut untuk batik adalah …`, a: `${v}°`, x: [`${v + 18}°`, `${v / 2}°`, `${360 - v}°`, `${n}°`], ex: ['Sudut = bagian × 360°.', `$${fr(n, total)} × 360° = ${v}°$.`] };
  }),
]);
