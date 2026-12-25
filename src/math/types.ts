export type Grade = 7 | 8 | 9;
export type Difficulty = 'easy' | 'medium' | 'hard';

/** Jenis tantangan sesuai rancangan game. */
export type QuestionType = 'mc' | 'tf' | 'fill' | 'numeric' | 'story' | 'match' | 'speed';

/** Cara pemain menjawab. Satu jenis tantangan (mis. soal cerita) bisa dijawab dengan beberapa cara. */
export type AnswerKind = 'choice' | 'boolean' | 'number' | 'text' | 'match';

/** Kunci jawaban. Bentuknya mengikuti AnswerKind; bentuk yang sama disimpan di math_questions.correct_answer. */
export type AnswerKey =
  | number // choice: indeks pilihan yang benar
  | boolean // boolean
  | { v: number; tol?: number } // number
  | string[] // text: daftar jawaban yang diterima
  | number[]; // match: indeks pasangan kanan untuk tiap item kiri

/** Jawaban mentah dari pemain. null berarti waktu habis. */
export type GivenAnswer = number | boolean | string | number[] | null;

export type Figure =
  | { k: 'bars'; labels: string[]; values: number[]; unit?: string; title?: string }
  | { k: 'line'; labels: string[]; values: number[]; unit?: string; title?: string }
  | { k: 'pie'; parts: { label: string; value: number; text?: string }[]; title?: string }
  | { k: 'table'; head: string[]; rows: string[][] }
  | {
      k: 'plane';
      points?: { x: number; y: number; label?: string }[];
      lines?: { m: number; c: number; label?: string }[];
      polys?: [number, number][][];
      parabola?: { a: number; b: number; c: number };
      range?: number;
    }
  | { k: 'numberline'; from: number; to: number; marks: number[] }
  | { k: 'angles'; mode: 'straight' | 'right' | 'cross' | 'parallel'; labels: string[]; deg: number }
  | { k: 'clock'; hour: number; minute: number }
  | {
      /** Poligon umum. Label ditulis di tengah sisi (sides) atau di dekat titik sudut (corners). */
      k: 'poly';
      pts: [number, number][];
      sides?: (string | null)[];
      corners?: (string | null)[];
      names?: (string | null)[];
      right?: number[];
      /** Garis tambahan; ends = nama titik ujungnya. */
      extra?: { from: [number, number]; to: [number, number]; label?: string; dashed?: boolean; ends?: [string | null, string | null] }[];
    }
  | { k: 'circle'; radius?: string; diameter?: string; sector?: number; sectorLabel?: string; inscribed?: string; ring?: string }
  | { k: 'solid'; shape: 'box' | 'prism' | 'pyramid' | 'cylinder' | 'cone' | 'sphere'; labels: Record<string, string> }
  | { k: 'venn'; a: string; b: string; onlyA?: string; both?: string; onlyB?: string; none?: string }
  | { k: 'dots'; rows: number[][] }
  | { k: 'mapping'; left: string[]; right: string[]; links: [number, number][] }
  | { k: 'boxplot'; min: number; q1: number; q2: number; q3: number; max: number };

export interface PublicQuestion {
  id: string;
  grade: Grade;
  topic: string;
  difficulty: Difficulty;
  type: QuestionType;
  kind: AnswerKind;
  /** Teks soal. Bagian di antara $...$ dirender sebagai notasi matematika. */
  prompt: string;
  figure?: Figure | null;
  choices?: string[] | null;
  pairs?: { left: string[]; right: string[] } | null;
  unit?: string | null;
  hint?: string | null;
  /** Batas waktu dalam detik. */
  timeLimit: number;
}

export interface Question extends PublicQuestion {
  answer: AnswerKey;
  /** Pembahasan langkah demi langkah. */
  explanation: string[];
}

export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard'];
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: 'Mudah', medium: 'Sedang', hard: 'Sulit' };
export const TYPE_LABEL: Record<QuestionType, string> = {
  mc: 'Pilihan ganda',
  tf: 'Benar atau salah',
  fill: 'Isian',
  numeric: 'Jawaban angka',
  story: 'Soal cerita',
  match: 'Menjodohkan',
  speed: 'Soal kilat',
};
