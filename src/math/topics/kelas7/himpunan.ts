import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, setOf } from '../../format';

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31];
const isPrime = (n: number) => PRIMES.includes(n);
const asc = (xs: number[]) => [...xs].sort((a, b) => a - b);
const m = (xs: number[]) => (xs.length ? `$${setOf(asc(xs))}$` : '$∅$');

export default topic('himpunan', 7, 'Himpunan', 'Anggota himpunan, irisan, gabungan, himpunan bagian, dan diagram Venn.', [
  num('banyak-anggota', 'easy', (r) => {
    const from = r.int(2, 8);
    const to = from + r.int(9, 18);
    const [name, test] = r.pick([
      ['bilangan prima', isPrime],
      ['bilangan genap', (n: number) => n % 2 === 0],
      ['bilangan ganjil', (n: number) => n % 2 === 1],
      ['kelipatan 3', (n: number) => n % 3 === 0],
    ] as [string, (n: number) => boolean][]);
    const xs = Array.from({ length: to - from + 1 }, (_, i) => from + i).filter(test);
    return { q: `A adalah himpunan ${name} dari ${from} sampai ${to}. Berapa banyak anggota A, atau $n(A)$?`, a: xs.length, ex: [`A = ${m(xs)}.`, `Banyak anggotanya $n(A) = ${xs.length}$.`] };
  }),
  tf('anggota', 'easy', (r) => {
    const n = r.pick([1, 2, 9, 11, 15, 17, 21, 23, 27, 29]);
    return { q: `${n} $∈$ {bilangan prima}`, a: isPrime(n), ex: ['Bilangan prima tepat punya dua faktor: 1 dan dirinya sendiri.', isPrime(n) ? `${n} hanya habis dibagi 1 dan ${n}, jadi anggota.` : n === 1 ? '1 hanya punya satu faktor, jadi bukan prima.' : `${n} juga habis dibagi ${n % 3 === 0 ? 3 : 5}, jadi bukan anggota.`] };
  }),
  mc('mendaftar', 'easy', (r) => {
    const from = r.int(3, 9);
    const to = from + 9;
    const even = r.bool();
    const xs: number[] = [];
    for (let n = from + 1; n < to; n++) if (n % 2 === (even ? 0 : 1)) xs.push(n);
    const all: number[] = [];
    for (let n = from; n <= to; n++) if (n % 2 === (even ? 0 : 1)) all.push(n);
    const other: number[] = [];
    for (let n = from + 1; n < to; n++) if (n % 2 === (even ? 1 : 0)) other.push(n);
    return { q: `Himpunan bilangan ${even ? 'genap' : 'ganjil'} **antara** ${from} dan ${to} adalah …`, a: m(xs), x: [m(all), m(other), m(xs.slice(1)), m(xs.slice(0, -1))], ex: [`Kata "antara" berarti ${from} dan ${to} tidak ikut.`, `Anggotanya ${m(xs)}.`] };
  }),
  speed('kilat-irisan', 'easy', (r) => {
    const pool = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 6);
    const both = pool.slice(0, 2);
    const a = [...both, pool[2]!, pool[3]!];
    const b = [...both, pool[4]!, pool[5]!];
    return { q: `A = ${m(a)}, B = ${m(b)}. $A ∩ B = …$`, a: m(both), x: [m([...new Set([...a, ...b])]), m([pool[2]!, pool[3]!]), m([both[0]!]), m([pool[4]!, pool[5]!])], ex: ['Irisan berisi anggota yang ada di A **dan** di B.', `Yang ada di keduanya: ${m(both)}.`] };
  }),
  mc('gabungan', 'medium', (r) => {
    const pool = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 7);
    const both = pool.slice(0, 2);
    const a = [...both, pool[2]!, pool[3]!];
    const b = [...both, ...pool.slice(4, 7)];
    const u = [...new Set([...a, ...b])];
    return { q: `Diketahui A = ${m(a)} dan B = ${m(b)}. Maka $A ∪ B$ adalah …`, a: m(u), x: [m(both), m(u.filter((n) => !both.includes(n))), m(u.filter((n) => n !== both[0])), m(a)], ex: ['Gabungan berisi semua anggota A atau B, anggota yang sama ditulis sekali.', `$A ∪ B$ = ${m(u)}.`] };
  }),
  num('himpunan-bagian', 'medium', (r) => {
    const n = r.int(3, 6);
    const xs = r.sample(['a', 'b', 'c', 'd', 'e', 'i', 'o', 'u'], n);
    return { q: `Berapa banyak himpunan bagian dari P = {${xs.join(', ')}}?`, a: 2 ** n, ex: ['Banyak himpunan bagian dari himpunan dengan $n$ anggota adalah $2^n$.', `Di sini $n = ${n}$, jadi $2^${n} = ${2 ** n}$.`] };
  }),
  num('selisih', 'medium', (r) => {
    const from = r.int(1, 4);
    const a = Array.from({ length: r.int(8, 12) }, (_, i) => from + i);
    const b = PRIMES.filter((p) => p <= 23);
    const d = a.filter((x) => !b.includes(x));
    return { q: `A = {bilangan asli dari ${from} sampai ${a.at(-1)}} dan B = {bilangan prima kurang dari 25}. Berapa banyak anggota $A − B$?`, a: d.length, ex: ['$A − B$ berisi anggota A yang **bukan** anggota B.', `$A − B$ = ${m(d)}, banyaknya ${d.length}.`] };
  }),
  match('lambang', 'medium', () => ({
    q: 'Jodohkan lambang himpunan dengan artinya.',
    pairs: [
      ['$A ∩ B$', 'anggota A dan juga B'],
      ['$A ∪ B$', 'anggota A atau B'],
      ['$A ⊂ B$', 'semua anggota A ada di B'],
      ['$x ∈ A$', 'x anggota A'],
      ['$x ∉ A$', 'x bukan anggota A'],
      ['$∅$', 'himpunan kosong'],
    ],
    ex: [],
  })),
  story('dua-hobi', 'hard', (r) => {
    const both = r.int(4, 9);
    const a = both + r.int(6, 14);
    const b = both + r.int(5, 12);
    const none = r.int(2, 7);
    const total = a + b - both + none;
    return {
      q: `Dari ${total} siswa, ${a} suka basket, ${b} suka futsal, dan ${none} tidak suka keduanya. Berapa siswa yang suka basket **dan** futsal?`,
      fig: { k: 'venn', a: 'Basket', b: 'Futsal', both: '?', none: `${none}` },
      a: both,
      unit: 'siswa',
      ex: [`Siswa yang suka minimal satu: $${total} − ${none} = ${total - none}$.`, `Kalau dijumlah langsung: $${a} + ${b} = ${a + b}$. Yang suka keduanya terhitung dua kali.`, `Suka keduanya: $${a + b} − ${total - none} = ${both}$ siswa.`],
    };
  }),
  story('venn-lengkap', 'hard', (r) => {
    const onlyA = r.int(6, 15);
    const both = r.int(3, 9);
    const onlyB = r.int(5, 14);
    const none = r.int(2, 8);
    const [text, v, why] = r.pick([
      ['hanya suka satu di antara keduanya', onlyA + onlyB, `$${onlyA} + ${onlyB} = ${onlyA + onlyB}$`],
      ['suka soto', onlyA + both, `$${onlyA} + ${both} = ${onlyA + both}$`],
      ['tidak suka rendang', onlyA + none, `$${onlyA} + ${none} = ${onlyA + none}$`],
    ] as [string, number, string][]);
    return { q: `Diagram berikut menunjukkan makanan kesukaan siswa. Berapa siswa yang **${text}**?`, fig: { k: 'venn', a: 'Soto', b: 'Rendang', onlyA: `${onlyA}`, both: `${both}`, onlyB: `${onlyB}`, none: `${none}` }, a: v, unit: 'siswa', ex: [`Hanya soto ${onlyA}, keduanya ${both}, hanya rendang ${onlyB}, tidak keduanya ${none}.`, `Yang ${text}: ${why} siswa.`] };
  }),
  num('komplemen', 'hard', (r) => {
    const top = r.pick([20, 24, 30]);
    const [p, q] = r.pick([[2, 3], [2, 5], [3, 4], [3, 5]] as [number, number][]);
    const u = Array.from({ length: top }, (_, i) => i + 1);
    const v = u.filter((n) => n % p !== 0 && n % q !== 0).length;
    const nP = Math.floor(top / p);
    const nQ = Math.floor(top / q);
    const nPQ = Math.floor(top / (p * q));
    return { q: `Semesta S = {1, 2, …, ${top}}, A = {kelipatan ${p}}, dan B = {kelipatan ${q}}. Berapa anggota S yang **bukan** anggota $A ∪ B$?`, a: v, ex: [`$n(A) = ${nP}$, $n(B) = ${nQ}$, dan $n(A ∩ B) = ${nPQ}$ (kelipatan ${p * q}).`, `$n(A ∪ B) = ${nP} + ${nQ} − ${nPQ} = ${nP + nQ - nPQ}$.`, `Di luar gabungan: $${top} − ${nP + nQ - nPQ} = ${fmt(v)}$.`] };
  }),
]);
