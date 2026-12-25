import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { sfx } from '@/audio/engine';
import { Button, cx } from '@/components/kit';
import { PanelTitle } from '@/components/Notebook';
import { point } from '@/game/dig';
import { live, travelTo } from '@/game/live';
import { hasWebGL } from '@/game/quality';
import { PLACES, UNIT, type PlaceId } from '@/game/world/terrain';
import { mapImage } from '@/hud/MiniMap';
import { useOnline } from '@/multiplayer/store';
import { worldRoom } from '@/multiplayer/worldRoom';

/** Setengah lebar peta dalam satuan koordinat (96 petak × 2 m ÷ 4 m ÷ 2). */
const SPAN = 24;
const pct = (v: number) => `${((v + SPAN) / (SPAN * 2)) * 100}%`;
const ABOUT: Record<PlaceId, { about: string; open?: string }> = {
  plaza: { about: 'Titik asal pulau. Papan misi harian ada di sini.', open: '/dunia/harian' },
  academy: { about: 'Tantangan matematika kelas 7, 8, dan 9.', open: '/dunia/akademi' },
  shop: { about: 'Beli pakaian, aksesori, dan efek. Cermin studio ada di depan.', open: '/dunia/toko' },
  arena: { about: 'Math Battle untuk 2 sampai 8 pemain.', open: '/dunia/arena' },
  hall: { about: 'Patung tiga pemain teratas.', open: '/dunia/peringkat' },
  garden: { about: 'Tempat Pak Poros menjelaskan sistem koordinat.', open: '/dunia/akademi/koordinat-kartesius' },
  adventure: { about: 'Banyak peti harta dan Menara Pangkat Dua.', open: '/dunia/harian' },
  lighthouse: { about: 'Mercusuar di ujung dermaga. Berapa panjang bayangannya?' },
};

export default function MapPanel() {
  const navigate = useNavigate();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [picked, setPicked] = useState<PlaceId>('academy');
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const players = useOnline((s) => s.players);
  const walk = hasWebGL();
  useEffect(() => {
    const c = canvas.current!;
    const map = mapImage();
    c.width = map.width;
    c.height = map.height;
    c.getContext('2d')!.drawImage(map, 0, 0);
  }, []);
  const place = PLACES[picked];
  const { x, z } = live.body;
  return (
    <>
      <PanelTitle about="Satu kotak sama dengan satu satuan koordinat. Pilih lokasi untuk langsung ke sana.">Peta pulau</PanelTitle>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div
          className="relative aspect-square w-full overflow-hidden rounded-papan border-2 border-tinta"
          onPointerMove={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            setHover({ x: Math.round(((e.clientX - b.left) / b.width) * SPAN * 2 - SPAN), y: Math.round(SPAN - ((e.clientY - b.top) / b.height) * SPAN * 2) });
          }}
          onPointerLeave={() => setHover(null)}
        >
          <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden />
          <span className="absolute right-2 top-1/2 -translate-y-7 font-judul text-sm font-bold text-koreksi-600">X</span>
          <span className="absolute left-1/2 top-1.5 ml-2 font-judul text-sm font-bold text-daun-600">Y</span>
          {[-20, -15, -10, -5, 5, 10, 15, 20].map((v) => (
            <span key={v} aria-hidden>
              <span className="angka absolute -translate-x-1/2 text-[11px] font-semibold text-koreksi-600" style={{ left: pct(v), top: 'calc(50% + 3px)' }}>{v < 0 ? `−${-v}` : v}</span>
              <span className="angka absolute -translate-y-1/2 text-[11px] font-semibold text-daun-600" style={{ top: pct(-v), left: 'calc(50% + 5px)' }}>{v < 0 ? `−${-v}` : v}</span>
            </span>
          ))}
          {(Object.keys(PLACES) as PlaceId[]).map((id) => {
            const p = PLACES[id];
            const on = id === picked;
            return (
              <button key={id} type="button" aria-pressed={on} aria-label={`${p.name}, titik ${point(p.x, p.y)}`} onClick={() => (sfx('klik'), setPicked(id))} style={{ left: pct(p.x), top: pct(-p.y), '--tepi': on ? '#B87900' : '#0B1540' } as CSSProperties} className={cx('balok pilih-mati absolute -ml-[18px] -mt-[18px] grid h-9 w-9 place-items-center rounded-[9px] font-judul text-[15px] font-bold', on ? 'z-10 bg-kapur-400 text-tinta' : 'bg-tinta text-white')}>
                {p.label}
              </button>
            );
          })}
          {Object.values(players).map((p) => {
            const m = worldRoom.remotes.get(p.id);
            return m?.known ? <i key={p.id} title={p.username} className="absolute -ml-1.5 -mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-ungu-500" style={{ left: pct(m.x / UNIT), top: pct(m.z / UNIT) }} /> : null;
          })}
          {walk && (
            <span className="absolute -ml-3 -mt-3 h-6 w-6" style={{ left: pct(x / UNIT), top: pct(z / UNIT), transform: `rotate(${Math.PI - live.yaw}rad)` }} role="img" aria-label="Posisimu">
              <svg viewBox="-10 -10 20 20" className="h-full w-full"><path d="M0-9 7 7 0 3.500-7 7z" fill="#FFC524" stroke="#13215C" strokeWidth="2" strokeLinejoin="round" /></svg>
            </span>
          )}
          {hover && <span className="angka pointer-events-none absolute bottom-2 left-2 rounded-[7px] bg-tinta px-2.5 py-1 font-judul text-sm font-semibold text-white">{point(hover.x, hover.y)}</span>}
        </div>
        <aside className="self-start rounded-papan border-2 border-kertas-tepi bg-white p-5">
          <p className="angka font-judul text-sm font-semibold text-biru-600">{point(place.x, place.y)}</p>
          <h2 className="mt-1 text-xl font-bold">{place.name}</h2>
          <p className="mt-1.5 text-[15px] text-tinta-soft">{ABOUT[picked].about}</p>
          <div className="mt-5 grid gap-3">
            {walk && (
              <Button
                tone="kapur"
                quiet
                onClick={() => {
                  sfx('portal');
                  travelTo(picked);
                  navigate('/dunia');
                }}
              >
                Pergi ke sini
              </Button>
            )}
            {ABOUT[picked].open && <Button onClick={() => navigate(ABOUT[picked].open!)}>Buka halamannya</Button>}
          </div>
          <ul className="mt-6 space-y-1 border-t-2 border-kertas-garis pt-4 text-[15px]">
            {(Object.keys(PLACES) as PlaceId[]).map((id) => (
              <li key={id}>
                <button type="button" onClick={() => (sfx('klik'), setPicked(id))} className={cx('flex w-full items-center justify-between rounded-[7px] px-2 py-1.5 text-left hover:bg-biru-50', id === picked && 'font-semibold')}>
                  <span>{PLACES[id].label}, {PLACES[id].name}</span>
                  <span className="angka text-tinta-soft">{point(PLACES[id].x, PLACES[id].y)}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
