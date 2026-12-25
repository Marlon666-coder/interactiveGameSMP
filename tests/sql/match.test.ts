import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEFAULT_AVATAR } from '@/avatar/defaults';
import type { AnswerKey, AnswerKind, GivenAnswer } from '@/math/types';
import type { RoomState } from '@/multiplayer/types';
import { MATCH_COINS, MATCH_XP } from '@/systems/rewards';
import type { PlayerState } from '@/types/game';
import { createTestDb, type TestDb } from './database';

let db: TestDb;
let seq = 0;
const J = (v: unknown) => JSON.stringify(v);
async function newPlayer() {
  const uid = await db.addUser();
  await db.rpc(uid, 'create_profile', { p_username: `Pemain${++seq}`, p_grade: 8, p_avatar: DEFAULT_AVATAR });
  return uid;
}
const state = (uid: string, room: string) => db.rpc<RoomState>(uid, 'room_state', { p_room: room });
const player = (uid: string) => db.rpc<PlayerState>(uid, 'get_player');
/** Memajukan waktu room: menggeser batas fase ke masa lalu. */
const expire = (room: string) => db.admin.query("update match_rooms set phase_ends_at = now() - interval '5 seconds' where id = $1", [room]);
/** Membuat pemain tampak terputus. */
const vanish = (room: string, uid: string, seconds = 40) => db.admin.query("update private.match_heartbeats set seen_at = now() - $3 * interval '1 second' where room_id = $1 and player_id = $2", [room, uid, seconds]);

async function lobby(n: number, max = 8) {
  const players = await Promise.all(Array.from({ length: n }, newPlayer));
  const room = await db.rpc<{ id: string; code: string }>(players[0]!, 'create_room', { p_grade: 8, p_max: max });
  for (const p of players.slice(1)) {
    await db.rpc(p, 'join_room', { p_code: room.code });
    await db.rpc(p, 'set_ready', { p_room: room.id, p_ready: true });
  }
  return { players, room };
}
async function begin(n: number) {
  const l = await lobby(n);
  await db.rpc(l.players[0]!, 'start_match', { p_room: l.room.id });
  await expire(l.room.id);
  expect((await state(l.players[0]!, l.room.id)).room).toMatchObject({ phase: 'question', index: 0 });
  return l;
}
async function answer(uid: string, room: string, index: number, right: boolean) {
  const { rows } = await db.admin.query<{ kind: AnswerKind; correct_answer: AnswerKey }>('select m.kind, m.correct_answer from match_questions q join match_rooms r on r.id = q.room_id and r.round = q.round join math_questions m on m.id = q.question_id where q.room_id = $1 and q.idx = $2', [room, index]);
  const { kind, correct_answer: key } = rows[0]!;
  const good: GivenAnswer = kind === 'number' ? String((key as { v: number }).v).replace('.', ',') : kind === 'text' ? (key as string[])[0]! : (key as GivenAnswer);
  const bad: GivenAnswer = kind === 'choice' ? ((key as number) + 1) % 4 : kind === 'boolean' ? !key : '−987654';
  await db.rpc(uid, 'submit_match_answer', { p_room: room, p_index: index, p_answer: J(right ? good : bad) });
}

beforeAll(async () => {
  db = await createTestDb();
});
afterAll(() => db?.close());

