import { Crown } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { AvatarImage } from '@/components/AvatarImage';
import { Button, cx, Problem, Segmented, Spinner } from '@/components/kit';
import { PanelTitle } from '@/components/Notebook';
import { fmt } from '@/math/format';
import { errorMessage } from '@/services/errors';
import { backend, usePlayer, useSession } from '@/stores/session';
import type { LeaderboardKind, LeaderboardRow } from '@/types/game';

const KINDS: { value: LeaderboardKind; label: string; about: string }[] = [
  { value: 'xp', label: 'Total XP', about: 'Diurutkan dari total XP terbanyak.' },
  { value: 'level', label: 'Level', about: 'Diurutkan dari level tertinggi.' },
  { value: 'wins', label: 'Kemenangan', about: 'Diurutkan dari kemenangan Math Battle terbanyak.' },
];
const main = (r: LeaderboardRow, k: LeaderboardKind) => (k === 'xp' ? `${fmt(r.xp)} XP` : k === 'level' ? `Level ${r.level}` : `${r.wins} menang`);
const PODIUM = [
  { bg: '#FFC524', edge: '#B87900', h: 138, order: 'order-2' },
  { bg: '#C9D3E8', edge: '#8A97B1', h: 114, order: 'order-1' },
  { bg: '#DE9C64', edge: '#A5642F', h: 98, order: 'order-3' },
];

export default function LeaderboardPanel() {
  const player = usePlayer();
  const demo = useSession((s) => s.mode === 'demo');
  const [kind, setKind] = useState<LeaderboardKind>('xp');
  const [rows, setRows] = useState<LeaderboardRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [again, setAgain] = useState(0);
  useEffect(() => {
    let alive = true;
    setRows(null);
    setError(null);
    backend().getLeaderboard(kind).then((r) => alive && setRows(r), (e: unknown) => alive && setError(errorMessage(e)));
    return () => {
      alive = false;
    };
  }, [kind, again]);
  const top = rows?.filter((r) => r.rank <= 3).slice(0, 3) ?? [];
  return (
    <>
      <PanelTitle about={KINDS.find((k) => k.value === kind)!.about} right={<Segmented<LeaderboardKind> label="Urutan" value={kind} onChange={setKind} options={KINDS} />}>
        Leaderboard Hall
      </PanelTitle>
      {demo && (
        <p className="mb-6 rounded-blok bg-kapur-100 px-4 py-3 text-[15px]">
          <b className="font-semibold">Mode Demo.</b> Daftar ini hanya berisi kamu, tanpa pemain contoh. Peringkat antarpemain tersedia di mode online.
        </p>
      )}
      {error && <Problem title="Peringkat gagal dimuat" action={<Button tone="biru" onClick={() => setAgain((n) => n + 1)}>Coba lagi</Button>}>{error}</Problem>}
      {!rows && !error && <Spinner label="Mengambil peringkat…" className="py-24" />}
      {rows && (
        <>
          {top.length > 0 && (
            <ol className="mb-8 flex items-end justify-center gap-3" aria-label="Tiga besar">
              {top.map((r, i) => (
                <li key={r.id} className={cx('w-[30%] max-w-[190px] text-center', PODIUM[i]!.order)}>
                  {i === 0 && <Crown size={34} weight="fill" className="mx-auto text-kapur-500" aria-hidden />}
                  <AvatarImage avatar={r.avatar} view="full" size={256} className="mx-auto -mb-2 w-full max-w-[150px]" />
                  <div className="rounded-t-[12px] px-2 pt-3" style={{ background: PODIUM[i]!.bg, height: PODIUM[i]!.h, boxShadow: `inset 0 -8px 0 0 ${PODIUM[i]!.edge}` }}>
                    <p className="font-judul text-2xl font-bold leading-none">{r.rank}</p>
                    <p className="mt-1.5 truncate text-[15px] font-semibold">{r.username}</p>
                    <p className="angka truncate text-sm">{main(r, kind)}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
          {rows.length > 3 && (
            <ol className="overflow-hidden rounded-papan border-2 border-kertas-tepi bg-white">
              {rows.slice(3).map((r) => (
                <li key={r.id} className={cx('flex items-center gap-3.5 border-b-2 border-kertas-garis px-4 py-2 last:border-0', r.id === player.id && 'bg-kapur-100')}>
                  <span className="angka w-9 text-right font-judul font-semibold text-tinta-soft">{r.rank}</span>
                  <AvatarImage avatar={r.avatar} size={96} className="h-11 w-11 rounded-[8px] bg-biru-50" />
                  <span className="min-w-0 flex-1 truncate font-semibold">
                    {r.username}
                    {r.id === player.id && <span className="ml-2 text-sm font-medium text-tinta-soft">(kamu)</span>}
                  </span>
                  <span className="hidden text-sm text-tinta-soft sm:block">{kind === 'level' ? `${fmt(r.xp)} XP` : `Level ${r.level}`}</span>
                  <span className="angka w-28 text-right font-semibold">{main(r, kind)}</span>
                </li>
              ))}
            </ol>
          )}
          {!demo && rows.length <= 1 && <p className="text-center text-tinta-soft">Baru kamu yang tercatat. Ajak temanmu mendaftar supaya papan ini ramai.</p>}
        </>
      )}
    </>
  );
}
