/** Mencetak contoh soal untuk ditinjau manual: npx tsx scripts/preview-questions.ts [materi] [jumlah] */
import { buildQuestion } from '../src/math/engine';
import { TOPICS } from '../src/math/topics';

const [only, count = '1'] = process.argv.slice(2);
for (const topic of TOPICS) {
  if (only && only !== 'semua' && topic.id !== only && String(topic.grade) !== only) continue;
  console.log(`\n## ${topic.id} (kelas ${topic.grade})`);
  for (const t of topic.templates) {
    for (let i = 0; i < Number(count); i++) {
      const q = buildQuestion(topic, t, 1000 + i * 77);
      const key =
        q.kind === 'choice' ? `${q.choices!.map((c, j) => (j === q.answer ? `[${c}]` : c)).join(' | ')}`
        : q.kind === 'match' ? q.pairs!.left.map((l, j) => `${l} => ${q.pairs!.right[(q.answer as number[])[j]!]}`).join(' ; ')
        : JSON.stringify(q.answer) + (q.unit ? ` ${q.unit}` : '');
      console.log(`- [${t.difficulty[0]}/${t.type}] ${q.prompt}\n    = ${key}\n    > ${q.explanation.join(' / ')}`);
    }
  }
}
