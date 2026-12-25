import type { SupabaseClient } from '@supabase/supabase-js';
import { sanitizeAvatar } from '@/avatar/defaults';
import type { AvatarConfig } from '@/avatar/types';
import type { GivenAnswer, Grade } from '@/math/types';
import {
  GameError, type AnswerResult, type ChallengeResult, type ChallengeSession, type DigResult, type GameBackend, type IssuedQuestion, type LeaderboardKind, type LeaderboardRow, type PlayerState,
  type RewardResult, type StartChallenge, type Treasure,
} from '@/types/game';
import { isKnownCode } from './errors';

/** Memanggil fungsi database dan menerjemahkan kesalahannya menjadi GameError. */
export async function callRpc<T>(client: SupabaseClient, fn: string, args: Record<string, unknown> = {}): Promise<T> {
  let res;
  try {
    res = await client.rpc(fn, args);
  } catch {
    throw new GameError('NETWORK');
  }
  const { data, error } = res;
  if (!error) return data as T;
  if (isKnownCode(error.message)) throw new GameError(error.message, error.details ?? undefined);
  // PGRST202 / 42883: fungsi belum ada, artinya migrasi belum dijalankan.
  if (error.code === 'PGRST202' || error.code === '42883' || error.code === '42P01') throw new GameError('SETUP');
  if (error.code === 'PGRST301' || error.code === 'PGRST303' || /jwt/i.test(error.message)) throw new GameError('NOT_AUTHENTICATED');
  if (!error.code || /fetch|network/i.test(error.message)) throw new GameError('NETWORK');
  console.error(`RPC ${fn} gagal`, error);
  throw new GameError('UNKNOWN', error.message);
}

/** Data pemain dari database selalu dibersihkan, untuk berjaga-jaga kalau katalog item berubah. */
const tidy = (p: PlayerState): PlayerState => ({ ...p, avatar: sanitizeAvatar(p.avatar) });

export class SupabaseBackend implements GameBackend {
  readonly kind = 'online';
  constructor(private client: SupabaseClient) {}
  private rpc = <T>(fn: string, args?: Record<string, unknown>) => callRpc<T>(this.client, fn, args);
  private player = async (fn: string, args?: Record<string, unknown>) => tidy(await this.rpc<PlayerState>(fn, args));

  async loadPlayer() {
    const p = await this.rpc<PlayerState | null>('get_player');
    return p ? tidy(p) : null;
  }
  createProfile = (username: string, grade: Grade, avatar: AvatarConfig) => this.player('create_profile', { p_username: username, p_grade: grade, p_avatar: avatar });
  updateProfile = (username: string, grade: Grade) => this.player('update_profile', { p_username: username, p_grade: grade });
  saveAvatar = (avatar: AvatarConfig) => this.player('save_avatar', { p_avatar: avatar });
  async purchaseItem(itemId: string) {
    const r = await this.rpc<{ player: PlayerState; achievements: string[] }>('purchase_item', { p_item: itemId });
    return { ...r, player: tidy(r.player) };
  }
  startChallenge = ({ mode, grade, topic, difficulty }: StartChallenge) => this.rpc<ChallengeSession>('start_challenge', { p_mode: mode, p_grade: grade, p_topic: topic ?? null, p_difficulty: difficulty });
  nextQuestion = (sessionId: string) => this.rpc<IssuedQuestion>('next_question', { p_session: sessionId });
  submitAnswer = (sessionId: string, questionId: string, answer: GivenAnswer) => this.rpc<AnswerResult>('submit_answer', { p_session: sessionId, p_question: questionId, p_answer: answer });
  async completeChallenge(sessionId: string) {
    const r = await this.rpc<ChallengeResult>('complete_challenge', { p_session: sessionId });
    return { ...r, player: tidy(r.player) };
  }
  async claimDaily(taskId: string) {
    const r = await this.rpc<RewardResult>('claim_daily', { p_task: taskId });
    return { ...r, player: tidy(r.player) };
  }
  getTreasures = () => this.rpc<Treasure[]>('get_treasures');
  digTreasure = (x: number, y: number) => this.rpc<DigResult>('dig_treasure', { p_x: x, p_y: y });
  async getLeaderboard(kind: LeaderboardKind) {
    const rows = await this.rpc<LeaderboardRow[]>('get_leaderboard', { p_kind: kind, p_limit: 50 });
    return rows.map((r) => ({ ...r, avatar: sanitizeAvatar(r.avatar) }));
  }
  async deleteAccount(username: string) {
    await this.rpc('delete_account', { p_username: username });
    await this.client.auth.signOut({ scope: 'local' });
  }
}
