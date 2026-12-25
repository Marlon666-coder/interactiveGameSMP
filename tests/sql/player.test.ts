import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEFAULT_AVATAR, equip } from '@/avatar/defaults';
import { ITEMS } from '@/avatar/catalog';
import { treasuresOfDay } from '@/game/world/treasures';
import { checkAnswer, parseNumber } from '@/math/check';
import type { AnswerKey, AnswerKind, Difficulty, GivenAnswer } from '@/math/types';
import { ACHIEVEMENTS } from '@/systems/achievements';
import { DAILY_TASKS } from '@/systems/daily';
import { levelForXp, levelUpCoins, xpForLevel } from '@/systems/levels';
import { BASE_COINS, BASE_XP, difficultyForSkill, nextSkill, sessionCoins, xpForAnswer } from '@/systems/rewards';
import { usernameProblem } from '@/systems/username';
import type { AnswerResult, ChallengeResult, ChallengeSession, DigResult, IssuedQuestion, PlayerState, RewardResult, Treasure } from '@/types/game';
import { createTestDb, type TestDb } from './database';

let db: TestDb;
let seq = 0;
async function newPlayer(over: { coins?: number; xp?: number; grade?: number } = {}) {
  const uid = await db.addUser();
  await db.rpc(uid, 'create_profile', { p_username: `Siswa${++seq}`, p_grade: over.grade ?? 7, p_avatar: DEFAULT_AVATAR });
  if (over.coins) await db.admin.query('update profiles set coins = $1 where id = $2', [over.coins, uid]);
  return uid;
}
const player = (uid: string) => db.rpc<PlayerState>(uid, 'get_player');
const keyOf = async (id: string) => (await db.admin.query('select kind, correct_answer from math_questions where id = $1', [id])).rows[0] as { kind: AnswerKind; correct_answer: AnswerKey };
const rightAnswer = (kind: AnswerKind, key: AnswerKey): GivenAnswer => (kind === 'number' ? String((key as { v: number }).v).replace('.', ',') : kind === 'text' ? (key as string[])[0]! : (key as GivenAnswer));
const wrongAnswer = (kind: AnswerKind, key: AnswerKey): GivenAnswer => (kind === 'choice' ? ((key as number) + 1) % 4 : kind === 'boolean' ? !key : kind === 'match' ? [...(key as number[])].reverse() : '−987654');
/** jsonb kosong perlu ditulis sebagai teks 'null' supaya tidak menjadi NULL SQL. */
const J = (v: unknown) => JSON.stringify(v);

async function play(uid: string, session: ChallengeSession, right: (i: number) => boolean) {
  const log: { difficulty: Difficulty; correct: boolean; fast: boolean; extra: boolean }[] = [];
  for (let i = 0; ; i++) {
    const next = await db.rpc<IssuedQuestion>(uid, 'next_question', { p_session: session.id });
    if (!next.question) return log;
    const { kind, correct_answer } = await keyOf(next.question.id);
    const ok = right(i);
    const res = await db.rpc<AnswerResult>(uid, 'submit_answer', { p_session: session.id, p_question: next.question.id, p_answer: J(ok ? rightAnswer(kind, correct_answer) : wrongAnswer(kind, correct_answer)) });
    expect(res.correct, `${kind} ${J(correct_answer)}`).toBe(ok);
    log.push({ difficulty: next.question.difficulty, correct: ok, fast: res.fast, extra: res.extraAdded });
  }
}
const start = (uid: string, over: Record<string, unknown> = {}) => db.rpc<ChallengeSession>(uid, 'start_challenge', { p_mode: 'practice', p_grade: 7, p_topic: 'plsv', p_difficulty: 'easy', ...over });

beforeAll(async () => {
  db = await createTestDb();
});
afterAll(() => db?.close());

