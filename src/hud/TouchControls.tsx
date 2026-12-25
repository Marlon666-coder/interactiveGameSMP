import { ArrowFatUp, HandTap } from '@phosphor-icons/react';
import { useRef, useState, type PointerEvent as PE } from 'react';
import { fireAction, input } from '@/game/input';

const R = 52;

/** Joystick virtual dan tombol lompat untuk layar sentuh. */
export function TouchControls({ canInteract }: { canInteract: boolean }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [held, setHeld] = useState(false);
  const origin = useRef({ x: 0, y: 0 });
  const move = (e: PE) => {
    if (!held && e.type !== 'pointerdown') return;
    let dx = e.clientX - origin.current.x;
    let dy = e.clientY - origin.current.y;
    const d = Math.hypot(dx, dy);
    if (d > R) {
      dx = (dx / d) * R;
      dy = (dy / d) * R;
    }
    setKnob({ x: dx, y: dy });
    // Zona mati kecil di tengah supaya karakter tidak bergeser sendiri.
    const k = Math.min(1, d / R);
    input.touch = k < 0.16 ? { x: 0, y: 0, active: true } : { x: dx / R, y: -dy / R, active: true };
  };
  const end = () => {
    setHeld(false);
    setKnob({ x: 0, y: 0 });
    input.touch = { x: 0, y: 0, active: false };
  };
  return (
    <>
      <div
        className="pilih-mati pointer-events-auto absolute bottom-6 left-5 grid h-36 w-36 touch-none place-items-center rounded-full border-4 border-white/70 bg-tinta/25"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        onPointerDown={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          origin.current = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
          e.currentTarget.setPointerCapture(e.pointerId);
          setHeld(true);
          move(e);
        }}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        aria-hidden
      >
        <div className="h-16 w-16 rounded-[18px] bg-white shadow-[0_5px_0_0_#C3D3EF]" style={{ transform: `translate(${knob.x}px, ${knob.y}px)`, transition: held ? 'none' : 'transform .12s' }} />
      </div>
      <div className="pilih-mati pointer-events-none absolute bottom-6 right-5 flex items-end gap-3" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
        {canInteract && (
          <button type="button" aria-label="Aksi" className="balok pointer-events-auto grid h-16 w-16 touch-none place-items-center rounded-[18px] bg-kapur-400 text-tinta" style={{ '--tepi': '#B87900' } as React.CSSProperties} onPointerDown={() => fireAction('interact')}>
            <HandTap size={32} weight="bold" aria-hidden />
          </button>
        )}
        <button
          type="button"
          aria-label="Lompat"
          className="balok pointer-events-auto grid h-20 w-20 touch-none place-items-center rounded-[22px] bg-white text-tinta"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            input.jump = true;
          }}
          onPointerUp={() => (input.jump = false)}
          onPointerCancel={() => (input.jump = false)}
        >
          <ArrowFatUp size={38} weight="bold" aria-hidden />
        </button>
      </div>
    </>
  );
}
