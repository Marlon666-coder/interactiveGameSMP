import { createRng } from '@/systems/rng';
import { useSettings } from '@/stores/settings';

/**
 * Semua suara disintesis langsung dengan Web Audio, jadi tidak ada berkas audio yang perlu diunduh
 * dan tidak ada aset berlisensi.
 */
export type Sfx =
  | 'klik' | 'buka' | 'tutup' | 'benar' | 'salah' | 'koin' | 'level' | 'lompat' | 'mendarat' | 'langkah' | 'portal' | 'beli'
  | 'lonceng' | 'detik' | 'gali' | 'peti' | 'pesan' | 'mulai' | 'menang' | 'cebur';
export type Track = 'dunia' | 'tanding' | null;

let ctx: AudioContext | null = null;
let master: GainNode;
let sfxBus: GainNode;
let musicBus: GainNode;
let noiseBuffer: AudioBuffer;

function applyVolume() {
  if (!ctx) return;
  const { master: m, sfx, music } = useSettings.getState();
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(document.hidden ? 0 : m, t, 0.05);
  sfxBus.gain.setTargetAtTime(sfx, t, 0.05);
  musicBus.gain.setTargetAtTime(music * 0.55, t, 0.1);
}

/** Browser hanya mengizinkan suara setelah pemain menyentuh halaman. */
export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return;
  }
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  master = ctx.createGain();
  sfxBus = ctx.createGain();
  musicBus = ctx.createGain();
  master.gain.value = 0;
  sfxBus.connect(master);
  musicBus.connect(master);
  master.connect(comp);
  comp.connect(ctx.destination);
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  applyVolume();
  useSettings.subscribe(applyVolume);
  document.addEventListener('visibilitychange', applyVolume);
  if (track) startSequencer();
}
export function installAudioUnlock() {
  for (const type of ['pointerdown', 'keydown'] as const) window.addEventListener(type, unlockAudio, { passive: true });
}

interface Tone {
  f: number;
  to?: number;
  at?: number;
  len?: number;
  type?: OscillatorType;
  gain?: number;
  attack?: number;
  bus?: GainNode;
}
function tone({ f, to, at = 0, len = 0.2, type = 'triangle', gain = 0.25, attack = 0.004, bus }: Tone, when = ctx!.currentTime) {
  const c = ctx!;
  const t = when + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(bus ?? sfxBus);
  o.start(t);
  o.stop(t + len + 0.03);
}
function hiss({ at = 0, len = 0.12, gain = 0.15, freq = 1200, to, q = 0.8, type = 'bandpass' as BiquadFilterType, bus }: { at?: number; len?: number; gain?: number; freq?: number; to?: number; q?: number; type?: BiquadFilterType; bus?: GainNode }, when = ctx!.currentTime) {
  const c = ctx!;
  const t = when + at;
  const s = c.createBufferSource();
  const f = c.createBiquadFilter();
  const g = c.createGain();
  s.buffer = noiseBuffer;
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + len);
  f.Q.value = q;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(bus ?? sfxBus);
  s.start(t, Math.random() * 0.5, len + 0.05);
}

const note = (semitone: number) => 440 * 2 ** ((semitone - 69) / 12);
const seq = (notes: number[], step: number, opts: Partial<Tone> = {}) => notes.forEach((n, i) => tone({ f: note(n), at: i * step, len: 0.28, ...opts }));

