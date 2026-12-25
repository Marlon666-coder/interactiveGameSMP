import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, lin, par, pt, quad } from '../../format';

export default topic('fungsi-kuadrat', 9, 'Fungsi Kuadrat', 'Grafik parabola, sumbu simetri, titik puncak, dan nilai optimum.', [
  num('nilai', 'easy', (r) => {
    const a = r.pick([-2, -1, 1, 2, 3]);
    const b = r.nonZero(-6, 6);
    const c = r.nonZero(-9, 9);
    const x = r.nonZero(-4, 4);
    return { q: `Diketahui $f(x) = ${quad(a, b, c)}$. Berapa nilai $f(${fmt(x)})$?`, a: a * x * x + b * x + c, ex: [`$f(${fmt(x)}) = ${fmt(a)} × ${par(x)}^2 ${b < 0 ? '−' : '+'} ${Math.abs(b)} × ${par(x)} ${c < 0 ? '−' : '+'} ${Math.abs(c)}$.`, `$= ${fmt(a * x * x)} + ${par(b * x)} + ${par(c)} = ${fmt(a * x * x + b * x + c)}$.`] };
  }),
  tf('arah-buka', 'easy', (r) => {
    const a = r.nonZero(-5, 5);
    const says = r.bool();
    return { q: `Grafik $y = ${quad(a, r.nonZero(-6, 6), r.nonZero(-9, 9))}$ terbuka ke **${says ? 'atas' : 'bawah'}**.`, a: a > 0 === says, ex: ['Kalau koefisien $x^2$ positif parabola terbuka ke atas, kalau negatif ke bawah.', `Koefisien $x^2$ adalah $${fmt(a)}$, jadi terbuka ke ${a > 0 ? 'atas' : 'bawah'}.`] };
  }),
  num('potong-y', 'easy', (r) => {
    const c = r.nonZero(-15, 15);
    return { q: `Grafik $y = ${quad(r.nonZero(-4, 4), r.nonZero(-9, 9), c)}$ memotong sumbu-Y di $(0, k)$. Berapa nilai $k$?`, a: c, ex: ['Memotong sumbu-Y berarti $x = 0$.', `Semua suku yang memuat $x$ menjadi 0, tersisa $k = ${fmt(c)}$.`] };
  }),
  speed('kilat-puncak', 'easy', (r) => {
    const p = r.nonZero(-6, 6);
    const q = r.nonZero(-9, 9);
    const inner = lin(1, -p);
    return { q: `Titik puncak $y = (${inner})^2 ${q < 0 ? '−' : '+'} ${Math.abs(q)}$ adalah …`, a: `$${pt(p, q)}$`, x: [`$${pt(-p, q)}$`, `$${pt(p, -q)}$`, `$${pt(q, p)}$`, `$${pt(-p, -q)}$`], ex: ['Bentuk $y = (x − p)^2 + q$ berpuncak di $(p, q)$.', `Jadi puncaknya $${pt(p, q)}$.`] };
  }),
  num('sumbu-simetri', 'medium', (r) => {
    const a = r.pick([-3, -2, -1, 1, 2, 3]);
    const p = r.nonZero(-6, 6);
    const b = -2 * a * p;
    const c = r.nonZero(-9, 9);
    return { q: `Sumbu simetri grafik $f(x) = ${quad(a, b, c)}$ adalah $x = k$. Berapa nilai $k$?`, a: p, ex: ['Sumbu simetri $x = \\frac{−b}{2a}$.', `$x = \\frac{${fmt(-b)}}{2 × ${par(a)}} = \\frac{${fmt(-b)}}{${fmt(2 * a)}} = ${fmt(p)}$.`] };
  }),
  num('nilai-minimum', 'medium', (r) => {
    const a = r.pick([-2, -1, 1, 2]);
    const p = r.nonZero(-5, 5);
    const q = r.nonZero(-9, 9);
    const b = -2 * a * p;
    const c = a * p * p + q;
    return { q: `Berapa nilai ${a > 0 ? '**minimum**' : '**maksimum**'} dari $f(x) = ${quad(a, b, c)}$?`, a: q, ex: [`Sumbu simetri: $x = \\frac{−b}{2a} = ${fmt(p)}$.`, `Nilai ${a > 0 ? 'minimum' : 'maksimum'} = $f(${fmt(p)}) = ${fmt(a * p * p)} + ${par(b * p)} + ${par(c)} = ${fmt(q)}$.`] };
  }),
  mc('titik-potong-x', 'medium', (r) => {
    const p = r.int(-4, 1);
    const q = p + r.int(2, 5);
    const s = (x: number, y: number) => `$${pt(x, 0)}$ dan $${pt(y, 0)}$`;
    return { q: 'Grafik fungsi kuadrat pada gambar memotong sumbu-X di titik …', fig: { k: 'plane', parabola: { a: 1, b: -(p + q), c: p * q }, range: 7 }, a: s(p, q), x: [s(-q, -p), s(p + 1, q + 1), s(p - 1, q), s(p, q + 1)], ex: ['Titik potong dengan sumbu-X terjadi saat $y = 0$.', `Terbaca di $x = ${fmt(p)}$ dan $x = ${fmt(q)}$.`, `Fungsinya $y = ${p === 0 ? 'x' : `(${lin(1, -p)})`}(${lin(1, -q)})$.`] };
  }),
  match('jodoh-sumbu', 'medium', (r) => {
    const ps = r.sample([-4, -3, -2, -1, 1, 2, 3, 4, 5], 4);
    return { q: 'Jodohkan fungsi kuadrat dengan sumbu simetrinya.', pairs: ps.map((p): [string, string] => [`$y = ${quad(1, -2 * p, r.nonZero(-9, 9))}$`, `$x = ${fmt(p)}$`]), ex: ['Gunakan $x = \\frac{−b}{2a}$.', ...ps.map((p) => `Untuk $b = ${fmt(-2 * p)}$: $x = ${fmt(p)}$.`)] };
  }),
  story('lemparan-bola', 'hard', (r) => {
    const t = r.int(1, 4);
    const h0 = r.int(0, 5);
    const v0 = 10 * t;
    const peak = 5 * t * t + h0;
    return { q: `Tinggi bola (dalam meter) setelah $t$ detik adalah $h(t) = −5t^2 + ${v0}t${h0 ? ` + ${h0}` : ''}$. Berapa meter tinggi **maksimum** bola?`, a: peak, unit: 'm', ex: [`Tinggi maksimum dicapai saat $t = \\frac{−b}{2a} = \\frac{−${v0}}{−10} = ${t}$ detik.`, `$h(${t}) = −5 × ${t * t} + ${v0} × ${t}${h0 ? ` + ${h0}` : ''} = ${peak}$ m.`] };
  }),
  story('pagar-kandang', 'hard', (r) => {
    const w = r.int(5, 15);
    const total = 4 * w;
    return { q: `Pagar sepanjang ${total} m dipakai untuk tiga sisi kandang persegi panjang, sisi keempat menempel tembok. Berapa luas **terbesar** kandang itu?`, a: 2 * w * w, unit: 'm²', ex: [`Misalkan lebar $x$. Panjangnya $${total} − 2x$.`, `Luas $L = x(${total} − 2x) = −2x^2 + ${total}x$.`, `Maksimum saat $x = \\frac{${total}}{4} = ${w}$, sehingga $L = ${w} × ${2 * w} = ${2 * w * w}$ m².`] };
  }),
  mc('susun-dari-puncak', 'hard', (r) => {
    const p = r.nonZero(-4, 4);
    const q = r.nonZero(-7, 7);
    const a = r.pick([-2, -1, 1, 2, 3]);
    const y0 = a * p * p + q;
    const f = (A: number, P: number, Q: number) => `$y = ${quad(A, -2 * A * P, A * P * P + Q)}$`;
    return { q: `Parabola dengan puncak $${pt(p, q)}$ dan melalui titik $(0, ${fmt(y0)})$ memiliki persamaan …`, a: f(a, p, q), x: [f(a, -p, q), f(-a, p, q), f(a, p, -q), f(a + (a === -1 ? 2 : 1), p, q)], ex: [`Gunakan $y = a(x − p)^2 + q$: $y = a(${lin(1, -p)})^2 ${q < 0 ? '−' : '+'} ${Math.abs(q)}$.`, `Masukkan $(0, ${fmt(y0)})$: $${p * p}a ${q < 0 ? '−' : '+'} ${Math.abs(q)} = ${fmt(y0)}$, jadi $a = ${fmt(a)}$.`, `Dijabarkan: ${f(a, p, q)}.`] };
  }),
  num('jumlah-titik-potong', 'hard', (r) => {
    const p = r.int(-6, 2);
    const q = p + 2 * r.int(1, 4);
    const m = (p + q) / 2;
    const h = (q - p) / 2;
    return { q: `Grafik $y = ${quad(1, -(p + q), p * q)}$ memotong sumbu-X di A dan B. Titik puncaknya P. Berapa luas segitiga ABP?`, a: h * h * h, unit: 'satuan luas', ex: [`Titik potong sumbu-X: $x = ${fmt(p)}$ dan $x = ${fmt(q)}$, jadi AB $= ${q - p}$.`, `Puncak di $x = ${fmt(m)}$ dengan $y = ${fmt(-h * h)}$, jadi tinggi segitiga ${h * h}.`, `Luas: $\\frac{1}{2} × ${q - p} × ${h * h} = ${h ** 3}$.`] };
  }),
]);
