export type Category = 'hair' | 'face' | 'clothing' | 'hats' | 'accessories' | 'effects';
export type Slot =
  | 'hair' | 'eyes' | 'mouth' | 'top' | 'bottom' | 'shoes'
  | 'hat' | 'glasses' | 'head' | 'back' | 'aura' | 'particle' | 'trail';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface Item {
  id: string;
  name: string;
  category: Category;
  slot: Slot;
  rarity: Rarity;
  /** Harga koin. 0 berarti gratis (bawaan, atau hadiah level kalau level > 1). */
  price: number;
  /** Level minimum untuk memiliki item ini. */
  level: number;
  about: string;
  /** Warna bawaan. Kalau ada, warna item bisa diganti pemain. */
  color?: string;
}

export type BuildId = 'standar' | 'ramping' | 'kekar' | 'tinggi' | 'mungil';

/** Konfigurasi avatar yang disimpan di profiles.avatar. Slot kosong bernilai null. */
export interface AvatarConfig {
  build: BuildId;
  skin: string;
  /** Warna tubuh (lengan, kaki, torso) kalau berbeda dari warna kulit wajah. */
  body: string | null;
  hair: string;
  hairColor: string;
  eyes: string;
  eyeColor: string;
  mouth: string;
  top: string;
  topColor: string;
  bottom: string;
  bottomColor: string;
  shoes: string;
  shoesColor: string;
  hat: string | null;
  hatColor: string;
  glasses: string | null;
  glassesColor: string;
  head: string | null;
  headColor: string;
  back: string | null;
  backColor: string;
  aura: string | null;
  particle: string | null;
  trail: string | null;
}

export const SLOTS: readonly Slot[] = ['hair', 'eyes', 'mouth', 'top', 'bottom', 'shoes', 'hat', 'glasses', 'head', 'back', 'aura', 'particle', 'trail'];
/** Slot yang harus selalu terisi. */
export const REQUIRED_SLOTS: readonly Slot[] = ['hair', 'eyes', 'mouth', 'top', 'bottom', 'shoes'];
/** Kolom warna untuk slot yang bisa diwarnai. */
export const COLOR_KEY = {
  hair: 'hairColor',
  eyes: 'eyeColor',
  top: 'topColor',
  bottom: 'bottomColor',
  shoes: 'shoesColor',
  hat: 'hatColor',
  glasses: 'glassesColor',
  head: 'headColor',
  back: 'backColor',
} as const satisfies Partial<Record<Slot, keyof AvatarConfig>>;

export const CATEGORY_LABEL: Record<Category, string> = {
  hair: 'Rambut', face: 'Wajah', clothing: 'Pakaian', hats: 'Topi', accessories: 'Aksesori', effects: 'Efek',
};
export const SLOT_LABEL: Record<Slot, string> = {
  hair: 'Rambut', eyes: 'Mata', mouth: 'Mulut', top: 'Atasan', bottom: 'Bawahan', shoes: 'Sepatu', hat: 'Topi',
  glasses: 'Kacamata', head: 'Hiasan kepala', back: 'Punggung', aura: 'Aura', particle: 'Partikel', trail: 'Jejak',
};
export const RARITY_LABEL: Record<Rarity, string> = {
  common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary',
};
export const RARITIES: readonly Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
