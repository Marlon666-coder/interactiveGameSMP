import { isOwned, isStarter, itemById, ITEMS } from '@/avatar/catalog';
import { sanitizeAvatar } from '@/avatar/defaults';
import { SLOTS, type AvatarConfig } from '@/avatar/types';
import { treasuresOfDay } from '@/game/world/treasures';
import { checkAnswer } from '@/math/check';
import type { Difficulty, GivenAnswer, Grade, Question } from '@/math/types';
import { ACHIEVEMENTS, isDone } from '@/systems/achievements';
import { DAILY_TASKS, emptyDaily, jakartaDate } from '@/systems/daily';
import { levelForXp, levelUpCoins } from '@/systems/levels';
import { difficultyForSkill, easier, GRACE_SECONDS, harder, MAX_EXTRA, nextSkill, SESSION_SIZE, sessionCoins, START_SKILL, TREASURE_REWARD, xpForAnswer } from '@/systems/rewards';
import { usernameProblem } from '@/systems/username';
import {
  GameError, type AnswerResult, type ChallengeResult, type ChallengeSession, type DigResult, type GameBackend, type IssuedQuestion, type LeaderboardRow, type PlayerState,
  type Reward, type RewardResult, type StartChallenge, type Treasure,
} from '@/types/game';

const KEY = 'mathverse:demo:v1';

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
interface Save {
  player: PlayerState;
  /** Hadiah yang sudah cair: "sumber:rujukan". */
  ledger: string[];
  /** Harta yang sudah dibuka: "tanggal:id". */
  chests: string[];
}
interface LiveSession extends ChallengeSession {
  status: 'active' | 'finished';
  current: Question | null;
  issuedAt: number;
  log: { id: string; difficulty: Difficulty; correct: boolean; xp: number }[];
  spot: number | null;
  result: Omit<ChallengeResult, 'player'> | null;
}

/**
 * Mode Demo: seluruh permainan berjalan di browser ini. Aturannya sama dengan database,
 * tetapi datanya hanya ada di perangkat ini dan bisa diubah pemakainya, jadi tidak ikut peringkat online.
 */
export class LocalBackend implements GameBackend {
  readonly kind = 'demo';
  private save: Save | null = null;
  private session: LiveSession | null = null;

