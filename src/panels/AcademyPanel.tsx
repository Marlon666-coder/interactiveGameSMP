import { ArrowLeft, Lightning, Sparkle } from '@phosphor-icons/react';
import { useState, type CSSProperties } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { sfx } from '@/audio/engine';
import { ChallengeView } from '@/components/ChallengeView';
import { Button, cx, Problem, Segmented } from '@/components/kit';
import { PanelTitle } from '@/components/Notebook';
import { TOPICS, topicById, topicsOf } from '@/math/topics';
import type { Difficulty, Grade } from '@/math/types';
import { errorMessage } from '@/services/errors';
import { backend, usePlayer } from '@/stores/session';
import { toast } from '@/stores/ui';
import { BASE_COINS, BASE_XP, difficultyForSkill, SESSION_SIZE, START_SKILL } from '@/systems/rewards';
import type { ChallengeSession, StartChallenge } from '@/types/game';

/** Penguasaan materi: 10 kotak yang terisi sesuai kemampuan. */
export function Mastery({ skill, answered }: { skill: number; answered: number }) {
  const n = answered ? Math.max(1, Math.round(skill / 10)) : 0;
  return (
    <span className="flex gap-[3px]" role="img" aria-label={answered ? `Penguasaan ${Math.round(skill)} dari 100` : 'Belum pernah dikerjakan'}>
      {Array.from({ length: 10 }, (_, i) => (
        <i key={i} className={cx('block h-2.5 w-2.5 rounded-[2px]', i < n ? (skill >= 70 ? 'bg-daun-500' : skill >= 40 ? 'bg-kapur-500' : 'bg-koreksi-400') : 'bg-biru-100')} />
      ))}
    </span>
  );
}

