import { ArrowUp, MapTrifold, Notebook as NotebookIcon, Shovel, Square, Sword } from '@phosphor-icons/react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { sfx } from '@/audio/engine';
import { AvatarImage } from '@/components/AvatarImage';
import { Bar, Coins, cx, IconButton } from '@/components/kit';
import { dig, point } from '@/game/dig';
import { fireAction, input } from '@/game/input';
import { live, useWorld } from '@/game/live';
import { PLACES, toWorld } from '@/game/world/terrain';
import { keepPoints } from '@/math/format';
import { useRoom } from '@/multiplayer/room';
import { onlineConfigured } from '@/services/supabase';
import { usePlayer, useSession } from '@/stores/session';
import { useSettings } from '@/stores/settings';
import { levelProgress } from '@/systems/levels';
import { currentGoal, type Goal } from './goals';
import { MiniMap } from './MiniMap';
import { OnlineStatus } from './OnlineStatus';
import { ChatLog, QuickChat } from './QuickChat';
import { TouchControls } from './TouchControls';

function useTouch() {
  const [touch, setTouch] = useState(() => matchMedia('(pointer: coarse)').matches);
  useEffect(() => {
    // Laptop layar sentuh: ikuti alat yang terakhir dipakai.
    const on = (e: PointerEvent) => setTouch(e.pointerType === 'touch');
    window.addEventListener('pointerdown', on);
    return () => window.removeEventListener('pointerdown', on);
  }, []);
  return touch;
}
function useNarrow() {
  const q = '(max-width: 760px)';
  const [narrow, set] = useState(() => matchMedia(q).matches);
  useEffect(() => {
    const m = matchMedia(q);
    const on = () => set(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return narrow;
}

function PlayerCard() {
  const p = usePlayer();
  const lv = levelProgress(p.xp);
  return (
    <Link to="/dunia/profil" onClick={() => sfx('klik')} aria-label={`Profil ${p.username}, level ${p.level}`} className="balok pilih-mati pointer-events-auto flex w-[232px] items-center gap-2.5 rounded-papan bg-white p-2 pr-3">
      <AvatarImage avatar={p.avatar} size={96} className="h-14 w-14 shrink-0 rounded-[10px] bg-biru-100" />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate font-semibold">{p.username}</span>
          <Coins value={p.coins} size={15} className="text-sm" />
        </span>
        <span className="mb-1 mt-0.5 block text-xs text-tinta-soft">
          Level {p.level}
          {!lv.isMax && <span className="angka">, {lv.current}/{lv.needed} XP</span>}
        </span>
        <Bar ratio={lv.ratio} height={8} label="Kemajuan level" />
      </span>
    </Link>
  );
}

/** Tujuan berikutnya, lengkap dengan panah penunjuk arah dan jaraknya. */
function GoalCard({ goal }: { goal: Goal }) {
  const arrow = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!goal.place) return;
    const t = toWorld(PLACES[goal.place].x, PLACES[goal.place].y);
    const timer = setInterval(() => {
      const dx = t.x - live.body.x;
      const dz = t.z - live.body.z;
      const d = Math.hypot(dx, dz);
      if (label.current) label.current.textContent = d < 13 ? 'Sudah dekat' : `${Math.round(d)} m`;
      // Sudut tujuan relatif terhadap arah pandang kamera.
      if (arrow.current) arrow.current.style.transform = `rotate(${(Math.atan2(dx, -dz) + input.yaw).toFixed(3)}rad)`;
    }, 100);
    return () => clearInterval(timer);
  }, [goal.place]);
  return (
    <Link to={goal.open} onClick={() => sfx('klik')} className="balok pilih-mati pointer-events-auto flex w-[232px] items-start gap-2.5 rounded-papan bg-kapur-100 p-3" style={{ '--tepi': '#E3C977' } as CSSProperties}>
      <Square size={20} weight="bold" className="mt-0.5 shrink-0 text-kapur-600" aria-hidden />
      <span className="min-w-0 flex-1 text-sm leading-snug">
        <span className="font-semibold">{goal.text}</span>
        {goal.hint && <span className="mt-0.5 block text-tinta-soft">{keepPoints(goal.hint)}</span>}
        {goal.progress && <span className="mt-0.5 block text-tinta-soft">{goal.progress}</span>}
        {goal.place && (
          <span className="mt-1.5 flex items-center gap-1.5 font-semibold text-biru-600">
            <span ref={arrow} className="inline-block">
              <ArrowUp size={17} weight="bold" aria-hidden />
            </span>
            <span ref={label} className="angka" />
          </span>
        )}
      </span>
    </Link>
  );
}

/** Jalan pintas ke room Math Battle yang sedang diikuti. */
function RoomChip() {
  const state = useRoom((s) => s.state);
  if (!state) return null;
  return (
    <Link to={`/dunia/arena/${state.room.code}`} onClick={() => sfx('klik')} className="balok pilih-mati pointer-events-auto flex h-10 items-center gap-2 rounded-blok bg-ungu-500 px-3 text-sm font-semibold text-white" style={{ '--tepi': '#432394' } as CSSProperties}>
      <Sword size={18} weight="bold" aria-hidden />
      Room {state.room.code}, {state.players.length} pemain
    </Link>
  );
}

