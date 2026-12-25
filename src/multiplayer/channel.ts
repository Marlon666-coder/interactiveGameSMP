import type { RealtimeChannel, RealtimeChannelOptions, SupabaseClient } from '@supabase/supabase-js';

interface Options {
  client: SupabaseClient;
  topic: string;
  config: RealtimeChannelOptions['config'];
  /** Memasang pendengar. Dipanggil lagi setiap kali channel dibuat ulang. */
  listen(channel: RealtimeChannel): void;
  /** `reason` berisi pesan dari server, kalau ada. */
  onStatus(status: 'online' | 'reconnecting', reason: string): void;
}

/** Topik yang sedang ditinggalkan. supabase-js memakai ulang channel lama selama belum benar-benar tertutup. */
const leaving = new Map<string, Promise<unknown>>();

/** Terlalu banyak pesan dari proyek ini, bukan dari presence satu pemain. */
export const isMessageLimit = (reason: string) => /too many messages|rate ?limit/i.test(reason) && !/presence/i.test(reason);

/** Jeda (ms) sebelum bergabung lagi, menurut alasan server menutup channel dan banyaknya percobaan. */
export function rejoinDelay(reason: string, tries: number, random = Math.random()): number {
  const backoff = Math.min(30_000, 1000 * 2 ** Math.min(tries, 5));
  const atLeast = /presence/i.test(reason) ? 15_000 : isMessageLimit(reason) ? 4000 : /token|jwt/i.test(reason) ? 300 : 1000;
  // Diacak supaya pemain yang terputus bersamaan tidak kembali serentak.
  return Math.max(atLeast, tries ? backoff : 0) * (0.8 + random * 0.6);
}

/**
 * Channel Realtime yang bergabung lagi sendiri.
 *
 * supabase-js menyambung ulang saat jaringan terputus. Tetapi kalau SERVER yang menutup channel
 * (kuota pesan terlampaui, token kedaluwarsa, server dimulai ulang), pustakanya berhenti di status
 * CLOSED. Alasannya dikirim lebih dulu sebagai pesan `system`, jadi jedanya bisa disesuaikan.
 */
export class LiveChannel {
  private readonly o: Options;
  private channel: RealtimeChannel | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private online = false;
  private onlineAt = 0;
  private tries = 0;
  private done = false;

  constructor(options: Options) {
    this.o = options;
    void this.open();
  }

  private async open() {
    const { client, topic, config, listen, onStatus } = this.o;
    await leaving.get(topic);
    try {
      // Mengambil token terbaru; token yang sudah kedaluwarsa diperbarui di sini.
      await client.realtime.setAuth();
    } catch {
      /* subscribe di bawah akan melaporkan kegagalannya */
    }
    if (this.done) return;
    const channel = client.channel(topic, { config });
    this.channel = channel;
    let reason = '';
    channel.on('system', {}, (m: { status?: string; message?: string }) => {
      if (m.status === 'error') reason = String(m.message ?? '');
    });
    listen(channel);
    channel.subscribe((status, error) => {
      if (this.done || this.channel !== channel) return;
      if (status === 'SUBSCRIBED') {
        reason = '';
        this.online = true;
        this.onlineAt = Date.now();
        onStatus('online', '');
        return;
      }
      this.online = false;
      if (status === 'CLOSED') {
        // Putus-sambung yang terlalu rapat membuat jedanya makin panjang.
        this.tries = this.onlineAt && Date.now() - this.onlineAt > 30_000 ? 0 : this.tries + 1;
        this.onlineAt = 0;
        this.channel = null;
        this.timer = setTimeout(() => void this.open(), rejoinDelay(reason, this.tries));
      }
      onStatus('reconnecting', reason || (error?.message ?? ''));
    });
  }

  /** Mengirim siaran. Diabaikan saat terputus, karena supabase-js akan mengalihkannya ke HTTP satu per satu. */
  send(event: string, payload: Record<string, unknown>): boolean {
    if (!this.online || !this.channel) return false;
    void this.channel.send({ type: 'broadcast', event, payload });
    return true;
  }
  track(meta: Record<string, unknown>) {
    if (this.online) void this.channel?.track(meta);
  }

  close() {
    this.done = true;
    this.online = false;
    if (this.timer) clearTimeout(this.timer);
    const { client, topic } = this.o;
    if (!this.channel) return;
    const gone = client.removeChannel(this.channel).catch(() => undefined);
    this.channel = null;
    leaving.set(topic, gone);
    void gone.then(() => leaving.get(topic) === gone && leaving.delete(topic));
  }
}
