import { MeshBuilder } from '../mesh/MeshBuilder';

/** Kotak tabrakan sejajar sumbu dunia. */
export interface Collider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}
export interface Sign {
  text: string;
  sub?: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Kemiringan ke belakang, untuk papan yang rebah. */
  pitch?: number;
  w: number;
  h: number;
  bg: string;
  fg: string;
}
export interface Mark {
  x: number;
  y: number;
  z: number;
  yaw: number;
}
interface Opts {
  solid?: boolean;
  glow?: boolean;
  bevel?: number;
  shade?: number;
  rot?: readonly [number, number, number];
}

/**
 * Menyusun bangunan dari balok. Tampilan digabung per bagian dunia (chunk) menjadi sedikit draw call,
 * dan kotak tabrakan tercatat otomatis dari balok yang padat.
 */
export class WorldBuilder {
  readonly colliders: Collider[] = [];
  readonly chunks = new Map<string, { lit: MeshBuilder; glow: MeshBuilder }>();
  readonly signs: Sign[] = [];
  readonly marks = new Map<string, Mark>();
  private chunk = { lit: new MeshBuilder(), glow: new MeshBuilder() };
  private frame = { x: 0, y: 0, z: 0, turn: 0 };

  /** Menggambar di dalam kerangka lokal: x ke kanan, z ke depan bangunan. turn = putaran seperempat lingkaran. */
  at(chunk: string, x: number, z: number, turn: number, fn: () => void, y = 0) {
    const before = this.chunk;
    const frame = this.frame;
    if (!this.chunks.has(chunk)) this.chunks.set(chunk, { lit: new MeshBuilder(), glow: new MeshBuilder() });
    this.chunk = this.chunks.get(chunk)!;
    this.frame = { x, y, z, turn: ((turn % 4) + 4) % 4 };
    const place = { pos: [x, y, z] as const, rot: [0, (turn * Math.PI) / 2, 0] as const };
    this.chunk.lit.within(place, () => this.chunk.glow.within(place, fn));
    this.chunk = before;
    this.frame = frame;
  }
  private world(x: number, z: number): [number, number] {
    const { turn, x: fx, z: fz } = this.frame;
    const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn] as [number, number];
    return [fx + x * c + z * s, fz - x * s + z * c];
  }

  /** Kotak tabrakan tanpa tampilan. y0 = tinggi alas. */
  solid(x: number, y0: number, z: number, w: number, h: number, d: number) {
    const [cx, cz] = this.world(x, z);
    const odd = this.frame.turn % 2 === 1;
    const hw = (odd ? d : w) / 2;
    const hd = (odd ? w : d) / 2;
    const y = this.frame.y + y0;
    this.colliders.push({ minX: cx - hw, maxX: cx + hw, minY: y, maxY: y + h, minZ: cz - hd, maxZ: cz + hd });
    return this;
  }
  /** Balok dengan titik acuan di tengah alasnya. */
  box(x: number, y0: number, z: number, w: number, h: number, d: number, color: string, { solid = true, glow = false, bevel = 0.06, shade = 0.1, rot }: Opts = {}) {
    (glow ? this.chunk.glow : this.chunk.lit).box([w, h, d], color, { pos: [x, y0 + h / 2, z], bevel, shade: glow ? 0 : shade, rot });
    if (solid) this.solid(x, y0, z, w, h, d);
    return this;
  }
  /** Hiasan yang bisa dilewati. */
  deco(x: number, y0: number, z: number, w: number, h: number, d: number, color: string, opts: Opts = {}) {
    return this.box(x, y0, z, w, h, d, color, { bevel: 0.04, ...opts, solid: false });
  }
  cyl(x: number, y0: number, z: number, rTop: number, rBottom: number, h: number, color: string, { solid = true, glow = false, shade = 0.12, seg = 14 }: Opts & { seg?: number } = {}) {
    (glow ? this.chunk.glow : this.chunk.lit).cylinder(rTop, rBottom, h, color, { pos: [x, y0 + h / 2, z], seg, shade: glow ? 0 : shade });
    const r = Math.max(rTop, rBottom) * 0.88;
    if (solid) this.solid(x, y0, z, r * 2, h, r * 2);
    return this;
  }
  /** Akses langsung ke pembangun mesh untuk bentuk khusus tanpa tabrakan. */
  raw(fn: (lit: MeshBuilder, glow: MeshBuilder) => void) {
    fn(this.chunk.lit, this.chunk.glow);
    return this;
  }
  sign(text: string, x: number, y: number, z: number, w: number, h: number, { sub, yaw = 0, bg = '#1B2E7A', fg = '#FFFFFF', pitch }: { sub?: string; yaw?: number; bg?: string; fg?: string; pitch?: number } = {}) {
    const [wx, wz] = this.world(x, z);
    this.signs.push({ text, sub, x: wx, y: this.frame.y + y, z: wz, yaw: yaw + (this.frame.turn * Math.PI) / 2, pitch, w, h, bg, fg });
    return this;
  }
  /** Menandai titik penting (portal, NPC, tempat muncul) dalam koordinat dunia. */
  mark(name: string, x: number, y: number, z: number, yaw = 0) {
    const [wx, wz] = this.world(x, z);
    this.marks.set(name, { x: wx, y: this.frame.y + y, z: wz, yaw: yaw + (this.frame.turn * Math.PI) / 2 });
    return this;
  }
}
