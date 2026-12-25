import type { Rng } from '@/systems/rng';
import { fmt } from './format';
import type { AnswerKey, AnswerKind, Difficulty, Figure, Grade, PublicQuestion, Question, QuestionType } from './types';

/** Bagian soal yang dihasilkan satu templat, sebelum diberi id, kelas, dan materi. */
export type Draft = Omit<Question, 'id' | 'grade' | 'topic' | 'difficulty'>;

export interface Template {
  id: string;
  difficulty: Difficulty;
  type: QuestionType;
  make(rng: Rng): Draft;
}

export interface Topic {
  id: string;
  grade: Grade;
  name: string;
  /** Satu kalimat tentang apa yang dipelajari. */
  about: string;
  templates: Template[];
}

interface Base {
  q: string;
  ex: string[];
  fig?: Figure;
}
interface ChoiceDraft extends Base {
  a: string;
  /** Pengecoh, dari yang paling masuk akal. Duplikat dan yang sama dengan jawaban dibuang otomatis. */
  x: string[];
}
interface NumberDraft extends Base {
  a: number;
  unit?: string;
  hint?: string;
  tol?: number;
}
interface BoolDraft extends Base {
  a: boolean;
}
interface TextDraft extends Base {
  a: string[];
  hint: string;
}
interface MatchDraft {
  q: string;
  pairs: [string, string][];
  ex: string[];
}
type AnyDraft = ChoiceDraft | NumberDraft | BoolDraft | TextDraft;

/** Batas waktu (detik) menurut cara menjawab dan kesulitan. */
const TIME: Record<AnswerKind, Record<Difficulty, number>> = {
  choice: { easy: 45, medium: 75, hard: 120 },
  boolean: { easy: 30, medium: 45, hard: 75 },
  number: { easy: 45, medium: 90, hard: 150 },
  text: { easy: 45, medium: 90, hard: 150 },
  match: { easy: 75, medium: 90, hard: 120 },
};
const STORY_EXTRA = 30;
const SPEED_TIME: Record<Difficulty, number> = { easy: 15, medium: 20, hard: 25 };

function timeFor(type: QuestionType, kind: AnswerKind, d: Difficulty) {
  if (type === 'speed') return SPEED_TIME[d];
  return TIME[kind][d] + (type === 'story' ? STORY_EXTRA : 0);
}

/** Menyusun empat pilihan: jawaban + tiga pengecoh yang berbeda. */
function buildChoices(rng: Rng, answer: string, distractors: string[]) {
  const wrong: string[] = [];
  for (const d of distractors) if (d !== answer && !wrong.includes(d)) wrong.push(d);
  const picked = wrong.slice(0, 3);
  if (picked.length < 3) {
    // Tambal dengan angka di sekitar jawaban kalau jawabannya bilangan bulat biasa.
    const m = /^(\$?)(−?)([\d.]+)(\$?.*)$/.exec(answer);
    if (!m) throw new Error(`Pengecoh kurang untuk jawaban "${answer}"`);
    const value = Number(m[3]!.replaceAll('.', '')) * (m[2] ? -1 : 1);
    for (let step = 1; picked.length < 3; step++) {
      for (const delta of rng.bool() ? [step, -step] : [-step, step]) {
        const text = `${m[1]}${fmt(value + delta)}${m[4]}`;
        if (picked.length < 3 && text !== answer && !picked.includes(text)) picked.push(text);
      }
    }
  }
  const choices = rng.shuffle([answer, ...picked]);
  return { choices, answer: choices.indexOf(answer) };
}

function finish(type: QuestionType, difficulty: Difficulty, d: AnyDraft, rng: Rng): Draft {
  const common = { type, prompt: d.q, figure: d.fig ?? null, explanation: d.ex };
  if ('x' in d) {
    const { choices, answer } = buildChoices(rng, d.a, d.x);
    return { ...common, kind: 'choice', choices, answer, timeLimit: timeFor(type, 'choice', difficulty) };
  }
  if (typeof d.a === 'boolean') {
    return { ...common, kind: 'boolean', answer: d.a, timeLimit: timeFor(type, 'boolean', difficulty) };
  }
  if (typeof d.a === 'number') {
    const n = d as NumberDraft;
    return {
      ...common,
      kind: 'number',
      answer: { v: Number(n.a.toFixed(6)), ...(n.tol ? { tol: n.tol } : {}) },
      unit: n.unit ?? null,
      hint: n.hint ?? null,
      timeLimit: timeFor(type, 'number', difficulty),
    };
  }
  const t = d as TextDraft;
  return { ...common, kind: 'text', answer: t.a, hint: t.hint, timeLimit: timeFor(type, 'text', difficulty) };
}

const make =
  <T extends AnyDraft>(type: QuestionType) =>
  (id: string, difficulty: Difficulty, gen: (r: Rng) => T): Template => ({
    id,
    difficulty,
    type,
    make: (rng) => finish(type, difficulty, gen(rng), rng),
  });

export const mc = make<ChoiceDraft>('mc');
export const tf = make<BoolDraft>('tf');
export const num = make<NumberDraft>('numeric');
export const fill = make<TextDraft | NumberDraft>('fill');
export const story = make<NumberDraft | ChoiceDraft>('story');
export const speed = make<ChoiceDraft | BoolDraft>('speed');

export const match = (id: string, difficulty: Difficulty, gen: (r: Rng) => MatchDraft): Template => ({
  id,
  difficulty,
  type: 'match',
  make(rng) {
    const d = gen(rng);
    const pairs = rng.shuffle(d.pairs).slice(0, 4);
    const right = rng.shuffle(pairs.map((p) => p[1]));
    if (new Set(right).size !== right.length) throw new Error(`Pasangan ganda pada ${id}`);
    return {
      type: 'match',
      kind: 'match',
      prompt: d.q,
      figure: null,
      explanation: d.ex.length ? d.ex : pairs.map(([l, r]) => `${l} → ${r}`),
      pairs: { left: pairs.map((p) => p[0]), right },
      answer: pairs.map((p) => right.indexOf(p[1])),
      timeLimit: TIME.match[difficulty],
    };
  },
});

export const topic = (id: string, grade: Grade, name: string, about: string, templates: Template[]): Topic => ({
  id,
  grade,
  name,
  about,
  templates,
});

/** Membuang kunci dan pembahasan sebelum soal ditunjukkan ke pemain. */
export function toPublic(q: Question): PublicQuestion {
  const { answer: _answer, explanation: _explanation, ...rest } = q;
  return rest;
}

export type { AnswerKey };
