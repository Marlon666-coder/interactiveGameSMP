/**
 * Notasi matematika ringan yang dipakai di soal. Bagian di antara $...$ adalah notasi matematika:
 *   \frac{a}{b}  \sqrt{a}  \sqrt[3]{a}  x^2  x^{10}  U_n  \vec{a}{b}  \t{teks tegak}  \%
 * Di luar $...$, **teks** berarti tebal.
 */
export type MathNode =
  | { t: 'text'; v: string }
  | { t: 'var'; v: string }
  | { t: 'frac'; n: MathNode[]; d: MathNode[] }
  | { t: 'sqrt'; index?: string; c: MathNode[] }
  | { t: 'sup'; c: MathNode[] }
  | { t: 'sub'; c: MathNode[] }
  | { t: 'vec'; a: MathNode[]; b: MathNode[] };

export type Segment = { t: 'plain'; v: string; bold?: boolean } | { t: 'math'; nodes: MathNode[] };

/** Membaca grup {...} mulai dari posisi i. Mengembalikan isi dan posisi setelahnya. */
function readGroup(s: string, i: number): [string, number] {
  if (s[i] !== '{') return [s[i] ?? '', i + 1];
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '{') depth++;
    else if (s[j] === '}' && --depth === 0) return [s.slice(i + 1, j), j + 1];
  }
  throw new Error(`Kurung kurawal tidak ditutup: ${s}`);
}

export function parseMath(s: string): MathNode[] {
  const out: MathNode[] = [];
  const push = (t: 'text' | 'var', v: string) => {
    const last = out.at(-1);
    if (last && last.t === t) (last as { v: string }).v += v;
    else out.push({ t, v });
  };
  let i = 0;
  while (i < s.length) {
    const ch = s[i]!;
    if (ch === '\\') {
      const cmd = /^\\([a-z]+|%)/.exec(s.slice(i))?.[1];
      if (!cmd) throw new Error(`Perintah tidak dikenal: ${s}`);
      i += cmd.length + 1;
      if (cmd === '%') {
        push('text', '%');
      } else if (cmd === 'frac' || cmd === 'vec') {
        const [a, j] = readGroup(s, i);
        const [b, k] = readGroup(s, j);
        out.push(cmd === 'frac' ? { t: 'frac', n: parseMath(a), d: parseMath(b) } : { t: 'vec', a: parseMath(a), b: parseMath(b) });
        i = k;
      } else if (cmd === 'sqrt') {
        let index: string | undefined;
        if (s[i] === '[') {
          const end = s.indexOf(']', i);
          index = s.slice(i + 1, end);
          i = end + 1;
        }
        const [c, j] = readGroup(s, i);
        out.push({ t: 'sqrt', index, c: parseMath(c) });
        i = j;
      } else if (cmd === 't') {
        const [c, j] = readGroup(s, i);
        push('text', c);
        i = j;
      } else {
        throw new Error(`Perintah tidak dikenal: \\${cmd}`);
      }
    } else if (ch === '^' || ch === '_') {
      const [c, j] = readGroup(s, i + 1);
      out.push({ t: ch === '^' ? 'sup' : 'sub', c: parseMath(c) });
      i = j;
    } else {
      push(/[a-zA-Z]/.test(ch) ? 'var' : 'text', ch);
      i++;
    }
  }
  return out;
}

export function parseMarkup(source: string): Segment[] {
  const parts = source.split('$');
  if (parts.length % 2 === 0) throw new Error(`Tanda $ tidak berpasangan: ${source}`);
  return parts.flatMap((part, i): Segment[] => {
    if (!part) return [];
    if (i % 2) return [{ t: 'math', nodes: parseMath(part) }];
    return part
      .split('**')
      .map((v, j): Segment => ({ t: 'plain', v, bold: j % 2 === 1 }))
      .filter((seg) => seg.t === 'plain' && seg.v);
  });
}

function nodeToPlain(n: MathNode): string {
  const list = (xs: MathNode[]) => xs.map(nodeToPlain).join('');
  switch (n.t) {
    case 'text':
    case 'var':
      return n.v;
    case 'frac':
      return `(${list(n.n)})/(${list(n.d)})`.replace(/\(([^()+−\s]+)\)/g, '$1');
    case 'sqrt':
      return n.index ? `akar pangkat ${n.index} dari ${list(n.c)}` : `akar ${list(n.c)}`;
    case 'sup':
      return ` pangkat ${list(n.c)}`;
    case 'sub':
      return ` ${list(n.c)}`;
    case 'vec':
      return `(${list(n.a)}; ${list(n.b)})`;
  }
}
/** Versi teks biasa, dipakai untuk pembaca layar. */
export const toPlain = (source: string) =>
  parseMarkup(source)
    .map((s) => (s.t === 'plain' ? s.v : s.nodes.map(nodeToPlain).join('')))
    .join('');
