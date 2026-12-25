import { ArrowCounterClockwise, Check, X } from '@phosphor-icons/react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { sfx } from '@/audio/engine';
import type { GivenAnswer, PublicQuestion } from '@/math/types';
import { errorCode, errorMessage } from '@/services/errors';
import { useChallenge } from '@/stores/challenge';
import { applyPlayer, backend, usePlayer } from '@/stores/session';
import { askConfirm, holdCelebrations, toast } from '@/stores/ui';
import { levelProgress } from '@/systems/levels';
import type { AnswerResult, ChallengeResult, ChallengeSession } from '@/types/game';
import { Explanation, NextButton, QuestionCard, RulerTimer } from './ChallengeRunner';
import { Confetti } from './Overlays';
import { Bar, Button, Coins, cx, DifficultyTag, Problem, Spinner } from './kit';

/** Kotak-kotak kemajuan sesi, seperti kotak buku yang diwarnai satu per satu. */
function Progress({ total, log }: { total: number; log: boolean[] }) {
  return (
    <ol className="flex flex-wrap gap-1.5" aria-label={`Soal ${Math.min(log.length + 1, total)} dari ${total}`}>
      {Array.from({ length: total }, (_, i) => {
        const v = log[i];
        return (
          <li key={i} className={cx('grid h-8 w-8 place-items-center rounded-[5px] border-2', v === undefined ? (i === log.length ? 'border-tinta bg-white' : 'border-kertas-tepi bg-white/60') : v ? 'border-daun-600 bg-daun-500 text-white' : 'border-koreksi-500 bg-koreksi-400 text-white')}>
            {v === undefined ? <span className="angka text-sm font-semibold">{i + 1}</span> : v ? <Check size={17} weight="bold" aria-label="benar" /> : <X size={17} weight="bold" aria-label="salah" />}
          </li>
        );
      })}
    </ol>
  );
}

function useCountUp(target: number, ms = 900) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const start = performance.now();
    let id = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      setV(Math.round(target * (1 - (1 - k) ** 3)));
      if (k < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [target, ms]);
  return v;
}

function Summary({ result, log, actions }: { result: ChallengeResult; log: boolean[]; actions: ReactNode }) {
  const xp = useCountUp(result.reward.xp);
  const coins = useCountUp(result.reward.coins);
  const p = usePlayer();
  const lv = levelProgress(p.xp);
  const ratio = result.total ? result.correct / result.total : 0;
  const treasure = result.mode === 'treasure';
  const title = treasure ? (result.correct ? 'Peti terbuka!' : 'Petinya masih terkunci') : result.perfect ? 'Sempurna!' : ratio >= 0.8 ? 'Kerja bagus!' : ratio >= 0.5 ? 'Sudah lebih dari separuh' : 'Belum berhasil kali ini';
  const about = treasure
    ? result.correct ? 'Hadiahnya sudah masuk ke akunmu.' : 'Gali lagi di titik yang sama untuk mencoba soal lain.'
    : result.reward.granted ? (result.perfect ? 'Semua jawabanmu benar, jadi ada bonus 5 koin.' : 'Baca lagi pembahasan soal yang salah, lalu coba sekali lagi.') : 'Hadiah diberikan untuk jawaban yang benar. Coba tingkat kesulitan yang lebih mudah dulu.';
  return (
    <div className="relative">
      {(result.perfect || (treasure && result.correct > 0)) && <Confetti count={50} />}
      <h1 className="font-judul text-3xl font-bold tracking-[-0.02em] sm:text-4xl">{title}</h1>
      <p className="mt-2 max-w-[52ch] text-tinta-soft">{about}</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-[1.1fr_1fr]">
        <div className="rounded-papan border-2 border-kertas-tepi bg-white p-5">
          <p className="font-judul text-4xl font-bold">
            {result.correct}
            <span className="text-2xl text-tinta-soft"> dari {result.total} benar</span>
          </p>
          <div className="mt-3">
            <Progress total={result.total} log={log} />
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-3 rounded-papan bg-tinta p-5 text-white">
          <div>
            <dt className="text-sm text-biru-200">XP</dt>
            <dd className="angka font-judul text-3xl font-bold">+{xp}</dd>
          </div>
          <div>
            <dt className="text-sm text-biru-200">Koin</dt>
            <dd className="font-judul text-3xl font-bold"><Coins value={coins} sign size={26} className="font-bold" /></dd>
          </div>
          <div className="col-span-2">
            <p className="mb-1.5 flex justify-between text-sm">
              <span>Level {p.level}</span>
              <span className="angka text-biru-200">{lv.isMax ? 'Level maksimum' : `${lv.needed - lv.current} XP lagi ke level ${p.level + 1}`}</span>
            </p>
            <Bar ratio={lv.ratio} tone="bg-kapur-400" track="bg-biru-800" label="Kemajuan level" />
          </div>
        </dl>
      </div>
      <div className="mt-8 flex flex-wrap gap-3">{actions}</div>
    </div>
  );
}

type Stage =
  | { t: 'loading' }
  | { t: 'ask'; q: PublicQuestion; endsAt: number; sending: boolean }
  | { t: 'told'; q: PublicQuestion; res: AnswerResult }
  | { t: 'done'; result: ChallengeResult }
  | { t: 'error'; message: string; retry: () => void };

