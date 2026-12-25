import { X } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sfx } from '@/audio/engine';
import { AvatarImage } from '@/components/AvatarImage';
import { useWorld } from '@/game/live';
import { npcById, type Npc } from '@/game/npcs';
import { keepPoints } from '@/math/format';

const turn: Record<string, number> = {};
/** Kalimat dipilih bergiliran per bagian percakapan. */
function line(npc: Npc, node: string) {
  const say = npc.dialog[node]!.say;
  const key = `${npc.id}:${node}`;
  const i = turn[key] ?? 0;
  turn[key] = i + 1;
  return keepPoints(say[i % say.length]!);
}

function Dialog({ npc }: { npc: Npc }) {
  const navigate = useNavigate();
  const [state, setState] = useState(() => ({ node: 'mulai', text: line(npc, 'mulai') }));
  const [shown, setShown] = useState(0);
  const first = useRef<HTMLButtonElement>(null);
  const close = () => {
    sfx('tutup');
    useWorld.setState({ npc: null });
  };
  useEffect(() => {
    setShown(0);
    const timer = setInterval(() => setShown((n) => n + 2), 18);
    return () => clearInterval(timer);
  }, [state]);
  const done = shown >= state.text.length;
  useEffect(() => {
    if (done) first.current?.focus({ preventScroll: true });
  }, [done]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  const { choices } = npc.dialog[state.node]!;
  return (
    <div className="aman-bawah pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center px-3">
      <section role="dialog" aria-label={`Percakapan dengan ${npc.name}`} className="pointer-events-auto relative w-full max-w-2xl animate-muncul rounded-papan border-2 border-kertas-tepi bg-white p-4 shadow-blok-lg sm:p-5" onClick={() => !done && setShown(9999)}>
        <div className="flex gap-3 sm:gap-4">
          <AvatarImage avatar={npc.avatar} size={112} className="h-16 w-16 shrink-0 rounded-blok bg-biru-100 sm:h-24 sm:w-24" />
          <div className="min-w-0 flex-1">
            <h2 className="pr-9 text-base font-bold sm:text-lg">{npc.name}</h2>
            <p className="text-sm text-tinta-soft">NPC, {npc.role.toLowerCase()}</p>
            <p className="mt-2 min-h-[4.5em] leading-relaxed" aria-live="polite" aria-label={state.text}>
              <span aria-hidden>{state.text.slice(0, shown)}</span>
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {choices.map((c, i) => (
            <button
              key={c.text}
              ref={i === 0 ? first : undefined}
              type="button"
              className={`balok pilih-mati min-h-11 rounded-blok px-4 py-2 text-left text-[15px] font-semibold ${i === 0 ? 'bg-kapur-400 hover:bg-kapur-300' : 'bg-biru-50 hover:bg-biru-100'}`}
              style={{ '--tepi': i === 0 ? '#B87900' : '#C3D3EF' } as React.CSSProperties}
              onClick={(e) => {
                e.stopPropagation();
                if (c.go) {
                  sfx('klik');
                  setState({ node: c.go, text: line(npc, c.go) });
                } else {
                  close();
                  if (c.open) navigate(c.open);
                }
              }}
            >
              {c.text}
            </button>
          ))}
        </div>
        <button type="button" aria-label="Tutup percakapan" onClick={close} className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-blok text-tinta-soft hover:bg-biru-50">
          <X size={20} weight="bold" aria-hidden />
        </button>
      </section>
    </div>
  );
}
export function NpcDialog() {
  const id = useWorld((s) => s.npc);
  const npc = id ? npcById(id) : undefined;
  return npc ? <Dialog key={npc.id} npc={npc} /> : null;
}
