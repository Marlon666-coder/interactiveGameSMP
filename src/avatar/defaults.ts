import type { Rng } from '@/systems/rng';
import { ITEMS, isStarter, itemById } from './catalog';
import { COLOR_KEY, REQUIRED_SLOTS, SLOTS, type AvatarConfig, type BuildId, type Slot } from './types';

export const SKIN_TONES = ['#FBD9BD', '#F2C39B', '#E0A878', '#C68A5C', '#A56A42', '#7F4C2E', '#5A3522', '#8FD3FF', '#B6E88D', '#D7B3FF'] as const;
export const HAIR_COLORS = ['#1F1512', '#2B1B17', '#3B2219', '#5A3220', '#8A4B2A', '#C98545', '#F2C14E', '#EE4358', '#F59CC0', '#7C52EC', '#1FA8E0', '#1BAF68', '#4A4F63', '#E6ECF8'] as const;
export const CLOTH_COLORS = ['#F6F8FC', '#20242F', '#1B2E7A', '#365CE8', '#43BAF0', '#1BAF68', '#5B7F3A', '#FFC524', '#F0A800', '#FA6478', '#BD2740', '#F59CC0', '#7C52EC', '#8A4B2A'] as const;

export const BUILDS: { id: BuildId; name: string }[] = [
  { id: 'standar', name: 'Standar' },
  { id: 'ramping', name: 'Ramping' },
  { id: 'kekar', name: 'Kekar' },
  { id: 'tinggi', name: 'Tinggi' },
  { id: 'mungil', name: 'Mungil' },
];

export const DEFAULT_AVATAR: AvatarConfig = {
  build: 'standar',
  skin: '#E0A878',
  body: null,
  hair: 'rambut-rapi',
  hairColor: '#2B1B17',
  eyes: 'mata-bulat',
  eyeColor: '#2A2F45',
  mouth: 'mulut-senyum',
  top: 'seragam-smp',
  topColor: '#F6F8FC',
  bottom: 'celana-smp',
  bottomColor: '#1B2E7A',
  shoes: 'sepatu-sekolah',
  shoesColor: '#20242F',
  hat: null,
  hatColor: '#EE4358',
  glasses: null,
  glassesColor: '#2A2F45',
  head: null,
  headColor: '#F59CC0',
  back: null,
  backColor: '#EE4358',
  aura: null,
  particle: null,
  trail: null,
};

/** Memasang item pada slotnya, sekaligus warna bawaannya. */
export function equip(config: AvatarConfig, id: string): AvatarConfig {
  const item = itemById(id);
  if (!item) return config;
  const next: AvatarConfig = { ...config, [item.slot]: id };
  const key = COLOR_KEY[item.slot as keyof typeof COLOR_KEY];
  if (key && item.color) next[key] = item.color;
  return next;
}
/** Melepas slot. Slot wajib kembali ke item bawaan. */
export function unequip(config: AvatarConfig, slot: Slot): AvatarConfig {
  return REQUIRED_SLOTS.includes(slot) ? equip(config, DEFAULT_AVATAR[slot]!) : { ...config, [slot]: null };
}

const HEX = /^#[0-9a-f]{6}$/i;
/**
 * Membersihkan konfigurasi dari sumber luar (database, pemain lain): item yang tidak dikenal
 * atau salah slot diganti bawaan, warna yang tidak sah dibuang.
 */
export function sanitizeAvatar(input: unknown): AvatarConfig {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const out: AvatarConfig = { ...DEFAULT_AVATAR };
  if (BUILDS.some((b) => b.id === raw.build)) out.build = raw.build as BuildId;
  if (HEX.test(String(raw.skin))) out.skin = String(raw.skin);
  out.body = HEX.test(String(raw.body)) ? String(raw.body) : null;
  for (const slot of SLOTS) {
    const id = raw[slot];
    if (typeof id === 'string' && itemById(id)?.slot === slot) (out as unknown as Record<string, unknown>)[slot] = id;
  }
  for (const key of Object.values(COLOR_KEY)) if (HEX.test(String(raw[key]))) out[key] = String(raw[key]);
  return out;
}

/** Penampilan acak dari item yang boleh dipakai. */
export function randomAvatar(rng: Rng, allowed: (id: string) => boolean = (id) => isStarter(itemById(id)!)): AvatarConfig {
  let c: AvatarConfig = { ...DEFAULT_AVATAR, skin: rng.pick(SKIN_TONES.slice(0, 7)), build: rng.pick(BUILDS).id };
  for (const slot of SLOTS) {
    const pool = ITEMS.filter((i) => i.slot === slot && allowed(i.id));
    if (!pool.length || (!REQUIRED_SLOTS.includes(slot) && rng.next() < 0.5)) continue;
    c = equip(c, rng.pick(pool).id);
  }
  c.hairColor = rng.pick(c.hair.startsWith('kerudung') ? CLOTH_COLORS : HAIR_COLORS.slice(0, 8));
  if (c.top !== 'seragam-smp') c.topColor = rng.pick(CLOTH_COLORS);
  return c;
}
