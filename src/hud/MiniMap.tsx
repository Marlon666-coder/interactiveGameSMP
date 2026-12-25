import { useEffect, useRef } from 'react';
import { input } from '@/game/input';
import { live } from '@/game/live';
import { CELL, HALF, PLACES, SIZE, terrain, Tile, UNIT } from '@/game/world/terrain';
import { useOnline } from '@/multiplayer/store';
import { worldRoom } from '@/multiplayer/worldRoom';

const LAND: Record<Tile, string> = {
  [Tile.Water]: '#BFE6FB', [Tile.Grass]: '#CDEBC0', [Tile.Meadow]: '#BFE3B9', [Tile.Sand]: '#F7EBC6', [Tile.Path]: '#FFFFFF', [Tile.Plaza]: '#F3F7FF', [Tile.Dirt]: '#EBDCC2',
};
let base: HTMLCanvasElement | null = null;
/** Peta dasar: 1 petak tanah = 4 piksel, ditambah garis koordinat. */
export function mapImage(): HTMLCanvasElement {
  if (base) return base;
  const k = 4;
  const c = document.createElement('canvas');
  c.width = c.height = SIZE * k;
  const g = c.getContext('2d')!;
  const { tiles, heights } = terrain();
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
    const i = z * SIZE + x;
    g.fillStyle = LAND[tiles[i] as Tile];
    g.fillRect(x * k, z * k, k, k);
    if (heights[i]! > 0.4) {
      g.fillStyle = `rgba(19,33,92,${Math.min(0.16, heights[i]! * 0.035)})`;
      g.fillRect(x * k, z * k, k, k);
    }
  }
  // Garis tepi pantai.
  g.fillStyle = 'rgba(19,33,92,.35)';
  for (let z = 1; z < SIZE - 1; z++) for (let x = 1; x < SIZE - 1; x++) {
    const land = tiles[z * SIZE + x] !== Tile.Water;
    if (land !== (tiles[z * SIZE + x + 1] !== Tile.Water)) g.fillRect((x + 1) * k - 0.5, z * k, 1, k);
    if (land !== (tiles[(z + 1) * SIZE + x] !== Tile.Water)) g.fillRect(x * k, (z + 1) * k - 0.5, k, 1);
  }
  const per = (UNIT / CELL) * k;
  g.strokeStyle = 'rgba(54,92,232,.16)';
  g.lineWidth = 1;
  g.beginPath();
  for (let v = 0; v <= SIZE * k; v += per) {
    g.moveTo(v + 0.5, 0);
    g.lineTo(v + 0.5, SIZE * k);
    g.moveTo(0, v + 0.5);
    g.lineTo(SIZE * k, v + 0.5);
  }
  g.stroke();
  g.lineWidth = 2.5;
  g.strokeStyle = '#FA6478';
  g.beginPath();
  g.moveTo(0, HALF * k);
  g.lineTo(SIZE * k, HALF * k);
  g.stroke();
  g.strokeStyle = '#1BAF68';
  g.beginPath();
  g.moveTo(HALF * k, 0);
  g.lineTo(HALF * k, SIZE * k);
  g.stroke();
  return (base = c);
}

/** Peta kecil berpusat pada pemain, digambar ulang 15 kali per detik di luar React. */
export function MiniMap({ size = 148 }: { size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = c.height = size * dpr;
    const g = c.getContext('2d')!;
    const map = mapImage();
    const zoom = 1.25;
    const px = 4 / CELL;
    const paint = () => {
      const { x, z } = live.body;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = LAND[Tile.Water];
      g.fillRect(0, 0, size, size);
      g.translate(size / 2, size / 2);
      g.scale(zoom, zoom);
      g.imageSmoothingEnabled = true;
      g.drawImage(map, -(x * px) - HALF * 4, -(z * px) - HALF * 4);
      for (const p of Object.values(PLACES)) {
        const [mx, my] = [(p.x * UNIT - x) * px, (-p.y * UNIT - z) * px];
        const lim = size / 2 / zoom - 9;
        const f = Math.max(1, Math.max(Math.abs(mx), Math.abs(my)) / lim);
        g.fillStyle = f > 1 ? 'rgba(19,33,92,.55)' : '#13215C';
        g.beginPath();
        g.roundRect(mx / f - 7, my / f - 7, 14, 14, 3);
        g.fill();
        g.fillStyle = '#fff';
        g.font = '700 9.5px "Lexend Variable", sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(p.label, mx / f, my / f + 0.5);
      }
      const { players } = useOnline.getState();
      for (const id of Object.keys(players)) {
        const m = worldRoom.remotes.get(id);
        if (!m?.known) continue;
        g.fillStyle = '#7C52EC';
        g.strokeStyle = '#fff';
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc((m.x - x) * px, (m.z - z) * px, 3.6, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      // Kerucut pandang kamera dan panah pemain.
      g.save();
      g.rotate(-input.yaw);
      g.fillStyle = 'rgba(54,92,232,.2)';
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 30, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5);
      g.fill();
      g.restore();
      g.rotate(Math.PI - live.yaw);
      g.fillStyle = '#FFC524';
      g.strokeStyle = '#13215C';
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(0, -8);
      g.lineTo(6, 6);
      g.lineTo(0, 3);
      g.lineTo(-6, 6);
      g.closePath();
      g.fill();
      g.stroke();
    };
    paint();
    const timer = setInterval(() => !document.hidden && paint(), 66);
    return () => clearInterval(timer);
  }, [size]);
  return <canvas ref={ref} style={{ width: size, height: size }} className="block rounded-[8px]" aria-hidden />;
}
