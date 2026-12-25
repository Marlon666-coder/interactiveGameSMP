/**
 * Emulator Supabase kecil untuk uji menyeluruh tanpa akun dan tanpa internet.
 *
 * Yang ASLI: PostgreSQL, seluruh migrasi, RLS, dan fungsi database proyek ini, serta klien supabase-js di browser.
 * Yang DITIRU: server Auth (GoTrue), API REST (PostgREST), dan server Realtime (protokol Phoenix 2.0.0).
 * Lolos di sini berarti logika game dan kliennya benar; perilaku layanan Supabase yang sebenarnya
 * tetap perlu dicoba sekali di proyekmu sendiri (lihat docs/PENGUJIAN.md).
 */
import { createHmac, randomUUID, scryptSync } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import pg from 'pg';
import { WebSocketServer, type RawData, type WebSocket } from 'ws';
import { createTestDb, type TestDb } from '../sql/database';

const SECRET = 'rahasia-emulator-hanya-untuk-uji';
const b64 = (v: unknown) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
function sign(claims: Record<string, unknown>) {
  const body = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(claims)}`;
  return `${body}.${createHmac('sha256', SECRET).update(body).digest('base64url')}`;
}
interface Claims {
  sub?: string;
  role: 'anon' | 'authenticated';
  exp: number;
  email?: string;
}
function verify(token: string | null | undefined): Claims | null {
  if (!token) return null;
  const [h, c, s] = token.split('.');
  if (!h || !c || !s || createHmac('sha256', SECRET).update(`${h}.${c}`).digest('base64url') !== s) return null;
  const claims = JSON.parse(Buffer.from(c, 'base64url').toString()) as Claims;
  return claims.exp * 1000 > Date.now() ? claims : null;
}
export const ANON_KEY = sign({ role: 'anon', iss: 'emulator', exp: 4102444800 });

interface Socket {
  ws: WebSocket;
  /** topik -> data langganan */
  channels: Map<string, { joinRef: string; topic: string; claims: Claims; key: string; self: boolean; tracks: number[] }>;
}
interface Room {
  members: Map<Socket, { key: string }>;
  presence: Map<string, { socket: Socket; metas: Record<string, unknown>[] }>;
}

export interface Emulator {
  url: string;
  db: TestDb;
  /** Pesan Realtime per detik tersibuk (masuk + keluar), untuk dibandingkan dengan kuota paket gratis. */
  peakMessagesPerSecond(): number;
  /** Rata-rata pesan per detik sejak pengukuran terakhir disetel ulang. */
  averageSince(ms: number): number;
  /** Memutus sambungan WebSocket seorang pemain, untuk menguji penyambungan ulang. */
  dropSockets(uid: string): number;
  /** Menutup channel seorang pemain dari sisi server, seperti saat kuota terlampaui atau token kedaluwarsa. */
  closeChannels(uid: string, message: string): number;
  /** Benar kalau pemain itu sedang bergabung di channel dengan awalan topik tersebut. */
  joined(uid: string, prefix: string): boolean;
  /** Alasan semua penutupan channel yang dilakukan server sejauh ini. */
  closures: string[];
  close(): Promise<void>;
}

export async function startEmulator(port = 0): Promise<Emulator> {
  const db = await createTestDb();
  const refresh = new Map<string, string>();
  const counts = new Map<number, number>();
  const count = (n = 1) => {
    const s = Math.floor(Date.now() / 1000);
    counts.set(s, (counts.get(s) ?? 0) + n);
  };

  /* ---------- Auth ---------- */
  const hash = (p: string) => scryptSync(p, 'garam', 32).toString('hex');
  const userJson = (u: { id: string; email: string; created_at: Date }) => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, email_confirmed_at: u.created_at, created_at: u.created_at, updated_at: u.created_at, app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: {}, identities: [{ id: u.id, provider: 'email' }] });
  const session = (u: { id: string; email: string; created_at: Date }) => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const refresh_token = randomUUID();
    refresh.set(refresh_token, u.id);
    return { access_token: sign({ sub: u.id, role: 'authenticated', aud: 'authenticated', email: u.email, session_id: randomUUID(), exp }), token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token, user: userJson(u) };
  };
  const byId = async (id: string) => (await db.admin.query('select id, email, created_at from auth.users where id = $1', [id])).rows[0];

  async function auth(path: string, method: string, params: URLSearchParams, body: Record<string, string>, claims: Claims | null): Promise<[number, unknown]> {
    const fail = (status: number, code: string, msg: string): [number, unknown] => [status, { code: status, error_code: code, msg }];
    if (path === '/signup') {
      const dup = await db.admin.query('select 1 from auth.users where email = $1', [body.email]);
      if (dup.rowCount) return fail(422, 'user_already_exists', 'User already registered');
      const { rows } = await db.admin.query('insert into auth.users (email, encrypted_password) values ($1, $2) returning id, email, created_at', [body.email, hash(body.password!)]);
      return [200, session(rows[0])];
    }
    if (path === '/token') {
      if (params.get('grant_type') === 'refresh_token') {
        const id = refresh.get(body.refresh_token!);
        const u = id && (await byId(id));
        if (!u) return fail(400, 'refresh_token_not_found', 'Invalid Refresh Token: Refresh Token Not Found');
        return [200, session(u)];
      }
      const { rows } = await db.admin.query('select id, email, created_at from auth.users where email = $1 and encrypted_password = $2', [body.email, hash(body.password!)]);
      return rows[0] ? [200, session(rows[0])] : fail(400, 'invalid_credentials', 'Invalid login credentials');
    }
    if (path === '/logout') return [204, null];
    if (path === '/recover') return [200, {}];
    if (path === '/user') {
      if (!claims?.sub) return fail(401, 'bad_jwt', 'invalid claim: missing sub claim');
      const u = await byId(claims.sub);
      if (!u) return fail(403, 'user_not_found', 'User from sub claim in JWT does not exist');
      if (method === 'PUT' && body.password) await db.admin.query('update auth.users set encrypted_password = $2 where id = $1', [claims.sub, hash(body.password)]);
      return [200, userJson(u)];
    }
    return [404, { msg: `Auth ${path} tidak ditiru` }];
  }

  /* ---------- REST: hanya RPC ---------- */
  const signatures = new Map<string, Map<string, string>>();
  const { rows: fns } = await db.admin.query<{ name: string; args: string[] | null; types: string[] }>(
    "select p.proname as name, p.proargnames as args, array(select format_type(t, null) from unnest(p.proargtypes) t) as types from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prokind = 'f'",
  );
  for (const f of fns) signatures.set(f.name, new Map((f.args ?? []).slice(0, f.types.length).map((a, i) => [a, f.types[i]!])));

  async function rpc(fn: string, args: Record<string, unknown>, claims: Claims | null): Promise<[number, unknown]> {
    const sig = signatures.get(fn);
    if (!sig || Object.keys(args).some((a) => !sig.has(a))) return [404, { code: 'PGRST202', message: `Could not find the function public.${fn} in the schema cache`, details: null, hint: null }];
    const names = Object.keys(args);
    // Seperti PostgREST: null JSON menjadi NULL SQL, dan parameter jsonb menerima nilai JSON apa adanya.
    const values = names.map((n) => {
      const v = args[n];
      if (v === null || v === undefined) return null;
      return /json/.test(sig.get(n)!) ? JSON.stringify(v) : v;
    });
    const c = await db.admin.connect();
    try {
      await c.query('begin');
      await c.query('select set_config($1, $2, true)', ['request.jwt.claims', claims?.sub ? JSON.stringify(claims) : '']);
      await c.query(`set local role ${claims?.role === 'authenticated' ? 'authenticated' : 'anon'}`);
      const { rows } = await c.query(`select public.${fn}(${names.map((n, i) => `${n} := $${i + 1}::${sig.get(n)}`).join(', ')}) as out`, values);
      await c.query('commit');
      return [200, rows[0]?.out ?? null];
    } catch (e) {
      await c.query('rollback');
      const { code, message, detail, hint } = e as pg.DatabaseError;
      return [code === '42501' ? 403 : 400, { code, message, details: detail ?? null, hint: hint ?? null }];
    } finally {
      c.release();
    }
  }

  /* ---------- Realtime ---------- */
  const rooms = new Map<string, Room>();
  const sockets = new Set<Socket>();
  const text = (s: Socket, joinRef: string | null, ref: string | null, topic: string, event: string, payload: unknown) => {
    if (s.ws.readyState === 1) s.ws.send(JSON.stringify([joinRef, ref, topic, event, payload]));
  };
  /** Pemeriksaan izin yang sama dengan server asli: coba tulis dan baca realtime.messages sebagai pemain. */
  async function permitted(claims: Claims, topic: string, extension: 'broadcast' | 'presence') {
    const c = await db.admin.connect();
    const out = { read: false, write: false };
    try {
      for (const mode of ['write', 'read'] as const) {
        await c.query('begin');
        if (mode === 'read') await c.query('insert into realtime.messages (topic, extension) values ($1, $2)', [topic, extension]);
        await c.query("select set_config('realtime.topic', $1, true), set_config('request.jwt.claims', $2, true)", [topic, JSON.stringify(claims)]);
        await c.query(`set local role ${claims.role}`);
        try {
          if (mode === 'write') {
            await c.query('insert into realtime.messages (topic, extension) values ($1, $2)', [topic, extension]);
            out.write = true;
          } else out.read = !!(await c.query('select 1 from realtime.messages where topic = $1', [topic])).rowCount;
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
  function deliver(topic: string, event: string, payload: Buffer, from: Socket | null) {
    const room = rooms.get(topic);
    if (!room) return;
    const t = Buffer.from(`realtime:${topic}`);
    const e = Buffer.from(event);
    const frame = Buffer.concat([Buffer.from([4, t.length, e.length, 0, 1]), t, e, payload]);
    for (const s of room.members.keys()) {
      if (s === from && !s.channels.get(topic)?.self) continue;
      if (s.ws.readyState === 1) {
        s.ws.send(frame);
        count();
      }
    }
  }
  function diff(topic: string, joins: Record<string, unknown>, leaves: Record<string, unknown>) {
    for (const s of rooms.get(topic)?.members.keys() ?? []) {
      text(s, null, null, `realtime:${topic}`, 'presence_diff', { joins, leaves });
      count();
    }
  }
  function leave(s: Socket, topic: string) {
    const room = rooms.get(topic);
    if (!room) return;
    const gone: Record<string, unknown> = {};
    for (const [key, p] of room.presence) if (p.socket === s) {
      room.presence.delete(key);
      gone[key] = { metas: p.metas };
    }
    room.members.delete(s);
    s.channels.delete(topic);
    if (Object.keys(gone).length) diff(topic, {}, gone);
    if (!room.members.size) rooms.delete(topic);
  }
  /** Server asli mengirim pesan `system` lalu `phx_close`. Klien tidak bergabung lagi dengan sendirinya setelah itu. */
  const closures: string[] = [];
  function shut(s: Socket, topic: string, message: string) {
    const c = s.channels.get(topic);
    if (!c) return;
    closures.push(message);
    text(s, c.joinRef, null, `realtime:${topic}`, 'system', { extension: 'system', status: 'error', message, channel: topic });
    leave(s, topic);
    text(s, c.joinRef, null, `realtime:${topic}`, 'phx_close', {});
  }
  async function onText(s: Socket, raw: string) {
    const [joinRef, ref, full, event, payload] = JSON.parse(raw) as [string | null, string, string, string, Record<string, unknown>];
    if (full === 'phoenix') return text(s, null, ref, full, 'phx_reply', { status: 'ok', response: {} });
    const topic = full.replace(/^realtime:/, '');
    const reply = (status: 'ok' | 'error', response: unknown) => text(s, joinRef, ref, full, 'phx_reply', { status, response });
    if (event === 'phx_join') {
      const config = (payload.config ?? {}) as { private?: boolean; broadcast?: { self?: boolean }; presence?: { key?: string } };
      const claims = verify((payload.access_token as string) || null);
      if (!config.private) return reply('error', { reason: 'Emulator hanya menerima channel privat' });
      if (!claims) return reply('error', { reason: 'InvalidJWTToken: Token has expired or is invalid' });
      const ok = await permitted(claims, topic, 'broadcast');
      if (!ok.read && !ok.write) return reply('error', { reason: `Unauthorized: You do not have permissions to read from this Channel topic: ${topic}` });
      const room = rooms.get(topic) ?? { members: new Map(), presence: new Map() };
      rooms.set(topic, room);
      const key = config.presence?.key || randomUUID();
      s.channels.set(topic, { joinRef: joinRef!, topic, claims, key, self: !!config.broadcast?.self, tracks: [] });
      room.members.set(s, { key });
      reply('ok', { postgres_changes: [] });
      text(s, null, null, full, 'presence_state', Object.fromEntries([...room.presence].map(([k, p]) => [k, { metas: p.metas }])));
      return;
    }
    if (event === 'phx_leave') {
      leave(s, topic);
      reply('ok', {});
      return text(s, joinRef, null, full, 'phx_close', {});
    }
    if (event === 'access_token') {
      const c = s.channels.get(topic);
      const claims = verify(payload.access_token as string);
      if (c && claims) c.claims = claims;
      return;
    }
    if (event === 'presence') {
      const c = s.channels.get(topic);
      const room = rooms.get(topic);
      if (!c || !room) return;
      count();
      const now = Date.now();
      c.tracks = [...c.tracks.filter((t) => now - t < 30_000), now];
      if (c.tracks.length > 5) return shut(s, topic, 'Client presence rate limit exceeded');
      if (!(await permitted(c.claims, topic, 'presence')).write) return reply('error', { reason: 'Unauthorized' });
      const old = room.presence.get(c.key);
      if (payload.event === 'untrack') {
        room.presence.delete(c.key);
        reply('ok', {});
        return diff(topic, {}, old ? { [c.key]: { metas: old.metas } } : {});
      }
      const meta = payload.payload as Record<string, unknown>;
      if (Object.keys(meta).length > 10) return reply('error', { reason: 'Terlalu banyak kunci presence (maksimal 10)' });
      const metas = [{ ...meta, phx_ref: randomUUID().slice(0, 10) }];
      room.presence.set(c.key, { socket: s, metas });
      reply('ok', {});
      diff(topic, { [c.key]: { metas } }, old ? { [c.key]: { metas: old.metas } } : {});
    }
  }
  function onBinary(s: Socket, b: Buffer) {
    // Bingkai siaran dari klien: jenis 3, enam panjang, lalu isinya.
    const [kind, jl, rl, tl, el, ml] = b as unknown as number[];
    if (kind !== 3) return;
    let o = 7 + jl! + rl!;
    const topic = b.subarray(o, (o += tl!)).toString().replace(/^realtime:/, '');
    const event = b.subarray(o, (o += el!)).toString();
    o += ml!;
    if (!s.channels.has(topic)) return;
    count();
    deliver(topic, event, b.subarray(o), s);
  }
  // Siaran dari database: realtime.send(...) di fungsi pertandingan.
  const listener = new pg.Client({ connectionString: db.url });
  await listener.connect();
  await listener.query('listen realtime_send');
  listener.on('notification', (n) => {
    const { topic, event, payload } = JSON.parse(n.payload!);
    count();
    deliver(topic, event, Buffer.from(JSON.stringify(payload)), null);
  });

  /* ---------- Server ---------- */
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS', 'access-control-expose-headers': '*' };
  const read = async (req: IncomingMessage) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    return Buffer.concat(chunks).toString();
  };
  const http = createServer((req: IncomingMessage, res: ServerResponse) => {
    void (async () => {
      if (req.method === 'OPTIONS') return void res.writeHead(204, cors).end();
      const url = new URL(req.url!, 'http://x');
      const raw = await read(req);
      const body = raw ? JSON.parse(raw) : {};
      const bearer = req.headers.authorization?.replace(/^Bearer /, '');
      const claims = verify(bearer);
      let out: [number, unknown] = [404, { message: 'Tidak ditiru' }];
      if (url.pathname.startsWith('/auth/v1')) out = await auth(url.pathname.slice(8), req.method!, url.searchParams, body, claims);
      else if (url.pathname.startsWith('/rest/v1/rpc/')) out = bearer && !claims ? [401, { code: 'PGRST301', message: 'JWT expired', details: null, hint: null }] : await rpc(url.pathname.slice(13), body, claims);
      res.writeHead(out[0], { ...cors, 'content-type': 'application/json' }).end(out[1] === null && out[0] === 204 ? undefined : JSON.stringify(out[1]));
    })().catch((e: Error) => res.writeHead(500, cors).end(JSON.stringify({ message: e.message })));
  });
  const wss = new WebSocketServer({ server: http, path: '/realtime/v1/websocket' });
  wss.on('connection', (ws) => {
    const s: Socket = { ws, channels: new Map() };
    sockets.add(s);
    // Pesan teks diproses berurutan; pemeriksaan izin bersifat asinkron.
    let queue = Promise.resolve();
    ws.on('message', (data: RawData, binary) => {
      if (binary) onBinary(s, data as Buffer);
      else queue = queue.then(() => onText(s, data.toString())).catch((e: Error) => console.error('[emulator]', e.message));
    });
    ws.on('close', () => {
      for (const topic of [...s.channels.keys()]) leave(s, topic);
      sockets.delete(s);
    });
  });
  await new Promise<void>((r) => http.listen(port, '127.0.0.1', r));
  return {
    url: `http://127.0.0.1:${(http.address() as AddressInfo).port}`,
    db,
    peakMessagesPerSecond: () => Math.max(0, ...counts.values()),
    averageSince(ms) {
      const from = Math.floor((Date.now() - ms) / 1000);
      let total = 0;
      for (const [s, n] of counts) if (s >= from) total += n;
      return total / (ms / 1000);
    },
    dropSockets(uid) {
      let n = 0;
      for (const s of sockets) if ([...s.channels.values()].some((c) => c.claims.sub === uid)) {
        s.ws.terminate();
        n++;
      }
      return n;
    },
    closeChannels(uid, message) {
      let n = 0;
      for (const s of sockets) for (const [topic, c] of [...s.channels]) if (c.claims.sub === uid) {
        shut(s, topic, message);
        n++;
      }
      return n;
    },
    joined: (uid, prefix) => [...sockets].some((s) => [...s.channels].some(([topic, c]) => c.claims.sub === uid && topic.startsWith(prefix))),
    closures,
    async close() {
      wss.close();
      for (const s of sockets) s.ws.terminate();
      http.closeAllConnections();
      http.close();
      await listener.end();
      await db.close();
    },
  };
}

// Dijalankan langsung: `npm run emulator`, lalu isi .env.local dengan nilai yang dicetak.
if (process.argv[1]?.endsWith('server.ts')) {
  const e = await startEmulator(54321);
  console.log(`Emulator jalan. Isi .env.local:\n\nVITE_SUPABASE_URL=${e.url}\nVITE_SUPABASE_ANON_KEY=${ANON_KEY}\n\nTekan Ctrl+C untuk berhenti.`);
  process.on('SIGINT', () => void e.close().then(() => process.exit(0)));
}
