import type { SupabaseClient } from '@supabase/supabase-js';
import { sfx } from '@/audio/engine';
import type { Emote } from '@/avatar/AvatarRig';
import { sanitizeAvatar } from '@/avatar/defaults';
import { live, playEmote } from '@/game/live';
import { useSettings } from '@/stores/settings';
import type { PlayerState } from '@/types/game';
import { isMessageLimit, LiveChannel } from './channel';
import { chatText, isEmote } from './quickChat';
import { FLAG_GROUNDED, FLAG_JUMP, readPacket, RemoteMotion, writePacket, type Packet } from './remoteMotion';
import { pushLog, showBubble, useOnline, type RemoteInfo } from './store';

/** Batas pemain per dunia supaya lalu lintas pesan tetap di bawah kuota paket gratis Supabase. */
export const WORLD_CAPACITY = 12;
/** Anggaran pesan per detik untuk posisi. Kuota gratis 100 pesan/detik berlaku untuk seluruh proyek, jadi dunia umum berikutnya mendapat bagian lebih kecil. */
const BUDGET = 75;
const budgetFor = (world: string) => BUDGET / Number(/^umum-([1-9]\d?)$/.exec(world)?.[1] ?? 1);
/** Server menutup channel kalau seorang pemain memanggil presence lebih dari 5 kali dalam 30 detik. Satu jatah disisakan untuk menyambung ulang. */
const TRACK_WINDOW = 30_000;
const TRACK_LIMIT = 4;
export const WORLD_CODE = /^[a-z0-9-]{3,24}$/;

interface Meta {
  /** Nama, level, avatar (JSON), waktu masuk. Kunci dibuat pendek karena presence dikirim ke semua pemain. */
  n: string;
  l: number;
  a: string;
  t: number;
}
const parseAvatar = (raw: unknown) => {
  try {
    return sanitizeAvatar(JSON.parse(String(raw)));
  } catch {
    return sanitizeAvatar(null);
  }
};

/**
 * Dunia bersama lewat Supabase Realtime. Presence memberi tahu siapa yang benar-benar terhubung,
 * broadcast membawa posisi, gerakan, dan pesan cepat. Tidak ada pemain tiruan: kalau tidak ada
 * orang lain yang terhubung, dunia memang kosong.
 */
class WorldRoom {
  readonly remotes = new Map<string, RemoteMotion>();
  readonly emotes = new Map<string, Emote>();
  private client: SupabaseClient | null = null;
  private link: LiveChannel | null = null;
  private me: PlayerState | null = null;
  private joinedAt = 0;
  private fullBudget = BUDGET;
  private budget = BUDGET;
  private calmSince = 0;
  private tracked: number[] = [];
  private trackTimer: ReturnType<typeof setTimeout> | null = null;
  private sent: { p: Packet; at: number } | null = null;
  private pendingJump = false;
  private wasGrounded = true;
  private greetAt = 0;
  private chatAt = 0;
  private heard = new Map<string, number>();
  private synced = false;

  /** Masuk ke dunia. Tanpa kode, pemain ditempatkan di dunia umum yang masih punya tempat. */
  connect(client: SupabaseClient, me: PlayerState, code: string | null) {
    this.disconnect();
    this.client = client;
    this.me = me;
    useOnline.setState({ status: 'connecting', self: me.id, world: null });
    this.join(code ?? 'umum-1', !code);
  }

