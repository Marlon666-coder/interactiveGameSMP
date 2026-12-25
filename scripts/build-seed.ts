/**
 * Membuat berkas seed database dari sumber yang sama dengan aplikasi (katalog item, pencapaian, titik harta, bank soal).
 *
 *   npm run seed                                 bank soal bawaan (3 variasi per bentuk soal)
 *   npm run seed -- --variants 6 --salt rahasia  bank soal lebih besar dan berbeda dari yang ada di repo publik
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { ITEMS } from '../src/avatar/catalog';
import { TREASURE_SPOTS } from '../src/game/world/treasures';
import { buildQuestion } from '../src/math/engine';
import { TOPICS } from '../src/math/topics';
import { ACHIEVEMENTS } from '../src/systems/achievements';
import { hashString } from '../src/systems/rng';

const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? (process.argv[i + 1] ?? fallback) : fallback;
};
const variants = Math.max(1, Math.min(20, Number(arg('variants', '3'))));
const salt = arg('salt', '');

/** Menulis baris sebagai JSON supaya tidak perlu meloloskan tanda kutip satu per satu. */
function upsert(table: string, columns: Record<string, string>, rows: Record<string, unknown>[], key: string) {
  const names = Object.keys(columns);
  const json = `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]`;
  if (json.includes('$mv$')) throw new Error('Penanda kutip bentrok dengan isi data');
  return [
    `insert into public.${table} (${names.join(', ')})`,
    `select ${names.join(', ')} from jsonb_to_recordset($mv$${json}$mv$::jsonb) as r (${names.map((n) => `${n} ${columns[n]}`).join(', ')})`,
    `on conflict (${key}) do update set ${names.filter((n) => n !== key).map((n) => `${n} = excluded.${n}`).join(', ')};`,
    '',
  ].join('\n');
}

const header = (title: string) => `-- MATHVERSE: ${title}\n-- Dibuat otomatis oleh \`npm run seed\`. Jangan diedit langsung.\n\n`;

const base =
  header('materi, item, pencapaian, dan titik harta') +
  upsert('topics', { id: 'text', grade: 'smallint', name: 'text', about: 'text', position: 'smallint' }, TOPICS.map((t, i) => ({ id: t.id, grade: t.grade, name: t.name, about: t.about, position: i })), 'id') +
  '\n' +
  upsert(
    'items',
    { id: 'text', name: 'text', category: 'text', slot: 'text', rarity: 'text', price: 'integer', level_required: 'smallint', about: 'text', asset: 'jsonb', position: 'smallint' },
    ITEMS.map((i, position) => ({ id: i.id, name: i.name, category: i.category, slot: i.slot, rarity: i.rarity, price: i.price, level_required: i.level, about: i.about, asset: { model: i.id, color: i.color ?? null }, position })),
    'id',
  ) +
  '\n' +
  upsert('achievements', { id: 'text', name: 'text', description: 'text', reward: 'integer', position: 'smallint' }, ACHIEVEMENTS.map((a, position) => ({ id: a.id, name: a.name, description: a.about, reward: a.coins, position })), 'id') +
  '\n' +
  upsert('treasure_spots', { id: 'smallint', x: 'smallint', y: 'smallint', clue_x: 'text', clue_y: 'text' }, TREASURE_SPOTS.map((s) => ({ id: s.id, x: s.x, y: s.y, clue_x: s.clueX, clue_y: s.clueY })), 'id');

mkdirSync('supabase/seed', { recursive: true });
writeFileSync('supabase/seed.sql', base);

const shortId = (key: string) => `q${hashString(`${salt}|${key}`).toString(36)}${hashString(`${key}|${salt}|2`).toString(36)}`;
const ids = new Set<string>();
let total = 0;
for (const grade of [7, 8, 9] as const) {
  const rows: Record<string, unknown>[] = [];
  for (const topic of TOPICS.filter((t) => t.grade === grade)) {
    for (const template of topic.templates) {
      const seen = new Set<string>();
      for (let n = 0, tries = 0; n < variants && tries < 60; tries++) {
        const seed = hashString(`${salt}:${topic.id}:${template.id}:${tries}`);
        const q = buildQuestion(topic, template, seed);
        // Bentuk soal yang isinya sedikit variasi (mis. sifat bangun datar) tidak dipaksa berulang.
        const content = JSON.stringify([q.prompt, q.figure, [...(q.choices ?? [])].sort(), [...(q.pairs?.left ?? [])].sort()]);
        if (seen.has(content)) continue;
        seen.add(content);
        n++;
        const id = shortId(q.id);
        if (ids.has(id)) throw new Error('Id soal bentrok, ganti salt');
        ids.add(id);
        rows.push({
          id, grade, topic: topic.id, difficulty: q.difficulty, type: q.type, kind: q.kind, template: template.id, question: q.prompt,
          options: q.choices ?? q.pairs ?? null, figure: q.figure ?? null, unit: q.unit ?? null, hint: q.hint ?? null, time_limit: q.timeLimit, correct_answer: q.answer, explanation: q.explanation,
        });
      }
    }
  }
  total += rows.length;
  const columns = { id: 'text', grade: 'smallint', topic: 'text', difficulty: 'text', type: 'text', kind: 'text', template: 'text', question: 'text', options: 'jsonb', figure: 'jsonb', unit: 'text', hint: 'text', time_limit: 'smallint', correct_answer: 'jsonb', explanation: 'jsonb' };
  writeFileSync(`supabase/seed/bank_soal_kelas_${grade}.sql`, header(`bank soal kelas ${grade} (${rows.length} soal)`) + upsert('math_questions', columns, rows, 'id'));
  console.log(`kelas ${grade}: ${rows.length} soal`);
}
console.log(`total: ${total} soal, ${ITEMS.length} item, ${ACHIEVEMENTS.length} pencapaian`);
