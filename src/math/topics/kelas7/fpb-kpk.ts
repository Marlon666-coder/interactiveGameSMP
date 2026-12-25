import { fill, match, mc, num, speed, story, tf, topic } from '../../dsl';
import { factorsText, gcd, lcm, primeFactors } from '../../format';

const factors = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((k) => n % k === 0);

export default topic('fpb-kpk', 7, 'FPB dan KPK', 'Faktor, kelipatan, faktorisasi prima, serta pemakaian FPB dan KPK.', [
  num('fpb', 'easy', (r) => {
    const g = r.int(3, 8);
    const [m, n] = r.pick([[2, 3], [3, 4], [2, 5], [3, 5], [4, 5]] as [number, number][]);
    const a = g * m;
    const b = g * n;
    return {
      q: `Berapa FPB dari ${a} dan ${b}?`,
      a: g,
      ex: [`Faktor ${a}: ${factors(a).join(', ')}.`, `Faktor ${b}: ${factors(b).join(', ')}.`, `Faktor persekutuan terbesarnya ${g}.`],
    };
  }),
  num('kpk', 'easy', (r) => {
    const [a, b] = r.pick([[4, 6], [6, 8], [6, 9], [8, 12], [9, 12], [10, 15], [4, 10], [6, 10], [12, 18], [8, 10]] as [number, number][]);
    const l = lcm(a, b);
    const list = (n: number) => Array.from({ length: Math.min(l / n + 1, 8) }, (_, i) => n * (i + 1)).join(', ');
    return { q: `Berapa KPK dari ${a} dan ${b}?`, a: l, ex: [`Kelipatan ${a}: ${list(a)}, …`, `Kelipatan ${b}: ${list(b)}, …`, `Kelipatan persekutuan terkecilnya ${l}.`] };
  }),
  tf('faktor', 'easy', (r) => {
    const k = r.int(3, 9);
    const yes = r.bool();
    const n = k * r.int(6, 14) + (yes ? 0 : r.int(1, k - 1));
    return { q: `${k} adalah faktor dari ${n}.`, a: yes, ex: [`${k} disebut faktor kalau ${n} habis dibagi ${k}.`, yes ? `$${n} : ${k} = ${n / k}$, habis dibagi.` : `$${n} : ${k} = ${Math.floor(n / k)}$ sisa ${n % k}, tidak habis dibagi.`] };
  }),
  speed('kilat-fpb', 'easy', (r) => {
    const g = r.int(2, 9);
    const [m, n] = r.pick([[1, 2], [2, 3], [1, 3], [3, 4]] as [number, number][]);
    return { q: `FPB dari ${g * m} dan ${g * n} adalah …`, a: `${g}`, x: [`${g * m * n}`, `${g + 1}`, `${Math.max(1, g - 1)}`, `${g * 2}`], ex: [`Keduanya habis dibagi ${g}: $${g * m} = ${g} × ${m}$ dan $${g * n} = ${g} × ${n}$.`] };
  }),
  mc('faktorisasi-prima', 'medium', (r) => {
    const n = r.pick([60, 72, 84, 90, 108, 120, 126, 140, 150, 180, 200]);
    const f = primeFactors(n);
    const bump = (i: number, by: number) => f.map(([p, e], j): [number, number] => [p, j === i ? Math.max(1, e + by) : e]);
    return {
      q: `Faktorisasi prima dari ${n} adalah …`,
      a: `$${factorsText(f)}$`,
      x: [`$${factorsText(bump(0, 1))}$`, `$${factorsText(bump(1, 1))}$`, `$${factorsText(bump(0, 1).map(([p, e], j): [number, number] => [p, j === 1 ? e + 1 : e]))}$`, `$${factorsText(bump(f.length - 1, 1))}$`],
      ex: ['Bagi terus dengan bilangan prima terkecil sampai hasilnya 1.', `${n} = ${f.flatMap(([p, e]) => Array(e).fill(p)).join(' × ')}.`, `Ditulis dengan pangkat: $${factorsText(f)}$.`],
    };
  }),
  num('fpb-tiga', 'medium', (r) => {
    const g = r.pick([4, 6, 8, 12]);
    const [a, b, c] = r.pick([[2, 3, 5], [3, 4, 5], [2, 5, 7], [4, 5, 6]] as [number, number, number][]);
    const ns = [g * a, g * b, g * c];
    return { q: `Berapa FPB dari ${ns[0]}, ${ns[1]}, dan ${ns[2]}?`, a: g, ex: [...ns.map((n) => `$${n} = ${factorsText(primeFactors(n))}$`), `Ambil faktor prima yang sama dengan pangkat terkecil: $${factorsText(primeFactors(g))} = ${g}$.`] };
  }),
  story('lampu', 'medium', (r) => {
    const [a, b] = r.pick([[6, 8], [8, 12], [9, 12], [10, 15], [12, 15], [12, 20]] as [number, number][]);
    const l = lcm(a, b);
    return {
      q: `Lampu merah berkedip setiap ${a} detik dan lampu biru setiap ${b} detik. Keduanya baru saja berkedip bersamaan. Berapa detik lagi keduanya berkedip bersamaan?`,
      a: l,
      unit: 'detik',
      ex: ['Kejadian yang berulang dan bertemu lagi memakai KPK.', `$${a} = ${factorsText(primeFactors(a))}$ dan $${b} = ${factorsText(primeFactors(b))}$.`, `KPK = ${l}, jadi ${l} detik lagi.`],
    };
  }),
  fill('hasil-kali', 'medium', (r) => {
    const g = r.int(3, 7);
    const [m, n] = r.pick([[2, 3], [3, 4], [2, 5], [4, 5]] as [number, number][]);
    const a = g * m;
    const b = g * n;
    return {
      q: `FPB dari ${a} dan ${b} adalah ${g}. KPK-nya adalah …`,
      a: lcm(a, b),
      ex: ['Hasil kali dua bilangan sama dengan FPB × KPK.', `KPK $= ${a} × ${b} : ${g} = ${a * b} : ${g} = ${lcm(a, b)}$.`],
    };
  }),
  match('jodoh-fpb', 'medium', (r) => ({
    q: 'Jodohkan pasangan bilangan dengan FPB-nya.',
    pairs: r.sample([[12, 18], [15, 25], [16, 24], [21, 28], [18, 27], [20, 30], [24, 36], [22, 33]] as [number, number][], 4).map(([a, b]): [string, string] => [`${a} dan ${b}`, `${gcd(a, b)}`]),
    ex: [],
  })),
  story('parsel', 'hard', (r) => {
    const g = r.pick([6, 8, 9, 12]);
    const [a, b, c] = r.pick([[3, 4, 5], [2, 3, 5], [4, 5, 7], [3, 5, 7]] as [number, number, number][]);
    const per = a + b + c;
    return {
      q: `Karang taruna punya ${g * a} buku, ${g * b} pensil, dan ${g * c} penggaris untuk dibuat paket dengan isi yang sama. Kalau dibuat **paket sebanyak mungkin**, berapa jumlah seluruh barang dalam satu paket?`,
      a: per,
      unit: 'barang',
      ex: [`Jumlah paket terbanyak = FPB(${g * a}, ${g * b}, ${g * c}) = ${g} paket.`, `Tiap paket berisi ${a} buku, ${b} pensil, dan ${c} penggaris.`, `Jumlah barang per paket: $${a} + ${b} + ${c} = ${per}$.`],
    };
  }),
  story('tanggal', 'hard', (r) => {
    const [a, b, c] = r.pick([[2, 3, 4], [3, 4, 6], [4, 6, 12], [2, 5, 10], [3, 6, 9], [4, 8, 16]] as [number, number, number][]);
    const l = lcm(lcm(a, b), c);
    const start = r.int(2, 30 - l);
    return {
      q: `Fajar berenang setiap ${a} hari, Galih setiap ${b} hari, dan Reza setiap ${c} hari. Mereka berenang bersama pada tanggal ${start} April. Pada tanggal berapa di bulan April mereka berenang bersama lagi?`,
      a: start + l,
      unit: 'April',
      ex: [`KPK dari ${a}, ${b}, dan ${c} adalah ${l}.`, `Mereka bertemu lagi ${l} hari kemudian: $${start} + ${l} = ${start + l}$ April.`],
    };
  }),
  num('cari-bilangan', 'hard', (r) => {
    const g = r.int(4, 9);
    const [m, n] = r.pick([[2, 3], [3, 4], [3, 5], [4, 5], [2, 7]] as [number, number][]);
    const l = g * m * n;
    return {
      q: `FPB dua bilangan adalah ${g} dan KPK-nya ${l}. Salah satu bilangan itu ${g * m}. Berapa bilangan yang lain?`,
      a: g * n,
      ex: ['Gunakan sifat: hasil kali dua bilangan = FPB × KPK.', `$${g} × ${l} = ${g * l}$.`, `Bilangan lain: $${g * l} : ${g * m} = ${g * n}$.`],
    };
  }),
]);
