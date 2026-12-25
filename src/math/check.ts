import { fmt } from './format';
import type { AnswerKey, AnswerKind, GivenAnswer, PublicQuestion } from './types';

/**
 * Membaca angka yang diketik siswa: "1.500", "2,5", "2.5", "-3/4", "1 1/2", "Rp5.000", "25 cm".
 * Mengembalikan null kalau tidak bisa dibaca.
 *
 * Aturan yang sama ada di database (private.parse_number). Ubah keduanya bersamaan.
 */
export function parseNumber(input: string): number | null {
  let s = input.trim().toLowerCase().replaceAll('−', '-').replaceAll('–', '-');
  s = s.replace(/^rp\.?\s*/, '').replace(/[a-z°%²³\s]+$/, '');
  const mixed = /^(-?)(\d+)\s+(\d+)\/(\d+)$/.exec(s);
  if (mixed) {
    const d = Number(mixed[4]);
    if (!d) return null;
    return (mixed[1] ? -1 : 1) * (Number(mixed[2]) + Number(mixed[3]) / d);
  }
  s = s.replace(/\s+/g, '');
  const parts = s.split('/');
  if (parts.length === 2) {
    const a = plainNumber(parts[0]!);
    const b = plainNumber(parts[1]!);
    return a === null || !b ? null : a / b;
  }
  return parts.length === 1 ? plainNumber(s) : null;
}

function plainNumber(s: string): number | null {
  if (s.includes(',')) s = s.replaceAll('.', '').replace(',', '.');
  else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replaceAll('.', '');
  return /^-?(\d+(\.\d*)?|\.\d+)$/.test(s) ? Number(s) : null;
}

export const normalizeText = (s: string) =>
  s.trim().toLowerCase().replaceAll('−', '-').replaceAll('–', '-').replace(/\s+/g, '').replace(/\.$/, '');

export function checkAnswer(kind: AnswerKind, key: AnswerKey, given: GivenAnswer): boolean {
  if (given === null || given === undefined) return false;
  switch (kind) {
    case 'choice':
    case 'boolean':
      return given === key;
    case 'number': {
      const { v, tol } = key as { v: number; tol?: number };
      const n = typeof given === 'number' ? given : typeof given === 'string' ? parseNumber(given) : null;
      return n !== null && Math.abs(n - v) <= (tol ?? 1e-6 * Math.max(1, Math.abs(v)));
    }
    case 'text':
      return typeof given === 'string' && (key as string[]).some((k) => normalizeText(k) === normalizeText(given));
    case 'match': {
      const k = key as number[];
      return Array.isArray(given) && given.length === k.length && given.every((x, i) => x === k[i]);
    }
  }
}

/** Jawaban benar dalam bentuk yang enak dibaca (memakai markup soal). */
export function answerText(q: PublicQuestion, key: AnswerKey): string {
  switch (q.kind) {
    case 'choice':
      return q.choices?.[key as number] ?? '';
    case 'boolean':
      return key ? 'Benar' : 'Salah';
    case 'number': {
      const text = `$${fmt((key as { v: number }).v)}$`;
      if (!q.unit) return text;
      return q.unit === '°' || q.unit === '%' ? `${text}${q.unit}` : `${text} ${q.unit}`;
    }
    case 'text':
      return (key as string[])[0] ?? '';
    case 'match':
      return (key as number[]).map((r, i) => `${q.pairs!.left[i]} → ${q.pairs!.right[r]}`).join('; ');
  }
}
