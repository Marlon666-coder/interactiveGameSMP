/** Mode Demo dari halaman depan sampai progres tersimpan, tanpa server apa pun. */
import type { Page } from 'playwright-core';
import { TOPICS } from '@/math/topics';
import { treasuresOfDay } from '@/game/world/treasures';
import { jakartaDate } from '@/systems/daily';
import { openBrowser, playChallenge, demoAnswer, fillAnswer, watch } from './browser';
import { assert, buildSite, reporter, serveSite, sleep, until } from './site';

export async function demo(shots?: string) {
  const t = reporter('Mode Demo: satu pemain dari awal sampai progres tersimpan');
  const dir = await buildSite('demo', {});
  const site = await serveSite(dir);
  const browser = await openBrowser();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 760 } });
  await ctx.addInitScript(() => {
    if (!localStorage.getItem('mathverse:settings')) localStorage.setItem('mathverse:settings', JSON.stringify({ state: { quality: 'low' }, version: 1 }));
  });
  const page = await ctx.newPage();
  const w = watch(page, 'demo');
  const shot = (name: string, p: Page = page) => (shots ? p.screenshot({ path: `${shots}/${name}.jpg`, type: 'jpeg', quality: 82 }) : Promise.resolve());
  const coins = async () => JSON.parse((await page.evaluate(() => localStorage.getItem('mathverse:demo:v1')))!).player as { coins: number; xp: number; level: number; inventory: string[]; avatar: Record<string, string>; daily: { claimed: string[] } };
  const go = (hash: string) => page.evaluate((h) => (location.hash = h), hash);
  const world = () => page.getByRole('button', { name: /Gali/ }).first().waitFor({ timeout: 60_000 });

  try {
    await t.step('halaman depan tampil dan menjelaskan Mode Demo', async () => {
      await page.goto(site.url);
      await page.getByRole('heading', { name: 'Jelajahi pulau yang bisa dihitung' }).waitFor();
      await page.getByText(/multiplayer belum aktif/).first().waitFor();
      assert(!(await page.getByRole('button', { name: 'Daftar' }).count()), 'tombol Daftar tidak boleh ada tanpa server');
    });
    await t.step('soal contoh di halaman depan bisa dijawab', async () => {
      await page.getByRole('heading', { name: 'Coba satu soalnya' }).scrollIntoViewIfNeeded();
      await page.locator('[data-soal]').waitFor();
      const { kind, key } = await demoAnswer(page);
      await fillAnswer(page, kind, key, false);
      await page.getByRole('button', { name: 'Kirim jawaban' }).click();
      await page.getByText('Belum tepat').waitFor();
      await page.getByRole('heading', { name: 'Caranya' }).waitFor();
    });
    await t.step('nama yang tidak sah ditolak, lalu karakter dibuat', async () => {
      await page.getByRole('button', { name: 'Main sekarang' }).first().click();
      await page.getByRole('heading', { name: 'Buat karaktermu' }).waitFor();
      await page.getByLabel('Nama pemain').fill('9');
      await page.getByRole('button', { name: 'Masuk ke pulau' }).click();
      await page.getByText('Pilih kelasmu dulu.').waitFor();
      await page.getByRole('tab', { name: 'Rambut' }).click();
      await page.getByRole('button', { name: 'Kerudung Segi Empat' }).click();
      await page.getByLabel('Nama pemain').fill('Siti_7');
      await page.getByText('Kelas 7', { exact: true }).click();
      await page.getByRole('button', { name: 'Masuk ke pulau' }).click();
      await world();
      assert((await coins()).avatar.hair === 'kerudung-segiempat', 'kerudung tersimpan');
      await shot('demo-dunia');
    });
    await t.step('berjalan, melompat, dan bicara dengan NPC lewat keyboard', async () => {
      const at = () => page.locator('output[aria-label="Koordinatmu"]').first().innerText();
      const before = await at();
      await page.keyboard.down('KeyA');
      await page.locator('button:has(kbd)').waitFor({ timeout: 20_000 });
      await page.keyboard.up('KeyA');
      assert((await at()) !== before, 'koordinat berubah saat berjalan');
      await page.keyboard.press('Space');
      await page.keyboard.press('KeyE');
      await page.getByRole('dialog', { name: 'Percakapan dengan Bu Sigma' }).waitFor();
      await page.getByRole('button', { name: 'Bagaimana cara mencari harta?' }).click();
      await page.getByRole('button', { name: 'Buka petunjuk harta' }).waitFor();
      await page.keyboard.press('Escape');
    });
    await t.step('portal kelas membuka Math Academy', async () => {
      await page.keyboard.press('KeyM');
      await page.getByRole('button', { name: /^Math Academy, titik/ }).click();
      await page.getByRole('button', { name: 'Pergi ke sini' }).click();
      await world();
      await sleep(600);
      await page.keyboard.down('KeyW');
      await page.getByRole('heading', { name: 'Math Academy' }).waitFor({ timeout: 25_000 });
      await page.keyboard.up('KeyW');
      assert(page.url().includes('kelas=8'), 'portal tengah menuju kelas 8');
    });
    await t.step('tantangan adaptif: salah menambah latihan, hasil dan hadiah tampil', async () => {
      await go('#/dunia/akademi/pecahan');
      await page.getByRole('button', { name: 'Mulai tantangan' }).click();
      const n = await playChallenge(page, (i) => i !== 1, async (i, s) => void (i === 1 && s === 'hasil' && (await sleep(1200), await shot('demo-pembahasan'))));
      assert(n === 6, `5 soal + 1 latihan tambahan, ternyata ${n}`);
      await page.getByText('dari 6 benar').waitFor();
      await page.getByText('First Step').waitFor({ timeout: 8000 });
      await shot('demo-hasil');
      assert((await coins()).xp > 0, 'XP bertambah');
    });
    await t.step('keluar di tengah tantangan meminta konfirmasi', async () => {
      await page.getByRole('button', { name: 'Main lagi' }).click();
      await page.locator('[data-soal]').waitFor();
      await page.getByRole('button', { name: 'Tutup buku' }).last().click();
      await page.getByRole('alertdialog').getByText('Keluar dari tantangan?').waitFor();
      await page.getByRole('button', { name: 'Lanjut mengerjakan' }).click();
      await playChallenge(page, () => true);
      await page.getByText('Sempurna!').waitFor();
    });
    await t.step('naik level menampilkan level lama, level baru, dan hadiahnya', async () => {
      await page.getByRole('heading', { name: 'Naik level!' }).waitFor({ timeout: 10_000 });
      await page.getByLabel('Dari level 1 ke level 2').waitFor();
      await sleep(900);
      await shot('demo-naik-level');
      await page.getByRole('button', { name: 'Lanjutkan' }).click();
      // Kenaikan level berikutnya bisa muncul kapan saja; ditutup otomatis supaya langkah lain bisa lanjut.
      await page.addLocatorHandler(page.getByRole('heading', { name: 'Naik level!' }), () => page.getByRole('button', { name: 'Lanjutkan' }).click());
    });
    await t.step('setiap materi di semua kelas bisa dimulai', async () => {
      for (const topic of TOPICS) {
        await go(`#/dunia/akademi/${topic.id}`);
        await page.getByRole('heading', { name: topic.name, exact: true }).waitFor();
        await page.getByRole('button', { name: 'Mulai tantangan' }).click();
        const { kind, key } = await (await page.locator('[data-soal]').waitFor(), demoAnswer(page));
        await fillAnswer(page, kind, key, true);
        await page.getByRole('button', { name: 'Kirim jawaban' }).click();
        await page.getByRole('button', { name: 'Soal berikutnya' }).waitFor();
        assert(!(await page.getByText('Belum tepat').count()), `jawaban benar diterima untuk ${topic.id}`);
      }
    });
    await t.step('soal kilat berisi 10 soal', async () => {
      await go('#/dunia/akademi?kelas=9');
      await page.getByRole('button', { name: /Soal kilat kelas 9/ }).click();
      assert((await playChallenge(page, () => true)) === 10, 'soal kilat harus 10');
      await page.getByText('dari 10 benar').waitFor();
    });
    await t.step('misi harian diklaim sekali', async () => {
      await go('#/dunia/harian');
      const before = (await coins()).coins;
      await page.getByRole('button', { name: 'Ambil' }).first().click();
      await page.getByText('Sudah diambil').first().waitFor();
      assert((await coins()).coins >= before + 15, 'koin misi masuk');
      assert((await coins()).daily.claimed.includes('soal5'), 'klaim tercatat');
    });
    await t.step('membeli item di toko: konfirmasi, saldo, dan pakai', async () => {
      await go('#/dunia/toko');
      await page.getByRole('button', { name: /^Topi Bisbol/ }).click();
      const before = await coins();
      await page.getByRole('button', { name: /^Beli/ }).click();
      await page.getByRole('alertdialog').getByRole('button', { name: 'Batal' }).click();
      assert((await coins()).coins === before.coins, 'batal tidak mengurangi koin');
      await page.getByRole('button', { name: /^Beli/ }).click();
      await page.getByRole('alertdialog').getByRole('button', { name: 'Beli', exact: true }).click();
      await page.getByRole('button', { name: 'Pakai', exact: true }).click();
      await page.getByText('Sedang dipakai').waitFor();
      await shot('demo-toko');
      const after = await coins();
      assert(after.coins === before.coins - 50 && after.inventory.includes('topi-bisbol') && after.avatar.hat === 'topi-bisbol', 'item dibeli dan dipakai');
    });
    await t.step('Avatar Studio: mencoba item terkunci tidak bisa disimpan, perubahan sendiri bisa', async () => {
      await go('#/dunia/studio');
      await page.getByRole('tab', { name: 'Aksesori' }).click();
      await page.getByRole('button', { name: /^Sayap Naga/ }).click();
      await page.getByText('Mencoba Sayap Naga').waitFor();
      assert(await page.getByRole('button', { name: 'Simpan avatar' }).isDisabled(), 'item belum dimiliki tidak bisa disimpan');
      await shot('demo-studio');
      await page.getByRole('button', { name: 'Batal' }).click();
      await page.getByRole('tab', { name: 'Tubuh' }).click();
      // Penampilan awal bisa acak, jadi pilih bentuk tubuh yang berbeda dari sekarang.
      const [name, id] = (await coins()).avatar.build === 'kekar' ? ['Mungil', 'mungil'] : ['Kekar', 'kekar'];
      await page.getByRole('button', { name }).click();
      await page.getByRole('button', { name: 'Simpan avatar' }).click();
      await page.getByText('Avatar tersimpan.').waitFor();
      assert((await coins()).avatar.build === id, 'bentuk tubuh tersimpan');
    });
    await t.step('mencari harta: hitung koordinat, gali, jawab, peti terbuka', async () => {
      const [spot] = treasuresOfDay(jakartaDate());
      await page.goto(`${site.url}?uji=1#/dunia`);
      await world();
      await page.evaluate(([x, z]) => (window as unknown as { mathverse: { pindah(x: number, z: number): void } }).mathverse.pindah(x!, z!), [spot!.x * 4 + 1, -spot!.y * 4 + 1]);
      await sleep(900);
      await page.keyboard.press('KeyG');
      await page.locator('[data-soal]').waitFor({ timeout: 15_000 });
      const before = (await coins()).coins;
      await playChallenge(page, () => true);
      await page.getByRole('heading', { name: 'Peti terbuka!' }).waitFor();
      assert((await coins()).coins >= before + 20, 'koin harta masuk');
      await page.getByRole('button', { name: 'Kembali ke pulau' }).click();
      await sleep(1200);
      await shot('demo-harta');
    });
    await t.step('Math Battle jelas dinyatakan tidak aktif di Mode Demo', async () => {
      await go('#/dunia/arena');
      await page.getByText('Multiplayer tidak aktif di Mode Demo').waitFor();
    });
    await t.step('progres tetap ada setelah halaman dimuat ulang', async () => {
      const before = await coins();
      await page.goto(`${site.url}#/dunia/profil`);
      await page.reload();
      await page.getByRole('heading', { name: 'Siti_7' }).waitFor();
      await page.getByText(`Level ${before.level}`, { exact: true }).first().waitFor();
      await shot('demo-profil');
      assert(JSON.stringify((await coins()).inventory) === JSON.stringify(before.inventory), 'inventori sama');
    });
    await t.step('alamat tanpa hash di GitHub Pages dialihkan ke halaman yang benar', async () => {
      // Nama host dipetakan ke server lokal supaya 404.html berjalan seperti di nama.github.io/repo/.
      const c = await browser.newContext();
      const save = await page.evaluate(() => localStorage.getItem('mathverse:demo:v1'));
      await c.addInitScript((s) => {
        localStorage.setItem('mathverse:demo:v1', s!);
        localStorage.setItem('mathverse:mode', 'demo');
      }, save);
      const p = await c.newPage();
      const pages = site.url.replace('127.0.0.1', 'uji.github.io');
      await p.goto(`${pages}dunia/profil`);
      await until(() => p.url() === `${pages}#/dunia/profil`, 'dialihkan ke rute hash');
      await p.getByRole('heading', { name: 'Siti_7' }).waitFor();
      await c.close();
    });
    await t.step('tanpa WebGL: penjelasan tampil dan tantangan tetap bisa dikerjakan', async () => {
      const p = await ctx.newPage();
      const pw = watch(p, 'tanpa3d');
      await p.goto(`${site.url}?tanpa3d=1#/dunia`);
      await p.getByRole('heading', { name: 'Dunia 3D tidak bisa ditampilkan' }).waitFor();
      await p.getByRole('button', { name: 'Pilih materi' }).click();
      await p.getByRole('link', { name: /Bilangan Bulat/ }).click();
      await p.getByRole('button', { name: 'Mulai tantangan' }).click();
      await playChallenge(p, () => true);
      await p.getByText('dari 5 benar').waitFor();
      assert(!pw.problems.length, pw.problems.join('\n'));
      await p.close();
    });
    await t.step('layar ponsel: joystick, tombol lompat, dan menu', async () => {
      const m = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
      const p = await m.newPage();
      const pw = watch(p, 'ponsel');
      const save = await page.evaluate(() => localStorage.getItem('mathverse:demo:v1'));
      await m.addInitScript((s) => {
        localStorage.setItem('mathverse:demo:v1', s!);
        localStorage.setItem('mathverse:mode', 'demo');
      }, save);
      await p.goto(`${site.url}?uji=1#/dunia`);
      await p.getByRole('button', { name: 'Lompat' }).waitFor({ timeout: 60_000 });
      const where = () => p.evaluate(() => (window as unknown as { mathverse: { aku(): { x: number; z: number } } }).mathverse.aku());
      const a = await where();
      // Dorong joystick ke depan lewat peristiwa sentuh sungguhan.
      const cdp = await m.newCDPSession(p);
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await touch('touchStart', 92, 748);
      await touch('touchMove', 92, 700);
      await sleep(1500);
      await shot('demo-ponsel', p);
      await touch('touchEnd', 92, 700);
      const b = await where();
      assert(b.z < a.z - 2, `karakter maju dengan joystick: ${a.z} -> ${b.z}`);
      await p.getByRole('button', { name: 'Buka buku' }).tap();
      await p.getByRole('navigation', { name: 'Halaman buku' }).getByRole('button', { name: 'Toko' }).last().tap();
      await p.getByRole('heading', { name: 'Avatar Shop' }).waitFor();
      assert(!pw.problems.length, pw.problems.join('\n'));
      await m.close();
    });
    await t.step('menghapus progres demo mengembalikan ke halaman depan', async () => {
      await page.goto(`${site.url}#/dunia/pengaturan`);
      await page.reload();
      await page.locator('summary').click();
      await page.getByLabel(/Ketik "Siti_7"/).fill('Siti_7');
      await page.getByRole('button', { name: 'Hapus progres demo', exact: true }).click();
      await page.getByRole('button', { name: 'Hapus permanen' }).click();
      await page.getByRole('heading', { name: 'Jelajahi pulau yang bisa dihitung' }).waitFor();
      assert((await page.evaluate(() => localStorage.getItem('mathverse:demo:v1'))) === null, 'data demo terhapus');
    });
    // Alamat tanpa hash memang dijawab 404.html oleh GitHub Pages; itu bukan kesalahan aplikasi.
    const problems = w.problems.filter((p) => !/404/.test(p));
    assert(!problems.length, `kesalahan di konsol:\n${problems.join('\n')}`);
    return t.count;
  } catch (e) {
    await page.screenshot({ path: 'tests/.tmp/gagal-demo.jpg', type: 'jpeg' }).catch(() => undefined);
    console.log(w.problems.slice(0, 12).join('\n'));
    throw e;
  } finally {
    await browser.close();
    site.close();
  }
}
