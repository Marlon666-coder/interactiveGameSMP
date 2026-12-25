import { describe, expect, it } from 'vitest';
import { answerText, checkAnswer, parseNumber } from '@/math/check';
import { buildQuestion, candidates, generateQuestion } from '@/math/engine';
import { parseMarkup, toPlain } from '@/math/markup';
import { TOPICS } from '@/math/topics';
import type { GivenAnswer, Question, QuestionType } from '@/math/types';
import { evalMath } from './evalMath';

const SEEDS = Array.from({ length: 250 }, (_, i) => i * 7919 + 13);
const strings = (q: Question) => [q.prompt, ...q.explanation, ...(q.choices ?? []), ...(q.pairs?.left ?? []), ...(q.pairs?.right ?? []), q.hint ?? '', q.unit ?? '', JSON.stringify(q.figure ?? '')];

function correct(q: Question): GivenAnswer {
  switch (q.kind) {
    case 'number': return String((q.answer as { v: number }).v).replace('.', ',');
    case 'text': return (q.answer as string[])[0]!;
    default: return q.answer as GivenAnswer;
  }
}

/** Nilai pilihan jawaban kalau berupa angka/pecahan/akar, untuk mencari pilihan kembar. */
function valueOf(choice: string): number | null {
  const m = /^\$([^$]+)\$\s*(?:cm²?|cm³|m|kg)?$/.exec(choice) ?? /^(?:Rp)?(−?[\d.,]+)\s*(?:cm²?|cm³|m|%|°)?$/.exec(choice);
  if (!m) return null;
  try {
    return evalMath(m[1]!);
  } catch {
    return null;
  }
}