describe('aturan yang sama dengan aplikasi', () => {
  it('kurva level cocok untuk XP 0 sampai 260.000', async () => {
    const { rows } = await db.admin.query('select g as xp, private.level_for_xp(g) as l from generate_series(0, 260000, 37) g');
    for (const r of rows) expect(r.l, `xp ${r.xp}`).toBe(levelForXp(r.xp));
    for (const l of [1, 2, 3, 4, 5, 50, 99, 100]) {
      const { rows: x } = await db.admin.query('select private.xp_for_level($1) as x, private.level_for_xp(private.xp_for_level($1)) as back, private.level_up_coins($1) as c', [l]);
      expect(x[0]).toEqual({ x: xpForLevel(l), back: l, c: levelUpCoins(l) });
    }
  });
  it('contoh kurva dari rancangan: 0, 100, 250, 450, 700', () => expect([1, 2, 3, 4, 5].map(xpForLevel)).toEqual([0, 100, 250, 450, 700]));

  it('pembacaan angka cocok', async () => {
    const samples = ['12', '-7', '−7', '2,5', '2.5', '1.500', '1.250.000', 'Rp15.000', 'rp 2.500', '3/4', '-1/2', '1 1/2', '-2 3/4', '0.125', '0,125', '25 cm', '60°', '30%', '1.234,5', ' 8 ', '', 'abc', '3/0', '1/2/3', '--4', '2,3,4', '-', '.5', '5.', '1.5000', '12.345.67', '007', '1e5', '1 000', '5 m²', '10 / 4', '٣'];
    for (const s of samples) {
      const { rows } = await db.admin.query('select private.parse_number($1)::float8 as n', [s]);
      const mine = parseNumber(s);
      if (mine === null) expect(rows[0].n, `"${s}"`).toBeNull();
      else expect(rows[0].n, `"${s}"`).toBeCloseTo(mine, 9);
    }
  });

  it('hadiah, kemampuan, dan kesulitan adaptif cocok', async () => {
    for (const d of ['easy', 'medium', 'hard'] as const) {
      const { rows } = await db.admin.query('select private.base_xp($1) as xp, private.base_coins($1) as coins', [d]);
      expect(rows[0]).toEqual({ xp: BASE_XP[d], coins: BASE_COINS[d] });
      for (let s = 0; s <= 100; s += 3) for (const ok of [true, false]) {
        const { rows: k } = await db.admin.query('select private.next_skill($1, $2, $3) as n, private.difficulty_for_skill($1) as d', [s, d, ok]);
        expect(k[0], `${s} ${d} ${ok}`).toEqual({ n: nextSkill(s, d, ok), d: difficultyForSkill(s) });
      }
    }
  });

  it('aturan nama pemain cocok', async () => {
    const names = ['Rani', 'ra', '1Rani', 'Rani_07', 'a'.repeat(17), 'Rani Putri', 'b4bi_lucu', 'K0nt0l', 'Basuki', 'Nazira', 'Dicky', 'asu', 'asu99', 'Admin1', 'Pasundan', 'MATHVERSE', 'x_y', 'Ashita', 'shit'];
    for (const n of names) {
      const err = await db.admin.query('select private.clean_username($1)', [n]).then(() => null, (e: Error) => e.message);
      expect(err, n).toBe(usernameProblem(n));
    }
  });

  it('seluruh bank soal: kunci diterima dan jawaban salah ditolak database', async () => {
    const { rows } = await db.admin.query<{ id: string; kind: AnswerKind; correct_answer: AnswerKey }>('select id, kind, correct_answer from math_questions');
    expect(rows.length).toBeGreaterThan(1000);
    const cases = rows.flatMap((r) => [{ ...r, given: rightAnswer(r.kind, r.correct_answer), ok: true }, { ...r, given: wrongAnswer(r.kind, r.correct_answer), ok: false }]);
    const { rows: out } = await db.admin.query('select private.check_answer(c.kind, c.key, c.given) as ok from unnest($1::text[], $2::jsonb[], $3::jsonb[]) with ordinality as c (kind, key, given, n) order by n', [cases.map((c) => c.kind), cases.map((c) => J(c.correct_answer)), cases.map((c) => J(c.given))]);
    out.forEach((o, i) => {
      expect(o.ok, `${cases[i]!.id} ${J(cases[i]!.given)}`).toBe(cases[i]!.ok);
      expect(checkAnswer(cases[i]!.kind, cases[i]!.correct_answer, cases[i]!.given)).toBe(cases[i]!.ok);
    });
  });
  it('setiap materi dan kesulitan punya minimal 6 soal', async () => {
    const { rows } = await db.admin.query("select t.id, d, count(q.id)::int as n from topics t cross join unnest(array['easy','medium','hard']) d left join math_questions q on q.topic = t.id and q.difficulty = d and q.type <> 'speed' group by 1, 2");
    expect(rows).toHaveLength(96);
    for (const r of rows) expect(r.n, `${r.id} ${r.d}`).toBeGreaterThanOrEqual(6);
  });
});