describe('lobby', () => {
  it('membuat room, bergabung dengan kode, dan melihat daftar pemain', async () => {
    const [a, b] = [await newPlayer(), await newPlayer()];
    const room = await db.rpc<{ id: string; code: string }>(a, 'create_room', { p_grade: null, p_max: 4 });
    expect(room.code).toMatch(/^[A-Z2-9]{6}$/);
    await db.rpc(b, 'join_room', { p_code: ` ${room.code.toLowerCase()} ` });
    const s = await state(b, room.id);
    expect(s.room).toMatchObject({ code: room.code, status: 'lobby', hostId: a, maxPlayers: 4, total: 10 });
    expect(s.players.map((p) => [p.id, p.ready, p.online])).toEqual([[a, true, true], [b, false, true]]);
    expect(s.players[0]!.avatar).toEqual(DEFAULT_AVATAR);
    await expect(db.rpc(b, 'join_room', { p_code: 'ZZZZZZ' })).rejects.toThrow('ROOM_UNKNOWN');
  });
  it('orang luar tidak bisa melihat isi room', async () => {
    const { room } = await lobby(2);
    const c = await newPlayer();
    await expect(state(c, room.id)).rejects.toThrow('NOT_A_MEMBER');
    expect(await db.as(c, 'select id from match_rooms')).toEqual([]);
  });
  it('room penuh menolak pemain tambahan, juga saat banyak yang masuk bersamaan', async () => {
    const host = await newPlayer();
    const room = await db.rpc<{ id: string; code: string }>(host, 'create_room', { p_grade: 7, p_max: 3 });
    const crowd = await Promise.all(Array.from({ length: 7 }, newPlayer));
    const out = await Promise.allSettled(crowd.map((p) => db.rpc(p, 'join_room', { p_code: room.code })));
    expect(out.filter((o) => o.status === 'fulfilled')).toHaveLength(2);
    for (const o of out) if (o.status === 'rejected') expect(o.reason.message).toBe('ROOM_FULL');
    expect((await state(host, room.id)).players).toHaveLength(3);
  });
  it('pertandingan hanya bisa dimulai host saat semua siap dan minimal dua pemain', async () => {
    const [a, b] = [await newPlayer(), await newPlayer()];
    const room = await db.rpc<{ id: string; code: string }>(a, 'create_room', { p_grade: 8, p_max: 8 });
    await expect(db.rpc(a, 'start_match', { p_room: room.id })).rejects.toThrow('NEED_MORE_PLAYERS');
    await db.rpc(b, 'join_room', { p_code: room.code });
    await expect(db.rpc(a, 'start_match', { p_room: room.id })).rejects.toThrow('NOT_ALL_READY');
    await db.rpc(b, 'set_ready', { p_room: room.id, p_ready: true });
    await expect(db.rpc(b, 'start_match', { p_room: room.id })).rejects.toThrow('NOT_HOST');
    await db.rpc(a, 'start_match', { p_room: room.id });
    expect((await state(b, room.id)).room).toMatchObject({ status: 'playing', phase: 'countdown', round: 1 });
    await expect(db.rpc(await newPlayer(), 'join_room', { p_code: room.code })).rejects.toThrow('MATCH_STARTED');
  });
  it('host yang keluar digantikan, dan room kosong ditutup', async () => {
    const { players, room } = await lobby(3);
    await db.rpc(players[0]!, 'leave_room', { p_room: room.id });
    const s = await state(players[1]!, room.id);
    expect(s.room.hostId).toBe(players[1]);
    expect(s.players).toHaveLength(2);
    await db.rpc(players[1]!, 'leave_room', { p_room: room.id });
    await db.rpc(players[2]!, 'leave_room', { p_room: room.id });
    await expect(db.rpc(players[0]!, 'join_room', { p_code: room.code })).rejects.toThrow('ROOM_UNKNOWN');
  });
  it('host yang terputus digantikan pemain yang masih online', async () => {
    const { players, room } = await lobby(3);
    await vanish(room.id, players[0]!, 40);
    expect((await state(players[2]!, room.id)).room.hostId).toBe(players[1]);
  });
  it('pemain yang lama terputus dikeluarkan dari lobby', async () => {
    const { players, room } = await lobby(3);
    await vanish(room.id, players[2]!, 90);
    expect((await state(players[0]!, room.id)).players.map((p) => p.id)).toEqual(players.slice(0, 2));
  });
  it('host bisa mengeluarkan pemain, pemain biasa tidak', async () => {
    const { players, room } = await lobby(3);
    await expect(db.rpc(players[1]!, 'kick_player', { p_room: room.id, p_player: players[2] })).rejects.toThrow('NOT_HOST');
    await db.rpc(players[0]!, 'kick_player', { p_room: room.id, p_player: players[2] });
    await expect(state(players[2]!, room.id)).rejects.toThrow('NOT_A_MEMBER');
  });
  it('masuk ke room lain otomatis keluar dari room lama', async () => {
    const { players, room } = await lobby(2);
    await db.rpc(players[1]!, 'create_room', { p_grade: 7, p_max: 4 });
    expect((await state(players[0]!, room.id)).players).toHaveLength(1);
  });
});

