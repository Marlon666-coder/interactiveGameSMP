import { CheckCircle, Shovel, TreasureChest } from '@phosphor-icons/react';
import { useEffect, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { sfx } from '@/audio/engine';
import { Bar, Button, Coins, cx, Problem, Spinner } from '@/components/kit';
import { MathText } from '@/components/MathText';
import { PanelTitle } from '@/components/Notebook';
import { point } from '@/game/dig';
import { fmt } from '@/math/format';
import { errorMessage } from '@/services/errors';
import { act, backend, usePlayer, useSession } from '@/stores/session';
import { toast } from '@/stores/ui';
import { DAILY_TASKS, type DailyTask } from '@/systems/daily';
import type { Treasure } from '@/types/game';

/** Sisa waktu sampai tengah malam waktu Jakarta. */
function untilMidnight() {
  const now = new Date();
  const jakarta = (now.getTime() / 60_000 + 7 * 60) % 1440;
  const left = Math.ceil(1440 - jakarta);
  const [h, m] = [Math.floor(left / 60), left % 60];
  return h ? `${h} jam ${m} menit` : `${m} menit`;
}

function Task({ task }: { task: DailyTask }) {
  const player = usePlayer();
  const online = useSession((s) => s.mode === 'online');
  const [busy, setBusy] = useState(false);
  const p = task.progress(player.daily);
  const claimed = player.daily.claimed.includes(task.id);
  const locked = task.online && !online;
  const claim = async () => {
    setBusy(true);
    const r = await act((b) => b.claimDaily(task.id));
    setBusy(false);
    if (!r) return;
    sfx('koin', 3);
    toast(`Hadiah "${task.name}" diterima: ${r.reward.coins} koin dan ${r.reward.xp} XP.`, 'coin');
  };
  return (
    <li className={cx('flex flex-wrap items-center gap-x-5 gap-y-3 rounded-papan border-2 border-kertas-tepi bg-white p-4', claimed && 'opacity-70')}>
      <div className="min-w-[200px] flex-1">
        <h3 className="flex items-center gap-2 text-lg font-semibold">
          {claimed && <CheckCircle size={22} weight="fill" className="text-daun-500" aria-label="Selesai" />}
          {task.name}
        </h3>
        <p className="text-[15px] text-tinta-soft">{task.about}</p>
        {locked ? (
          <p className="mt-2 text-sm font-medium text-koreksi-600">Hanya di mode online, karena butuh lawan sungguhan.</p>
        ) : (
          !claimed && (
            <div className="mt-2.5 max-w-sm">
              <Bar ratio={p.value / p.target} tone={p.done ? 'bg-daun-500' : 'bg-biru-400'} height={10} label={task.name} />
              <p className="mt-1 text-sm text-tinta-soft">{p.text}</p>
            </div>
          )
        )}
      </div>
      <div className="flex items-center gap-4">
        <p className="text-right text-sm font-semibold">
          <Coins value={task.coins} sign /> <br />
          <span className="angka">+{task.xp} XP</span>
        </p>
        {claimed ? <span className="w-[104px] text-center text-sm font-semibold text-daun-600">Sudah diambil</span> : <Button tone={p.done ? 'kapur' : 'kertas'} disabled={!p.done || locked} busy={busy} onClick={() => void claim()} className="w-[104px]">Ambil</Button>}
      </div>
    </li>
  );
}

function Clues() {
  const navigate = useNavigate();
  const [list, setList] = useState<Treasure[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = () => {
    setError(null);
    backend().getTreasures().then(setList, (e: unknown) => setError(errorMessage(e)));
  };
  useEffect(load, []);
  if (error) return <Problem title="Petunjuk gagal dimuat" action={<Button onClick={load}>Coba lagi</Button>}>{error}</Problem>;
  if (!list) return <Spinner label="Mengambil petunjuk…" />;
  return (
    <>
      <ol className="grid gap-4 sm:grid-cols-3">
        {list.map((t, i) => (
          <li key={t.id} style={{ '--tepi': t.claimed ? '#37C680' : '#E3C977' } as CSSProperties} className={cx('rounded-papan p-5 shadow-blok', t.claimed ? 'bg-daun-100' : 'bg-kapur-100')}>
            <h3 className="flex items-center gap-2 font-semibold">
              <TreasureChest size={24} weight={t.claimed ? 'fill' : 'bold'} className={t.claimed ? 'text-daun-600' : 'text-kapur-600'} aria-hidden />
              Peti {i + 1}
            </h3>
            <dl className="mt-3 space-y-1.5 text-xl">
              <div className="flex items-center gap-2">
                <dt className="font-rumus italic">x</dt>
                <dd>= {t.claimed ? <span className="rumus">{fmt(t.x!)}</span> : <MathText>{t.clueX}</MathText>}</dd>
              </div>
              <div className="flex items-center gap-2">
                <dt className="font-rumus italic">y</dt>
                <dd>= {t.claimed ? <span className="rumus">{fmt(t.y!)}</span> : <MathText>{t.clueY}</MathText>}</dd>
              </div>
            </dl>
            <p className="mt-3 text-sm text-tinta-soft">{t.claimed ? `Sudah dibuka di titik ${point(t.x!, t.y!)}` : 'Titiknya berupa bilangan bulat.'}</p>
          </li>
        ))}
      </ol>
      {list.every((t) => t.claimed) ? (
        <p className="mt-4 font-medium text-daun-600">Ketiga peti hari ini sudah kamu buka. Kembali lagi besok!</p>
      ) : (
        <Button tone="biru" icon={Shovel} className="mt-6" onClick={() => navigate('/dunia')}>Mulai berburu</Button>
      )}
    </>
  );
}

export default function DailyPanel() {
  const [left, setLeft] = useState(untilMidnight);
  useEffect(() => {
    const timer = setInterval(() => setLeft(untilMidnight()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <>
      <PanelTitle about={`Misi dan peti harta berganti dalam ${left} (tengah malam waktu Jakarta).`}>Misi harian</PanelTitle>
      <ul className="grid gap-3">
        {DAILY_TASKS.map((t) => <Task key={t.id} task={t} />)}
      </ul>
      <h2 className="mb-1 mt-10 font-judul text-xl font-bold">Peti harta hari ini</h2>
      <p className="mb-5 max-w-[62ch] text-tinta-soft">Hitung nilai x dan y, jalan ke titik itu di pulau, lalu tekan Gali. Setiap peti berisi 20 koin dan 25 XP, terkunci dengan satu soal.</p>
      <Clues />
    </>
  );
}
