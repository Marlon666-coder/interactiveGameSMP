import { chromium, type Browser, type Page } from 'playwright-core';
import { buildQuestion } from '@/math/engine';
import { topicById } from '@/math/topics';
import type { AnswerKey, AnswerKind } from '@/math/types';

/** Browser yang dipakai: CHROME_PATH, atau lokasi umum Chrome/Chromium. */
export async function openBrowser(): Promise<Browser> {
  const paths = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
  const { existsSync } = await import('node:fs');
  const executablePath = paths.find((x) => x && existsSync(x));
  if (!executablePath) throw new Error('Chrome tidak ditemukan. Isi variabel CHROME_PATH dengan lokasi berkas programnya.');
  // SwiftShader membuat WebGL jalan juga di mesin tanpa kartu grafis.
  return chromium.launch({ executablePath, args: ['--no-sandbox', '--host-resolver-rules=MAP uji.github.io 127.0.0.1', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
}

export interface Watched {
  page: Page;
  problems: string[];
}
/** Mencatat semua kesalahan konsol dan halaman supaya uji gagal kalau ada. */
export function watch(page: Page, name = ''): Watched {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(`${name} pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/swiftshader|GL Driver|GPU stall/i.test(m.text())) problems.push(`${name} console: ${m.text()}`);
  });
  return { page, problems };
}

const typed = (key: AnswerKey, kind: AnswerKind) => (kind === 'number' ? String((key as { v: number }).v).replace('.', ',') : (key as string[])[0]!);

/** Mengisi jawaban di kartu soal. right = false memilih jawaban yang pasti salah. */
export async function fillAnswer(page: Page, kind: AnswerKind, key: AnswerKey, right: boolean) {
  const card = page.locator('[data-soal]');
  if (kind === 'choice' || kind === 'boolean') {
    const correct = kind === 'boolean' ? (key ? 0 : 1) : (key as number);
    const count = await card.getByRole('radio').count();
    await card.getByRole('radio').nth(right ? correct : (correct + 1) % count).click();
  } else if (kind === 'match') {
    const order = key as number[];
    const buttons = card.locator('.grid-cols-2 > div').nth(1).getByRole('button');
    for (let i = 0; i < order.length; i++) await buttons.nth(right ? order[i]! : order[order.length - 1 - i]!).click();
  } else {
    await card.getByRole('textbox').fill(right ? typed(key, kind) : '98765');
  }
}
/** Kunci soal Mode Demo dihitung ulang dari id soalnya (materi.bentuk.benih). */
export async function demoAnswer(page: Page) {
  const id = (await page.locator('[data-soal]').getAttribute('data-soal'))!;
  const [topic, template, seed] = id.split('.') as [string, string, string];
  const t = topicById(topic);
  const q = buildQuestion(t, t.templates.find((x) => x.id === template)!, parseInt(seed, 36));
  return { id, kind: q.kind, key: q.answer };
}
/** Mengerjakan satu sesi tantangan sampai layar hasil. Mengembalikan banyak soal yang dikerjakan. */
export async function playChallenge(page: Page, right: (i: number) => boolean, onStep?: (i: number, stage: 'soal' | 'hasil') => Promise<void>) {
  for (let i = 0, last = ''; ; i++) {
    await page.waitForFunction((prev) => {
      const id = document.querySelector('[data-soal]')?.getAttribute('data-soal');
      return !!id && id !== prev;
    }, last, { timeout: 30_000 });
    const { id, kind, key } = await demoAnswer(page);
    last = id;
    await onStep?.(i, 'soal');
    await fillAnswer(page, kind, key, right(i));
    await page.getByRole('button', { name: 'Kirim jawaban' }).click();
    const next = page.getByRole('button', { name: /^(Soal berikutnya|Lihat hasil)$/ });
    await next.waitFor();
    await onStep?.(i, 'hasil');
    const finished = (await next.innerText()).includes('Lihat hasil');
    await next.click();
    if (finished) return i + 1;
  }
}