function CoordBar({ onDig }: { onDig(): void }) {
  const coord = useWorld((s) => s.coord);
  return (
    <div className="mt-1.5 flex items-stretch gap-1.5">
      <output aria-label="Koordinatmu" className="angka grid h-11 flex-1 place-items-center rounded-[8px] bg-tinta font-judul text-[15px] font-semibold text-white">
        {point(coord.x, coord.y)}
      </output>
      <button type="button" onClick={onDig} title="Gali di titik ini (G)" className="balok pilih-mati flex h-11 items-center gap-1.5 rounded-[8px] bg-kapur-400 px-3 text-sm font-semibold hover:bg-kapur-300" style={{ '--tepi': '#B87900' } as CSSProperties}>
        <Shovel size={19} weight="bold" aria-hidden />
        Gali
      </button>
    </div>
  );
}

export function Hud({ hidden, onMenu }: { hidden: boolean; onMenu(): void }) {
  const navigate = useNavigate();
  const player = usePlayer();
  const mode = useSession((s) => s.mode);
  const near = useWorld((s) => s.near);
  const splash = useWorld((s) => s.splash);
  const fps = useWorld((s) => s.fps);
  const showFps = useSettings((s) => s.showFps);
  const touch = useTouch();
  const narrow = useNarrow();
  const online = mode === 'online';
  const goal = currentGoal(player, online);
  const startDig = () => void dig(navigate);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === 'KeyG' && input.enabled && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) startDig();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const map = (
    <div className={cx('pointer-events-auto', narrow ? 'w-[112px]' : 'w-[172px]')}>
      <Link to="/dunia/peta" onClick={() => sfx('klik')} aria-label="Buka peta (M)" className="balok block rounded-papan bg-white p-1.5">
        <MiniMap size={narrow ? 100 : 160} />
      </Link>
      <div className={narrow ? 'hidden' : ''}>
        <CoordBar onDig={startDig} />
      </div>
    </div>
  );

  return (
    <div className={cx('di-gelap pointer-events-none absolute inset-0 z-10 transition-opacity duration-200', hidden && 'invisible opacity-0')} aria-hidden={hidden}>
      {splash && <div className="absolute inset-0 animate-pudar bg-langit-400/60" />}

      <div className="absolute left-3 top-3 flex flex-col items-start gap-2.5 sm:left-4 sm:top-4">
        <PlayerCard />
        {online ? (
          <OnlineStatus />
        ) : (
          <div className="pointer-events-auto w-[232px] rounded-blok bg-tinta/85 px-3 py-2 text-[13px] leading-snug text-white">
            <b className="font-semibold text-kapur-300">Mode Demo.</b> {narrow ? 'Multiplayer tidak aktif.' : 'Progres hanya di perangkat ini, multiplayer tidak aktif.'}
            {onlineConfigured && !narrow && (
              <Link to="/dunia/pengaturan" className="mt-0.5 block font-semibold underline underline-offset-2">
                Pindah ke akun online
              </Link>
            )}
          </div>
        )}
        {online && <RoomChip />}
        {goal &&
          (narrow ? (
            <Link to={goal.open} onClick={() => sfx('klik')} className="pointer-events-auto flex w-[232px] items-start gap-2 rounded-blok bg-kapur-100 px-3 py-2 text-[13px] font-semibold leading-snug">
              <Square size={17} weight="bold" className="mt-px shrink-0 text-kapur-600" aria-hidden />
              {goal.text}
            </Link>
          ) : (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        {showFps && <span className="angka rounded-[6px] bg-tinta/80 px-2 py-0.5 text-xs text-white">{fps} FPS</span>}
      </div>

      <div className={cx('absolute flex flex-col items-end gap-2.5', narrow ? 'right-3 top-3' : 'bottom-4 right-24')}>
        {narrow && (
          <div className="flex gap-2.5">
            <IconButton label="Buka buku" icon={NotebookIcon} tone="kapur" size={48} onClick={onMenu} className="pointer-events-auto" />
          </div>
        )}
        {map}
        {narrow && (
          <>
            <output aria-label="Koordinatmu" className="angka grid h-9 w-[112px] place-items-center rounded-[8px] bg-tinta font-judul text-[13px] font-semibold text-white">
              <NarrowCoord />
            </output>
            <IconButton label="Gali di titik ini" icon={Shovel} size={48} onClick={startDig} className="pointer-events-auto" />
          </>
        )}
      </div>

      <div className={cx('absolute left-3 sm:left-4', touch ? 'bottom-44' : 'bottom-4')} style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
        {online && <ChatLog />}
        <div className="relative flex gap-2.5">
          <QuickChat online={online} />
          {!narrow && <IconButton label="Peta (M)" icon={MapTrifold} size={48} onClick={() => navigate('/dunia/peta')} className="pointer-events-auto" />}
        </div>
      </div>

      {near && !splash && !touch && (
        <button type="button" onClick={() => fireAction('interact')} className="balok pilih-mati pointer-events-auto absolute bottom-24 left-1/2 flex h-14 -translate-x-1/2 animate-muncul items-center gap-3 rounded-papan bg-white pl-3 pr-5 font-semibold">
          <kbd className="grid h-9 w-9 place-items-center rounded-[7px] bg-tinta font-judul text-base font-bold text-white">E</kbd>
          {near.label}
        </button>
      )}
      {near && touch && <div className="absolute bottom-32 right-5 max-w-[60vw] rounded-blok bg-tinta/85 px-3 py-1.5 text-sm font-semibold text-white">{near.label}</div>}
      {touch && <TouchControls canInteract={!!near} />}
    </div>
  );
}
const NarrowCoord = () => {
  const c = useWorld((s) => s.coord);
  return <>{point(c.x, c.y)}</>;
};
