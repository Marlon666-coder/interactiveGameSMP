import { createRng, randomSeed, type Rng } from '@/systems/rng';
import { TOPICS, topicById } from './topics';
import type { Template, Topic } from './dsl';
import type { Difficulty, Grade, Question, QuestionType } from './types';

export interface Filter {
  grade?: Grade;
  topic?: string;
  difficulty?: Difficulty;
  types?: readonly QuestionType[];
}

export function buildQuestion(topic: Topic, template: Template, seed: number): Question {
  const draft = template.make(createRng(seed));
  return {
    id: `${topic.id}.${template.id}.${seed.toString(36)}`,
    grade: topic.grade,
    topic: topic.id,
    difficulty: template.difficulty,
    ...draft,
  };
}

export function candidates(filter: Filter): { topic: Topic; template: Template }[] {
  const topics = filter.topic ? [topicById(filter.topic)] : TOPICS.filter((t) => !filter.grade || t.grade === filter.grade);
  return topics.flatMap((topic) =>
    topic.templates
      .filter((t) => (!filter.difficulty || t.difficulty === filter.difficulty) && (!filter.types || filter.types.includes(t.type)))
      .map((template) => ({ topic, template })),
  );
}

/** Kunci templat dari id soal, dipakai supaya satu sesi tidak mengulang bentuk soal yang sama. */
export const templateKey = (questionId: string) => questionId.split('.').slice(0, 2).join('.');

/** Membuat satu soal baru, mengutamakan bentuk soal yang belum muncul di sesi ini. */
export function generateQuestion(filter: Filter, used: readonly string[] = [], rng: Rng = createRng(randomSeed())): Question {
  const pool = candidates(filter);
  if (!pool.length) throw new Error('Tidak ada soal untuk pilihan ini.');
  const usedKeys = new Set(used.map(templateKey));
  const fresh = pool.filter((c) => !usedKeys.has(`${c.topic.id}.${c.template.id}`));
  const { topic, template } = rng.pick(fresh.length ? fresh : pool);
  return buildQuestion(topic, template, Math.floor(rng.next() * 0xffffffff));
}
