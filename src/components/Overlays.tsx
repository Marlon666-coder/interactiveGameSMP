import { CheckCircle, Info, Medal, WarningCircle, X } from '@phosphor-icons/react';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useLocation } from 'react-router-dom';
import { sfx } from '@/audio/engine';
import { itemById } from '@/avatar/catalog';
import { achievementById } from '@/systems/achievements';
import { createRng } from '@/systems/rng';
import { dismissToast, nextCelebration, useUi, type Celebration, type Toast } from '@/stores/ui';
import { ItemImage } from './AvatarImage';
import { Button, CoinIcon, Coins, cx } from './kit';

/** Menahan fokus keyboard di dalam dialog dan mengembalikannya saat ditutup. */
export function useModalFocus<T extends HTMLElement>(onEscape: () => void) {
  const ref = useRef<T>(null);
  const escape = useRef(onEscape);
  escape.current = onEscape;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const el = ref.current!;
    const items = () => [...el.querySelectorAll<HTMLElement>('button:not(:disabled), input, a[href], select, [tabindex="0"]')];
    (el.querySelector<HTMLElement>('[data-awal]') ?? items()[0])?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        escape.current();
      } else if (e.key === 'Tab') {
        const list = items();
        const [first, last] = [list[0], list.at(-1)];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      before?.focus?.();
    };
  }, []);
  return ref;
}

const TOAST = {
  info: { icon: <Info size={22} weight="fill" className="text-langit-500" aria-hidden />, edge: '#7FD2FB' },
  good: { icon: <CheckCircle size={22} weight="fill" className="text-daun-500" aria-hidden />, edge: '#37C680' },
  bad: { icon: <WarningCircle size={22} weight="fill" className="text-koreksi-500" aria-hidden />, edge: '#FA6478' },
  coin: { icon: <CoinIcon size={22} />, edge: '#F0A800' },
};
function ToastItem({ t }: { t: Toast }) {
  return (
    <li style={{ '--tepi': TOAST[t.kind].edge } as CSSProperties} className="pointer-events-auto flex w-full animate-muncul items-start gap-2.5 rounded-blok bg-white py-3 pl-3.5 pr-2 text-[15px] font-medium leading-snug shadow-blok">
      {TOAST[t.kind].icon}
      <span className="flex-1">{t.text}</span>
      <button type="button" aria-label="Tutup pemberitahuan" onClick={() => dismissToast(t.id)} className="-my-1 grid h-8 w-8 shrink-0 place-items-center rounded-[7px] text-tinta-soft hover:bg-biru-50">
        <X size={16} weight="bold" aria-hidden />
      </button>
    </li>
  );
}

function ConfirmDialog() {
  const c = useUi((s) => s.confirm)!;
  const ref = useModalFocus<HTMLDivElement>(() => c.resolve(false));
  return (
    <div data-modal className="fixed inset-0 z-[60] grid animate-pudar place-items-center bg-biru-900/60 p-4" onClick={() => c.resolve(false)}>
      <div ref={ref} role="alertdialog" aria-modal="true" aria-labelledby="judul-konfirmasi" className="w-full max-w-md animate-muncul rounded-papan bg-white p-6 shadow-blok-lg" onClick={(e) => e.stopPropagation()}>
        <h2 id="judul-konfirmasi" className="text-xl font-bold">{c.title}</h2>
        {c.body && <div className="mt-2 leading-relaxed text-tinta-soft">{c.body}</div>}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button onClick={() => c.resolve(false)}>{c.cancelText ?? 'Batal'}</Button>
          <Button data-awal tone={c.tone === 'danger' ? 'merah' : 'kapur'} onClick={() => c.resolve(true)}>{c.confirmText}</Button>
        </div>
      </div>
    </div>
  );
}

const CONFETTI = ['#FFC524', '#FA6478', '#37C680', '#43BAF0', '#9B78F8', '#FFFFFF'];
/** Hujan kotak-kotak kecil. */
export function Confetti({ count = 70 }: { count?: number }) {
  const bits = useMemo(() => {
    const r = createRng(Math.floor(performance.now()));
    return Array.from({ length: count }, (_, i) => ({ left: r.next() * 100, size: 7 + r.next() * 10, delay: r.next() * 0.7, x: (r.next() - 0.5) * 180, rot: (r.next() - 0.5) * 900, y: 70 + r.next() * 40, c: CONFETTI[i % CONFETTI.length]! }));
  }, [count]);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {bits.map((b, i) => (
        <i key={i} className="absolute -top-5 block animate-jatuh rounded-[3px]" style={{ left: `${b.left}%`, width: b.size, height: b.size, background: b.c, animationDelay: `${b.delay}s`, '--x': `${b.x}px`, '--r': `${b.rot}deg`, '--y': `${b.y}vh` } as CSSProperties} />
      ))}
    </div>
  );
}

