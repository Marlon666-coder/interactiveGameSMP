import { sfx } from '@/audio/engine';
import { toast } from '@/stores/ui';
import { live, playEmote, useWorld } from './live';
import { NPCS } from './npcs';
import { mark } from './world';
import type { Mark } from './world/WorldBuilder';

export interface Interactable {
  id: string;
  /** Tulisan pada tombol aksi. */
  label: string;
  radius: number;
  at: Mark;
  act: { t: 'npc'; id: string } | { t: 'open'; path: string } | { t: 'bell' };
  /** Portal: terbuka sendiri saat dilewati. */
  portal?: boolean;
}

let list: Interactable[] | null = null;
export function interactables(): readonly Interactable[] {
  if (list) return list;
  const open = (name: string, label: string, path: string, radius = 2.6): Interactable => ({ id: name, label, radius, at: mark(name), act: { t: 'open', path } });
  list = [
    ...NPCS.map((n): Interactable => ({ id: `npc:${n.id}`, label: `Bicara dengan ${n.name}`, radius: 3, at: mark(`npc:${n.id}`), act: { t: 'npc', id: n.id } })),
    ...[7, 8, 9].map((g): Interactable => ({ ...open(`portal:${g}`, `Masuk kelas ${g}`, `/dunia/akademi?kelas=${g}`, 2.4), portal: true })),
    open('papan-harian', 'Baca misi harian', '/dunia/harian'),
    open('cermin', 'Bercermin di Avatar Studio', '/dunia/studio'),
    open('manekin:1', 'Lihat koleksi toko', '/dunia/toko', 3.4),
    open('manekin:2', 'Lihat koleksi toko', '/dunia/toko', 3.4),
    open('konsol', 'Buka konsol Math Battle', '/dunia/arena', 3.6),
    open('papan-peringkat', 'Lihat peringkat', '/dunia/peringkat', 3),
    { id: 'lonceng', label: 'Bunyikan lonceng', radius: 2.8, at: mark('lonceng'), act: { t: 'bell' } },
  ];
  return list;
}

/** Objek terdekat yang bisa diajak berinteraksi. */
export function nearest(x: number, y: number, z: number): Interactable | null {
  let best: Interactable | null = null;
  let bestD = Infinity;
  for (const it of interactables()) {
    const d = Math.hypot(it.at.x - x, it.at.z - z);
    if (d < it.radius && Math.abs(it.at.y - y) < 2.4 && d < bestD) {
      best = it;
      bestD = d;
    }
  }
  return best;
}

export function interact(it: Interactable, navigate: (path: string) => void) {
  if (it.act.t === 'npc') {
    sfx('buka');
    useWorld.setState({ npc: it.act.id });
  } else if (it.act.t === 'open') {
    sfx(it.portal ? 'portal' : 'buka');
    navigate(it.act.path);
  } else {
    sfx('lonceng');
    playEmote('sorak');
    live.speed = 0;
    toast('Teng! 1 + 2 + 4 + 8 + … + 256 = 511 = 2⁹ − 1. Coba buktikan!', 'good', 6000);
  }
}
