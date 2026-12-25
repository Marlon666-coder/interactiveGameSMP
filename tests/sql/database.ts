/**
 * Menyiapkan database uji. Memakai TEST_DATABASE_URL kalau ada; kalau tidak, menyalakan
 * PostgreSQL sementara dari instalasi lokal (dibutuhkan versi 15 ke atas).
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import pg from 'pg';

const ROOT = join(import.meta.dirname, '..', '..');

function findBin(): string {
  const base = '/usr/lib/postgresql';
  if (existsSync(base)) {
    const v = readdirSync(base).map(Number).filter(Boolean).sort((a, b) => b - a)[0];
    if (v) return join(base, String(v), 'bin');
  }
  const which = spawnSync('sh', ['-c', 'command -v initdb']).stdout.toString().trim();
  if (!which) throw new Error('PostgreSQL tidak ditemukan. Pasang PostgreSQL atau isi TEST_DATABASE_URL.');
  return which.replace(/\/initdb$/, '');
}

function startServer(): { url: string; stop(): void } {
  const bin = findBin();
  const dir = mkdtempSync(join(tmpdir(), 'mathverse-pg-'));
  const port = 54000 + Math.floor(Math.random() * 900);
  // initdb menolak berjalan sebagai root, jadi pindah ke pengguna postgres kalau perlu.
  const root = process.getuid?.() === 0;
  const run = (cmd: string, args: string[]) => (root ? execFileSync('runuser', ['-u', 'postgres', '--', cmd, ...args], { stdio: 'pipe' }) : execFileSync(cmd, args, { stdio: 'pipe' }));
  if (root) {
    chmodSync(dir, 0o777);
    execFileSync('chown', ['postgres', dir]);
  }
  const data = join(dir, 'data');
  run(join(bin, 'initdb'), ['-D', data, '-U', 'postgres', '-A', 'trust', '-E', 'UTF8', '--no-sync']);
  run(join(bin, 'pg_ctl'), ['-D', data, '-o', `-p ${port} -k ${dir} -c fsync=off -c listen_addresses=127.0.0.1`, '-w', '-l', join(dir, 'log'), 'start']);
  return {
    url: `postgres://postgres@127.0.0.1:${port}/postgres`,
    stop() {
      try {
        run(join(bin, 'pg_ctl'), ['-D', data, '-m', 'immediate', 'stop']);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  };
}

export interface TestDb {
  url: string;
  admin: pg.Pool;
  /** Membuat pengguna auth baru dan mengembalikan id-nya. */
  addUser(email?: string): Promise<string>;
  /** Menjalankan satu query sebagai pemain (peran authenticated dengan klaim JWT), seperti lewat API Supabase. */
  as<T = unknown>(uid: string | null, sql: string, params?: unknown[]): Promise<T[]>;
  /** Memanggil fungsi RPC sebagai pemain. */
  rpc<T = unknown>(uid: string | null, fn: string, args?: Record<string, unknown>): Promise<T>;
  close(): Promise<void>;
}

export const migrationFiles = () => readdirSync(join(ROOT, 'supabase/migrations')).filter((f) => f.endsWith('.sql')).sort().map((f) => join(ROOT, 'supabase/migrations', f));
export const seedFiles = () => [join(ROOT, 'supabase/seed.sql'), ...readdirSync(join(ROOT, 'supabase/seed')).sort().map((f) => join(ROOT, 'supabase/seed', f))];

export async function createTestDb(): Promise<TestDb> {
  const server = process.env.TEST_DATABASE_URL ? { url: process.env.TEST_DATABASE_URL, stop() {} } : startServer();
  const name = `mathverse_test_${Date.now().toString(36)}`;
  const boot = new pg.Client({ connectionString: server.url });
  await boot.connect();
  await boot.query(`create database ${name}`);
  await boot.end();
  const url = new URL(server.url);
  url.pathname = `/${name}`;
  const admin = new pg.Pool({ connectionString: url.href, max: 24 });
  await admin.query(readFileSync(join(import.meta.dirname, 'supabase-stub.sql'), 'utf8'));
  for (const f of [...migrationFiles(), ...seedFiles()]) {
    try {
      await admin.query(readFileSync(f, 'utf8'));
    } catch (e) {
      throw new Error(`${f}: ${(e as Error).message}`, { cause: e });
    }
  }

  const db: TestDb = {
    url: url.href,
    admin,
    async addUser(email = `${Math.random().toString(36).slice(2)}@contoh.id`) {
      const { rows } = await admin.query('insert into auth.users (email) values ($1) returning id', [email]);
      return rows[0].id;
    },
    async as(uid, sql, params = []) {
      const c = await admin.connect();
      try {
        await c.query('begin');
        await c.query('select set_config($1, $2, true)', ['request.jwt.claims', uid ? JSON.stringify({ sub: uid, role: 'authenticated' }) : '']);
        await c.query(`set local role ${uid ? 'authenticated' : 'anon'}`);
        const { rows } = await c.query(sql, params);
        await c.query('commit');
        return rows;
      } catch (e) {
        await c.query('rollback');
        throw e;
      } finally {
        c.release();
      }
    },
    async rpc(uid, fn, args = {}) {
      const names = Object.keys(args);
      const values = Object.values(args).map((v) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v));
      const rows = await db.as<{ out: never }>(uid, `select public.${fn}(${names.map((n, i) => `${n} := $${i + 1}`).join(', ')}) as out`, values);
      return rows[0]?.out as never;
    },
    async close() {
      await admin.end();
      server.stop();
    },
  };
  return db;
}