function LevelUp({ c, onDone }: { c: Extract<Celebration, { kind: 'level' }>; onDone(): void }) {
  const ref = useModalFocus<HTMLDivElement>(onDone);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    sfx('level');
    const timer = setTimeout(() => setShown(true), 380);
    return () => clearTimeout(timer);
  }, [c]);
  return (
    <div data-modal className="di-gelap fixed inset-0 z-50 grid animate-pudar place-items-center overflow-y-auto bg-biru-700 p-4 text-white">
      <Confetti />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="judul-level" className="relative w-full max-w-lg py-6 text-center">
        <h2 id="judul-level" className="font-judul text-[34px] font-bold leading-tight tracking-[-0.02em] sm:text-5xl">Naik level!</h2>
        <div className="mt-7 flex items-center justify-center gap-5" aria-label={`Dari level ${c.from} ke level ${c.to}`}>
          <span className="grid h-20 min-w-20 place-items-center rounded-[18px] bg-biru-600 px-2 font-judul text-3xl font-bold text-biru-200">{c.from}</span>
          <svg width="44" height="24" viewBox="0 0 44 24" aria-hidden><path d="M2 12h36M28 3l11 9-11 9" fill="none" stroke="#FFD554" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span className="h-32 min-w-32">
            {shown && <span className="grid h-32 min-w-32 animate-pantul place-items-center rounded-[26px] bg-kapur-400 px-4 font-judul text-6xl font-bold text-tinta" style={{ boxShadow: '0 9px 0 0 #B87900' }}>{c.to}</span>}
          </span>
        </div>
        <div className="mx-auto mt-9 grid max-w-sm gap-2.5">
          <p className="flex items-center justify-center gap-2 rounded-blok bg-biru-700 px-4 py-3 text-lg font-semibold">
            <Coins value={c.coins} sign size={22} /> koin hadiah level
          </p>
          {c.items.map((id) => (
            <div key={id} className="flex items-center gap-3 rounded-blok bg-white p-2.5 text-left text-tinta">
              <ItemImage id={id} size={112} className="h-16 w-16 rounded-[8px] bg-biru-50" />
              <p>
                <span className="block font-semibold">{itemById(id)?.name}</span>
                <span className="text-sm text-tinta-soft">Item eksklusif level {itemById(id)?.level}, sudah bisa dipakai di Studio.</span>
              </p>
            </div>
          ))}
        </div>
        <Button data-awal tone="kapur" size="lg" className="mt-8" onClick={onDone}>Lanjutkan</Button>
      </div>
    </div>
  );
}

function AchievementCard({ id, onDone }: { id: string; onDone(): void }) {
  const a = achievementById(id);
  useEffect(() => {
    sfx('koin', 3);
    const timer = setTimeout(onDone, 4300);
    return () => clearTimeout(timer);
  }, [id, onDone]);
  if (!a) return null;
  return (
    <div role="status">
      <button type="button" onClick={onDone} style={{ '--tepi': '#B87900' } as CSSProperties} className="pointer-events-auto flex w-full animate-muncul items-center gap-3.5 rounded-papan bg-kapur-400 p-3.5 text-left shadow-blok-lg">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-blok bg-tinta text-kapur-300">
          <Medal size={34} weight="fill" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">Pencapaian terbuka</span>
          <span className="block text-lg font-bold leading-tight">{a.name}</span>
          <span className="block text-sm">{a.about}</span>
        </span>
        <Coins value={a.coins} sign />
      </button>
    </div>
  );
}

/** Semua lapisan di atas halaman: pemberitahuan, konfirmasi, dan perayaan. */
export function Overlays() {
  const { toasts, confirm, celebrations, holdCelebrations } = useUi();
  const next = holdCelebrations ? undefined : celebrations[0];
  // Di dunia, bagian atas tengah kosong. Di halaman buku, bagian itu berisi judul, jadi pemberitahuan pindah ke bawah.
  const inBook = useLocation().pathname.startsWith('/dunia/');
  return (
    <>
      <div className={cx('pointer-events-none fixed left-1/2 top-4 z-[55] flex w-[min(440px,calc(100vw-24px))] -translate-x-1/2 flex-col gap-3', inBook && 'min-[761px]:bottom-6 min-[761px]:top-auto min-[761px]:flex-col-reverse')}>
        {next?.kind === 'achievement' && <AchievementCard key={next.id} id={next.id} onDone={nextCelebration} />}
        <ul aria-live="polite" className="flex flex-col gap-2.5">
          {toasts.map((t) => <ToastItem key={t.id} t={t} />)}
        </ul>
      </div>
      {next?.kind === 'level' && <LevelUp key={`level-${next.to}`} c={next} onDone={nextCelebration} />}
      {confirm && <ConfirmDialog key={confirm.title} />}
    </>
  );
}