describe('keamanan', () => {
  it('pengunjung tanpa login tidak bisa memanggil RPC atau membaca data pemain', async () => {
    await expect(db.rpc(null, 'get_player')).rejects.toThrow(/permission denied/);
    await expect(db.as(null, 'select * from profiles')).rejects.toThrow(/permission denied/);
    await expect(db.as(null, 'select * from math_questions')).rejects.toThrow(/permission denied/);
    expect(await db.as(null, 'select * from topics')).toHaveLength(32);
  });
  it('pemain tidak bisa mengubah koin, level, atau inventorinya langsung', async () => {
    const uid = await newPlayer();
    for (const sql of [
      'update profiles set coins = 99999',
      'update profiles set level = 100, xp = 999999',
      `insert into player_inventory (player_id, item_id) values ('${uid}', 'mahkota-emas')`,
      `insert into reward_ledger (player_id, source, ref, coins) values ('${uid}', 'daily', 'x', 9999)`,
      `insert into player_achievements (player_id, achievement_id) values ('${uid}', 'champion')`,
      'update player_stats set wins = 99',
      'delete from player_progress',
      "update items set price = 0 where id = 'mahkota-emas'",
    ]) await expect(db.as(uid, sql), sql).rejects.toThrow(/permission denied/);
    expect((await player(uid)).coins).toBe(0);
  });
  it('kunci jawaban, titik harta, dan sesi tidak bisa dibaca', async () => {
    const uid = await newPlayer();
    for (const t of ['math_questions', 'treasure_spots', 'challenge_sessions', 'match_questions', 'match_answers']) await expect(db.as(uid, `select * from ${t}`), t).rejects.toThrow(/permission denied/);
  });
  it('fungsi internal tidak bisa dipanggil', async () => {
    const uid = await newPlayer();
    await expect(db.as(uid, "select private.award($1, 'daily', 'curang', 1000, 1000)", [uid])).rejects.toThrow(/permission denied/);
    await expect(db.as(uid, 'select private.player_state($1)', [uid])).rejects.toThrow(/permission denied/);
  });
  it('pemain hanya melihat datanya sendiri', async () => {
    const [a, b] = [await newPlayer(), await newPlayer()];
    expect(await db.as(a, 'select id from profiles')).toEqual([{ id: a }]);
    expect(await db.as(b, 'select player_id from player_stats')).toEqual([{ player_id: b }]);
  });
  it('semua tabel publik memakai RLS', async () => {
    const { rows } = await db.admin.query("select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'private') and c.relkind = 'r' and not c.relrowsecurity");
    expect(rows).toEqual([]);
  });
  it('semua fungsi security definer mengunci search_path', async () => {
    const { rows } = await db.admin.query("select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'private') and p.prosecdef and not coalesce(array_to_string(p.proconfig, ','), '') like '%search_path=%'");
    expect(rows).toEqual([]);
  });
});

