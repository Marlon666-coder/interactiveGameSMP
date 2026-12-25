import type { AvatarConfig } from '@/avatar/types';
import type { AnswerKey, Difficulty, GivenAnswer, Grade, PublicQuestion } from '@/math/types';

export interface PlayerStats {
  answered: number;
  correct: number;
  challenges: number;
  matches: number;
  wins: number;
  streak: number;
  bestStreak: number;
  /** Jawaban benar dalam sepertiga batas waktu. */
  fast: number;
  chests: number;
}
export interface TopicStat {
  answered: number;
  correct: number;
  /** 0-100, menentukan kesulitan awal mode adaptif. */
  skill: number;
}
export interface DailyState {
  date: string;
  answered: number;
  correct: number;
  wins: number;
  topics: string[];
  claimed: string[];
}
export interface PlayerState {
  id: string;
  username: string;
  grade: Grade;
  avatar: AvatarConfig;
  level: number;
  xp: number;
  coins: number;
  createdAt: string;
  /** Id item yang dibeli atau didapat dari level (item gratis tidak dicatat). */
  inventory: string[];
  stats: PlayerStats;
  topics: Record<string, TopicStat>;
  achievements: { id: string; unlockedAt: string }[];
  daily: DailyState;
}

/** Hasil pencairan hadiah. */
export interface Reward {
  granted: boolean;
  xp: number;
  coins: number;
  levelBefore: number;
  levelAfter: number;
  levelCoins: number;
  /** Item yang terbuka karena naik level. */
  items: string[];
}

export type ChallengeMode = 'practice' | 'speed' | 'treasure';
export interface ChallengeSession {
  id: string;
  mode: ChallengeMode;
  grade: Grade;
  topic: string | null;
  adaptive: boolean;
  difficulty: Difficulty;
  total: number;
  position: number;
  correct: number;
  streak: number;
  extra: number;
}
export interface IssuedQuestion {
  session: ChallengeSession;
  question: PublicQuestion | null;
  /** Sisa waktu dalam detik. */
  remaining: number;
}
export interface AnswerResult {
  correct: boolean;
  late: boolean;
  fast: boolean;
  xp: number;
  answer: AnswerKey;
  explanation: string[];
  extraAdded: boolean;
  session: ChallengeSession;
}
export interface ChallengeResult {
  mode: ChallengeMode;
  topic: string | null;
  correct: number;
  total: number;
  perfect: boolean;
  reward: Reward;
  achievements: string[];
  player: PlayerState;
}
export interface RewardResult {
  reward: Reward;
  achievements: string[];
  player: PlayerState;
}
export interface StartChallenge {
  mode: 'practice' | 'speed';
  grade: Grade;
  topic?: string;
  difficulty: Difficulty | 'auto';
}
export interface Treasure {
  id: number;
  clueX: string;
  clueY: string;
  claimed: boolean;
  x: number | null;
  y: number | null;
}
export type DigResult = { found: false } | { found: true; claimed: true } | { found: true; claimed: false; session: ChallengeSession };

export type LeaderboardKind = 'level' | 'xp' | 'wins';
export interface LeaderboardRow {
  id: string;
  username: string;
  level: number;
  xp: number;
  wins: number;
  matches: number;
  avatar: AvatarConfig;
  rank: number;
}

/**
 * Semua operasi yang mengubah data pemain. Ada dua pelaksana: LocalBackend (Mode Demo, di perangkat ini)
 * dan SupabaseBackend (online, divalidasi database). Tampilan tidak pernah menghitung hadiah sendiri.
 */
export interface GameBackend {
  readonly kind: 'demo' | 'online';
  loadPlayer(): Promise<PlayerState | null>;
  createProfile(username: string, grade: Grade, avatar: AvatarConfig): Promise<PlayerState>;
  updateProfile(username: string, grade: Grade): Promise<PlayerState>;
  saveAvatar(avatar: AvatarConfig): Promise<PlayerState>;
  purchaseItem(itemId: string): Promise<{ player: PlayerState; achievements: string[] }>;
  startChallenge(options: StartChallenge): Promise<ChallengeSession>;
  nextQuestion(sessionId: string): Promise<IssuedQuestion>;
  submitAnswer(sessionId: string, questionId: string, answer: GivenAnswer): Promise<AnswerResult>;
  completeChallenge(sessionId: string): Promise<ChallengeResult>;
  claimDaily(taskId: string): Promise<RewardResult>;
  getTreasures(): Promise<Treasure[]>;
  digTreasure(x: number, y: number): Promise<DigResult>;
  getLeaderboard(kind: LeaderboardKind): Promise<LeaderboardRow[]>;
  deleteAccount(username: string): Promise<void>;
}

/** Kesalahan yang dikenal, dengan kode yang sama di mode demo dan database. */
export class GameError extends Error {
  constructor(
    readonly code: string,
    readonly detail?: string,
  ) {
    super(code);
    this.name = 'GameError';
  }
}
