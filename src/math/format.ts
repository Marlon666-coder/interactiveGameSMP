/** Pembantu penulisan soal: angka gaya Indonesia dan notasi matematika. */

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}
export const lcm = (a: number, b: number) => Math.abs(a * b) / gcd(a, b);
export const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
export const round = (x: number, digits = 6) => Number(x.toFixed(digits));

/** 1234.5 -> "1.234,5"; negatif memakai tanda minus sungguhan. */
export function fmt(x: number, digits = 4): string {
  const fixed = round(Math.abs(x), digits).toString();
  const [int = '0', dec] = fixed.split('.');
  const body = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (dec ? `,${dec}` : '');
  return x < 0 && body !== '0' ? `−${body}` : body;
}
/** Angka negatif diberi kurung: -3 -> "(−3)". */
export const par = (x: number) => (x < 0 ? `(${fmt(x)})` : fmt(x));
export const rp = (x: number) => `Rp${fmt(x)}`;

/** Pecahan apa adanya. */
export function fr(n: number | string, d: number | string): string {
  if (typeof n === 'number' && n < 0) return `−\\frac{${fmt(-n)}}{${typeof d === 'number' ? fmt(d) : d}}`;
  return `\\frac{${typeof n === 'number' ? fmt(n) : n}}{${typeof d === 'number' ? fmt(d) : d}}`;
}
export function simplify(n: number, d: number): [number, number] {
  const g = gcd(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return [(s * n) / g, (s * d) / g];
}
/** Pecahan disederhanakan; jadi bilangan bulat kalau penyebutnya 1. */
export function frs(n: number, d: number): string {
  const [a, b] = simplify(n, d);
  return b === 1 ? fmt(a) : fr(a, b);
}
/** Pecahan sebagai teks jawaban: "2/3". */
export function frText(n: number, d: number): string {
  const [a, b] = simplify(n, d);
  return b === 1 ? String(a) : `${a}/${b}`;
}
/** Pecahan campuran: (7, 3) -> 2 1/3. */
export function mixed(n: number, d: number): string {
  const [a, b] = simplify(n, d);
  const w = Math.floor(Math.abs(a) / b);
  const rest = Math.abs(a) % b;
  if (!rest || !w) return frs(a, b);
  return `${a < 0 ? '−' : ''}${w}${fr(rest, b)}`;
}

/** Suku aljabar: (1,'x') -> x, (-1,'x') -> −x, (3,'x') -> 3x. */
export function term(coef: number, variable: string): string {
  if (!variable) return fmt(coef);
  if (coef === 1) return variable;
  if (coef === -1) return `−${variable}`;
  return `${fmt(coef)}${variable}`;
}
/** Menjumlahkan suku dengan tanda yang rapi: expr([2,'x'],[-3,'']) -> "2x − 3". Suku nol dilewati. */
export function expr(...terms: [number, string][]): string {
  let out = '';
  for (const [coef, variable] of terms) {
    if (coef === 0) continue;
    if (!out) out = term(coef, variable);
    else out += coef < 0 ? ` − ${term(-coef, variable)}` : ` + ${term(coef, variable)}`;
  }
  return out || '0';
}
/** ax² + bx + c */
export const quad = (a: number, b: number, c: number, v = 'x') => expr([a, `${v}^2`], [b, v], [c, '']);
export const lin = (a: number, b: number, v = 'x') => expr([a, v], [b, '']);

export const rt = (inner: string | number) => `\\sqrt{${typeof inner === 'number' ? fmt(inner) : inner}}`;
/** Mengubah √n menjadi a√b dengan b bebas kuadrat. */
export function radical(n: number): [number, number] {
  let a = 1;
  let b = n;
  for (let i = Math.floor(Math.sqrt(n)); i > 1; i--) {
    if (b % (i * i) === 0) {
      a *= i;
      b /= i * i;
    }
  }
  return [a, b];
}
export function rad(a: number, b: number): string {
  if (b === 1) return fmt(a);
  if (a === 1) return rt(b);
  if (a === -1) return `−${rt(b)}`;
  return `${fmt(a)}${rt(b)}`;
}
export const pw = (base: string | number, e: string | number) =>
  `${typeof base === 'number' ? par(base) : base}^{${typeof e === 'number' ? fmt(e) : e}}`;
/** Vektor kolom untuk translasi. */
export const col = (a: number, b: number) => `\\vec{${fmt(a)}}{${fmt(b)}}`;
export const pt = (x: number, y: number) => `(${fmt(x)}, ${fmt(y)})`;
export const setOf = (xs: readonly (number | string)[]) => `{${xs.map((x) => (typeof x === 'number' ? fmt(x) : x)).join(', ')}}`;

/** Faktorisasi prima: 360 -> [[2,3],[3,2],[5,1]] */
export function primeFactors(n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let p = 2; p * p <= n; p++) {
    let e = 0;
    while (n % p === 0) {
      n /= p;
      e++;
    }
    if (e) out.push([p, e]);
  }
  if (n > 1) out.push([n, 1]);
  return out;
}
export const factorsText = (f: [number, number][]) => f.map(([p, e]) => (e === 1 ? `${p}` : `${p}^{${e}}`)).join(' × ');

export const NAMES = ['Rani', 'Dimas', 'Sinta', 'Bayu', 'Nadia', 'Fajar', 'Putri', 'Galih', 'Alya', 'Reza', 'Tika', 'Arman'] as const;

/** Mencegah titik koordinat seperti "(0, 12)" terpotong di akhir baris. */
export const keepPoints = (text: string) => text.replace(/\((−?\d+|[+−xy]), (−?\d+|[+−xy])\)/g, '($1,\u00A0$2)');