describe('Math Battle', () => {
  it('semua pemain mendapat soal yang sama tanpa kunci jawaban', async () => {
    const { players, room } = await begin(3);
    const views = await Promise.all(players.map((p) => state(p, room.id)));
    expect(new Set(views.map((v) => v.question!.id)).size).toBe(1);
    expect(views[0]!.reveal).toBeNull();
    expect(J(views)).not.toMatch(/correct_answer|explanation/);
    const { rows } = await db.admin.query('select m.difficulty, m.type, m.kind from match_questions q join math_questions m on m.id = q.question_id where q.room_id = $1 order by q.idx', [room.id]);
    expect(rows.map((r) => r.difficulty)).toEqual(['easy', 'easy', 'easy', 'easy', 'medium', 'medium', 'medium', 'medium', 'hard', 'hard']);
    expect(rows.every((r) => !['speed', 'match'].includes(r.type))).toBe(true);
  });

  it('hasil baru dibuka setelah semua menjawab; poin mengikuti kecepatan', async () => {
    const { players, room } = await begin(2);
    const [a, b] = players as [string, string];
    await answer(a, room.id, 0, true);
    let s = await state(b, room.id);
    expect(s.room.phase).toBe('question');
    expect(s.players.find((p) => p.id === a)!.answered).toBe(true);
    expect(s.reveal).toBeNull();
    await expect(answer(a, room.id, 0, true)).rejects.toThrow('ALREADY_ANSWERED');
    // Pemain kedua menjawab benar setelah 30 detik.
    await db.admin.query("update match_rooms set phase_started_at = phase_started_at - interval '30 seconds', phase_ends_at = phase_ends_at - interval '30 seconds' where id = $1", [room.id]);
    await answer(b, room.id, 0, true);
    s = await state(b, room.id);
    expect(s.room.phase).toBe('reveal');
    expect(s.reveal!.answers[a]).toMatchObject({ correct: true });
    expect(s.reveal!.answers[a]!.points).toBeGreaterThanOrEqual(149);
    expect(s.reveal!.answers[b]!.points).toBeGreaterThanOrEqual(123);
    expect(s.reveal!.answers[b]!.points).toBeLessThanOrEqual(125);
    expect(s.reveal!.explanation.length).toBeGreaterThan(0);
    await expect(answer(a, room.id, 0, true)).rejects.toThrow('QUESTION_CLOSED');
  });

  it('pertandingan penuh: peringkat, hadiah sekali cair, statistik, dan tanding ulang', async () => {
    const { players, room } = await begin(3);
    const [a, b, c] = players as [string, string, string];
    for (let i = 0; i < 10; i++) {
      await answer(a, room.id, i, true);
      await answer(b, room.id, i, i < 5);
      await answer(c, room.id, i, false);
      expect((await state(a, room.id)).room).toMatchObject({ phase: 'reveal', index: i });
      await expire(room.id);
      await state(b, room.id);
    }
    const s = await state(a, room.id);
    expect(s.room).toMatchObject({ status: 'finished', phase: 'finished' });
    expect(s.results!.map((r) => [r.playerId, r.rank, r.correct, r.xp, r.coins])).toEqual([
      [a, 1, 10, MATCH_XP[0] + 40, MATCH_COINS[0]],
      [b, 2, 5, MATCH_XP[1] + 20, MATCH_COINS[1]],
      [c, 3, 0, 0, 0],
    ]);
    const [pa, pc] = [await player(a), await player(c)];
    expect(pa.stats).toMatchObject({ matches: 1, wins: 1, answered: 10, correct: 10 });
    expect(pa.daily.wins).toBe(1);
    expect(pa.achievements.map((x) => x.id).sort()).toEqual(['champion', 'math-beginner', 'social-player']);
    expect(pc.stats).toMatchObject({ matches: 1, wins: 0, answered: 10, correct: 0 });

    // Memanggil ulang berkali-kali tidak menambah hadiah.
    await Promise.all(Array.from({ length: 6 }, () => state(a, room.id)));
    await db.admin.query('select private.finalize_match($1)', [room.id]);
    expect((await player(a)).coins).toBe(pa.coins);

    await expect(db.rpc(b, 'rematch', { p_room: room.id })).rejects.toThrow('NOT_HOST');
    await db.rpc(a, 'rematch', { p_room: room.id });
    const again = await state(b, room.id);
    expect(again.room).toMatchObject({ status: 'lobby', index: -1 });
    expect(again.players.map((p) => [p.score, p.correct])).toEqual([[0, 0], [0, 0], [0, 0]]);
  });

  it('dua pemain menjawab terakhir secara bersamaan tidak menggandakan apa pun', async () => {
    const { players, room } = await begin(2);
    for (let i = 0; i < 10; i++) {
      await Promise.all(players.map((p) => answer(p, room.id, i, true)));
      await expire(room.id);
      await Promise.all([...players, ...players].map((p) => state(p, room.id)));
    }
    const { rows } = await db.admin.query("select count(*)::int as n from reward_ledger where source = 'match' and ref like $1", [`${room.id}:%`]);
    expect(rows[0].n).toBe(2);
    expect((await db.admin.query('select count(*)::int as n from match_results where room_id = $1', [room.id])).rows[0].n).toBe(2);
  });

  it('waktu habis memajukan soal walaupun belum semua menjawab', async () => {
    const { players, room } = await begin(2);
    await expire(room.id);
    expect((await state(players[0]!, room.id)).room).toMatchObject({ phase: 'reveal', index: 0 });
    await expire(room.id);
    expect((await state(players[1]!, room.id)).room).toMatchObject({ phase: 'question', index: 1 });
    await expect(answer(players[0]!, room.id, 0, true)).rejects.toThrow('QUESTION_CLOSED');
  });

  it('pemain yang terputus tidak menahan pertandingan dan bisa kembali', async () => {
    const { players, room } = await begin(3);
    await vanish(room.id, players[2]!);
    await answer(players[0]!, room.id, 0, true);
    await answer(players[1]!, room.id, 0, true);
    const s = await state(players[0]!, room.id);
    expect(s.room.phase).toBe('reveal');
    expect(s.players.find((p) => p.id === players[2])).toMatchObject({ online: false, left: false });
    expect(await db.rpc(players[2]!, 'my_room')).toMatchObject({ id: room.id, status: 'playing' });
    await expire(room.id);
    await state(players[2]!, room.id);
    await answer(players[2]!, room.id, 1, true);
    expect((await state(players[0]!, room.id)).players.find((p) => p.id === players[2])).toMatchObject({ online: true, correct: 1 });
  });

  it('host keluar di tengah pertandingan: permainan lanjut dan yang keluar tidak mendapat hadiah', async () => {
    const { players, room } = await begin(3);
    const [a, b, c] = players as [string, string, string];
    await answer(a, room.id, 0, true);
    await db.rpc(a, 'leave_room', { p_room: room.id });
    await expect(db.rpc(a, 'join_room', { p_code: room.code })).rejects.toThrow('MATCH_LEFT');
    for (let i = 0; i < 10; i++) {
      await answer(b, room.id, i, true);
      await answer(c, room.id, i, i > 6);
      await expire(room.id);
      await state(b, room.id);
    }
    const s = await state(b, room.id);
    expect(s.room.hostId).toBe(b);
    expect(s.results!.map((r) => [r.playerId, r.rank, r.coins > 0])).toEqual([[b, 1, true], [c, 2, true], [a, 3, false]]);
    expect((await player(a)).stats).toMatchObject({ matches: 0, wins: 0 });
    expect((await player(b)).stats.wins).toBe(1);
  });

  it('menang tanpa lawan yang menjawab tidak memberi hadiah', async () => {
    const { players, room } = await begin(2);
    await db.rpc(players[1]!, 'leave_room', { p_room: room.id });
    for (let i = 0; i < 10; i++) {
      await answer(players[0]!, room.id, i, true);
      await expire(room.id);
      await state(players[0]!, room.id);
    }
    const s = await state(players[0]!, room.id);
    expect(s.results![0]).toMatchObject({ rank: 1, xp: 0, coins: 0 });
    expect((await player(players[0]!)).stats).toMatchObject({ matches: 0, wins: 0 });
  });
});

