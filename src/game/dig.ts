import { sfx } from '@/audio/engine';
import { fmt } from '@/math/format';
import { errorMessage } from '@/services/errors';
import { useChallenge } from '@/stores/challenge';
import { backend } from '@/stores/session';
import { toast } from '@/stores/ui';
import { live, playEmote, useWorld } from './live';
import { worldData } from './world';
import { Tile, tileAt, toWorld } from './world/terrain';

let busy = false;
let misses = 0;
export const point = (x: number, y: number) => `(${fmt(x)}, ${fmt(y)})`;

/** Menggali di titik koordinat terdekat. Kalau tepat, peti muncul dan soalnya dibuka. */
export async function dig(navigate: (path: string) => void) {
  if (busy) return;
  const { coord } = useWorld.getState();
  const spot = toWorld(coord.x, coord.y);
  if (tileAt(spot.x, spot.z) === Tile.Water) return toast('Titik ini laut. Peti harta hanya terkubur di daratan.', 'info');
  busy = true;
  live.frozenUntil = performance.now() + 750;
  playEmote('pikir');
  sfx('gali');
  try {
    const [r] = await Promise.all([backend().digTreasure(coord.x, coord.y), new Promise((done) => setTimeout(done, 700))]);
    if (!r.found) {
      misses++;
      toast(misses % 3 === 0 ? `Tidak ada peti di ${point(coord.x, coord.y)}. Hitung ulang petunjuknya: kali dan bagi dulu, baru tambah dan kurang.` : `Tidak ada peti di ${point(coord.x, coord.y)}.`, 'info');
      return;
    }
    if (r.claimed) return toast(`Peti di ${point(coord.x, coord.y)} sudah kamu buka hari ini.`, 'info');
    misses = 0;
    showChest(spot.x, spot.z);
    sfx('peti');
    playEmote('sorak');
    toast('Ketemu! Jawab satu soal untuk membuka petinya.', 'good');
    useChallenge.setState({ treasure: r.session });
    setTimeout(() => navigate('/dunia/harta'), 1300);
  } catch (e) {
    toast(errorMessage(e), 'bad');
  } finally {
    busy = false;
  }
}

function showChest(x: number, z: number) {
  const b = live.body;
  const world = worldData().collision;
  // Mundurkan karakter kalau berdiri tepat di atas peti.
  const d = Math.hypot(b.x - x, b.z - z);
  if (d < 1.9) {
    const a = d > 0.2 ? Math.atan2(b.x - x, b.z - z) : live.yaw + Math.PI;
    for (const turn of [0, 0.8, -0.8, 1.6, -1.6, 3.1]) {
      const [nx, nz] = [x + Math.sin(a + turn) * 2, z + Math.cos(a + turn) * 2];
      if (world.blocked(nx, b.y, nz) || tileAt(nx, nz) === Tile.Water) continue;
      live.teleport = { x: nx, y: b.y, z: nz, yaw: Math.atan2(x - nx, z - nz) };
      break;
    }
  }
  useWorld.setState({ chest: { x, z, y: world.floorAt(x, z, b.y + 2, 0.3), open: false } });
}
export function openChest() {
  const { chest } = useWorld.getState();
  if (!chest) return;
  useWorld.setState({ chest: { ...chest, open: true } });
  setTimeout(() => useWorld.setState((s) => (s.chest?.x === chest.x && s.chest.z === chest.z ? { chest: null } : s)), 9000);
}
