import { describe, expect, it } from 'vitest';
import { DEFAULT_AVATAR, equip } from '@/avatar/defaults';
import { treasuresOfDay } from '@/game/world/treasures';
import type { AnswerKey, GivenAnswer, PublicQuestion } from '@/math/types';
import { LocalBackend, type KeyValueStore } from '@/services/localBackend';
import { jakartaDate } from '@/systems/daily';
import type { ChallengeSession } from '@/types/game';

function memory(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}
const clock = { t: Date.UTC(2026, 11, 25, 3) };
async function player(store = memory()) {
  const b = new LocalBackend(store, () => clock.t);
  await b.createProfile('Rani', 7, DEFAULT_AVATAR);
  return { b, store };
}
/** Kunci jawaban tidak pernah dikirim, jadi uji membacanya dari dalam. */
const key = (b: LocalBackend) => (b as unknown as { session: { current: { kind: string; answer: AnswerKey } } }).session.current;
function right(b: LocalBackend): GivenAnswer {
  const { kind, answer } = key(b);
  return kind === 'number' ? String((answer as { v: number }).v).replace('.', ',') : kind === 'text' ? (answer as string[])[0]! : (answer as GivenAnswer);
}
function wrong(b: LocalBackend): GivenAnswer {
  const { kind, answer } = key(b);
  return kind === 'choice' ? ((answer as number) + 1) % 4 : kind === 'boolean' ? !answer : kind === 'match' ? [...(answer as number[])].reverse() : '−987654';
}
async function play(b: LocalBackend, s: ChallengeSession, ok: (i: number) => boolean) {
  const seen: PublicQuestion[] = [];
  for (let i = 0; ; i++) {
    const { question } = await b.nextQuestion(s.id);
    if (!question) return seen;
    seen.push(question);
    expect(JSON.stringify(question)).not.toMatch(/"answer"|"explanation"/);
    const r = await b.submitAnswer(s.id, question.id, ok(i) ? right(b) : wrong(b));
    expect(r.correct).toBe(ok(i));
  }
}

