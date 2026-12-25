import * as THREE from 'three';
import { MeshBuilder, type Vec3 } from '@/game/mesh/MeshBuilder';
import type { AvatarConfig, BuildId } from '../types';

export type Bone = 'torso' | 'head' | 'armL' | 'armR' | 'legL' | 'legR';
export const BONES: readonly Bone[] = ['torso', 'head', 'armL', 'armR', 'legL', 'legR'];

/**
 * Ukuran bagian tubuh. Titik nol tiap tulang:
 *   torso = pinggul, head = leher, arm = bahu (menjuntai ke bawah), leg = pangkal paha (ke bawah).
 * Avatar menghadap +Z; sisi kirinya di +X.
 */
export interface Dims {
  head: Vec3;
  torso: Vec3;
  arm: Vec3;
  leg: Vec3;
}

export const DIMS: Record<BuildId, Dims> = {
  standar: { head: [0.8, 0.72, 0.72], torso: [0.8, 0.66, 0.44], arm: [0.27, 0.66, 0.3], leg: [0.37, 0.6, 0.38] },
  ramping: { head: [0.76, 0.72, 0.7], torso: [0.68, 0.68, 0.38], arm: [0.22, 0.68, 0.25], leg: [0.31, 0.64, 0.32] },
  kekar: { head: [0.8, 0.7, 0.72], torso: [0.98, 0.72, 0.52], arm: [0.34, 0.7, 0.36], leg: [0.43, 0.58, 0.43] },
  tinggi: { head: [0.76, 0.7, 0.7], torso: [0.78, 0.76, 0.43], arm: [0.26, 0.78, 0.29], leg: [0.35, 0.82, 0.36] },
  mungil: { head: [0.84, 0.76, 0.76], torso: [0.7, 0.52, 0.42], arm: [0.25, 0.5, 0.28], leg: [0.33, 0.42, 0.36] },
};

export interface Motion {
  /** Kecepatan mendatar (satuan/detik). */
  speed: number;
  grounded: boolean;
  vy: number;
}

export interface DynamicPart {
  bone: Bone;
  pivot: Vec3;
  build(lit: MeshBuilder, glow: MeshBuilder): void;
  animate(node: THREE.Object3D, time: number, motion: Motion): void;
}

const HAIR_TOP: Record<string, number> = {
  'rambut-botak': 0,
  'rambut-rapi': 0.22,
  'rambut-poni': 0.23,
  'rambut-undercut': 0.24,
  'rambut-kribo': 0.5,
  'rambut-spiky': 0.2,
  'rambut-mohawk': 0.06,
  'rambut-api': 0.1,
};

const color = new THREE.Color();
const hsl = { h: 0, s: 0, l: 0 };
/** Mencerahkan (amount > 0) atau menggelapkan (amount < 0) sebuah warna. */
export function shade(hex: string, amount: number): string {
  color.set(hex).getHSL(hsl);
  color.setHSL(hsl.h, Math.max(0, Math.min(1, hsl.s + (amount < 0 ? 0.04 : -0.02))), Math.max(0, Math.min(1, hsl.l + amount)));
  return `#${color.getHexString()}`;
}
export const isLight = (hex: string) => color.set(hex).getHSL(hsl).l > 0.62;

/** Tempat semua bagian avatar "menitipkan" bentuknya, dikelompokkan per tulang. */
export class PartContext {
  readonly dims: Dims;
  readonly lit = Object.fromEntries(BONES.map((b) => [b, new MeshBuilder()])) as Record<Bone, MeshBuilder>;
  readonly glow = Object.fromEntries(BONES.map((b) => [b, new MeshBuilder()])) as Record<Bone, MeshBuilder>;
  /** Bagian tembus pandang di kepala, misalnya kaca helm. */
  readonly glass = new MeshBuilder();
  readonly dynamics: DynamicPart[] = [];
  readonly hasHat: boolean;
  readonly covered: boolean;

  constructor(readonly config: AvatarConfig) {
    this.dims = DIMS[config.build] ?? DIMS.standar;
    this.hasHat = config.hat !== null;
    this.covered = config.hair.startsWith('kerudung');
  }
  /** Tinggi puncak rambut di atas kepala, tempat aksesori kepala bertumpu. */
  get hairTop() {
    if (this.covered) return 0.15;
    if (this.hasHat) return 0.08;
    return HAIR_TOP[this.config.hair] ?? 0.12;
  }
  dynamic(part: DynamicPart) {
    this.dynamics.push(part);
  }
  /** Menjalankan fn untuk kedua sisi tubuh; s = 1 untuk kiri, -1 untuk kanan. */
  both(fn: (s: 1 | -1, arm: Bone, leg: Bone) => void) {
    fn(1, 'armL', 'legL');
    fn(-1, 'armR', 'legR');
  }
}

export type PartBuilder = (c: PartContext, color: string) => void;
