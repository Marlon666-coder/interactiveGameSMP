import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { expr, fmt, pt, rp } from '../../format';

const eq = (a: number, b: number, v: number) => `$${expr([a, 'x'], [b, 'y'])} = ${fmt(v)}$`;

export default topic('spldv', 8, 'Sistem Persamaan Linear Dua Variabel', 'Menyelesaikan dua persamaan sekaligus dengan substitusi dan eliminasi.', [
  num('jumlah-selisih', 'easy', (r) => {
    const y = r.int(1, 9);
    const x = y + r.int(1, 9);
    const ask = r.pick(['x', 'y']);
    return { q: `Diketahui ${eq(1, 1, x + y)} dan ${eq(1, -1, x - y)}. Berapa nilai $${ask}$?`, a: ask === 'x' ? x : y, ex: [`Jumlahkan kedua persamaan: $2x = ${2 * x}$, jadi $x = ${x}$.`, `Masukkan ke persamaan pertama: $y = ${x + y} − ${x} = ${y}$.`] };
  }),
  tf('cek-solusi', 'easy', (r) => {
    const x = r.int(1, 6);
    const y = r.int(1, 6);
    const [a, b] = [r.int(1, 4), r.int(1, 4)];
    const [c, d] = [r.int(1, 4), -r.int(1, 4)];
    const yes = r.bool();
    const v2 = c * x + d * y + (yes ? 0 : r.pick([-1, 1, 2]));
    return { q: `$${pt(x, y)}$ adalah penyelesaian dari ${eq(a, b, a * x + b * y)} dan ${eq(c, d, v2)}.`, a: yes, ex: [`Persamaan 1: hasilnya ${fmt(a * x + b * y)}, cocok.`, `Persamaan 2: hasilnya ${fmt(c * x + d * y)}, ${yes ? 'cocok. Keduanya benar.' : `seharusnya ${fmt(v2)}. Harus cocok dengan **kedua** persamaan, jadi salah.`}`] };
  }),
  mc('substitusi-langsung', 'easy', (r) => {
    const x = r.int(1, 7);
    const k = r.int(2, 4);
    const y = k * x;
    return { q: `Jika $y = ${k}x$ dan $x + y = ${x + y}$, maka penyelesaiannya adalah …`, a: `$${pt(x, y)}$`, x: [`$${pt(y, x)}$`, `$${pt(x + 1, k * (x + 1))}$`, `$${pt(x, x + y)}$`, `$${pt(k, x)}$`], ex: [`Ganti $y$ dengan $${k}x$: $x + ${k}x = ${x + y}$.`, `$${k + 1}x = ${x + y}$, jadi $x = ${x}$ dan $y = ${y}$.`] };
  }),
  speed('kilat', 'easy', (r) => {
    const x = r.int(2, 9);
    const y = r.int(2, 9);
    return { q: `$x = ${x}$ dan $x + y = ${x + y}$, maka $y = …$`, a: `$${y}$`, x: [`$${x + 2 * y}$`, `$${y + 1}$`, `$${y - 1}$`, `$${2 * x + y}$`], ex: [`$y = ${x + y} − ${x} = ${y}$.`] };
  }),
  num('eliminasi', 'medium', (r) => {
    const x = r.nonZero(-4, 7);
    const y = r.nonZero(-4, 7);
    const b = r.int(1, 4);
    const a = r.int(2, 5);
    let c = r.int(1, 5);
    while (c === a) c = r.int(1, 5);
    const v1 = a * x + b * y;
    const v2 = c * x + b * y;
    return { q: `Tentukan nilai $x$ dari sistem ${eq(a, b, v1)} dan ${eq(c, b, v2)}.`, a: x, ex: [`Koefisien $y$ sudah sama, jadi kurangkan kedua persamaan.`, `$(${a} − ${c})x = ${fmt(v1)} − ${v2 < 0 ? `(${fmt(v2)})` : v2}$, yaitu $${expr([a - c, 'x'])} = ${fmt(v1 - v2)}$.`, `$x = ${fmt(x)}$.`] };
  }),
  num('jumlah-solusi', 'medium', (r) => {
    const x = r.int(1, 7);
    const y = r.int(1, 7);
    const a = r.int(2, 3);
    const b = r.pick([3, 4, 5].filter((n) => n !== a));
    const v1 = a * x + y;
    const v2 = x + b * y;
    const det = a * b - 1;
    return { q: `Diketahui ${eq(a, 1, v1)} dan ${eq(1, b, v2)}. Berapa nilai $x + y$?`, a: x + y, ex: [`Dari persamaan pertama: $y = ${v1} − ${a}x$.`, `Substitusi: $x + ${b}(${v1} − ${a}x) = ${v2}$, sehingga $${det}x = ${b * v1 - v2}$ dan $x = ${x}$.`, `$y = ${v1} − ${a * x} = ${y}$, jadi $x + y = ${x + y}$.`] };
  }),
  story('beli-alat-tulis', 'medium', (r) => {
    const book = r.int(4, 9) * 1000;
    const pen = r.int(2, 6) * 500;
    const [a, b] = [r.int(2, 3), r.int(2, 4)];
    const [c, d] = [a, b + r.int(1, 3)];
    return { q: `Harga ${a} buku dan ${b} pulpen ${rp(a * book + b * pen)}. Harga ${c} buku dan ${d} pulpen ${rp(c * book + d * pen)}. Berapa harga satu **buku**?`, a: book, unit: 'rupiah', ex: [`Selisih pembelian: ${d - b} pulpen seharga ${rp((d - b) * pen)}, jadi 1 pulpen ${rp(pen)}.`, `${a} buku = $${fmt(a * book + b * pen)} − ${b} × ${fmt(pen)} = ${fmt(a * book)}$.`, `1 buku = $${fmt(a * book)} : ${a} = ${fmt(book)}$ rupiah.`] };
  }),
  match('jodoh-solusi', 'medium', (r) => {
    const sols = r.sample([[1, 2], [2, 1], [3, 1], [1, 4], [4, 2], [2, 5], [5, 3]] as [number, number][], 4);
    return { q: 'Jodohkan sistem persamaan dengan penyelesaian $(x, y)$.', pairs: sols.map(([x, y]): [string, string] => [`${eq(1, 1, x + y)}; ${eq(1, -1, x - y)}`, `$${pt(x, y)}$`]), ex: [] };
  }),
  num('nilai-bentuk', 'hard', (r) => {
    const x = r.nonZero(-5, 6);
    const y = r.nonZero(-5, 6);
    const [a, b, c, d] = r.pick([[2, 3, 3, -2], [3, 4, 2, -3], [5, 2, 3, -4], [4, 3, 3, 5], [2, 5, 3, 4]] as [number, number, number, number][]);
    const [p, q] = [r.int(2, 4), r.int(2, 4)];
    const v1 = a * x + b * y;
    const v2 = c * x + d * y;
    const det = a * d - b * c;
    return { q: `Jika ${eq(a, b, v1)} dan ${eq(c, d, v2)}, berapa nilai $${p}x − ${q}y$?`, a: p * x - q * y, ex: [`Samakan koefisien $y$: kalikan persamaan 1 dengan ${Math.abs(d)} dan persamaan 2 dengan ${b}.`, `Setelah dieliminasi: $${fmt(Math.abs(det))}x = ${fmt(Math.abs(det) * x)}$, jadi $x = ${fmt(x)}$ dan $y = ${fmt(y)}$.`, `$${p}x − ${q}y = ${fmt(p * x)} − ${q * y < 0 ? `(${fmt(q * y)})` : q * y} = ${fmt(p * x - q * y)}$.`] };
  }),
  story('parkiran', 'hard', (r) => {
    const car = r.int(8, 25);
    const bike = r.int(15, 45);
    const askFee = r.bool();
    const [pc, pb] = [r.pick([4000, 5000]), 2000];
    return { q: `Di tempat parkir ada ${car + bike} kendaraan yang terdiri dari mobil (4 roda) dan motor (2 roda). Jumlah rodanya ${4 * car + 2 * bike}. ${askFee ? `Tarif mobil ${rp(pc)} dan motor ${rp(pb)}. Berapa pendapatan parkir seluruhnya?` : 'Berapa banyak mobil?'}`, a: askFee ? pc * car + pb * bike : car, unit: askFee ? 'rupiah' : 'mobil', ex: [`$m + t = ${car + bike}$ dan $4m + 2t = ${4 * car + 2 * bike}$.`, `Kalikan persamaan pertama dengan 2 lalu kurangkan: $2m = ${2 * car}$, jadi $m = ${car}$ dan $t = ${bike}$.`, askFee ? `Pendapatan: $${car} × ${fmt(pc)} + ${bike} × ${fmt(pb)} = ${fmt(pc * car + pb * bike)}$ rupiah.` : `Jadi ada ${car} mobil.`] };
  }),
  story('umur', 'hard', (r) => {
    const child = r.int(10, 14);
    const back = r.int(3, 6);
    const k = r.pick([4, 5, 6]);
    const father = (child - back) * k + back;
    return { q: `Jumlah umur ayah dan Reza sekarang ${father + child} tahun. Pada ${back} tahun yang lalu, umur ayah ${k} kali umur Reza. Berapa umur ayah sekarang?`, a: father, unit: 'tahun', ex: [`Misalkan umur ayah $a$ dan Reza $r$: $a + r = ${father + child}$.`, `$a − ${back} = ${k}(r − ${back})$, sehingga $a = ${k}r − ${k * back - back}$.`, `Substitusi: $${k + 1}r = ${father + child + k * back - back}$, jadi $r = ${child}$ dan $a = ${father}$.`] };
  }),
]);
