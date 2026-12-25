import { create } from 'zustand';
import type { Emote } from '@/avatar/AvatarRig';
import { input } from './input';
import type { Body } from './physics';
import { mark } from './world';
import { groundAt, PLACES, toWorld, type PlaceId } from './world/terrain';
import type { Interactable } from './interact';

/** Keadaan karakter yang berubah tiap frame. Sengaja di luar React. */
export const live = {
  body: { x: 0, y: 0, z: 4.6, vx: 0, vy: 0, vz: 0, grounded: true } as Body,
  /** Arah hadap avatar (radian). */
  yaw: Math.PI,
  speed: 0,
  emote: null as Emote | null,
  /** Diisi untuk memindahkan karakter pada frame berikutnya. */
  teleport: null as { x: number; y: number; z: number; yaw: number } | null,
  /** Waktu (performance.now) sampai kontrol dibekukan, mis. saat tercebur. */
  frozenUntil: 0,
};

export interface ChestState {
  x: number;
  y: number;
  z: number;
  open: boolean;
}
interface WorldStore {
  /** Titik koordinat bulat terdekat. */
  coord: { x: number; y: number };
  near: Interactable | null;
  /** NPC yang sedang diajak bicara. */
  npc: string | null;
  chest: ChestState | null;
  splash: boolean;
  fps: number;
  /** Dunia 3D sudah tampil. */
  ready: boolean;
}
export const useWorld = create<WorldStore>(() => ({ coord: { x: 0, y: -1 }, near: null, npc: null, chest: null, splash: false, fps: 0, ready: false }));

export const playEmote = (e: Emote) => {
  live.emote = e;
};

/** Memindahkan karakter ke depan sebuah lokasi. */
export function travelTo(place: PlaceId) {
  if (place === 'plaza') {
    const s = mark('spawn');
    live.teleport = { x: s.x, y: s.y, z: s.z, yaw: s.yaw };
    input.yaw = 0;
    return;
  }
  const m = mark(`pintu:${place}`);
  const goal = toWorld(PLACES[place].x, PLACES[place].y);
  const yaw = Math.atan2(goal.x - m.x, goal.z - m.z);
  live.teleport = { x: m.x, y: groundAt(m.x, m.z), z: m.z, yaw };
  // Kamera berada di belakang karakter.
  input.yaw = yaw + Math.PI;
  input.pitch = 0.28;
}