describe('Mode Demo', () => {
  it('menyimpan progres dan memuatnya kembali', async () => {
    const { b, store } = await player();
    const s = await b.startChallenge({ mode: 'practice', grade: 7, topic: 'plsv', difficulty: 'hard' });
    await play(b, s, () => true);
    const res = await b.completeChallenge(s.id);
    expect(res.reward).toMatchObject({ granted: true, coins: 40 });
    expect(res.achievements).toContain('first-step');
    const again = await b.completeChallenge(s.id);
    expect(again.player).toEqual(res.player);
    const loaded = await new LocalBackend(store, () => clock.t).loadPlayer();
    expect(loaded).toEqual(res.player);
  });
  it('tidak memberi hadiah sebelum selesai atau saat semua salah', async () => {
    const { b } = await player();
    const s = await b.startChallenge({ mode: 'practice', grade: 7, topic: 'plsv', difficulty: 'easy' });
    await expect(b.completeChallenge(s.id)).rejects.toThrow('SESSION_INCOMPLETE');
    await play(b, s, () => false);
    expect((await b.completeChallenge(s.id)).reward).toMatchObject({ granted: false, xp: 0, coins: 0 });
  });
  it('mode adaptif naik, turun, dan menambah latihan', async () => {
    const { b } = await player();
    const up = await play(b, await b.startChallenge({ mode: 'practice', grade: 7, topic: 'plsv', difficulty: 'auto' }), () => true);
    expect(up.map((q) => q.difficulty)).toEqual(['easy', 'easy', 'medium', 'medium', 'hard']);
    const down = await play(b, await b.startChallenge({ mode: 'practice', grade: 7, topic: 'plsv', difficulty: 'auto' }), () => false);
    expect(down).toHaveLength(7);
    expect(down.at(-1)!.difficulty).toBe('easy');
  });
  it('jawaban terlambat dihitung salah', async () => {
    const { b } = await player();
    const s = await b.startChallenge({ mode: 'practice', grade: 7, topic: 'plsv', difficulty: 'easy' });
    const { question } = await b.nextQuestion(s.id);
    clock.t += 600_000;
    expect((await b.nextQuestion(s.id)).remaining).toBe(0);
    expect(await b.submitAnswer(s.id, question!.id, right(b))).toMatchObject({ correct: false, late: true, xp: 0 });
  });
  it('mode kilat memakai 10 soal kilat', async () => {
    const { b } = await player();
    const qs = await play(b, await b.startChallenge({ mode: 'speed', grade: 9, difficulty: 'auto' }), () => true);
    expect(qs).toHaveLength(10);
    expect(qs.every((q) => q.type === 'speed' && q.grade === 9)).toBe(true);
  });
  it('toko: saldo, kepemilikan, dan avatar', async () => {
    const { b } = await player();
    await expect(b.purchaseItem('topi-bisbol')).rejects.toThrow('NOT_ENOUGH_COINS');
    for (let i = 0; i < 2; i++) {
      const s = await b.startChallenge({ mode: 'practice', grade: 7, topic: 'plsv', difficulty: 'hard' });
      await play(b, s, () => true);
      await b.completeChallenge(s.id);
    }
    const before = (await b.loadPlayer())!.coins;
    const { player: p } = await b.purchaseItem('topi-bisbol');
    expect(p.coins).toBe(before - 50);
    await expect(b.purchaseItem('topi-bisbol')).rejects.toThrow('ITEM_OWNED');
    await expect(b.saveAvatar(equip(DEFAULT_AVATAR, 'mahkota-emas'))).rejects.toThrow('ITEM_NOT_OWNED');
    expect((await b.saveAvatar(equip(DEFAULT_AVATAR, 'topi-bisbol'))).avatar.hat).toBe('topi-bisbol');
  });
  it('misi harian sekali klaim dan disetel ulang keesokan harinya', async () => {
    const { b } = await player();
    await play(b, await b.startChallenge({ mode: 'practice', grade: 7, topic: 'plsv', difficulty: 'easy' }), () => true);
    expect((await b.claimDaily('soal5')).reward).toMatchObject({ granted: true, xp: 20, coins: 15 });
    await expect(b.claimDaily('soal5')).rejects.toThrow('ALREADY_CLAIMED');
    await expect(b.claimDaily('menang1')).rejects.toThrow('TASK_NOT_DONE');
    clock.t += 86_400_000;
    expect((await b.loadPlayer())!.daily).toMatchObject({ answered: 0, claimed: [] });
    await expect(b.claimDaily('soal5')).rejects.toThrow('TASK_NOT_DONE');
  });
  it('harta: koordinat salah, benar, lalu sudah diambil', async () => {
    const { b } = await player();
    const [spot] = treasuresOfDay(jakartaDate(new Date(clock.t)));
    expect(await b.digTreasure(99, 99)).toEqual({ found: false });
    const dig = await b.digTreasure(spot!.x, spot!.y);
    if (!dig.found || dig.claimed) throw new Error('harta tidak ditemukan');
    await play(b, dig.session, () => true);
    expect((await b.completeChallenge(dig.session.id)).reward).toMatchObject({ xp: 25, coins: 20 });
    expect(await b.digTreasure(spot!.x, spot!.y)).toEqual({ found: true, claimed: true });
    expect((await b.getTreasures()).find((t) => t.id === spot!.id)).toMatchObject({ claimed: true, x: spot!.x });
  });
  it('menghapus data demo', async () => {
    const { b, store } = await player();
    await expect(b.deleteAccount('Budi')).rejects.toThrow('CONFIRMATION_MISMATCH');
    await b.deleteAccount('rani');
    expect(store.data.size).toBe(0);
    expect(await b.loadPlayer()).toBeNull();
  });
});
