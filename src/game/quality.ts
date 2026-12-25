import { create } from 'zustand';
import { useSettings } from '@/stores/settings';

export type Level = 'low' | 'medium' | 'high';
export interface Preset {
  dpr: [number, number];
  shadows: boolean;
  shadowSize: number;
  detail: 'low' | 'high';
  clouds: number;
  antialias: boolean;
}
export const PRESETS: Record<Level, Preset> = {
  low: { dpr: [0.6, 1], shadows: false, shadowSize: 512, detail: 'low', clouds: 7, antialias: false },
  medium: { dpr: [0.8, 1.5], shadows: true, shadowSize: 1024, detail: 'high', clouds: 12, antialias: true },
  high: { dpr: [1, 2], shadows: true, shadowSize: 2048, detail: 'high', clouds: 16, antialias: true },
};

function guess(): Level {
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch) return cores >= 8 && memory >= 6 ? 'medium' : 'low';
  return cores <= 2 || memory <= 2 ? 'low' : 'medium';
}

interface AutoStore {
  level: Level;
  /** 1 = resolusi penuh; turun kalau perangkat masih kesulitan di grafik rendah. */
  scale: number;
}
const useAuto = create<AutoStore>(() => ({ level: 'medium', scale: 1 }));
let guessed = false;

export function useQuality(): Preset & { level: Level; scale: number } {
  if (!guessed) {
    guessed = true;
    useAuto.setState({ level: guess() });
  }
  const chosen = useSettings((s) => s.quality);
  const auto = useAuto();
  const level = chosen === 'auto' ? auto.level : chosen;
  return { ...PRESETS[level], level, scale: chosen === 'auto' ? auto.scale : 1 };
}

let slow = 0;
/** Dipanggil tiap detik dengan FPS terakhir. Pada mode otomatis, grafik diturunkan kalau terus tersendat. */
export function reportFps(fps: number) {
  if (useSettings.getState().quality !== 'auto' || document.hidden) return;
  slow = fps < 32 ? slow + 1 : Math.max(0, slow - 1);
  if (slow < 4) return;
  slow = 0;
  const { level, scale } = useAuto.getState();
  if (level === 'high') useAuto.setState({ level: 'medium' });
  else if (level === 'medium') useAuto.setState({ level: 'low' });
  else if (scale > 0.6) useAuto.setState({ scale: scale - 0.2 });
}

let webgl: boolean | null = null;
/** Apakah browser ini bisa menampilkan dunia 3D? */
export function hasWebGL(): boolean {
  if (webgl !== null) return webgl;
  // ?tanpa3d=1 dipakai untuk menguji tampilan cadangan.
  if (new URLSearchParams(window.location.search).has('tanpa3d')) return (webgl = false);
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    webgl = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webgl = false;
  }
  return webgl;
}
