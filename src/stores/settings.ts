import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type Quality = 'auto' | 'low' | 'medium' | 'high';
export interface Settings {
  master: number;
  music: number;
  sfx: number;
  quality: Quality;
  showFps: boolean;
  sensitivity: number;
  invertY: boolean;
  /** Berlari tanpa menahan Shift. */
  autoRun: boolean;
  nameTags: boolean;
  reduceMotion: boolean;
}
interface SettingsStore extends Settings {
  set(patch: Partial<Settings>): void;
  reset(): void;
}
const prefersCalm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const DEFAULT_SETTINGS: Settings = {
  master: 0.8, music: 0.5, sfx: 0.8, quality: 'auto', showFps: false, sensitivity: 1, invertY: false, autoRun: false, nameTags: true, reduceMotion: prefersCalm,
};

export const useSettings = create<SettingsStore>()(
  persist((set) => ({ ...DEFAULT_SETTINGS, set: (patch) => set(patch), reset: () => set(DEFAULT_SETTINGS) }), {
    name: 'mathverse:settings',
    version: 1,
    storage: createJSONStorage(() => localStorage),
    partialize: ({ set: _s, reset: _r, ...rest }) => rest,
  }),
);
