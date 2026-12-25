/** Lembar contoh semua gambar soal dan notasi: /tests/visual/figures.html?kind=poly&seed=1 */
import { createRoot } from 'react-dom/client';
import '@/index.css';
import { Figure } from '@/components/Figure';
import { MathText } from '@/components/MathText';
import { buildQuestion } from '@/math/engine';
import { TOPICS } from '@/math/topics';

const p = new URLSearchParams(location.search);
const kind = p.get('kind');
const seed = Number(p.get('seed') ?? 1) * 7919;
const topic = p.get('topic');
const list = TOPICS.flatMap((t) => t.templates.map((tpl) => buildQuestion(t, tpl, seed))).filter((q) => (topic ? q.topic === topic : q.figure && (!kind || kind.split(',').includes(q.figure.k))));
createRoot(document.getElementById('root')!).render(
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 330px)', gap: 12, padding: 12, background: '#fff' }}>
    {list.map((q) => (
      <div key={q.id} style={{ border: '1px solid #ccc', padding: 10, fontSize: 14 }}>
        <div className="mb-2 text-xs text-tinta-soft">{q.id.split('.').slice(0, 2).join('.')}</div>
        <MathText className="mb-2 block">{q.prompt}</MathText>
        {q.figure && <Figure fig={q.figure} />}
        {q.choices && <div className="mt-2 grid grid-cols-2 gap-1">{q.choices.map((c) => <div key={c} className="rounded border px-2 py-1"><MathText>{c}</MathText></div>)}</div>}
        {topic && q.explanation.map((e, i) => <MathText key={i} className="mt-1 block text-daun-600">{e}</MathText>)}
      </div>
    ))}
  </div>,
);
document.title = 'siap';
