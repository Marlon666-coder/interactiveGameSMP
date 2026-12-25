/** Multiplayer dengan beberapa browser sungguhan melawan emulator Supabase (database dan migrasi asli). */
import type { Page } from 'playwright-core';
import type { AnswerKey, AnswerKind } from '@/math/types';
import { ANON_KEY, startEmulator } from '../emulator/server';
import { fillAnswer, openBrowser, watch, type Watched } from './browser';
import { assert, buildSite, reporter, serveSite, sleep, until } from './site';

type Debug = { aku(): { x: number; z: number; coord: { x: number; y: number }; fps: number }; lain(): { username: string; level: number; hat: string | null; build: string; posisi: { x: number; z: number } | null }[]; pindah(x: number, z: number): void };
declare global {
  interface Window {
    mathverse: Debug;
  }
}

export async function online(shots?: string) {
  const t = reporter('Mode online: beberapa pemain di browser terpisah');
  const emu = await startEmulator();
  const dir = await buildSite('online', { VITE_SUPABASE_URL: emu.url, VITE_SUPABASE_ANON_KEY: ANON_KEY });
  const site = await serveSite(dir);
  const browser = await openBrowser();
  const seen: Watched[] = [];
  const shot = (p: Page, name: string) => (shots ? p.screenshot({ path: `${shots}/${name}.jpg`, type: 'jpeg', quality: 82 }) : Promise.resolve());
  const idOf = async (name: string) => (await emu.db.admin.query<{ id: string }>('select id from profiles where username = $1', [name])).rows[0]!.id;

  async function newPlayer(name: string, size = { width: 1000, height: 640 }): Promise<Page> {
    const ctx = await browser.newContext({ viewport: size });
    await ctx.addInitScript(() => {
      if (location.protocol !== 'about:' && !localStorage.getItem('mathverse:settings')) localStorage.setItem('mathverse:settings', JSON.stringify({ state: { quality: 'low' }, version: 1 }));
    });
    const page = await ctx.newPage();
    seen.push(watch(page, name));
    await page.goto(`${site.url}?uji=1#/daftar`);
    await page.getByLabel('Email').fill(`${name.toLowerCase()}@contoh.id`);
    await page.getByLabel('Kata sandi', { exact: true }).fill('belajar123');
    await page.getByRole('button', { name: 'Buat akun' }).click();
    await page.getByRole('heading', { name: 'Buat karaktermu' }).waitFor();
    await page.getByLabel('Nama pemain').fill(name);
    await page.getByText('Kelas 8', { exact: true }).click();
    await page.getByRole('button', { name: 'Masuk ke pulau' }).click();
    await page.getByRole('button', { name: /Gali/ }).first().waitFor({ timeout: 60_000 });
    return page;
  }
  const others = (p: Page) => p.evaluate(() => window.mathverse.lain());
  const me = (p: Page) => p.evaluate(() => window.mathverse.aku());

  try {
    let ani!: Page;
    let budi!: Page;
    await t.step('dua pemain mendaftar, membuat karakter, dan masuk ke dunia yang sama', async () => {
      ani = await newPlayer('Ani');
      budi = await newPlayer('Budi');
      await ani.getByText('2 pemain di sini').waitFor({ timeout: 15_000 });
      await budi.getByText('2 pemain di sini').waitFor({ timeout: 15_000 });
    });
    await t.step('posisi pemain lain tersinkron saat berjalan', async () => {
      await until(async () => (await others(budi))[0]?.posisi, 'Budi menerima posisi Ani');
      await ani.keyboard.down('KeyD');
      await sleep(2600);
      await ani.keyboard.up('KeyD');
      const a = await me(ani);
      assert(a.x > 4, `Ani seharusnya bergerak ke timur, x = ${a.x}`);
      await until(async () => {
        const p = (await others(budi))[0]?.posisi;
        return p && Math.hypot(p.x - a.x, p.z - a.z) < 0.8;
      }, 'avatar Ani di layar Budi sampai di posisi yang sama');
      await shot(budi, 'dunia-bersama');
    });
    await t.step('pesan cepat terkirim dan tampil di pemain lain', async () => {
      await ani.keyboard.press('KeyT');
      await ani.getByRole('button', { name: 'Ayo ke sini!' }).click();
      await budi.getByText('Ayo ke sini!').first().waitFor({ timeout: 8000 });
    });
    await t.step('ganti avatar langsung terlihat oleh pemain lain', async () => {
      await emu.db.admin.query("update profiles set coins = 500 where username = 'Ani'");
      await ani.reload();
      await ani.getByRole('button', { name: /Gali/ }).first().waitFor({ timeout: 60_000 });
      await ani.evaluate(() => (location.hash = '#/dunia/toko'));
      await ani.getByRole('button', { name: /^Topi Bisbol/ }).click();
      await ani.getByRole('button', { name: /^Beli/ }).click();
      await ani.getByRole('alertdialog').getByRole('button', { name: 'Beli', exact: true }).click();
      await ani.getByRole('button', { name: 'Pakai', exact: true }).click();
      await until(async () => (await others(budi)).some((p) => p.username === 'Ani' && p.hat === 'topi-bisbol'), 'topi Ani terlihat di layar Budi');
      const { rows } = await emu.db.admin.query("select coins, avatar->>'hat' as hat from profiles where username = 'Ani'");
      assert(rows[0].coins === 450 && rows[0].hat === 'topi-bisbol', `saldo dan topi tersimpan di database: ${JSON.stringify(rows[0])}`);
    });

    let build = '';
    await t.step('server menutup channel: dunia tersambung lagi sendiri', async () => {
      assert(emu.closeChannels(await idOf('Budi'), 'Too many messages per second') > 0, 'channel Budi ditutup server');
      await budi.getByText('Menyambung ulang…').waitFor({ timeout: 4000 });
      await budi.getByText('2 pemain di sini').waitFor({ timeout: 15_000 });
      await ani.evaluate(() => (location.hash = '#/dunia'));
      await until(async () => (await others(ani)).some((p) => p.username === 'Budi'), 'Budi muncul lagi di layar Ani');
      await budi.evaluate(() => window.mathverse.pindah(-6, 8));
      await until(async () => {
        const p = (await others(ani))[0]?.posisi;
        return p && Math.hypot(p.x + 6, p.z - 8) < 1;
      }, 'posisi Budi terkirim lagi setelah tersambung');
    });
    await t.step('ganti avatar berkali-kali tidak melewati batas presence', async () => {
      await ani.evaluate(() => (location.hash = '#/dunia/studio'));
      await ani.getByRole('tab', { name: 'Tubuh' }).click();
      const { rows } = await emu.db.admin.query("select avatar->>'build' as build from profiles where username = 'Ani'");
      for (let i = 0; i < 7; i++) {
        build = (i % 2 === 0) === (rows[0].build === 'kekar') ? 'mungil' : 'kekar';
        await ani.getByRole('button', { name: build === 'kekar' ? 'Kekar' : 'Mungil' }).click();
        await ani.getByRole('button', { name: 'Simpan avatar' }).click();
        await until(async () => (await emu.db.admin.query("select avatar->>'build' as build from profiles where username = 'Ani'")).rows[0].build === build, `avatar ke-${i + 1} tersimpan`);
      }
      assert(!emu.closures.some((c) => /presence/.test(c)), `server tidak menutup channel karena presence: ${emu.closures}`);
      assert(emu.joined(await idOf('Ani'), 'world:'), 'Ani tetap terhubung ke dunia');
    });

    let code = '';
    let cici!: Page;
    await t.step('membuat room dan bergabung dengan kode maupun tautan', async () => {
      await ani.evaluate(() => (location.hash = '#/dunia/arena'));
      await ani.getByRole('radio', { name: '3', exact: true }).click();
      await ani.getByRole('button', { name: 'Buat room' }).click();
      const label = ani.getByText('Kode room').locator('xpath=following-sibling::p');
      code = (await label.innerText()).trim();
      assert(/^[A-Z2-9]{6}$/.test(code), `kode room ${code}`);
      await budi.evaluate(() => (location.hash = '#/dunia/arena'));
      await budi.getByLabel('Kode room').fill(code.toLowerCase());
      await budi.getByRole('button', { name: 'Gabung' }).click();
      await ani.getByText('Pemain (2 dari 3)').waitFor({ timeout: 8000 });
      cici = await newPlayer('Cici');
      await cici.evaluate((c) => (location.hash = `#/dunia/arena/${c}`), code);
      await ani.getByText('Pemain (3 dari 3)').waitFor({ timeout: 10_000 });
    });
    await t.step('room penuh menolak pemain keempat', async () => {
      const dodi = await newPlayer('Dodi', { width: 800, height: 600 });
      await dodi.evaluate((c) => (location.hash = `#/dunia/arena/${c}`), code);
      await dodi.getByText('Room ini sudah penuh.').waitFor({ timeout: 10_000 });
      await dodi.context().close();
    });
    await t.step('pertandingan baru bisa dimulai setelah semua siap', async () => {
      assert(await ani.getByRole('button', { name: 'Mulai', exact: true }).isDisabled(), 'tombol Mulai harus nonaktif');
      await budi.getByRole('button', { name: 'Siap', exact: true }).click();
      await cici.getByRole('button', { name: 'Siap', exact: true }).click();
      await until(async () => !(await ani.getByRole('button', { name: 'Mulai', exact: true }).isDisabled()), 'tombol Mulai aktif');
      await shot(ani, 'lobby');
      await ani.getByRole('button', { name: 'Mulai', exact: true }).click();
      await budi.getByText('Pertandingan dimulai dalam').waitFor({ timeout: 6000 });
    });

    const { rows: room } = await emu.db.admin.query<{ id: string }>('select id from match_rooms where room_code = $1', [code]);
    const question = async (i: number) => (await emu.db.admin.query<{ id: string; kind: AnswerKind; correct_answer: AnswerKey }>('select m.id, m.kind, m.correct_answer from match_questions q join math_questions m on m.id = q.question_id where q.room_id = $1 and q.idx = $2 order by q.round desc limit 1', [room[0]!.id, i])).rows[0]!;
    const respond = async (p: Page, i: number, right: boolean) => {
      const q = await question(i);
      await p.locator(`[data-soal="${q.id}"]`).waitFor({ timeout: 20_000 });
      await fillAnswer(p, q.kind, q.correct_answer, right);
      await p.getByRole('button', { name: 'Kirim jawaban' }).click();
    };
    const plan: [boolean, boolean, boolean][] = Array.from({ length: 10 }, (_, i) => [true, i % 2 === 0, i < 2]);
    await t.step('semua pemain mendapat soal yang sama, dan hasil muncul serentak', async () => {
      const q = await question(0);
      for (const p of [ani, budi, cici]) await p.locator(`[data-soal="${q.id}"]`).waitFor({ timeout: 15_000 });
      await respond(ani, 0, plan[0]![0]);
      await ani.getByText('Jawaban terkirim.').waitFor();
      await shot(ani, 'menunggu');
      assert(!(await budi.getByText('Caranya').count()), 'pembahasan belum boleh terlihat sebelum semua menjawab');
      await respond(budi, 0, plan[0]![1]);
      await respond(cici, 0, plan[0]![2]);
      for (const p of [ani, budi, cici]) await p.getByText('Caranya').waitFor({ timeout: 6000 });
      await shot(budi, 'pembahasan');
    });
    await t.step('koneksi terputus dan halaman dimuat ulang tidak mengeluarkan pemain', async () => {
      assert(emu.dropSockets(await idOf('Budi')) > 0, 'sambungan Budi terputus');
      // Cici membuka ulang aplikasi dari dunia, bukan dari halaman arena, dan harus dibawa kembali otomatis.
      await cici.goto('about:blank');
      await cici.goto(`${site.url}?uji=1#/dunia`);
      await respond(ani, 1, plan[1]![0]);
      await respond(budi, 1, plan[1]![1]);
      await respond(cici, 1, plan[1]![2]);
      for (const p of [ani, budi, cici]) await p.getByText('Caranya').waitFor({ timeout: 8000 });
      assert(cici.url().includes(`/dunia/arena/${code}`), 'Cici dibawa kembali ke arena');
    });
    await t.step('server menutup channel room: pertandingan jalan terus dan channel kembali', async () => {
      const id = await idOf('Ani');
      assert(emu.closeChannels(id, 'Token has expired') > 0, 'channel Ani ditutup server');
      await until(async () => emu.joined(id, 'room:') && emu.joined(id, 'world:'), 'Ani bergabung lagi ke room dan dunia');
      // Perubahan avatar terakhir yang tadi ditunda sudah sampai di pemain lain.
      await until(async () => (await others(budi)).find((p) => p.username === 'Ani')?.build === build, 'avatar terakhir Ani terlihat di layar Budi');
      assert(!emu.closures.some((c) => /presence/.test(c)), `tidak ada penutupan karena presence: ${emu.closures}`);
    });
    await t.step('sisa soal sampai papan hasil akhir', async () => {
      for (let i = 2; i < 10; i++) {
        await Promise.all([respond(ani, i, plan[i]![0]), respond(budi, i, plan[i]![1]), respond(cici, i, plan[i]![2])]);
        if (i === 4) {
          await ani.getByText('Caranya').waitFor({ timeout: 8000 });
          await shot(ani, 'peringkat-sementara');
        }
      }
      for (const p of [ani, budi, cici]) await p.getByRole('list', { name: 'Hasil akhir' }).waitFor({ timeout: 20_000 });
      const order = async (p: Page) => (await p.getByRole('list', { name: 'Hasil akhir' }).innerText()).match(/Ani|Budi|Cici/g);
      for (const p of [ani, budi, cici]) assert((await order(p))?.join() === 'Ani,Budi,Cici', `urutan peringkat sama di semua layar: ${await order(p)}`);
      await ani.getByText('Kamu juara!').waitFor();
      await shot(ani, 'hasil');
    });
    await t.step('hadiah dicairkan server satu kali dan tampil di permainan', async () => {
      const { rows } = await emu.db.admin.query("select p.username, l.xp, l.coins from reward_ledger l join profiles p on p.id = l.player_id where l.source = 'match' order by l.coins desc");
      assert(JSON.stringify(rows) === JSON.stringify([{ username: 'Ani', xp: 100, coins: 50 }, { username: 'Budi', xp: 60, coins: 30 }, { username: 'Cici', xp: 38, coins: 20 }]), `buku besar hadiah: ${JSON.stringify(rows)}`);
      await ani.getByRole('heading', { name: 'Naik level!' }).waitFor({ timeout: 8000 });
      await shot(ani, 'naik-level');
      await ani.getByRole('button', { name: 'Lanjutkan' }).click();
    });
    await t.step('tanding ulang, lalu host keluar dan digantikan', async () => {
      await ani.getByRole('button', { name: 'Tanding ulang' }).click();
      await budi.getByText('Pemain (3 dari 3)').waitFor({ timeout: 8000 });
      await ani.getByRole('button', { name: 'Keluar room' }).click();
      await ani.getByRole('alertdialog').getByRole('button', { name: 'Keluar', exact: true }).click();
      await budi.getByText('Pemain (2 dari 3)').waitFor({ timeout: 8000 });
      const hosts = await Promise.all([budi, cici].map((p) => p.getByRole('button', { name: 'Mulai', exact: true }).count()));
      assert(hosts[0]! + hosts[1]! === 1, 'tepat satu host baru');
    });
    await t.step('papan peringkat memuat ketiga pemain', async () => {
      await ani.evaluate(() => (location.hash = '#/dunia/peringkat'));
      for (const n of ['Ani', 'Budi', 'Cici']) await ani.getByRole('list', { name: 'Tiga besar' }).getByText(n, { exact: true }).waitFor({ timeout: 8000 });
      await shot(ani, 'papan-peringkat');
    });
    await t.step('pemain yang keluar hilang dari dunia', async () => {
      await cici.context().close();
      await until(async () => !(await others(budi)).some((p) => p.username === 'Cici'), 'Cici hilang dari layar Budi');
    });
    await t.step('login ulang memulihkan progres', async () => {
      await ani.evaluate(() => (location.hash = '#/dunia/pengaturan'));
      await ani.getByRole('button', { name: 'Keluar dari akun' }).click();
      await ani.getByRole('alertdialog').getByRole('button', { name: 'Keluar', exact: true }).click();
      await ani.getByRole('button', { name: 'Masuk', exact: true }).click();
      await ani.getByLabel('Email').fill('ani@contoh.id');
      await ani.getByLabel('Kata sandi', { exact: true }).fill('salah12345');
      await ani.locator('form').getByRole('button', { name: 'Masuk', exact: true }).click();
      await ani.getByText('Email atau kata sandinya salah.').waitFor();
      await ani.getByLabel('Kata sandi', { exact: true }).fill('belajar123');
      await ani.locator('form').getByRole('button', { name: 'Masuk', exact: true }).click();
      await ani.getByRole('link', { name: /Profil Ani, level 2/ }).waitFor({ timeout: 60_000 });
    });
    const problems = seen.flatMap((w) => w.problems).filter((p) => !/WebSocket|ERR_|Failed to load resource/.test(p));
    assert(!problems.length, `kesalahan di konsol:\n${problems.join('\n')}`);
    console.log(`  Lalu lintas Realtime tersibuk: ${emu.peakMessagesPerSecond()} pesan/detik (kuota paket gratis Supabase: 100, dihitung rata-rata per menit)`);
    return t.count;
  } catch (e) {
    for (const [i, w] of seen.entries()) await w.page.screenshot({ path: `tests/.tmp/gagal-online-${i}.jpg`, type: 'jpeg' }).catch(() => undefined);
    console.log(seen.flatMap((w) => w.problems).slice(0, 12).join('\n'));
    throw e;
  } finally {
    await browser.close();
    site.close();
    await emu.close();
  }
}
