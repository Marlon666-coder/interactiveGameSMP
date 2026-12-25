import type { SupabaseClient } from '@supabase/supabase-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { randomAvatar } from '@/avatar/defaults';
import { LiveChannel, isMessageLimit, rejoinDelay } from '@/multiplayer/channel';
import { useOnline } from '@/multiplayer/store';
import { worldRoom } from '@/multiplayer/worldRoom';
import { createRng } from '@/systems/rng';
import type { PlayerState } from '@/types/game';

type Status = 'SUBSCRIBED' | 'CLOSED' | 'CHANNEL_ERROR' | 'TIMED_OUT';
/** Channel tiruan yang mengikuti siklus hidup supabase-js: setelah CLOSED, channel itu mati. */
class FakeChannel {
  handlers: { type: string; event?: string; fn: (m: never) => void }[] = [];
  sent: { event: string; payload: unknown }[] = [];
  tracked: { at: number; meta: Record<string, unknown> }[] = [];
  presence: Record<string, unknown[]> = {};
  private notify: (s: Status, e?: Error) => void = () => undefined;
  constructor(readonly topic: string) {}
  on(type: string, filter: { event?: string }, fn: (m: never) => void) {
    this.handlers.push({ type, event: filter.event, fn });
    return this;
  }
  subscribe(fn: (s: Status, e?: Error) => void) {
    this.notify = fn;
    return this;
  }
  send(m: { event: string; payload: unknown }) {
    this.sent.push(m);
    return Promise.resolve('ok');
  }
  track(meta: Record<string, unknown>) {
    this.tracked.push({ at: Date.now(), meta });
    return Promise.resolve('ok');
  }
  presenceState() {
    return this.presence;
  }
  emit(type: string, m: unknown, event?: string) {
    for (const h of this.handlers) if (h.type === type && h.event === event) h.fn(m as never);
  }
  status(s: Status, e?: Error) {
    this.notify(s, e);
  }
  /** Seperti server asli: pesan system berisi alasan, lalu channel ditutup. */
  serverClose(message: string) {
    this.emit('system', { extension: 'system', status: 'error', message });
    this.notify('CLOSED');
  }
}
class FakeClient {
  channels: FakeChannel[] = [];
  auths = 0;
  realtime = { setAuth: () => (this.auths++, Promise.resolve()) };
  channel(topic: string) {
    const c = new FakeChannel(topic);
    this.channels.push(c);
    return c;
  }
  removeChannel(c: FakeChannel) {
    c.status('CLOSED');
    return Promise.resolve('ok');
  }
  get last() {
    return this.channels[this.channels.length - 1]!;
  }
}
const asClient = (c: FakeClient) => c as unknown as SupabaseClient;
const settle = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(1 / 3);
});
afterEach(() => {
  worldRoom.disconnect();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('jeda bergabung lagi', () => {
  it('menyesuaikan alasan server', () => {
    expect(rejoinDelay('Token has expired', 0)).toBeLessThan(1000);
    expect(rejoinDelay('Too many messages per second', 0)).toBeGreaterThanOrEqual(4000);
    expect(rejoinDelay('Client presence rate limit exceeded', 0)).toBeGreaterThanOrEqual(15_000);
    expect(rejoinDelay('', 9)).toBeGreaterThan(rejoinDelay('', 1));
  });
  it('membedakan kuota pesan dari batas presence', () => {
    expect(isMessageLimit('Too many messages per second')).toBe(true);
    expect(isMessageLimit('Client presence rate limit exceeded')).toBe(false);
    expect(isMessageLimit('Token has expired')).toBe(false);
  });
});

describe('LiveChannel', () => {
  const open = (client: FakeClient) => {
    const log: string[] = [];
    const link = new LiveChannel({ client: asClient(client), topic: 'world:uji', config: { private: true }, listen: () => undefined, onStatus: (s, reason) => log.push(reason ? `${s}: ${reason}` : s) });
    return { link, log };
  };

  it('bergabung lagi dengan token baru setelah server menutup channel', async () => {
    const client = new FakeClient();
    const { link, log } = open(client);
    await settle();
    client.last.status('SUBSCRIBED');
    await vi.advanceTimersByTimeAsync(60_000);
    client.last.serverClose('Token has expired');
    expect(link.send('p', {})).toBe(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(client.channels).toHaveLength(2);
    expect(client.auths).toBe(2);
    client.last.status('SUBSCRIBED');
    expect(link.send('p', {})).toBe(true);
    expect(client.last.sent).toHaveLength(1);
    expect(log).toEqual(['online', 'reconnecting: Token has expired', 'online']);
    link.close();
  });

  it('tidak bergabung lagi setelah ditutup sendiri', async () => {
    const client = new FakeClient();
    const { link, log } = open(client);
    await settle();
    client.last.status('SUBSCRIBED');
    link.close();
    await vi.advanceTimersByTimeAsync(120_000);
    expect(client.channels).toHaveLength(1);
    expect(log).toEqual(['online']);
  });

  it('membatalkan rencana bergabung kalau ditutup saat menunggu', async () => {
    const client = new FakeClient();
    const { link } = open(client);
    await settle();
    client.last.status('SUBSCRIBED');
    client.last.serverClose('Too many messages per second');
    link.close();
    await vi.advanceTimersByTimeAsync(120_000);
    expect(client.channels).toHaveLength(1);
  });
});

describe('dunia bersama', () => {
  const rng = createRng(7);
  const player = (over: Partial<PlayerState> = {}) => ({ id: 'aku', username: 'Ani', level: 3, avatar: randomAvatar(rng), ...over }) as PlayerState;

  it('tidak pernah melewati 5 panggilan presence per 30 detik, dan perubahan terakhir tetap terkirim', async () => {
    const client = new FakeClient();
    worldRoom.connect(asClient(client), player(), null);
    await settle();
    client.last.status('SUBSCRIBED');
    for (let level = 4; level <= 30; level++) {
      worldRoom.updateMe(player({ level }));
      await vi.advanceTimersByTimeAsync(700);
    }
    await vi.advanceTimersByTimeAsync(40_000);
    const { tracked } = client.last;
    for (const t of tracked) expect(tracked.filter((o) => o.at >= t.at && o.at < t.at + 30_000).length).toBeLessThanOrEqual(5);
    expect(tracked[tracked.length - 1]!.meta.l).toBe(30);
    expect(client.channels).toHaveLength(1);
  });

  it('menampilkan status sebenarnya saat ditutup server, lalu tersambung lagi', async () => {
    const client = new FakeClient();
    worldRoom.connect(asClient(client), player(), 'kelas-7a');
    await settle();
    client.last.status('SUBSCRIBED');
    expect(useOnline.getState()).toMatchObject({ status: 'online', world: 'kelas-7a' });
    client.last.serverClose('Too many messages per second');
    expect(useOnline.getState().status).toBe('reconnecting');
    await vi.advanceTimersByTimeAsync(10_000);
    client.last.status('SUBSCRIBED');
    expect(client.channels).toHaveLength(2);
    expect(client.last.tracked).toHaveLength(1);
    expect(useOnline.getState().status).toBe('online');
  });

  it('pindah ke dunia umum berikutnya kalau penuh', async () => {
    const client = new FakeClient();
    worldRoom.connect(asClient(client), player(), null);
    await settle();
    const first = client.last;
    first.status('SUBSCRIBED');
    first.presence = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`p${i}`, [{ n: `Pemain${i}`, l: 1, a: '{}', t: 0 }]]));
    first.emit('presence', {}, 'sync');
    await settle();
    expect(client.last.topic).toBe('world:umum-2');
    client.last.status('SUBSCRIBED');
    expect(useOnline.getState()).toMatchObject({ status: 'online', world: 'umum-2', players: {} });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(client.channels).toHaveLength(2);
  });
});