  constructor(
    private store: KeyValueStore = localStorage,
    private now: () => number = Date.now,
  ) {
    try {
      const raw = store.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw) as Save;
        if (s.player?.username) this.save = { ...s, player: { ...s.player, avatar: sanitizeAvatar(s.player.avatar) } };
      }
    } catch {
      /* data rusak: mulai dari awal */
    }
  }

  private persist() {
    try {
      if (this.save) this.store.setItem(KEY, JSON.stringify(this.save));
    } catch {
      /* penyimpanan penuh atau diblokir: progres tetap jalan selama tab terbuka */
    }
  }
  private get data(): Save {
    if (!this.save) throw new GameError('PROFILE_MISSING');
    const today = jakartaDate(new Date(this.now()));
    if (this.save.player.daily.date !== today) this.save.player.daily = emptyDaily(today);
    return this.save;
  }
  private snapshot(): PlayerState {
    this.persist();
    return structuredClone(this.data.player);
  }

  async loadPlayer() {
    return this.save ? structuredClone(this.data.player) : null;
  }
  async createProfile(username: string, grade: Grade, avatar: AvatarConfig) {
    if (this.save) throw new GameError('PROFILE_EXISTS');
    const problem = usernameProblem(username);
    if (problem) throw new GameError(problem);
    this.save = {
      ledger: [],
      chests: [],
      player: {
        id: 'demo', username: username.trim(), grade, avatar, level: 1, xp: 0, coins: 0, createdAt: new Date(this.now()).toISOString(), inventory: [],
        stats: { answered: 0, correct: 0, challenges: 0, matches: 0, wins: 0, streak: 0, bestStreak: 0, fast: 0, chests: 0 },
        topics: {}, achievements: [], daily: emptyDaily(jakartaDate(new Date(this.now()))),
      },
    };
    try {
      this.checkAvatar(avatar);
    } catch (e) {
      this.save = null;
      throw e;
    }
    return this.snapshot();
  }
  async updateProfile(username: string, grade: Grade) {
    const problem = usernameProblem(username);
    if (problem) throw new GameError(problem);
    Object.assign(this.data.player, { username: username.trim(), grade });
    return this.snapshot();
  }
  private checkAvatar(avatar: AvatarConfig) {
    for (const slot of SLOTS) {
      const id = avatar[slot];
      const item = itemById(id);
      if (id && (!item || item.slot !== slot || !isOwned(item, this.data.player.inventory))) throw new GameError('ITEM_NOT_OWNED', id);
    }
  }
  async saveAvatar(avatar: AvatarConfig) {
    this.checkAvatar(avatar);
    this.data.player.avatar = sanitizeAvatar(avatar);
    return this.snapshot();
  }

  async purchaseItem(itemId: string) {
    const { player } = this.data;
    const item = itemById(itemId);
    if (!item) throw new GameError('ITEM_UNKNOWN');
    if (item.price === 0) throw new GameError('ITEM_NOT_FOR_SALE');
    if (player.inventory.includes(itemId)) throw new GameError('ITEM_OWNED');
    if (player.level < item.level) throw new GameError('LEVEL_TOO_LOW');
    if (player.coins < item.price) throw new GameError('NOT_ENOUGH_COINS');
    player.coins -= item.price;
    player.inventory.push(itemId);
    const achievements = await this.unlockAchievements();
    return { player: this.snapshot(), achievements };
  }

  private award(source: string, ref: string, xp: number, coins: number): Reward {
    const { player, ledger } = this.data;
    const key = `${source}:${ref}`;
    const levelBefore = player.level;
    if (ledger.includes(key)) return { granted: false, xp: 0, coins: 0, levelBefore, levelAfter: levelBefore, levelCoins: 0, items: [] };
    ledger.push(key);
    player.xp += xp;
    player.level = Math.max(levelBefore, levelForXp(player.xp));
    let levelCoins = 0;
    for (let l = levelBefore + 1; l <= player.level; l++) levelCoins += levelUpCoins(l);
    player.coins += coins + levelCoins;
    const items = ITEMS.filter((i) => i.price === 0 && !isStarter(i) && i.level <= player.level && !player.inventory.includes(i.id)).map((i) => i.id);
    player.inventory.push(...items);
    return { granted: true, xp, coins, levelBefore, levelAfter: player.level, levelCoins, items };
  }
  private async unlockAchievements(): Promise<string[]> {
    const { player } = this.data;
    const { topicById } = await import('@/math/topics');
    const out: string[] = [];
    for (const a of ACHIEVEMENTS) {
      if (player.achievements.some((x) => x.id === a.id)) continue;
      const grades = new Set(Object.entries(player.topics).filter(([, t]) => t.correct > 0).map(([id]) => topicById(id).grade)).size;
      if (!isDone(a, { ...player, grades })) continue;
      player.achievements.push({ id: a.id, unlockedAt: new Date(this.now()).toISOString() });
      this.award('achievement', a.id, 0, a.coins);
      out.push(a.id);
    }
    return out;
  }

  private view(s: LiveSession): ChallengeSession {
    const { id, mode, grade, topic, adaptive, difficulty, total, position, correct, streak, extra } = s;
    return { id, mode, grade, topic, adaptive, difficulty, total, position, correct, streak, extra };
  }
  private open(over: Partial<LiveSession> & Pick<LiveSession, 'mode' | 'grade' | 'difficulty' | 'total'>): ChallengeSession {
    this.session = {
      id: `demo-${this.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
      topic: null, adaptive: false, position: 0, correct: 0, streak: 0, extra: 0, status: 'active', current: null, issuedAt: 0, log: [], spot: null, result: null, ...over,
    };
    return this.view(this.session);
  }
  private live(id: string): LiveSession {
    if (!this.session || this.session.id !== id) throw new GameError('SESSION_UNKNOWN');
    return this.session;
  }

  async startChallenge({ mode, grade, topic, difficulty }: StartChallenge) {
    const { topicById } = await import('@/math/topics');
    if (mode === 'speed') return this.open({ mode, grade, difficulty: 'easy', total: SESSION_SIZE.speed });
    if (!topic || topicById(topic).grade !== grade) throw new GameError('TOPIC_UNKNOWN');
    const skill = this.data.player.topics[topic]?.skill ?? START_SKILL;
    return this.open({ mode, grade, topic, adaptive: difficulty === 'auto', difficulty: difficulty === 'auto' ? difficultyForSkill(skill) : difficulty, total: SESSION_SIZE.practice });
  }

  async nextQuestion(sessionId: string): Promise<IssuedQuestion> {
    const s = this.live(sessionId);
    if (s.status !== 'active' || s.position >= s.total) return { session: this.view(s), question: null, remaining: 0 };
    const [{ generateQuestion }, { toPublic }] = await Promise.all([import('@/math/engine'), import('@/math/dsl')]);
    if (!s.current) {
      const types = s.mode === 'speed' ? (['speed'] as const) : s.mode === 'treasure' ? (['mc', 'tf', 'fill', 'numeric', 'story'] as const) : (['mc', 'tf', 'fill', 'numeric', 'story', 'match'] as const);
      s.current = generateQuestion({ grade: s.grade, topic: s.topic ?? undefined, difficulty: s.difficulty, types }, s.log.map((l) => l.id));
      s.issuedAt = this.now();
    }
    return { session: this.view(s), question: toPublic(s.current), remaining: Math.max(0, s.current.timeLimit - (this.now() - s.issuedAt) / 1000) };
  }

  async submitAnswer(sessionId: string, questionId: string, answer: GivenAnswer): Promise<AnswerResult> {
    const s = this.live(sessionId);
    const q = s.current;
    if (s.status !== 'active' || !q || q.id !== questionId) throw new GameError('QUESTION_NOT_ACTIVE');
    const elapsed = (this.now() - s.issuedAt) / 1000;
    const late = elapsed > q.timeLimit + GRACE_SECONDS;
    const correct = !late && checkAnswer(q.kind, q.answer, answer);
    const fast = correct && elapsed <= q.timeLimit / 3;
    const xp = correct ? xpForAnswer(q.difficulty, fast) : 0;
    s.log.push({ id: q.id, difficulty: q.difficulty, correct, xp });

    const { player } = this.data;
    const st = player.stats;
    st.answered++;
    st.correct += Number(correct);
    st.fast += Number(fast);
    st.streak = correct ? st.streak + 1 : 0;
    st.bestStreak = Math.max(st.bestStreak, st.streak);
    const t = (player.topics[q.topic] ??= { answered: 0, correct: 0, skill: START_SKILL });
    t.answered++;
    t.correct += Number(correct);
    t.skill = nextSkill(t.skill, q.difficulty, correct);
    player.daily.answered++;
    player.daily.correct += Number(correct);

    let extraAdded = false;
    const before = s.difficulty;
    if (s.adaptive) {
      if (correct && s.streak + 1 >= 2) s.difficulty = harder(before);
      else if (!correct) {
        s.difficulty = easier(before);
        extraAdded = s.extra < MAX_EXTRA;
      }
    }
    s.position++;
    s.correct += Number(correct);
    s.streak = !correct || s.difficulty !== before ? 0 : s.streak + 1;
    s.total += Number(extraAdded);
    s.extra += Number(extraAdded);
    s.current = null;
    this.persist();
    return { correct, late, fast, xp, answer: q.answer, explanation: q.explanation, extraAdded, session: this.view(s) };
  }

  async completeChallenge(sessionId: string): Promise<ChallengeResult> {
    const s = this.live(sessionId);
    if (s.result) return { ...s.result, player: this.snapshot() };
    if (s.position < s.total) throw new GameError('SESSION_INCOMPLETE');
    const { player, chests } = this.data;
    let xp = s.log.reduce((a, l) => a + l.xp, 0);
    let coins = sessionCoins(s.log);
    let ref = s.id;
    if (s.mode === 'treasure') {
      ref = `${player.daily.date}:${s.spot}`;
      ({ xp, coins } = s.correct > 0 ? TREASURE_REWARD : { xp: 0, coins: 0 });
      if (s.correct > 0 && !chests.includes(ref)) {
        chests.push(ref);
        player.stats.chests++;
      }
    } else {
      player.stats.challenges++;
      if (s.topic && s.correct > 0 && !player.daily.topics.includes(s.topic)) player.daily.topics.push(s.topic);
    }
    const none: Reward = { granted: false, xp: 0, coins: 0, levelBefore: player.level, levelAfter: player.level, levelCoins: 0, items: [] };
    const reward = xp + coins > 0 ? this.award(s.mode === 'treasure' ? 'treasure' : 'challenge', ref, xp, coins) : none;
    s.status = 'finished';
    s.result = { mode: s.mode, topic: s.topic, correct: s.correct, total: s.log.length, perfect: s.log.length >= 5 && s.correct === s.log.length, reward, achievements: await this.unlockAchievements() };
    return { ...s.result, player: this.snapshot() };
  }

  async claimDaily(taskId: string): Promise<RewardResult> {
    const { player } = this.data;
    const task = DAILY_TASKS.find((t) => t.id === taskId);
    if (!task) throw new GameError('TASK_UNKNOWN');
    if (player.daily.claimed.includes(taskId)) throw new GameError('ALREADY_CLAIMED');
    if (!task.progress(player.daily).done) throw new GameError('TASK_NOT_DONE');
    player.daily.claimed.push(taskId);
    const reward = this.award('daily', `${player.daily.date}:${taskId}`, task.xp, task.coins);
    const achievements = await this.unlockAchievements();
    return { reward, achievements, player: this.snapshot() };
  }

  async getTreasures(): Promise<Treasure[]> {
    const { player, chests } = this.data;
    return treasuresOfDay(player.daily.date).map((t) => {
      const claimed = chests.includes(`${player.daily.date}:${t.id}`);
      return { id: t.id, clueX: t.clueX, clueY: t.clueY, claimed, x: claimed ? t.x : null, y: claimed ? t.y : null };
    });
  }
  async digTreasure(x: number, y: number): Promise<DigResult> {
    const { player, chests } = this.data;
    const spot = treasuresOfDay(player.daily.date).find((t) => t.x === x && t.y === y);
    if (!spot) return { found: false };
    if (chests.includes(`${player.daily.date}:${spot.id}`)) return { found: true, claimed: true };
    return { found: true, claimed: false, session: this.open({ mode: 'treasure', grade: player.grade, difficulty: player.level >= 5 ? 'medium' : 'easy', total: SESSION_SIZE.treasure, spot: spot.id }) };
  }

  /** Mode Demo tidak punya pemain lain, jadi peringkat hanya berisi pemain ini. */
  async getLeaderboard(): Promise<LeaderboardRow[]> {
    const p = this.data.player;
    return [{ id: p.id, username: p.username, level: p.level, xp: p.xp, wins: p.stats.wins, matches: p.stats.matches, avatar: p.avatar, rank: 1 }];
  }
  async deleteAccount(username: string) {
    if (username.trim().toLowerCase() !== this.data.player.username.toLowerCase()) throw new GameError('CONFIRMATION_MISMATCH');
    this.save = null;
    this.session = null;
    this.store.removeItem(KEY);
  }
}

/** Apakah perangkat ini sudah punya progres demo? */
export function hasDemoSave(): boolean {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return false;
  }
}
