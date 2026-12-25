import { ChatCircleDots, Smiley, X } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { sfx } from '@/audio/engine';
import { cx, IconButton } from '@/components/kit';
import { onAction, setInputEnabled } from '@/game/input';
import { playEmote } from '@/game/live';
import { EMOJIS, EMOTES, QUICK_CHAT } from '@/multiplayer/quickChat';
import { useOnline } from '@/multiplayer/store';
import { worldRoom } from '@/multiplayer/worldRoom';
import { toast } from '@/stores/ui';

/** Pesan cepat, emoji, dan gerakan. Di Mode Demo hanya gerakan yang tersedia. */
export function QuickChat({ online }: { online: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => onAction((a) => a === 'chat' && setOpen(true)), []);
  useEffect(() => {
    if (!open) return;
    setInputEnabled(false);
    box.current?.querySelector('button')?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', key);
    return () => {
      setInputEnabled(true);
      window.removeEventListener('keydown', key);
    };
  }, [open]);
  const send = (id: string) => {
    if (!worldRoom.say(id)) toast(useOnline.getState().status === 'online' ? 'Tunggu sebentar sebelum mengirim lagi.' : 'Belum terhubung ke dunia online.', 'info');
    else sfx('pesan');
    setOpen(false);
  };
  return (
    <>
      <IconButton label={online ? 'Pesan cepat dan gerakan (T)' : 'Gerakan avatar (T)'} icon={online ? ChatCircleDots : Smiley} size={48} onClick={() => setOpen((o) => !o)} aria-expanded={open} className="pointer-events-auto" />
      {open && (
        <div ref={box} className="di-atas pointer-events-auto absolute bottom-full left-0 z-20 mb-3 max-h-[58vh] w-[min(420px,calc(100vw-32px))] animate-muncul overflow-y-auto rounded-papan border-2 border-kertas-tepi bg-white p-4 shadow-blok-lg">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold">{online ? 'Pesan cepat' : 'Gerakan'}</h2>
            <button type="button" aria-label="Tutup" onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-blok text-tinta-soft hover:bg-biru-50">
              <X size={18} weight="bold" aria-hidden />
            </button>
          </div>
          {online && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                {QUICK_CHAT.map((g) => (
                  <div key={g.group}>
                    <h3 className="mb-1 text-sm font-medium text-tinta-soft">{g.group}</h3>
                    <div className="grid gap-1">
                      {g.items.map((m) => (
                        <button key={m.id} type="button" onClick={() => send(m.id)} className="min-h-10 rounded-[7px] bg-biru-50 px-3 text-left text-[15px] font-medium hover:bg-biru-100">
                          {m.text}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {EMOJIS.map((e) => (
                  <button key={e.id} type="button" aria-label={`Kirim emoji ${e.name}`} onClick={() => send(e.id)} className="grid h-11 w-11 place-items-center rounded-[7px] text-2xl hover:bg-biru-50">
                    {e.char}
                  </button>
                ))}
              </div>
              <h3 className="mb-1 mt-3 text-sm font-medium text-tinta-soft">Gerakan</h3>
            </>
          )}
          <div className={cx('grid gap-1', online ? 'grid-cols-3' : 'grid-cols-2')}>
            {EMOTES.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => {
                  if (online) worldRoom.emote(e.id);
                  else playEmote(e.id);
                  setOpen(false);
                }}
                className="min-h-10 rounded-[7px] bg-kapur-100 px-3 text-[15px] font-medium hover:bg-kapur-200"
              >
                {e.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

/** Riwayat singkat pesan dan pemberitahuan dunia online. */
export function ChatLog() {
  const log = useOnline((s) => s.log);
  if (!log.length) return null;
  return (
    <ol className="mb-2 w-[min(320px,60vw)] space-y-1" aria-live="polite" aria-label="Pesan dunia">
      {log.slice(-5).map((l) => (
        <li key={l.id} className={cx('w-fit max-w-full animate-pudar rounded-[7px] px-2.5 py-1 text-sm', l.who ? 'bg-tinta/80 text-white' : 'bg-tinta/55 text-biru-100')}>
          {l.who && <b className="font-semibold text-kapur-300">{l.who}: </b>}
          {l.text}
        </li>
      ))}
    </ol>
  );
}
