import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, fr, rp } from '../../format';

export default topic('aritmetika-sosial', 7, 'Aritmetika Sosial', 'Untung, rugi, diskon, bunga tabungan, bruto, neto, dan tara.', [
  num('untung', 'easy', (r) => {
    const buy = r.int(20, 80) * 1000;
    const gain = r.int(3, 15) * 1000;
    return { q: `Pak Budi membeli sebuah tas seharga ${rp(buy)} lalu menjualnya ${rp(buy + gain)}. Berapa keuntungannya?`, a: gain, unit: 'rupiah', ex: ['Untung = harga jual − harga beli.', `$${fmt(buy + gain)} − ${fmt(buy)} = ${fmt(gain)}$ rupiah.`] };
  }),
  tf('untung-rugi', 'easy', (r) => {
    const buy = r.int(30, 90) * 1000;
    const diff = r.pick([-1, 1]) * r.int(2, 9) * 1000;
    const says = r.bool();
    return { q: `Barang dibeli ${rp(buy)} dan dijual ${rp(buy + diff)}. Penjualnya **${says ? 'untung' : 'rugi'}**.`, a: diff > 0 === says, ex: [`Harga jual ${diff > 0 ? 'lebih tinggi' : 'lebih rendah'} daripada harga beli, selisihnya ${rp(Math.abs(diff))}.`, `Jadi penjualnya ${diff > 0 ? 'untung' : 'rugi'}.`] };
  }),
  mc('neto', 'easy', (r) => {
    const bruto = r.int(20, 60);
    const tara = r.int(1, 4);
    return { q: `Sebuah karung beras memiliki bruto ${bruto} kg dan tara ${tara} kg. Berapa netonya?`, a: `${bruto - tara} kg`, x: [`${bruto + tara} kg`, `${bruto} kg`, `${tara} kg`, `${bruto - tara - 1} kg`], ex: ['Bruto = berat kotor, tara = berat kemasan, neto = berat bersih.', `Neto = bruto − tara = $${bruto} − ${tara} = ${bruto - tara}$ kg.`] };
  }),
  speed('kilat-persen', 'easy', (r) => {
    const p = r.pick([10, 20, 25, 50]);
    const base = r.int(2, 20) * 20000;
    const v = (base * p) / 100;
    return { q: `${p}% dari ${rp(base)} adalah …`, a: rp(v), x: [rp(v * 2), rp(v / 2), rp(base - v), rp(v + 1000)], ex: [`$${fr(p, 100)} × ${fmt(base)} = ${fmt(v)}$.`] };
  }),
  num('persen-untung', 'medium', (r) => {
    const p = r.pick([5, 10, 15, 20, 25, 30, 40]);
    const buy = r.int(2, 20) * 20000;
    const gain = (buy * p) / 100;
    return { q: `Sebuah jam dibeli ${rp(buy)} dan dijual ${rp(buy + gain)}. Berapa persen keuntungannya?`, a: p, unit: '%', ex: [`Untung: $${fmt(buy + gain)} − ${fmt(buy)} = ${fmt(gain)}$.`, `Persentase dihitung dari harga beli: $${fr(gain, buy)} × 100\\% = ${p}\\%$.`] };
  }),
  story('diskon', 'medium', (r) => {
    const p = r.pick([10, 15, 20, 25, 30, 40]);
    const price = r.int(4, 20) * 20000;
    const v = price - (price * p) / 100;
    return { q: `Sepatu seharga ${rp(price)} mendapat diskon ${p}%. Berapa yang harus dibayar Nadia?`, a: v, unit: 'rupiah', ex: [`Diskon: $${fr(p, 100)} × ${fmt(price)} = ${fmt((price * p) / 100)}$.`, `Yang dibayar: $${fmt(price)} − ${fmt((price * p) / 100)} = ${fmt(v)}$ rupiah.`] };
  }),
  story('bunga', 'medium', (r) => {
    const base = r.int(1, 9) * 1000000;
    const p = r.pick([6, 9, 12, 15]);
    const m = r.pick([3, 4, 6, 8, 9]);
    const v = (base * p * m) / 1200;
    return { q: `Rani menabung ${rp(base)} dengan bunga tunggal ${p}% per tahun. Berapa bunga yang diterima setelah ${m} bulan?`, a: v, unit: 'rupiah', ex: [`Bunga setahun: $${fr(p, 100)} × ${fmt(base)} = ${fmt((base * p) / 100)}$.`, `Bunga ${m} bulan: $${fr(m, 12)} × ${fmt((base * p) / 100)} = ${fmt(v)}$ rupiah.`] };
  }),
  num('persen-rugi', 'medium', (r) => {
    const p = r.pick([5, 10, 15, 20, 25]);
    const buy = r.int(3, 25) * 20000;
    const v = buy - (buy * p) / 100;
    return { q: `Sebuah radio dibeli ${rp(buy)} lalu dijual dengan rugi ${p}%. Berapa harga jualnya?`, a: v, unit: 'rupiah', ex: [`Rugi: $${fr(p, 100)} × ${fmt(buy)} = ${fmt((buy * p) / 100)}$.`, `Harga jual: $${fmt(buy)} − ${fmt((buy * p) / 100)} = ${fmt(v)}$ rupiah.`] };
  }),
  match('istilah', 'easy', () => ({
    q: 'Jodohkan istilah dengan artinya.',
    pairs: [
      ['Bruto', 'berat isi beserta kemasan'],
      ['Neto', 'berat isi saja'],
      ['Tara', 'berat kemasan'],
      ['Diskon', 'potongan harga'],
      ['Rugi', 'harga jual di bawah harga beli'],
      ['Untung', 'harga jual di atas harga beli'],
    ],
    ex: [],
  })),
  story('lusin', 'hard', (r) => {
    const doz = r.int(2, 5);
    const unit = r.int(4, 12) * 500;
    const p = r.pick([20, 25, 30, 40, 50]);
    const cost = doz * 12 * unit;
    const sell = unit * (1 + p / 100);
    return {
      q: `Pedagang membeli ${doz} lusin pulpen seharga ${rp(cost)} dan ingin untung ${p}%. Berapa harga jual **tiap pulpen**?`,
      a: sell,
      unit: 'rupiah',
      ex: [`${doz} lusin = $${doz} × 12 = ${doz * 12}$ pulpen.`, `Harga beli tiap pulpen: $${fmt(cost)} : ${doz * 12} = ${fmt(unit)}$.`, `Harga jual: $${fmt(unit)} + ${p}\\% × ${fmt(unit)} = ${fmt(sell)}$ rupiah.`],
    };
  }),
  mc('diskon-ganda', 'hard', (r) => {
    const [p, q] = r.pick([[20, 10], [50, 20], [30, 10], [40, 10], [25, 20], [20, 20]] as [number, number][]);
    const total = p + q - (p * q) / 100;
    return {
      q: `Toko memberi diskon ${p}% + ${q}% (diskon kedua dihitung dari harga setelah diskon pertama). Itu sama dengan satu kali diskon sebesar …`,
      a: `${fmt(total)}%`,
      x: [`${p + q}%`, `${fmt(total - 2)}%`, `${fmt(total + 5)}%`, `${Math.abs(p - q) || 5}%`],
      ex: [`Setelah diskon ${p}%, harga menjadi ${100 - p}% dari semula.`, `Diskon ${q}% lagi: $${100 - q}\\% × ${100 - p}\\% = ${fmt(((100 - q) * (100 - p)) / 100)}\\%$.`, `Total diskon: $100\\% − ${fmt(((100 - q) * (100 - p)) / 100)}\\% = ${fmt(total)}\\%$, bukan ${p + q}%.`],
    };
  }),
  story('harga-beli', 'hard', (r) => {
    const p = r.pick([10, 20, 25, 50]);
    const buy = r.int(3, 20) * 20000;
    const sell = buy * (1 + p / 100);
    return { q: `Dengan menjual sepeda mini seharga ${rp(sell)}, Pak Hadi untung ${p}%. Berapa harga belinya?`, a: buy, unit: 'rupiah', ex: [`Harga jual = ${100 + p}% dari harga beli.`, `Harga beli: $${fmt(sell)} × ${fr(100, 100 + p)} = ${fmt(buy)}$ rupiah.`] };
  }),
]);