function Index({ grade, setGrade, onSpeed, busy }: { grade: Grade; setGrade(g: Grade): void; onSpeed(): void; busy: boolean }) {
  const player = usePlayer();
  return (
    <>
      <PanelTitle
        about="Pilih materi, kerjakan 5 soal, dan kumpulkan XP serta koin. Setiap soal punya pembahasan."
        right={<Segmented label="Kelas" value={grade} onChange={setGrade} options={[7, 8, 9].map((g) => ({ value: g as Grade, label: `Kelas ${g}` }))} />}
      >
        Math Academy
      </PanelTitle>
      <button type="button" disabled={busy} onClick={onSpeed} style={{ '--tepi': '#B87900' } as CSSProperties} className="balok pilih-mati mb-7 flex w-full items-center gap-4 rounded-papan bg-kapur-400 p-4 text-left hover:bg-kapur-300 disabled:opacity-60">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-blok bg-tinta text-kapur-300">
          <Lightning size={32} weight="fill" aria-hidden />
        </span>
        <span>
          <span className="block text-lg font-bold">Soal kilat kelas {grade}</span>
          <span className="block text-[15px]">10 soal campuran dengan waktu 15–25 detik per soal. Cocok untuk pemanasan.</span>
        </span>
      </button>
      <h2 className="mb-2 font-judul text-lg font-semibold">Daftar materi</h2>
      <ol className="grid gap-x-8 md:grid-cols-2">
        {topicsOf(grade).map((t, i) => {
          const st = player.topics[t.id];
          return (
            <li key={t.id} className="border-b-2 border-kertas-garis">
              <Link to={`/dunia/akademi/${t.id}`} onClick={() => sfx('klik')} className="group flex items-start gap-3.5 rounded-blok px-2 py-3.5 hover:bg-white">
                <span className="angka mt-0.5 w-7 shrink-0 text-right font-judul text-lg font-semibold text-biru-300 group-hover:text-biru-500">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-semibold leading-snug">{t.name}</span>
                  <span className="mt-0.5 block text-sm leading-snug text-tinta-soft">{t.about}</span>
                  <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-tinta-soft">
                    <Mastery skill={st?.skill ?? 0} answered={st?.answered ?? 0} />
                    {st ? `${st.correct} dari ${st.answered} benar` : 'Belum dicoba'}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </>
  );
}

const LEVELS: { value: Difficulty | 'auto'; name: string; about: string }[] = [
  { value: 'auto', name: 'Otomatis', about: 'Mulai dari kemampuanmu sekarang. Naik kalau lancar, turun dan mendapat latihan tambahan kalau sering salah.' },
  { value: 'easy', name: 'Mudah', about: 'Konsep dasar dan hitungan langsung.' },
  { value: 'medium', name: 'Sedang', about: 'Beberapa langkah, termasuk soal cerita.' },
  { value: 'hard', name: 'Sulit', about: 'Gabungan konsep dan penalaran.' },
];
function TopicPage({ id, onStart, busy }: { id: string; onStart(o: StartChallenge): void; busy: boolean }) {
  const topic = topicById(id);
  const player = usePlayer();
  const st = player.topics[id];
  const [difficulty, setDifficulty] = useState<Difficulty | 'auto'>('auto');
  const first = difficultyForSkill(st?.skill ?? START_SKILL);
  return (
    <>
      <Link to={`/dunia/akademi?kelas=${topic.grade}`} onClick={() => sfx('klik')} className="mb-4 inline-flex items-center gap-1.5 rounded-blok py-1 font-semibold text-biru-600 hover:underline">
        <ArrowLeft size={18} weight="bold" aria-hidden /> Materi kelas {topic.grade}
      </Link>
      <PanelTitle about={topic.about}>{topic.name}</PanelTitle>
      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-tinta-soft">
        <Mastery skill={st?.skill ?? 0} answered={st?.answered ?? 0} />
        {st ? `${st.answered} soal dikerjakan, akurasi ${Math.round((st.correct / st.answered) * 100)}%` : 'Kamu belum pernah mengerjakan materi ini.'}
      </div>
      <fieldset>
        <legend className="mb-3 font-judul text-lg font-semibold">Tingkat kesulitan</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {LEVELS.map((l) => {
            const on = l.value === difficulty;
            const coins = l.value === 'auto' ? `Mulai dari ${LEVELS.find((x) => x.value === first)!.name.toLowerCase()}` : `Sampai ${BASE_COINS[l.value]} koin dan ${BASE_XP[l.value] * SESSION_SIZE.practice} XP`;
            return (
              <label key={l.value} style={{ '--tepi': on ? '#192D7C' : '#C3D3EF' } as CSSProperties} className={cx('balok pilih-mati cursor-pointer rounded-papan p-4 focus-within:ring-4 focus-within:ring-langit-300', on ? 'bg-biru-500 text-white' : 'bg-white hover:bg-biru-50')}>
                <input type="radio" name="kesulitan" value={l.value} checked={on} onChange={() => (sfx('klik'), setDifficulty(l.value))} className="sr-only" />
                <span className="flex items-center gap-2 text-lg font-semibold">
                  {l.value === 'auto' && <Sparkle size={20} weight="fill" aria-hidden />}
                  {l.name}
                </span>
                <span className={cx('mt-1 block text-[15px] leading-snug', on ? 'text-biru-100' : 'text-tinta-soft')}>{l.about}</span>
                <span className="mt-2 block text-sm font-semibold">{coins}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <Button tone="kapur" size="lg" className="mt-7" busy={busy} onClick={() => onStart({ mode: 'practice', grade: topic.grade, topic: id, difficulty })}>
        Mulai tantangan
      </Button>
    </>
  );
}

export default function AcademyPanel() {
  const { topic } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const player = usePlayer();
  const [run, setRun] = useState<{ session: ChallengeSession; options: StartChallenge } | null>(null);
  const [busy, setBusy] = useState(false);
  const asked = Number(params.get('kelas'));
  const grade = ([7, 8, 9].includes(asked) ? asked : player.grade) as Grade;

  const start = async (options: StartChallenge) => {
    setBusy(true);
    try {
      const session = await backend().startChallenge(options);
      sfx('mulai');
      setRun({ session, options });
    } catch (e) {
      toast(errorMessage(e), 'bad');
    } finally {
      setBusy(false);
    }
  };
  if (topic && !TOPICS.some((t) => t.id === topic)) return <Problem title="Materi tidak ditemukan" action={<Button tone="biru" onClick={() => navigate('/dunia/akademi')}>Lihat daftar materi</Button>} />;
  // Berpindah materi lewat alamat membatalkan sesi yang tampil.
  if (run && (run.options.topic ?? undefined) === topic) {
    const { options } = run;
    return (
      <ChallengeView
        key={run.session.id}
        session={run.session}
        title={options.topic ? topicById(options.topic).name : `Soal kilat kelas ${options.grade}`}
        actions={() => (
          <>
            <Button tone="kapur" size="lg" busy={busy} onClick={() => void start(options)}>Main lagi</Button>
            <Button size="lg" onClick={() => { setRun(null); navigate(`/dunia/akademi?kelas=${options.grade}`); }}>Pilih materi lain</Button>
            <Button size="lg" onClick={() => navigate('/dunia')}>Kembali ke pulau</Button>
          </>
        )}
      />
    );
  }
  if (topic) return <TopicPage key={topic} id={topic} busy={busy} onStart={(o) => void start(o)} />;
  return <Index grade={grade} setGrade={(g) => setParams({ kelas: String(g) }, { replace: true })} busy={busy} onSpeed={() => void start({ mode: 'speed', grade, difficulty: 'auto' })} />;
}