describe('channel Realtime', () => {
  /** Meniru cara server Realtime memeriksa izin: insert/select ke realtime.messages dengan peran pemain. */
  async function allowed(uid: string | null, topic: string) {
    const c = await db.admin.connect();
    const out = { read: false, write: false };
    try {
      for (const mode of ['write', 'read'] as const) {
        await c.query('begin');
        if (mode === 'read') await c.query("insert into realtime.messages (topic, extension) values ($1, 'broadcast'), ($1, 'presence')", [topic]);
        await c.query("select set_config('realtime.topic', $1, true), set_config('request.jwt.claims', $2, true)", [topic, uid ? J({ sub: uid, role: 'authenticated' }) : '{}']);
        await c.query(`set local role ${uid ? 'authenticated' : 'anon'}`);
        try {
          if (mode === 'write') {
            await c.query("insert into realtime.messages (topic, extension) values ($1, 'broadcast')", [topic]);
            await c.query("insert into realtime.messages (topic, extension) values ($1, 'presence')", [topic]);
            out.write = true;
          } else out.read = (await c.query('select extension from realtime.messages where topic = $1', [topic])).rowCount === 2;
        } catch {
          /* ditolak RLS */
        }
        await c.query('rollback');
      }
    } finally {
      c.release();
    }
    return out;
  }
  it('dunia terbuka untuk pemain berprofil, room hanya untuk anggotanya', async () => {
    const { players, room } = await lobby(2);
    const outsider = await newPlayer();
    const noProfile = await db.addUser();
    const yes = { read: true, write: true };
    const no = { read: false, write: false };
    expect(await allowed(players[0]!, 'world:umum-1')).toEqual(yes);
    expect(await allowed(outsider, 'world:kelas7a')).toEqual(yes);
    expect(await allowed(noProfile, 'world:umum-1')).toEqual(no);
    expect(await allowed(null, 'world:umum-1')).toEqual(no);
    expect(await allowed(players[1]!, `room:${room.id}`)).toEqual(yes);
    expect(await allowed(outsider, `room:${room.id}`)).toEqual(no);
    expect(await allowed(outsider, 'lain:bebas')).toEqual(no);
    expect(await allowed(outsider, 'world:HURUF BESAR')).toEqual(no);
  });
});