  private join(name: string, auto: boolean) {
    const { client, me } = this;
    if (!client || !me) return;
    this.synced = false;
    this.joinedAt = Date.now();
    this.budget = this.fullBudget = budgetFor(name);
    const link: LiveChannel = new LiveChannel({
      client,
      topic: `world:${name}`,
      config: { private: true, presence: { key: me.id }, broadcast: { self: false, ack: false } },
      listen: (channel) => {
        channel.on('presence', { event: 'sync' }, () => {
          if (this.link !== link) return;
          const state = channel.presenceState<Meta>();
          const others = Object.keys(state).filter((id) => id !== me.id).length;
          if (auto && !this.synced && others >= WORLD_CAPACITY) {
            // Penuh: pindah ke dunia umum berikutnya.
            const n = Number(name.split('-')[1]) + 1;
            this.link = null;
            link.close();
            if (n < 50) this.join(`umum-${n}`, true);
            return;
          }
          this.applyPresence(state);
        });
        channel.on('broadcast', { event: 'p' }, ({ payload }) => {
          const id = String((payload as { i?: unknown })?.i ?? '');
          const p = readPacket((payload as { p?: unknown })?.p);
          if (!p || id === me.id) return;
          let m = this.remotes.get(id);
          if (!m) this.remotes.set(id, (m = new RemoteMotion()));
          m.receive(p, performance.now());
        });
        channel.on('broadcast', { event: 'c' }, ({ payload }) => this.onChat(payload as { i?: unknown; m?: unknown }));
        channel.on('broadcast', { event: 'e' }, ({ payload }) => {
          const { i, m } = (payload ?? {}) as { i?: unknown; m?: unknown };
          if (isEmote(m) && useOnline.getState().players[String(i)]) this.emotes.set(String(i), m);
        });
      },
      onStatus: (status, reason) => {
        if (this.link !== link) return;
        if (status === 'online') {
          this.announce(true);
          this.greetAt = performance.now() + 250;
          useOnline.setState({ status, world: name });
          return;
        }
        if (isMessageLimit(reason)) {
          // Kuota pesan proyek terlampaui: kirim posisi lebih jarang setelah tersambung lagi.
          this.budget = Math.max(8, this.budget / 2);
          this.calmSince = performance.now();
        }
        useOnline.setState({ status: useOnline.getState().world === null ? 'failed' : 'reconnecting' });
      },
    });
    this.link = link;
  }

  /** Mengabarkan nama, level, dan avatar lewat presence. Perubahan yang terlalu rapat digabung dan dikirim belakangan. */
  private announce(joining = false) {
    if (this.trackTimer) clearTimeout(this.trackTimer);
    this.trackTimer = null;
    const now = Date.now();
    this.tracked = this.tracked.filter((t) => now - t < TRACK_WINDOW);
    if (!joining && this.tracked.length >= TRACK_LIMIT) {
      this.trackTimer = setTimeout(() => this.announce(), this.tracked[this.tracked.length - TRACK_LIMIT]! + TRACK_WINDOW + 250 - now);
      return;
    }
    this.tracked.push(now);
    this.link?.track({ ...this.meta() });
  }

  private meta(): Meta {
    const { username, level, avatar } = this.me!;
    return { n: username, l: level, a: JSON.stringify(avatar), t: this.joinedAt };
  }

  private applyPresence(state: Record<string, Meta[]>) {
    const before = useOnline.getState().players;
    const players: Record<string, RemoteInfo> = {};
    for (const [id, metas] of Object.entries(state)) {
      const m = metas[0];
      if (!m || id === this.me?.id) continue;
      const old = before[id];
      const raw = String(m.a);
      const username = String(m.n).slice(0, 16);
      const level = Math.max(1, Math.min(100, Number(m.l) || 1));
      const avatar = parseAvatar(raw);
      players[id] = old && old.username === username && old.level === level && JSON.stringify(old.avatar) === JSON.stringify(avatar) ? old : { id, username, level, avatar };
      if (!old) {
        // Kabari posisi ke pemain yang baru datang, dengan jeda acak supaya tidak serempak.
        this.greetAt = performance.now() + 150 + Math.random() * 500;
        if (this.synced) pushLog(null, `${username} bergabung`);
      }
    }
    for (const id of Object.keys(before)) {
      if (players[id]) continue;
      this.remotes.delete(id);
      pushLog(null, `${before[id]!.username} keluar`);
    }
    if (!this.synced) {
      this.synced = true;
      const n = Object.keys(players).length;
      pushLog(null, n ? `Kamu bergabung. Ada ${n} pemain lain di dunia ini.` : 'Kamu bergabung. Belum ada pemain lain di dunia ini.');
    }
    useOnline.setState({ players });
  }