describe('profil dan avatar', () => {
  it('membuat profil sekali dan menolak nama yang sudah dipakai', async () => {
    const [a, b] = [await db.addUser(), await db.addUser()];
    const p = await db.rpc<PlayerState>(a, 'create_profile', { p_username: 'NamaUnik', p_grade: 8, p_avatar: DEFAULT_AVATAR });
    expect(p).toMatchObject({ username: 'NamaUnik', grade: 8, level: 1, xp: 0, coins: 0, inventory: [], avatar: DEFAULT_AVATAR });
    await expect(db.rpc(a, 'create_profile', { p_username: 'Lain', p_grade: 8, p_avatar: DEFAULT_AVATAR })).rejects.toThrow('PROFILE_EXISTS');
    await expect(db.rpc(b, 'create_profile', { p_username: 'namaunik', p_grade: 8, p_avatar: DEFAULT_AVATAR })).rejects.toThrow('USERNAME_TAKEN');
    await expect(db.rpc(b, 'create_profile', { p_username: 'NamaB', p_grade: 6, p_avatar: DEFAULT_AVATAR })).rejects.toThrow('GRADE_INVALID');
  });
  it('avatar hanya boleh memakai item yang dimiliki dan slot yang benar', async () => {
    const uid = await newPlayer({ coins: 1000 });
    await expect(db.rpc(uid, 'save_avatar', { p_avatar: equip(DEFAULT_AVATAR, 'mahkota-emas') })).rejects.toThrow('ITEM_NOT_OWNED');
    await expect(db.rpc(uid, 'save_avatar', { p_avatar: { ...DEFAULT_AVATAR, hat: 'rambut-bob' } })).rejects.toThrow('ITEM_NOT_OWNED');
    await expect(db.rpc(uid, 'save_avatar', { p_avatar: { ...DEFAULT_AVATAR, skin: 'red;' } })).rejects.toThrow('AVATAR_INVALID');
    await expect(db.rpc(uid, 'save_avatar', { p_avatar: { ...DEFAULT_AVATAR, hair: null } })).rejects.toThrow('AVATAR_INVALID');
    await db.rpc(uid, 'purchase_item', { p_item: 'mahkota-emas' });
    const next = { ...equip(DEFAULT_AVATAR, 'mahkota-emas'), sisipan: '<script>' } as typeof DEFAULT_AVATAR;
    const saved = await db.rpc<PlayerState>(uid, 'save_avatar', { p_avatar: next });
    expect(saved.avatar).toEqual(equip(DEFAULT_AVATAR, 'mahkota-emas'));
    expect((await player(uid)).avatar.hat).toBe('mahkota-emas');
  });
  it('menghapus akun membutuhkan nama yang cocok dan membersihkan semua data', async () => {
    const uid = await newPlayer({ coins: 100 });
    const { username } = await player(uid);
    await expect(db.rpc(uid, 'delete_account', { p_username: 'salah' })).rejects.toThrow('CONFIRMATION_MISMATCH');
    await db.rpc(uid, 'delete_account', { p_username: username });
    expect((await db.admin.query('select 1 from profiles where id = $1', [uid])).rowCount).toBe(0);
    expect((await db.admin.query('select 1 from auth.users where id = $1', [uid])).rowCount).toBe(0);
  });
});

describe('toko', () => {
  it('mengurangi koin, mencatat kepemilikan, dan menolak pembelian ulang', async () => {
    const uid = await newPlayer({ coins: 120 });
    const { player: p } = await db.rpc<{ player: PlayerState }>(uid, 'purchase_item', { p_item: 'topi-bisbol' });
    expect(p.coins).toBe(70);
    expect(p.inventory).toEqual(['topi-bisbol']);
    await expect(db.rpc(uid, 'purchase_item', { p_item: 'topi-bisbol' })).rejects.toThrow('ITEM_OWNED');
    await expect(db.rpc(uid, 'purchase_item', { p_item: 'mahkota-emas' })).rejects.toThrow('NOT_ENOUGH_COINS');
    await expect(db.rpc(uid, 'purchase_item', { p_item: 'kaos-polos' })).rejects.toThrow('ITEM_NOT_FOR_SALE');
    await expect(db.rpc(uid, 'purchase_item', { p_item: 'jaket-penjelajah' })).rejects.toThrow('ITEM_NOT_FOR_SALE');
    await expect(db.rpc(uid, 'purchase_item', { p_item: 'tidak-ada' })).rejects.toThrow('ITEM_UNKNOWN');
    expect((await player(uid)).coins).toBe(70);
  });
  it('klik beli berkali-kali secara bersamaan hanya membeli satu', async () => {
    const uid = await newPlayer({ coins: 1000 });
    const out = await Promise.allSettled(Array.from({ length: 8 }, () => db.rpc(uid, 'purchase_item', { p_item: 'topi-koki' })));
    expect(out.filter((o) => o.status === 'fulfilled')).toHaveLength(1);
    expect((await player(uid)).coins).toBe(900);
  });
  it('dua pembelian bersamaan tidak membuat saldo negatif', async () => {
    const uid = await newPlayer({ coins: 100 });
    const ids = ['topi-koki', 'topi-caping', 'rambut-spiky', 'rambut-kribo'];
    const out = await Promise.allSettled(ids.map((p_item) => db.rpc(uid, 'purchase_item', { p_item })));
    expect(out.filter((o) => o.status === 'fulfilled')).toHaveLength(1);
    expect((await player(uid)).coins).toBe(0);
  });
  it('harga di database sama dengan katalog aplikasi', async () => {
    const { rows } = await db.admin.query('select id, price, level_required, slot, rarity from items order by position');
    expect(rows).toEqual(ITEMS.map((i) => ({ id: i.id, price: i.price, level_required: i.level, slot: i.slot, rarity: i.rarity })));
  });
  it('pencapaian Collector terbuka setelah 10 item', async () => {
    const uid = await newPlayer({ coins: 5000 });
    const cheap = ITEMS.filter((i) => i.price > 0 && i.price <= 100).slice(0, 10);
    let last: string[] = [];
    for (const i of cheap) last = (await db.rpc<{ achievements: string[] }>(uid, 'purchase_item', { p_item: i.id })).achievements;
    expect(last).toEqual(['collector']);
  });
});

