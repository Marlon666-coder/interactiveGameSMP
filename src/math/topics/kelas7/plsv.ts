import { fill, match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, fr, lin, par, rp } from '../../format';

export default topic('plsv', 7, 'Persamaan Linear Satu Variabel', 'Mencari nilai variabel yang membuat persamaan menjadi benar.', [
  num('tambah', 'easy', (r) => {
    const x = r.nonZero(-9, 15);
    const a = r.nonZero(-12, 12);
    return { q: `Tentukan nilai $x$ dari $${lin(1, a)} = ${fmt(x + a)}$.`, a: x, ex: [`${a > 0 ? 'Kurangi' : 'Tambah'} kedua ruas dengan ${Math.abs(a)}.`, `$x = ${fmt(x + a)} ${a > 0 ? '−' : '+'} ${Math.abs(a)} = ${fmt(x)}$.`] };
  }),
  num('kali', 'easy', (r) => {
    const x = r.nonZero(-9, 12);
    const a = r.pick([-6, -4, -3, 2, 3, 4, 5, 6, 7, 8]);
    return { q: `Tentukan nilai $x$ dari $${lin(a, 0)} = ${fmt(a * x)}$.`, a: x, ex: [`Bagi kedua ruas dengan $${fmt(a)}$.`, `$x = ${fmt(a * x)} : ${par(a)} = ${fmt(x)}$.`] };
  }),
  tf('cek-solusi', 'easy', (r) => {
    const x = r.int(2, 9);
    const a = r.int(2, 6);
    const b = r.nonZero(-9, 9);
    const yes = r.bool();
    const c = a * x + b + (yes ? 0 : r.pick([-2, -1, 1, 2]));
    return { q: `$x = ${x}$ adalah penyelesaian dari $${lin(a, b)} = ${fmt(c)}$.`, a: yes, ex: [`Ganti $x$ dengan ${x}: $${a} × ${x} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${fmt(a * x + b)}$.`, yes ? 'Hasilnya sama dengan ruas kanan, jadi benar.' : `Ruas kanan ${fmt(c)}, tidak sama, jadi salah.`] };
  }),
  speed('kilat', 'easy', (r) => {
    const x = r.int(3, 20);
    const a = r.int(2, 15);
    return { q: `$x − ${a} = ${x}$, maka $x = …$`, a: `$${x + a}$`, x: [`$${fmt(x - a)}$`, `$${x + a + 1}$`, `$${x + a - 1}$`, `$${x}$`], ex: [`Tambahkan ${a} ke kedua ruas: $x = ${x} + ${a} = ${x + a}$.`] };
  }),
  num('dua-langkah', 'medium', (r) => {
    const x = r.nonZero(-8, 12);
    const a = r.int(2, 9);
    const b = r.nonZero(-15, 15);
    return { q: `Tentukan nilai $x$ dari $${lin(a, b)} = ${fmt(a * x + b)}$.`, a: x, ex: [`Pindahkan konstanta: $${lin(a, 0)} = ${fmt(a * x + b)} ${b > 0 ? '−' : '+'} ${Math.abs(b)} = ${fmt(a * x)}$.`, `Bagi dengan ${a}: $x = ${fmt(x)}$.`] };
  }),
  num('dua-ruas', 'medium', (r) => {
    const x = r.nonZero(-7, 10);
    const a = r.int(4, 9);
    const c = r.int(1, a - 1);
    const b = r.nonZero(-12, 12);
    const d = (a - c) * x + b;
    return { q: `Tentukan nilai $x$ dari $${lin(a, b)} = ${lin(c, d)}$.`, a: x, ex: [`Kumpulkan $x$ di ruas kiri: $${lin(a, 0)} − ${lin(c, 0)} = ${fmt(d)} ${b > 0 ? '−' : '+'} ${Math.abs(b)}$.`, `$${lin(a - c, 0)} = ${fmt(d - b)}$.`, `$x = ${fmt(x)}$.`] };
  }),
  story('umur', 'medium', (r) => {
    const child = r.int(10, 15);
    const k = r.int(2, 3);
    const extra = r.int(2, 9);
    return { q: `Umur Ayah ${extra} tahun lebih dari ${k} kali umur Tika. Umur Ayah sekarang ${k * child + extra} tahun. Berapa umur Tika?`, a: child, unit: 'tahun', ex: [`Misalkan umur Tika $x$. Maka $${k}x + ${extra} = ${k * child + extra}$.`, `$${k}x = ${k * child}$, jadi $x = ${child}$.`] };
  }),
  fill('titik-titik', 'medium', (r) => {
    const x = r.int(2, 9);
    const a = r.int(2, 6);
    const b = r.int(2, 12);
    return { q: `Harga ${a} pensil ditambah penghapus ${rp(b * 500)} adalah ${rp((a * x + b) * 500)}. Harga satu pensil adalah … rupiah.`, a: x * 500, ex: [`Persamaannya: $${a}x + ${fmt(b * 500)} = ${fmt((a * x + b) * 500)}$.`, `$${a}x = ${fmt(a * x * 500)}$, jadi $x = ${fmt(x * 500)}$ rupiah.`] };
  }),
  match('jodoh-solusi', 'medium', (r) => {
    const xs = r.sample([-5, -4, -3, -2, 2, 3, 4, 5, 6, 7], 4);
    return { q: 'Jodohkan persamaan dengan penyelesaiannya.', pairs: xs.map((x): [string, string] => { const a = r.int(2, 5); const b = r.nonZero(-9, 9); return [`$${lin(a, b)} = ${fmt(a * x + b)}$`, `$x = ${fmt(x)}$`]; }), ex: [] };
  }),
  num('kurung', 'hard', (r) => {
    const x = r.nonZero(-6, 9);
    const k = r.int(2, 5);
    const a = r.nonZero(-6, 6);
    const c = r.pick([1, 2, 3, 4, 5, 6].filter((n) => n !== k));
    const d = k * (x + a) - c * x;
    return { q: `Tentukan nilai $x$ dari $${k}(${lin(1, a)}) = ${lin(c, d)}$.`, a: x, ex: [`Buka kurung: $${lin(k, k * a)} = ${lin(c, d)}$.`, `Kumpulkan variabel: $${lin(k - c, 0)} = ${fmt(d - k * a)}$.`, `$x = ${fmt(x)}$.`] };
  }),
  num('pecahan', 'hard', (r) => {
    const d = r.int(2, 5);
    const a = r.int(1, 9);
    const t = r.int(2, 8);
    const b = r.int(1, 9);
    const x = d * t - a;
    return { q: `Tentukan nilai $x$ dari $${fr(`x + ${a}`, d)} − ${b} = ${fmt(t - b)}$.`, a: x, ex: [`Tambahkan ${b} ke kedua ruas: $${fr(`x + ${a}`, d)} = ${t}$.`, `Kalikan dengan ${d}: $x + ${a} = ${d * t}$.`, `$x = ${d * t} − ${a} = ${fmt(x)}$.`] };
  }),
  story('ganjil-berurutan', 'hard', (r) => {
    const n = 2 * r.int(6, 25) + 1;
    const which = r.pick(['terkecil', 'terbesar']);
    return { q: `Jumlah tiga bilangan ganjil berurutan adalah ${3 * n}. Berapa bilangan yang **${which}**?`, a: which === 'terkecil' ? n - 2 : n + 2, ex: ['Misalkan bilangan itu $x$, $x + 2$, dan $x + 4$.', `$3x + 6 = ${3 * n}$, jadi $3x = ${3 * n - 6}$ dan $x = ${n - 2}$.`, `Ketiganya: ${n - 2}, ${n}, ${n + 2}. Yang ${which} ${which === 'terkecil' ? n - 2 : n + 2}.`] };
  }),
  mc('pertidaksamaan', 'hard', (r) => {
    const x = r.int(2, 9);
    const a = r.int(2, 5);
    const b = r.nonZero(-9, 9);
    return {
      q: `Penyelesaian dari $−${a}x ${b < 0 ? '−' : '+'} ${Math.abs(b)} ≤ ${fmt(-a * x + b)}$ adalah …`,
      a: `$x ≥ ${x}$`,
      x: [`$x ≤ ${x}$`, `$x ≥ −${x}$`, `$x ≤ −${x}$`],
      ex: [`Pindahkan konstanta: $−${a}x ≤ ${fmt(-a * x)}$.`, `Bagi dengan $−${a}$. Karena dibagi bilangan negatif, tandanya **berbalik**.`, `$x ≥ ${x}$.`],
    };
  }),
]);
