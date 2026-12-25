import { create } from 'zustand';
import type { AvatarConfig } from '@/avatar/types';

export interface RemoteInfo {
  id: string;
  username: string;
  level: number;
  avatar: AvatarConfig;
}
export interface LogLine {
  id: number;
  who: string | null;
  text: string;
}
export type LinkStatus = 'off' | 'connecting' | 'online' | 'reconnecting' | 'failed';
interface OnlineStore {
  status: LinkStatus;
  /** Nama dunia yang sedang ditempati, mis. "umum-1" atau kode dunia kelas. */
  world: string | null;
  self: string | null;
  /** Pemain lain yang benar-benar terhubung ke dunia ini. */
  players: Record<string, RemoteInfo>;
  bubbles: Record<string, { id: number; text: string }>;
  log: LogLine[];
}
export const useOnline = create<OnlineStore>(() => ({ status: 'off', world: null, self: null, players: {}, bubbles: {}, log: [] }));

let seq = 0;
const LOG_LIMIT = 30;
export function pushLog(who: string | null, text: string) {
  const line = { id: ++seq, who, text };
  useOnline.setState((s) => ({ log: [...s.log.slice(1 - LOG_LIMIT), line] }));
}
export function showBubble(playerId: string, text: string) {
  const id = ++seq;
  useOnline.setState((s) => ({ bubbles: { ...s.bubbles, [playerId]: { id, text } } }));
  setTimeout(() => {
    useOnline.setState((s) => {
      if (s.bubbles[playerId]?.id !== id) return s;
      const { [playerId]: _gone, ...rest } = s.bubbles;
      return { bubbles: rest };
    });
  }, 4600);
}
