import { readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize } from 'node:path';
import { build } from 'vite';

const ROOT = join(import.meta.dirname, '..', '..');
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json' };

/** Membangun aplikasi seperti di GitHub Actions. */
export async function buildSite(name: string, env: Record<string, string>): Promise<string> {
  const outDir = join(ROOT, 'tests/.tmp', name);
  rmSync(outDir, { recursive: true, force: true });
  // Nilai kosong tetap ditulis supaya .env.local milik pengembang tidak ikut terpakai.
  const all = { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', VITE_BASE_PATH: '', ...env };
  Object.assign(process.env, all);
  await build({ root: ROOT, logLevel: 'warn', build: { outDir, emptyOutDir: true } });
  return outDir;
}
/** Menyajikan hasil build di bawah subfolder, seperti https://nama.github.io/repo/, termasuk halaman 404. */
export async function serveSite(dir: string, base = '/interactivegamesmp/'): Promise<{ url: string; close(): void }> {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url!, 'http://x').pathname);
    const send = (file: string, status = 200) => res.writeHead(status, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
    if (path.startsWith(base)) {
      const file = join(dir, normalize(path.slice(base.length)) || 'index.html');
      try {
        if (file.startsWith(dir) && statSync(file).isFile()) return void send(file);
        if (statSync(join(file, 'index.html')).isFile()) return void send(join(file, 'index.html'));
      } catch {
        /* lanjut ke 404 */
      }
    }
    send(join(dir, '404.html'), 404);
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}${base}`, close: () => (server.closeAllConnections(), void server.close()) };
}

/** Pelapor sederhana: setiap langkah dicetak, kegagalan menghentikan rangkaian. */
export function reporter(title: string) {
  let n = 0;
  console.log(`\n${title}`);
  return {
    async step(name: string, fn: () => Promise<unknown>) {
      const t = Date.now();
      try {
        await fn();
        n++;
        console.log(`  ✓ ${name} (${((Date.now() - t) / 1000).toFixed(1)} dtk)`);
      } catch (e) {
        console.log(`  ✗ ${name}`);
        throw e;
      }
    },
    get count() {
      return n;
    },
  };
}
export function assert(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Menunggu sampai kondisi terpenuhi. */
export async function until<T>(fn: () => Promise<T | false | null | undefined> | T | false | null | undefined, message: string, timeout = 20_000): Promise<T> {
  const end = Date.now() + timeout;
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() > end) throw new Error(`Waktu habis: ${message}`);
    await sleep(120);
  }
}
