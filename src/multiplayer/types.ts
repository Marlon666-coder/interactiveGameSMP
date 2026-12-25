import type { AvatarConfig } from '@/avatar/types';
import type { AnswerKey, GivenAnswer, Grade, PublicQuestion } from '@/math/types';

export type RoomPhase = 'lobby' | 'countdown' | 'question' | 'reveal' | 'finished';

export interface RoomPlayer {
  id: string;
  username: string;
  level: number;
  avatar: AvatarConfig;
  ready: boolean;
  score: number;
  correct: number;
  answered: boolean;
  online: boolean;
  left: boolean;
}
export interface MatchResultRow {
  playerId: string;
  username: string;
  level: number;
  avatar: AvatarConfig;
  score: number;
  correct: number;
  rank: number;
  xp: number;
  coins: number;
}
/** Keadaan room dari server (fungsi room_state). Semua waktu dalam milidetik epoch menurut jam server. */
export interface RoomState {
  serverNow: number;
  room: {
    id: string;
    code: string;
    status: 'lobby' | 'playing' | 'finished' | 'closed';
    phase: RoomPhase;
    grade: Grade | null;
    maxPlayers: number;
    round: number;
    hostId: string | null;
    index: number;
    total: number;
    startedAt: number | null;
    endsAt: number | null;
  };
  players: RoomPlayer[];
  question: PublicQuestion | null;
  myAnswer: GivenAnswer | null;
  reveal: { answer: AnswerKey; explanation: string[]; answers: Record<string, { correct: boolean; points: number }> } | null;
  results: MatchResultRow[] | null;
}
