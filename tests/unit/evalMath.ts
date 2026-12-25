/** Kalkulator kecil untuk memeriksa kunci jawaban secara independen dari generator soal. */
type Env = Record<string, number>;

/** Menghitung nilai notasi matematika seperti "3(x − 2) : \frac{1}{2} + \sqrt{16}". */
export function evalMath(source: string, env: Env = {}): number {
  const s = source
    .replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1')
    .replace(/(\d),(?=\d)/g, '$1.')
    .replaceAll('−', '-')
    .replaceAll('\\%', '*0.01');
  let i = 0;
  const ws = () => {
    while (s[i] === ' ') i++;
  };
  const group = (): number => {
    if (s[i] === '{') {
      i++;
      const v = sum();
      if (s[i] !== '}') throw new Error(`} hilang: ${s}`);
      i++;
      return v;
    }
    // Pangkat tanpa kurung kurawal hanya satu karakter.
    const v = Number(s[i]);
    if (Number.isNaN(v) && !(s[i]! in env)) throw new Error(`grup aneh: ${s}`);
    return Number.isNaN(v) ? env[s[i++]!]! : (i++, v);
  };
  const atom = (): number => {
    ws();
    if (s[i] === '(') {
      i++;
      const v = sum();
      if (s[i] !== ')') throw new Error(`) hilang: ${s}`);
      i++;
      return v;
    }
    if (s.startsWith('\\frac', i)) {
      i += 5;
      const a = group();
      const b = group();
      return a / b;
    }
    if (s.startsWith('\\sqrt[3]', i)) {
      i += 8;
      return Math.cbrt(group());
    }
    if (s.startsWith('\\sqrt', i)) {
      i += 5;
      return Math.sqrt(group());
    }
    const num = /^\d+(\.\d+)?/.exec(s.slice(i));
    if (num) {
      i += num[0].length;
      return Number(num[0]);
    }
    if (s[i] === 'π') {
      i++;
      return Math.PI;
    }
    if (s[i] && s[i]! in env) return env[s[i++]!]!;
    throw new Error(`tidak bisa membaca "${s.slice(i)}" pada "${s}"`);
  };
  const power = (): number => {
    const base = atom();
    if (s[i] === '^') {
      i++;
      return base ** group();
    }
    return base;
  };
  const unary = (): number => {
    ws();
    if (s[i] === '-') {
      i++;
      return -unary();
    }
    return power();
  };
  const startsAtom = () => /[\d(\\πa-zA-Z]/.test(s[i] ?? '');
  const product = (): number => {
    let v = unary();
    for (;;) {
      // Perkalian tanpa tanda (3x, 2(x + 1)) hanya kalau menempel tanpa spasi.
      if (startsAtom()) {
        // Pecahan campuran: angka diikuti langsung oleh \frac berarti penjumlahan.
        if (s.startsWith('\\frac', i) && /\d$/.test(s.slice(0, i))) v += Math.sign(v || 1) * power();
        else v *= power();
        continue;
      }
      ws();
      if (s[i] === '×' || s[i] === '*') {
        i++;
        v *= unary();
      } else if (s[i] === ':') {
        i++;
        v /= unary();
      } else return v;
    }
  };
  const sum = (): number => {
    let v = product();
    for (;;) {
      ws();
      if (s[i] === '+') {
        i++;
        v += product();
      } else if (s[i] === '-') {
        i++;
        v -= product();
      } else return v;
    }
  };
  const out = sum();
  ws();
  if (i < s.length) throw new Error(`sisa "${s.slice(i)}" pada "${s}"`);
  return out;
}