describe('tantangan', () => {
  it('lima soal benar memberi XP dan koin sesuai aturan, tepat satu kali', async () => {
    const uid = await newPlayer();
    const s = await start(uid, { p_difficulty: 'medium' });
    const log = await play(uid, s, () => true);
    expect(log).toHaveLength(5);
    const res = await db.rpc<ChallengeResult>(uid, 'complete_challenge', { p_session: s.id });
    const xp = log.reduce((a, l) => a + xpForAnswer(l.difficulty, l.fast), 0);
    const coins = sessionCoins(log);
    expect(coins).toBe(25);
    expect(res.reward).toMatchObject({ granted: true, xp, coins });
    expect(res).toMatchObject({ correct: 5, total: 5, perfect: true });
    expect(res.achievements).toContain('first-step');
    const bonus = ACHIEVEMENTS.filter((a) => res.achievements.includes(a.id)).reduce((a, x) => a + x.coins, 0);
    expect(res.player).toMatchObject({ xp, coins: coins + res.reward.levelCoins + bonus, level: levelForXp(xp) });

    const again = await db.rpc<ChallengeResult>(uid, 'complete_challenge', { p_session: s.id });
    expect(again.player.coins).toBe(res.player.coins);
    expect(again.player.xp).toBe(res.player.xp);
    const race = await Promise.allSettled(Array.from({ length: 5 }, () => db.rpc(uid, 'complete_challenge', { p_session: s.id })));
    expect(race.every((r) => r.status === 'fulfilled')).toBe(true);
    expect((await player(uid)).coins).toBe(res.player.coins);
  });

  it('hadiah tidak cair sebelum semua soal dijawab, dan sesi orang lain tidak bisa dipakai', async () => {
    const [uid, other] = [await newPlayer(), await newPlayer()];
    const s = await start(uid);
    await expect(db.rpc(uid, 'complete_challenge', { p_session: s.id })).rejects.toThrow('SESSION_INCOMPLETE');
    await expect(db.rpc(other, 'next_question', { p_session: s.id })).rejects.toThrow('SESSION_UNKNOWN');
    await expect(db.rpc(other, 'complete_challenge', { p_session: s.id })).rejects.toThrow('SESSION_UNKNOWN');
  });

  it('soal dikirim tanpa kunci, dan memuat ulang tidak mengganti soal atau waktu', async () => {
    const uid = await newPlayer();
    const s = await start(uid);
    const a = await db.rpc<IssuedQuestion>(uid, 'next_question', { p_session: s.id });
    expect(Object.keys(a.question!)).not.toContain('answer');
    expect(J(a)).not.toMatch(/correct_answer|explanation/);
    await db.admin.query("update challenge_sessions set issued_at = issued_at - interval '10 seconds' where id = $1", [s.id]);
    const b = await db.rpc<IssuedQuestion>(uid, 'next_question', { p_session: s.id });
    expect(b.question!.id).toBe(a.question!.id);
    expect(b.remaining).toBeLessThan(a.remaining - 9);
  });

  it('jawaban terlambat dihitung salah walaupun isinya benar', async () => {
    const uid = await newPlayer();
    const s = await start(uid);
    const { question } = await db.rpc<IssuedQuestion>(uid, 'next_question', { p_session: s.id });
    const { kind, correct_answer } = await keyOf(question!.id);
    await db.admin.query("update challenge_sessions set issued_at = now() - interval '10 minutes' where id = $1", [s.id]);
    const res = await db.rpc<AnswerResult>(uid, 'submit_answer', { p_session: s.id, p_question: question!.id, p_answer: J(rightAnswer(kind, correct_answer)) });
    expect(res).toMatchObject({ correct: false, late: true, xp: 0 });
    expect(res.explanation.length).toBeGreaterThan(0);
    await expect(db.rpc(uid, 'submit_answer', { p_session: s.id, p_question: question!.id, p_answer: J(rightAnswer(kind, correct_answer)) })).rejects.toThrow('QUESTION_NOT_ACTIVE');
  });

  it('mode adaptif menaikkan kesulitan setelah dua benar', async () => {
    const uid = await newPlayer();
    const log = await play(uid, await start(uid, { p_difficulty: 'auto' }), () => true);
    expect(log.map((l) => l.difficulty)).toEqual(['easy', 'easy', 'medium', 'medium', 'hard']);
  });
  it('mode adaptif menurunkan kesulitan dan menambah soal latihan saat salah', async () => {
    const uid = await newPlayer();
    await db.admin.query("insert into player_topic_stats (player_id, topic, skill) values ($1, 'plsv', 90)", [uid]);
    const log = await play(uid, await start(uid, { p_difficulty: 'auto' }), () => false);
    expect(log.map((l) => l.difficulty)).toEqual(['hard', 'medium', 'easy', 'easy', 'easy', 'easy', 'easy']);
    expect(log.filter((l) => l.extra)).toHaveLength(2);
  });
  it('satu sesi tidak mengulang bentuk soal yang sama', async () => {
    const uid = await newPlayer({ grade: 8 });
    const s = await start(uid, { p_grade: 8, p_topic: 'pythagoras', p_difficulty: 'medium' });
    await play(uid, s, () => true);
    const { rows } = await db.admin.query('select count(distinct q.id)::int as soal from player_progress p join math_questions q on q.id = p.question_id where p.session_id = $1', [s.id]);
    expect(rows[0].soal).toBe(5);
  });
  it('mode kilat berisi 10 soal kilat campuran', async () => {
    const uid = await newPlayer({ grade: 9 });
    const s = await start(uid, { p_mode: 'speed', p_grade: 9, p_topic: null });
    expect(s.total).toBe(10);
    await play(uid, s, (i) => i % 2 === 0);
    const { rows } = await db.admin.query("select bool_and(q.type = 'speed') as kilat, count(distinct q.topic)::int as materi from player_progress p join math_questions q on q.id = p.question_id where p.session_id = $1", [s.id]);
    expect(rows[0].kilat).toBe(true);
    expect(rows[0].materi).toBeGreaterThan(5);
  });
  it('semua salah tidak memberi hadiah', async () => {
    const uid = await newPlayer();
    const s = await start(uid);
    await play(uid, s, () => false);
    const res = await db.rpc<ChallengeResult>(uid, 'complete_challenge', { p_session: s.id });
    expect(res.reward).toMatchObject({ granted: false, xp: 0, coins: 0 });
    // Pencapaian pertama tetap terbuka karena tantangannya selesai.
    expect(res.player.coins).toBe(20);
  });
  it('memulai sesi baru menutup sesi lama', async () => {
    const uid = await newPlayer();
    const s = await start(uid);
    const { question } = await db.rpc<IssuedQuestion>(uid, 'next_question', { p_session: s.id });
    const { kind, correct_answer } = await keyOf(question!.id);
    await db.rpc(uid, 'submit_answer', { p_session: s.id, p_question: question!.id, p_answer: J(rightAnswer(kind, correct_answer)) });
    await start(uid);
    await expect(db.rpc(uid, 'complete_challenge', { p_session: s.id })).rejects.toThrow('SESSION_CLOSED');
  });
});