  private onChat({ i, m }: { i?: unknown; m?: unknown }) {
    const id = String(i);
    const text = chatText(m);
    const who = useOnline.getState().players[id];
    const now = performance.now();
    if (!text || !who || now - (this.heard.get(id) ?? -9999) < 600) return;
    this.heard.set(id, now);
    showBubble(id, text);
    pushLog(who.username, text);
    sfx('pesan');
  }

  /** Mengirim pesan cepat. Mengembalikan false kalau terlalu cepat atau belum terhubung. */
  say(messageId: string): boolean {
    const text = chatText(messageId);
    const now = performance.now();
    if (!text || !this.me || useOnline.getState().status !== 'online' || now - this.chatAt < 1200) return false;
    this.chatAt = now;
    this.link?.send('c', { i: this.me.id, m: messageId });
    showBubble(this.me.id, text);
    pushLog(this.me.username, text);
    return true;
  }
  emote(e: Emote) {
    playEmote(e);
    if (useOnline.getState().status === 'online' && this.me) this.link?.send('e', { i: this.me.id, m: e });
  }

  /** Dipanggil tiap frame. Posisi hanya dikirim kalau pemain lain tidak bisa menebaknya sendiri. */
  tick(now: number) {
    const b = live.body;
    if (this.wasGrounded && !b.grounded && b.vy > 4) this.pendingJump = true;
    this.wasGrounded = b.grounded;
    const { status, players } = useOnline.getState();
    const others = Object.keys(players).length;
    if (status !== 'online' || !others || !this.me) {
      this.pendingJump = false;
      return;
    }
    if (this.budget < this.fullBudget && now - this.calmSince > 60_000) {
      this.budget = Math.min(this.fullBudget, this.budget * 1.25);
      this.calmSince = now;
    }
    const greet = this.greetAt > 0 && now >= this.greetAt;
    let movers = 1;
    for (const m of this.remotes.values()) if (m.moving && now - m.lastAt < 2500) movers++;
    const gap = 1000 / Math.max(0.8, Math.min(10, this.budget / ((others + 1) * movers)));
    const last = this.sent;
    const age = last ? now - last.at : Infinity;
    if (!greet && age < (this.pendingJump ? Math.min(gap, 220) : gap)) return;

    const moving = Math.hypot(b.vx, b.vz) > 0.35;
    const [vx, vz] = moving ? [b.vx, b.vz] : [0, 0];
    let need = greet || !last || this.pendingJump;
    if (!need && last) {
      const t = Math.min(1.6, age / 1000);
      const drift = Math.hypot(b.x - (last.p[0] + last.p[4] * t), b.z - (last.p[2] + last.p[5] * t));
      const turned = Math.abs(Math.atan2(Math.sin(live.yaw - last.p[3]), Math.cos(live.yaw - last.p[3])));
      need = drift > 0.3 || turned > 0.35 || Math.abs(b.y - last.p[1]) > 0.8 || (moving && age > 1400);
    }
    if (!need) return;
    const p: Packet = [b.x, b.y, b.z, live.yaw, vx, vz, (b.grounded ? FLAG_GROUNDED : 0) | (this.pendingJump ? FLAG_JUMP : 0)];
    this.sent = { p, at: now };
    this.pendingJump = false;
    this.greetAt = 0;
    this.link?.send('p', { i: this.me.id, p: writePacket(p) });
  }

  /** Mengabarkan perubahan nama, level, atau avatar. */
  updateMe(me: PlayerState) {
    const old = this.me;
    this.me = me;
    if (!old || useOnline.getState().status !== 'online') return;
    if (old.username !== me.username || old.level !== me.level || JSON.stringify(old.avatar) !== JSON.stringify(me.avatar)) this.announce();
  }

  disconnect() {
    const { link } = this;
    this.link = null;
    link?.close();
    if (this.trackTimer) clearTimeout(this.trackTimer);
    this.trackTimer = null;
    this.client = null;
    this.me = null;
    this.sent = null;
    this.greetAt = 0;
    this.remotes.clear();
    this.emotes.clear();
    useOnline.setState({ status: 'off', world: null, self: null, players: {}, bubbles: {}, log: [] });
  }
}
export const worldRoom = new WorldRoom();
export const showNameTags = () => useSettings.getState().nameTags;
