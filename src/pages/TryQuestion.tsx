import { ArrowsClockwise } from '@phosphor-icons/react';
import { useState } from 'react';
import { sfx } from '@/audio/engine';
import { Explanation, QuestionCard } from '@/components/ChallengeRunner';
import { Button, DifficultyTag, Segmented } from '@/components/kit';
import { checkAnswer } from '@/math/check';
import { generateQuestion } from '@/math/engine';
import { topicById } from '@/math/topics';
import type { GivenAnswer, Grade, Question } from '@/math/types';

const make = (grade: Grade, used: string[]) => generateQuestion({ grade, difficulty: used.length % 3 === 2 ? 'medium' : 'easy', types: ['mc', 'numeric', 'tf', 'story'] }, used);

/** Soal contoh di halaman depan, dari pembuat soal yang sama dengan di permainan. */
export default function TryQuestion() {
  const [grade, setGrade] = useState<Grade>(7);
  const [used, setUsed] = useState<string[]>([]);
  const [q, setQ] = useState<Question>(() => make(7, []));
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const next = (g: Grade) => {
    const ids = [...used, q.id].slice(-12);
    setUsed(ids);
    setQ(make(g, ids));
    setVerdict(null);
  };
  const submit = (a: GivenAnswer) => {
    const ok = checkAnswer(q.kind, q.answer, a);
    sfx(ok ? 'benar' : 'salah');
    setVerdict(ok);
  };
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Segmented<Grade> label="Kelas" value={grade} onChange={(g) => (setGrade(g), next(g))} options={[7, 8, 9].map((g) => ({ value: g as Grade, label: `Kelas ${g}` }))} />
        <p className="flex items-center gap-2 text-sm font-medium">
          <DifficultyTag value={q.difficulty} /> {topicById(q.topic).name}
        </p>
      </div>
      <QuestionCard key={q.id} q={q} autoFocus={used.length > 0} verdict={verdict === null ? null : { correct: verdict, answer: q.answer }} submitting={false} onSubmit={submit}>
        <Button icon={ArrowsClockwise} onClick={() => next(grade)}>Soal lain</Button>
      </QuestionCard>
      {verdict !== null && (
        <div className="mt-6 animate-muncul space-y-5">
          <Explanation q={q} answer={q.answer} steps={q.explanation} correct={verdict} />
          <Button tone="biru" icon={ArrowsClockwise} onClick={() => next(grade)}>Soal lain</Button>
        </div>
      )}
    </div>
  );
}
