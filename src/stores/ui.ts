import type { ReactNode } from 'react';
import { create } from 'zustand';

export type ToastKind = 'info' | 'good' | 'bad' | 'coin';
export interface Toast {
  id: number;
  kind: ToastKind;
  text: string;
}
export type Celebration =
  | { kind: 'level'; from: number; to: number; coins: number; items: string[] }
  | { kind: 'achievement'; id: string };
export interface ConfirmOptions {
  title: string;
  body?: ReactNode;
  confirmText: string;
  cancelText?: string;
  tone?: 'normal' | 'danger';
}

interface UiStore {
  toasts: Toast[];
  celebrations: Celebration[];
  confirm: (ConfirmOptions & { resolve(ok: boolean): void }) | null;
  /** Panel yang sedang menahan perayaan, mis. animasi hasil tantangan. */
  holdCelebrations: boolean;
}
export const useUi = create<UiStore>(() => ({ toasts: [], celebrations: [], confirm: null, holdCelebrations: false }));

let nextId = 1;
export function toast(text: string, kind: ToastKind = 'info', ms = 3800) {
  const id = nextId++;
  // Pesan yang sama tidak ditumpuk.
  useUi.setState((s) => ({ toasts: [...s.toasts.filter((t) => t.text !== text), { id, kind, text }].slice(-4) }));
  setTimeout(() => dismissToast(id), ms);
}
export const dismissToast = (id: number) => useUi.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));

/** Menambah perayaan. Naik level selalu didahulukan dari kartu pencapaian yang masih mengantre. */
export function celebrate(items: Celebration[]) {
  if (!items.length) return;
  useUi.setState((s) => {
    const all = [...s.celebrations, ...items];
    return { celebrations: [...all.filter((c) => c.kind === 'level'), ...all.filter((c) => c.kind !== 'level')] };
  });
}
export const nextCelebration = () => useUi.setState((s) => ({ celebrations: s.celebrations.slice(1) }));
export const holdCelebrations = (hold: boolean) => useUi.setState({ holdCelebrations: hold });

/** Dialog konfirmasi. Mengembalikan true kalau pemain menyetujui. */
export function askConfirm(options: ConfirmOptions): Promise<boolean> {
  useUi.getState().confirm?.resolve(false);
  return new Promise((resolve) => {
    useUi.setState({
      confirm: {
        ...options,
        resolve(ok) {
          useUi.setState({ confirm: null });
          resolve(ok);
        },
      },
    });
  });
}