const PLAY: Record<Sfx, (power: number) => void> = {
  klik: () => tone({ f: 620, to: 480, len: 0.06, gain: 0.14, type: 'square' }),
  buka: () => hiss({ len: 0.2, gain: 0.12, freq: 900, to: 3200, q: 0.5 }),
  tutup: () => hiss({ len: 0.16, gain: 0.1, freq: 2800, to: 800, q: 0.5 }),
  benar: () => (seq([72, 76, 79], 0.075, { gain: 0.24 }), tone({ f: note(84), at: 0.225, len: 0.5, gain: 0.22 })),
  salah: () => (tone({ f: 233, to: 196, len: 0.2, gain: 0.2, type: 'sawtooth' }), tone({ f: 185, to: 147, at: 0.16, len: 0.32, gain: 0.18, type: 'sawtooth' })),
  koin: (p) => {
    for (let i = 0; i < Math.min(4, Math.max(1, p)); i++) (tone({ f: note(88), at: i * 0.09, len: 0.07, gain: 0.13, type: 'square' }), tone({ f: note(93), at: i * 0.09 + 0.06, len: 0.24, gain: 0.13, type: 'square' }));
  },
  level: () => (seq([60, 64, 67, 72, 76, 79, 84], 0.085, { gain: 0.24, len: 0.4 }), [72, 76, 79, 84].forEach((n) => tone({ f: note(n), at: 0.62, len: 1.3, gain: 0.13 })), hiss({ at: 0.6, len: 1, gain: 0.05, freq: 6000, type: 'highpass' })),
  lompat: () => tone({ f: 260, to: 560, len: 0.16, gain: 0.13, type: 'sine' }),
  mendarat: (p) => hiss({ len: 0.09, gain: 0.05 + p * 0.1, freq: 260, q: 0.7, type: 'lowpass' }),
  langkah: () => hiss({ len: 0.05, gain: 0.055, freq: 500 + Math.random() * 260, q: 1.1 }),
  portal: () => (hiss({ len: 0.7, gain: 0.12, freq: 400, to: 3600, q: 1.5 }), seq([67, 71, 74, 79, 83], 0.06, { type: 'sine', gain: 0.12, len: 0.35 })),
  beli: () => (seq([79, 83, 86, 91], 0.07, { gain: 0.2 }), PLAY.koin(2)),
  lonceng: () => ([1, 2.01, 2.99, 4.2, 5.4] as const).forEach((k, i) => tone({ f: 392 * k, len: 3.2 / (i + 1), gain: 0.22 / (i + 1), type: 'sine', attack: 0.002 })),
  detik: () => tone({ f: 880, len: 0.05, gain: 0.12, type: 'square' }),
  gali: () => [0, 0.22, 0.44].forEach((at) => (hiss({ at, len: 0.13, gain: 0.2, freq: 700, to: 260, q: 0.6 }), tone({ f: 120, to: 70, at, len: 0.1, gain: 0.12, type: 'sine' }))),
  peti: () => (hiss({ len: 0.25, gain: 0.1, freq: 300, to: 900 }), seq([67, 72, 76, 79, 84, 88], 0.07, { gain: 0.18, len: 0.45 })),
  pesan: () => (tone({ f: note(81), len: 0.09, gain: 0.12, type: 'sine' }), tone({ f: note(86), at: 0.08, len: 0.16, gain: 0.12, type: 'sine' })),
  mulai: () => (tone({ f: note(72), len: 0.12, gain: 0.2 }), tone({ f: note(79), at: 0.12, len: 0.5, gain: 0.22 })),
  menang: () => (seq([67, 67, 67, 72], 0.13, { gain: 0.24, len: 0.24 }), [72, 76, 79, 84].forEach((n) => tone({ f: note(n), at: 0.56, len: 1.2, gain: 0.15 }))),
  cebur: () => (hiss({ len: 0.5, gain: 0.25, freq: 1800, to: 300, q: 0.5 }), tone({ f: 320, to: 90, len: 0.3, gain: 0.12, type: 'sine' })),
};
export function sfx(name: Sfx, power = 1) {
  if (!ctx || ctx.state !== 'running' || document.hidden) return;
  PLAY[name](power);
}

/* ---------- Musik ---------- */

let track: Track = null;
let timer: ReturnType<typeof setInterval> | null = null;
let beat = 0;
let nextAt = 0;

