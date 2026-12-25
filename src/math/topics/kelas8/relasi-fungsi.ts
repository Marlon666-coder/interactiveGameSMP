import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, lin, par, rp, setOf } from '../../format';

const op = (b: number) => `${b < 0 ? '−' : '+'} ${Math.abs(b)}`;

export default topic('relasi-fungsi', 8, 'Relasi dan Fungsi', 'Domain, kodomain, range, nilai fungsi, dan banyaknya pemetaan.', [
  num('nilai-fungsi', 'easy', (r) => {
    const a = r.pick([-4, -3, -2, 2, 3, 4, 5, 6]);
    const b = r.nonZero(-9, 9);
    const k = r.nonZero(-5, 7);
    return { q: `Diketahui $f(x) = ${lin(a, b)}$. Berapa nilai $f(${fmt(k)})$?`, a: a * k + b, ex: [`Ganti $x$ dengan $${fmt(k)}$: $f(${fmt(k)}) = ${fmt(a)} × ${par(k)} ${op(b)}$.`, `$= ${fmt(a * k)} ${op(b)} = ${fmt(a * k + b)}$.`] };
  }),
  tf('apakah-fungsi', 'easy', (r) => {
    const left = ['Ani', 'Budi', 'Cici', 'Dodi'];
    const right = ['A', 'B', 'C'];
    const kind = r.pick(['ya', 'ganda', 'kosong']);
    const links: [number, number][] = left.map((_, i) => [i, r.int(0, 2)]);
    if (kind === 'ganda') links.push([1, (links[1]![1] + 1) % 3]);
    if (kind === 'kosong') links.splice(2, 1);
    return { q: 'Relasi pada diagram panah dari himpunan kiri ke kanan adalah sebuah **fungsi**.', fig: { k: 'mapping', left, right, links }, a: kind === 'ya', ex: ['Disebut fungsi kalau setiap anggota daerah asal punya **tepat satu** pasangan.', kind === 'ya' ? 'Setiap anggota kiri punya tepat satu panah, jadi fungsi.' : kind === 'ganda' ? 'Budi punya dua panah, jadi bukan fungsi.' : 'Cici tidak punya panah, jadi bukan fungsi.'] };
  }),
  mc('istilah', 'easy', (r) => {
    const [desc, name] = r.pick([
      ['daerah asal (himpunan yang dipetakan)', 'domain'],
      ['daerah kawan (himpunan tujuan pemetaan)', 'kodomain'],
      ['daerah hasil (nilai yang benar-benar didapat)', 'range'],
    ] as [string, string][]);
    return { q: `Istilah untuk ${desc} adalah …`, a: name, x: ['domain', 'kodomain', 'range', 'relasi'].filter((n) => n !== name), ex: ['Domain = daerah asal, kodomain = daerah kawan, range = daerah hasil.', `Jadi jawabannya ${name}.`] };
  }),
  speed('kilat', 'easy', (r) => {
    const a = r.int(2, 6);
    const b = r.int(1, 9);
    const k = r.int(2, 9);
    const v = a * k + b;
    return { q: `$f(x) = ${lin(a, b)}$, maka $f(${k}) = …$`, a: `$${v}$`, x: [`$${a * (k + b)}$`, `$${v + a}$`, `$${v - a}$`, `$${v + 1}$`], ex: [`$${a} × ${k} + ${b} = ${v}$.`] };
  }),
  mc('range', 'medium', (r) => {
    const a = r.pick([-3, -2, 2, 3, 4]);
    const b = r.nonZero(-6, 6);
    const from = r.int(-2, 1);
    const dom = [0, 1, 2, 3].map((i) => from + i);
    const f = (x: number) => a * x + b;
    const asc = (xs: number[]) => [...xs].sort((p, q) => p - q);
    const s = (xs: number[]) => `$${setOf(asc(xs))}$`;
    return { q: `Fungsi $f(x) = ${lin(a, b)}$ memiliki domain $${setOf(dom)}$. Range-nya adalah …`, a: s(dom.map(f)), x: [s(dom.map((x) => a * x - b)), s(dom.map((x) => f(x) + 1)), s(dom), s(dom.map((x) => a * x))], ex: ['Hitung nilai fungsi untuk setiap anggota domain.', dom.map((x) => `$f(${fmt(x)}) = ${fmt(f(x))}$`).join(', ') + '.', `Range: ${s(dom.map(f))}.`] };
  }),
  num('cari-x', 'medium', (r) => {
    const a = r.pick([-5, -3, 2, 3, 4, 5, 7]);
    const b = r.nonZero(-12, 12);
    const x = r.nonZero(-6, 8);
    return { q: `Diketahui $f(x) = ${lin(a, b)}$ dan $f(p) = ${fmt(a * x + b)}$. Berapa nilai $p$?`, a: x, ex: [`$${lin(a, b, 'p')} = ${fmt(a * x + b)}$.`, `$${lin(a, 0, 'p')} = ${fmt(a * x)}$, jadi $p = ${fmt(x)}$.`] };
  }),
  num('banyak-pemetaan', 'medium', (r) => {
    const a = r.int(2, 4);
    const b = r.int(2, 5);
    return { q: `Jika $n(A) = ${a}$ dan $n(B) = ${b}$, berapa banyak pemetaan (fungsi) yang mungkin dari A ke B?`, a: b ** a, ex: ['Setiap anggota A bebas memilih salah satu anggota B.', `Banyak pemetaan: $n(B)^{n(A)} = ${b}^{${a}} = ${b ** a}$.`] };
  }),
  match('jodoh-nilai', 'medium', (r) => {
    const a = r.int(2, 4);
    const b = r.nonZero(-5, 5);
    return { q: `Diketahui $f(x) = ${lin(a, b)}$. Jodohkan nilai fungsinya.`, pairs: r.sample([-3, -2, -1, 0, 1, 2, 3, 4], 4).map((x): [string, string] => [`$f(${fmt(x)})$`, `$${fmt(a * x + b)}$`]), ex: [] };
  }),
  num('cari-rumus', 'hard', (r) => {
    const a = r.pick([-4, -3, -2, 2, 3, 4, 5]);
    const b = r.nonZero(-9, 9);
    const p = r.int(1, 3);
    const q = p + r.int(1, 3);
    const k = q + r.int(2, 5);
    const f = (x: number) => a * x + b;
    return { q: `Fungsi $f(x) = ax + b$ memenuhi $f(${p}) = ${fmt(f(p))}$ dan $f(${q}) = ${fmt(f(q))}$. Berapa nilai $f(${k})$?`, a: f(k), ex: [`$a = \\frac{${fmt(f(q))} − ${par(f(p))}}{${q} − ${p}} = ${fmt(a)}$.`, `Dari $f(${p}) = ${fmt(f(p))}$: $b = ${fmt(f(p))} − ${par(a * p)} = ${fmt(b)}$.`, `$f(x) = ${lin(a, b)}$, sehingga $f(${k}) = ${fmt(f(k))}$.`] };
  }),
  num('korespondensi', 'hard', (r) => {
    const n = r.int(3, 6);
    const v = Array.from({ length: n }, (_, i) => i + 1).reduce((x, y) => x * y, 1);
    return { q: `Ada ${n} siswa dan ${n} kursi bernomor. Setiap siswa duduk di tepat satu kursi dan setiap kursi ditempati satu siswa. Berapa banyak cara (korespondensi satu-satu) yang mungkin?`, a: v, unit: 'cara', ex: [`Siswa pertama punya ${n} pilihan, berikutnya ${n - 1}, dan seterusnya.`, `$${n}! = ${Array.from({ length: n }, (_, i) => n - i).join(' × ')} = ${v}$ cara.`] };
  }),
  story('tarif-taksi', 'hard', (r) => {
    const base = r.int(6, 10) * 1000;
    const per = r.int(3, 6) * 1000;
    const d1 = r.int(3, 5);
    const d2 = r.int(6, 9);
    const d3 = r.int(11, 18);
    const f = (d: number) => base + per * d;
    return { q: `Tarif taksi berupa fungsi $f(x) = ax + b$ dengan $x$ jarak dalam km. Jarak ${d1} km bertarif ${rp(f(d1))} dan ${d2} km bertarif ${rp(f(d2))}. Berapa tarif untuk ${d3} km?`, a: f(d3), unit: 'rupiah', ex: [`Tarif per km: $\\frac{${fmt(f(d2))} − ${fmt(f(d1))}}{${d2} − ${d1}} = ${fmt(per)}$.`, `Tarif awal: $${fmt(f(d1))} − ${d1} × ${fmt(per)} = ${fmt(base)}$.`, `Untuk ${d3} km: $${d3} × ${fmt(per)} + ${fmt(base)} = ${fmt(f(d3))}$ rupiah.`] };
  }),
]);