describe('level, misi harian, dan harta', () => {
  it('naik beberapa level sekaligus memberi koin tiap level dan item hadiah level', async () => {
    const uid = await newPlayer();
    const { rows } = await db.admin.query("select private.award($1, 'challenge', 'uji', $2, 7) as r", [uid, xpForLevel(15)]);
    let coins = 0;
    for (let l = 2; l <= 15; l++) coins += levelUpCoins(l);
    expect(rows[0].r).toMatchObject({ granted: true, levelBefore: 1, levelAfter: 15, levelCoins: coins });
    expect(rows[0].r.items.sort()).toEqual(['jaket-penjelajah', 'jejak-petir', 'sayap-kubus']);
    const p = await player(uid);
    expect(p).toMatchObject({ level: 15, coins: coins + 7 });
    const { rows: again } = await db.admin.query("select private.award($1, 'challenge', 'uji', 500, 500) as r", [uid]);
    expect(again[0].r.granted).toBe(false);
    expect((await player(uid)).coins).toBe(p.coins);
    await db.rpc(uid, 'save_avatar', { p_avatar: equip(DEFAULT_AVATAR, 'jaket-penjelajah') });
  });

  it('misi harian hanya bisa diklaim setelah selesai dan satu kali', async () => {
    const uid = await newPlayer();
    await expect(db.rpc(uid, 'claim_daily', { p_task: 'soal5' })).rejects.toThrow('TASK_NOT_DONE');
    for (const topic of ['plsv', 'pecahan', 'himpunan']) {
      const s = await start(uid, { p_topic: topic });
      await play(uid, s, () => true);
      await db.rpc(uid, 'complete_challenge', { p_session: s.id });
    }
    const before = await player(uid);
    expect(before.daily).toMatchObject({ answered: 15, correct: 15, wins: 0 });
    expect([...before.daily.topics].sort()).toEqual(['himpunan', 'pecahan', 'plsv']);
    for (const t of DAILY_TASKS.filter((t) => !t.online)) {
      expect(t.progress(before.daily).done, t.id).toBe(true);
      const res = await db.rpc<RewardResult>(uid, 'claim_daily', { p_task: t.id });
      expect(res.reward).toMatchObject({ xp: t.xp, coins: t.coins, granted: true });
      await expect(db.rpc(uid, 'claim_daily', { p_task: t.id })).rejects.toThrow('ALREADY_CLAIMED');
    }
    await expect(db.rpc(uid, 'claim_daily', { p_task: 'menang1' })).rejects.toThrow('TASK_NOT_DONE');
    await expect(db.rpc(uid, 'claim_daily', { p_task: 'bebas' })).rejects.toThrow('TASK_UNKNOWN');
  });

  it('harta dibuka di koordinat yang tepat dengan menjawab satu soal, sekali sehari', async () => {
    const uid = await newPlayer();
    const list = await db.rpc<Treasure[]>(uid, 'get_treasures');
    expect(list).toHaveLength(3);
    expect(list.every((t) => t.x === null && !t.claimed)).toBe(true);
    const { rows } = await db.admin.query('select x, y from private.treasures_today()');
    expect(await db.rpc<DigResult>(uid, 'dig_treasure', { p_x: 99, p_y: 99 })).toEqual({ found: false });
    const dig = () => db.rpc<{ found: true; claimed: boolean; session: ChallengeSession }>(uid, 'dig_treasure', { p_x: rows[0].x, p_y: rows[0].y });

    const wrong = await dig();
    await play(uid, wrong.session, () => false);
    expect((await db.rpc<ChallengeResult>(uid, 'complete_challenge', { p_session: wrong.session.id })).reward.coins).toBe(0);
    const right = await dig();
    await play(uid, right.session, () => true);
    const res = await db.rpc<ChallengeResult>(uid, 'complete_challenge', { p_session: right.session.id });
    expect(res.reward).toMatchObject({ granted: true, xp: 25, coins: 20 });
    expect(res.player.stats.chests).toBe(1);
    expect(await dig()).toEqual({ found: true, claimed: true });
    expect((await db.rpc<Treasure[]>(uid, 'get_treasures')).filter((t) => t.claimed)).toHaveLength(1);
    expect(treasuresOfDay('2026-01-01')).toHaveLength(3);
  });
});

describe('peringkat', () => {
  it('mengurutkan pemain dan selalu menyertakan pemanggil', async () => {
    const uid = await newPlayer();
    const top = await newPlayer();
    await db.admin.query('update profiles set xp = 900000, level = 100 where id = $1', [top]);
    const rows = await db.rpc<{ id: string; rank: number; username: string }[]>(uid, 'get_leaderboard', { p_kind: 'xp', p_limit: 1 });
    expect(rows[0]).toMatchObject({ id: top, rank: 1 });
    expect(rows.some((r) => r.id === uid)).toBe(true);
    expect(J(rows)).not.toMatch(/coins|email/);
    await expect(db.rpc(uid, 'get_leaderboard', { p_kind: 'coins' })).rejects.toThrow('KIND_INVALID');
  });
});