/** Petikan mirip kalimba: gelombang sinus dengan overtone pendek. */
function pluck(n: number, t: number, gain: number, len = 0.9) {
  tone({ f: note(n), len, gain, type: 'sine', bus: musicBus }, t);
  tone({ f: note(n) * 3.01, len: 0.09, gain: gain * 0.35, type: 'sine', bus: musicBus }, t);
}
function pad(notes: number[], t: number, len: number) {
  for (const n of notes) {
    const c = ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    const f = c.createBiquadFilter();
    o.type = 'triangle';
    o.frequency.value = note(n);
    o.detune.value = (n % 3) * 4 - 4;
    f.type = 'lowpass';
    f.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.045, t + len * 0.35);
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    o.connect(f).connect(g).connect(musicBus);
    o.start(t);
    o.stop(t + len + 0.05);
  }
}

const SONG = {
  dunia: { bpm: 92, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [65, 69, 72, 76], [67, 71, 74, 76], [60, 64, 67, 74], [64, 67, 71, 74], [65, 69, 72, 74], [67, 69, 74, 77]] },
  tanding: { bpm: 126, chords: [[57, 60, 64], [57, 60, 65], [55, 59, 62], [52, 56, 59], [57, 60, 64], [53, 57, 60], [55, 59, 62], [55, 59, 64]] },
} as const;
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];

function schedule() {
  const c = ctx;
  if (!c || !track || c.state !== 'running') return;
  const { bpm, chords } = SONG[track];
  const step = 60 / bpm / 2;
  if (nextAt < c.currentTime) nextAt = c.currentTime + 0.08;
  while (nextAt < c.currentTime + 0.5) {
    const bar = Math.floor(beat / 8);
    const i = beat % 8;
    const chord = chords[bar % chords.length]!;
    // Melodi acak ber-seed supaya terdengar disusun, tidak asal bunyi, dan berubah tiap 16 bar.
    const r = createRng(bar % 16 < 8 ? 40 + (bar % 8) + Math.floor(bar / 16) * 100 : 40 + (bar % 8) + Math.floor(bar / 16) * 100 + 50);
    const roll = Array.from({ length: 8 }, () => r.next());
    if (track === 'dunia') {
      if (i === 0) pad(chord.map((n) => n - 12), nextAt, step * 8.4);
      if (i % 2 === 0) pluck(chord[(i / 2) % chord.length]!, nextAt, 0.11);
      if (roll[i]! > (bar % 4 === 3 ? 0.35 : 0.52)) pluck(72 + PENTA[Math.floor(roll[(i + 3) % 8]! * PENTA.length)]!, nextAt + (i % 2 ? step * 0.12 : 0), 0.1, 1.1);
      if (i === 0 || i === 5) tone({ f: note(chord[0]! - 24), len: 0.5, gain: 0.16, type: 'sine', bus: musicBus }, nextAt);
      if (i % 2) hiss({ len: 0.035, gain: 0.022, freq: 7000, type: 'highpass', bus: musicBus }, nextAt);
    } else {
      if (i % 2 === 0) tone({ f: note(chord[0]! - 12), len: 0.2, gain: 0.17, type: 'triangle', bus: musicBus }, nextAt);
      pluck(chord[i % chord.length]! + (i > 3 ? 12 : 0), nextAt, 0.085, 0.35);
      if (roll[i]! > 0.6) pluck(chord[Math.floor(roll[(i + 2) % 8]! * chord.length)]! + 24, nextAt, 0.06, 0.4);
      if (i === 0 || i === 4) tone({ f: 130, to: 46, len: 0.16, gain: 0.3, type: 'sine', bus: musicBus }, nextAt);
      if (i === 2 || i === 6) hiss({ len: 0.1, gain: 0.1, freq: 1900, bus: musicBus }, nextAt);
      hiss({ len: 0.03, gain: 0.03, freq: 8000, type: 'highpass', bus: musicBus }, nextAt);
    }
    beat++;
    nextAt += step;
  }
}
function startSequencer() {
  if (timer) return;
  timer = setInterval(schedule, 120);
}
export function playMusic(next: Track) {
  if (next === track) return;
  track = next;
  beat = 0;
  nextAt = 0;
  if (next && ctx) startSequencer();
  if (!next && timer) {
    clearInterval(timer);
    timer = null;
  }
}