/** Menjalankan satu sesi tantangan dari soal pertama sampai hadiah. */
export function ChallengeView({ session: initial, title, onResult, actions }: { session: ChallengeSession; title: string; onResult?(r: ChallengeResult): void; actions(r: ChallengeResult): ReactNode }) {
  const [session, setSession] = useState(initial);
  const [stage, setStage] = useState<Stage>({ t: 'loading' });
  const [log, setLog] = useState<boolean[]>([]);
  const [xp, setXp] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const told = useRef<HTMLDivElement>(null);
  // Disimpan di ref supaya render ulang pemanggil tidak memulai ulang sesi.
  const notify = useRef(onResult);
  notify.current = onResult;

  const finish = useCallback(async () => {
    setStage({ t: 'loading' });
    holdCelebrations(true);
    try {
      const result = await backend().completeChallenge(initial.id);
      useChallenge.setState({ guard: null });
      setStage({ t: 'done', result });
      sfx(result.reward.granted ? 'koin' : 'tutup', Math.ceil(result.reward.coins / 8));
      applyPlayer(result.player);
      notify.current?.(result);
      // Perayaan level ditunda sebentar supaya hasil sesi sempat terbaca.
      setTimeout(() => holdCelebrations(false), 1500);
    } catch (e) {
      holdCelebrations(false);
      setStage({ t: 'error', message: errorMessage(e), retry: () => void finish() });
    }
  }, [initial.id]);

  const next = useCallback(async () => {
    setStage({ t: 'loading' });
    try {
      const r = await backend().nextQuestion(initial.id);
      setSession(r.session);
      if (!r.question) return void finish();
      setStage({ t: 'ask', q: r.question, endsAt: Date.now() + r.remaining * 1000, sending: false });
      top.current?.scrollIntoView({ block: 'nearest' });
    } catch (e) {
      setStage({ t: 'error', message: errorMessage(e), retry: () => void next() });
    }
  }, [initial.id, finish]);

  useEffect(() => {
    void next();
    useChallenge.setState({
      guard: () => askConfirm({ title: 'Keluar dari tantangan?', body: 'Hadiah sesi ini baru cair setelah semua soal selesai. Kalau keluar sekarang, sesi ini hangus.', confirmText: 'Keluar', cancelText: 'Lanjut mengerjakan', tone: 'danger' }),
    });
    return () => {
      useChallenge.setState({ guard: null });
      holdCelebrations(false);
    };
  }, [next]);

  const submit = async (answer: GivenAnswer) => {
    if (stage.t !== 'ask' || stage.sending) return;
    const { q } = stage;
    setStage({ ...stage, sending: true });
    try {
      const res = await backend().submitAnswer(initial.id, q.id, answer);
      sfx(res.correct ? 'benar' : 'salah');
      setSession(res.session);
      setLog((l) => [...l, res.correct]);
      setXp((x) => x + res.xp);
      setStage({ t: 'told', q, res });
    } catch (e) {
      // Jawaban sudah tercatat tapi balasannya hilang: lanjut ke soal berikutnya.
      if (errorCode(e) === 'QUESTION_NOT_ACTIVE') return void next();
      toast(errorMessage(e), 'bad');
      setStage((s) => (s.t === 'ask' ? { ...s, sending: false } : s));
    }
  };
  useEffect(() => {
    if (stage.t === 'told') told.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [stage]);

  if (stage.t === 'done') return <Summary result={stage.result} log={log} actions={actions(stage.result)} />;
  const last = session.position >= session.total;
  return (
    <div ref={top}>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pr-14">
        <div>
          <h1 className="text-lg font-semibold">{title}</h1>
          <div className="mt-1 flex items-center gap-2.5 text-sm">
            <DifficultyTag value={stage.t === 'ask' || stage.t === 'told' ? stage.q.difficulty : session.difficulty} />
            {session.adaptive && <span className="text-tinta-soft">Menyesuaikan kemampuanmu</span>}
          </div>
        </div>
        <div className="flex items-center gap-5">
          {session.mode !== 'treasure' && <Progress total={session.total} log={log} />}
          <p className="angka font-judul text-lg font-bold" aria-label={`Skor sementara ${xp} XP`}>{xp} XP</p>
        </div>
      </header>
      {stage.t === 'loading' && <Spinner label="Menyiapkan soal…" className="py-24" />}
      {stage.t === 'error' && <Problem title="Soal gagal dimuat" action={<Button tone="biru" icon={ArrowCounterClockwise} onClick={stage.retry}>Coba lagi</Button>}>{stage.message}</Problem>}
      {(stage.t === 'ask' || stage.t === 'told') && (
        <div className={cx(stage.t === 'told' && !stage.res.correct && 'animate-goyang')}>
          <div className="mb-6">
            {stage.t === 'ask' ? <RulerTimer total={stage.q.timeLimit} endsAt={stage.endsAt} stopped={stage.sending} onExpire={() => void submit(null)} /> : <div className="h-8" />}
          </div>
          <QuestionCard q={stage.q} verdict={stage.t === 'told' ? { correct: stage.res.correct, answer: stage.res.answer } : null} submitting={stage.t === 'ask' && stage.sending} onSubmit={(a) => void submit(a)} />
          {stage.t === 'told' && (
            <div ref={told} className="mt-6 animate-muncul space-y-5">
              <Explanation q={stage.q} answer={stage.res.answer} steps={stage.res.explanation} correct={stage.res.correct} late={stage.res.late} />
              {stage.res.correct && (
                <p className="font-semibold text-daun-600">
                  +{stage.res.xp} XP{stage.res.fast && ', termasuk bonus karena cepat'}
                </p>
              )}
              {stage.res.extraAdded && <p className="font-medium text-tinta-soft">Ditambahkan satu soal latihan yang lebih mudah supaya kamu bisa mencoba lagi.</p>}
              <NextButton autoFocus onClick={() => (last ? void finish() : void next())}>{last ? 'Lihat hasil' : 'Soal berikutnya'}</NextButton>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