describe('bank soal', () => {
  it('mencakup 32 materi kelas 7, 8, dan 9', () => {
    expect(TOPICS.filter((t) => t.grade === 7)).toHaveLength(12);
    expect(TOPICS.filter((t) => t.grade === 8)).toHaveLength(10);
    expect(TOPICS.filter((t) => t.grade === 9)).toHaveLength(10);
    expect(new Set(TOPICS.map((t) => t.id)).size).toBe(32);
  });

  it.each(TOPICS.map((t) => [t.id, t] as const))('%s: setiap kesulitan punya soal dan id templat unik', (_, topic) => {
    expect(new Set(topic.templates.map((t) => t.id)).size).toBe(topic.templates.length);
    for (const d of ['easy', 'medium', 'hard'] as const) {
      expect(topic.templates.filter((t) => t.difficulty === d).length, `${topic.id} ${d}`).toBeGreaterThanOrEqual(3);
    }
    const types = new Set(topic.templates.map((t) => t.type));
    for (const type of ['mc', 'tf', 'numeric', 'match', 'speed'] satisfies QuestionType[]) expect(types.has(type), `${topic.id} ${type}`).toBe(true);
  });

  it.each(TOPICS.map((t) => [t.id, t] as const))('%s: semua soal sah untuk 250 seed', (_, topic) => {
    for (const template of topic.templates) {
      for (const seed of SEEDS) {
        const q = buildQuestion(topic, template, seed);
        const where = `${q.id}: ${q.prompt}`;
        for (const s of strings(q)) {
          expect(s, where).not.toMatch(/NaN|undefined|Infinity|null°|−−|\+ −|− −\d/);
          if (!s.startsWith('{') && !s.startsWith('"')) expect(() => parseMarkup(s), where).not.toThrow();
        }
        expect(toPlain(q.prompt).length, where).toBeGreaterThan(5);
        expect(q.explanation.length, where).toBeGreaterThan(0);
        expect(q.timeLimit, where).toBeGreaterThanOrEqual(15);
        if (q.kind === 'choice') {
          expect(q.choices, where).toHaveLength(4);
          expect(new Set(q.choices).size, `${where} ${q.choices}`).toBe(4);
          const values = q.choices!.map(valueOf);
          if (values.every((v) => v !== null)) {
            const right = values[q.answer as number]!;
            values.forEach((v, i) => {
              if (i !== q.answer) expect(Math.abs(v! - right), `pilihan senilai pada ${where}: ${q.choices}`).toBeGreaterThan(1e-9);
            });
          }
        }
        if (q.kind === 'number') expect(Number.isFinite((q.answer as { v: number }).v), where).toBe(true);
        if (q.kind === 'match') {
          expect(q.pairs!.left).toHaveLength(4);
          expect([...(q.answer as number[])].sort()).toEqual([0, 1, 2, 3]);
        }
        expect(checkAnswer(q.kind, q.answer, correct(q)), where).toBe(true);
        expect(checkAnswer(q.kind, q.answer, null)).toBe(false);
        expect(answerText(q, q.answer).length, where).toBeGreaterThan(0);
      }
    }
  });

  it('kunci "Hitung ..." cocok dengan kalkulator independen', () => {
    let checked = 0;
    for (const topic of TOPICS) for (const template of topic.templates) for (const seed of SEEDS.slice(0, 80)) {
      const q = buildQuestion(topic, template, seed);
      const m = /^(?:Hitung(?: hasil dari)?|Berapa nilai dari|Hasil dari) \$([^$]+)\$( adalah …)?[.?]?$/.exec(q.prompt);
      if (!m) continue;
      let expected: number;
      try {
        expected = evalMath(m[1]!);
      } catch {
        continue; // memuat variabel
      }
      const got = q.kind === 'number' ? (q.answer as { v: number }).v : q.kind === 'choice' ? valueOf(q.choices![q.answer as number]!) : null;
      if (got === null) continue;
      expect(got, `${q.id}: ${q.prompt}`).toBeCloseTo(expected, 6);
      checked++;
    }
    expect(checked).toBeGreaterThan(1000);
  });

  it('solusi persamaan memenuhi persamaannya', () => {
    let checked = 0;
    for (const topic of TOPICS) for (const template of topic.templates) for (const seed of SEEDS.slice(0, 80)) {
      const q = buildQuestion(topic, template, seed);
      const m = /Tentukan nilai \$x\$ dari \$([^$=]+) = ([^$]+)\$/.exec(q.prompt);
      if (!m || q.kind !== 'number') continue;
      const x = (q.answer as { v: number }).v;
      expect(evalMath(m[1]!, { x }), `${q.id}: ${q.prompt} x=${x}`).toBeCloseTo(evalMath(m[2]!, { x }), 6);
      checked++;
    }
    expect(checked).toBeGreaterThan(400);
  });

  it('akar persamaan kuadrat benar-benar membuat persamaan bernilai nol', () => {
    let checked = 0;
    const topic = TOPICS.find((t) => t.id === 'persamaan-kuadrat')!;
    for (const id of ['akar-terbesar', 'faktor-sederhana', 'koefisien-a']) for (const seed of SEEDS.slice(0, 120)) {
      const q = buildQuestion(topic, topic.templates.find((t) => t.id === id)!, seed);
      const eq = /\$([^$]+) = 0\$/.exec(q.prompt)![1]!;
      const xs = q.kind === 'number' ? [(q.answer as { v: number }).v] : [...q.choices![q.answer as number]!.matchAll(/\$(?:x = )?([^$]+)\$/g)].map((m) => evalMath(m[1]!));
      for (const x of xs) {
        expect(evalMath(eq, { x }), `${q.prompt} x=${x}`).toBeCloseTo(0, 6);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(400);
  });

  it('memilih bentuk soal baru dulu sebelum mengulang', () => {
    const used: string[] = [];
    const total = candidates({ topic: 'plsv', difficulty: 'easy' }).length;
    for (let i = 0; i < total; i++) used.push(generateQuestion({ topic: 'plsv', difficulty: 'easy' }, used).id);
    expect(new Set(used.map((id) => id.split('.')[1])).size).toBe(total);
  });
});

describe('pembacaan jawaban angka', () => {
  it.each([
    ['12', 12], ['-7', -7], ['−7', -7], ['2,5', 2.5], ['2.5', 2.5], ['1.500', 1500], ['1.250.000', 1250000], ['Rp15.000', 15000],
    ['rp 2.500', 2500], ['3/4', 0.75], ['-1/2', -0.5], ['1 1/2', 1.5], ['0.125', 0.125], ['0,125', 0.125], ['25 cm', 25], ['60°', 60], ['30%', 30], ['1.234,5', 1234.5], [' 8 ', 8],
  ])('%s', (text, value) => expect(parseNumber(text)).toBeCloseTo(value, 9));
  it.each(['', 'abc', '3/0', '1/2/3', '--4', '2,3,4', '-'])('menolak "%s"', (text) => expect(parseNumber(text)).toBeNull());
  it('menerima jawaban teks dengan spasi berbeda', () => {
    expect(checkAnswer('text', ['2:3'], ' 2 : 3 ')).toBe(true);
    expect(checkAnswer('text', ['2/3'], '4/6')).toBe(false);
  });
});
