import { groundAt, WATER_LEVEL } from './world/terrain';
import type { Collider } from './world/WorldBuilder';

export const PLAYER_RADIUS = 0.42;
export const PLAYER_HEIGHT = 1.95;
/** Undakan setinggi ini dinaiki tanpa melompat. */
export const STEP_HEIGHT = 0.56;
export const WALK_SPEED = 5.4;
export const RUN_SPEED = 9.6;
export const JUMP_SPEED = 8.9;
const GRAVITY = 25;
const CELL = 6;

export interface Body {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  grounded: boolean;
}

/** Tabrakan ringan: pemain dianggap kotak kecil melawan kotak-kotak bangunan dan petak tanah. */
export class CollisionWorld {
  private grid = new Map<number, Collider[]>();

  constructor(readonly colliders: readonly Collider[]) {
    for (const c of colliders) {
      for (let gx = Math.floor((c.minX - 1) / CELL); gx <= Math.floor((c.maxX + 1) / CELL); gx++) {
        for (let gz = Math.floor((c.minZ - 1) / CELL); gz <= Math.floor((c.maxZ + 1) / CELL); gz++) {
          const k = this.key(gx, gz);
          const list = this.grid.get(k);
          if (list) list.push(c);
          else this.grid.set(k, [c]);
        }
      }
    }
  }
  private key = (gx: number, gz: number) => (gx + 512) * 1024 + (gz + 512);
  near(x: number, z: number): readonly Collider[] {
    return this.grid.get(this.key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? [];
  }

  /** Permukaan tertinggi yang bisa dipijak di (x, z) dan tidak lebih tinggi dari limit. */
  floorAt(x: number, z: number, limit: number, r = PLAYER_RADIUS): number {
    let best = -Infinity;
    for (const [dx, dz] of [[-r, -r], [r, -r], [-r, r], [r, r]] as const) {
      const h = groundAt(x + dx, z + dz);
      if (h <= limit && h > best) best = h;
    }
    for (const c of this.near(x, z)) {
      if (c.maxY <= limit && c.maxY > best && x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) best = c.maxY;
    }
    return best;
  }
  /** Apakah badan pemain di posisi ini menabrak sesuatu yang lebih tinggi dari undakan? */
  blocked(x: number, y: number, z: number, step = STEP_HEIGHT, r = PLAYER_RADIUS): boolean {
    for (const [dx, dz] of [[-r, -r], [r, -r], [-r, r], [r, r]] as const) if (groundAt(x + dx, z + dz) > y + step) return true;
    for (const c of this.near(x, z)) {
      if (c.maxY > y + step && c.minY < y + PLAYER_HEIGHT && x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return true;
    }
    return false;
  }

  /** Memajukan badan pemain. Mengembalikan kecepatan jatuh saat baru saja mendarat (0 kalau tidak). */
  move(b: Body, dt: number): number {
    const steps = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vz, b.vy) * dt) / 0.3));
    const h = dt / steps;
    let landed = 0;
    for (let i = 0; i < steps; i++) {
      const step = b.grounded ? STEP_HEIGHT : 0.12;
      const nx = b.x + b.vx * h;
      if (!this.blocked(nx, b.y, b.z, step)) b.x = nx;
      const nz = b.z + b.vz * h;
      if (!this.blocked(b.x, b.y, nz, step)) b.z = nz;

      b.vy -= GRAVITY * h;
      const ny = b.y + b.vy * h;
      const floor = this.floorAt(b.x, b.z, b.y + step + 0.001);
      if (b.vy <= 0 && ny <= floor) {
        if (!b.grounded) landed = Math.max(landed, -b.vy);
        b.y = floor;
        b.vy = 0;
        b.grounded = true;
      } else if (b.grounded && b.vy <= 0 && b.y - floor < STEP_HEIGHT + 0.05) {
        // Menuruni undakan tanpa melayang.
        b.y = floor;
        b.vy = 0;
      } else {
        if (b.vy > 0 && this.ceiling(b.x, ny, b.z)) b.vy = 0;
        else b.y = ny;
        b.grounded = false;
      }
    }
    return landed;
  }
  private ceiling(x: number, y: number, z: number) {
    const r = PLAYER_RADIUS * 0.9;
    const head = y + PLAYER_HEIGHT;
    return this.near(x, z).some((c) => c.minY < head && c.minY > y + 1 && x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ);
  }
  jump(b: Body) {
    b.vy = JUMP_SPEED;
    b.grounded = false;
  }

  /** Jarak bebas dari titik asal ke arah (dx, dy, dz) sampai menabrak bangunan atau tanah. Dipakai kamera. */
  castRay(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): number {
    const seen = new Set<Collider>();
    let best = max;
    for (let t = 0; t <= max; t += 1.5) {
      for (const c of this.near(ox + dx * t, oz + dz * t)) {
        if (seen.has(c)) continue;
        seen.add(c);
        let lo = 0;
        let hi = best;
        for (const [o, d, a, b] of [[ox, dx, c.minX, c.maxX], [oy, dy, c.minY, c.maxY], [oz, dz, c.minZ, c.maxZ]] as const) {
          if (Math.abs(d) < 1e-6) {
            if (o < a || o > b) hi = -1;
          } else {
            const t1 = (a - o) / d;
            const t2 = (b - o) / d;
            lo = Math.max(lo, Math.min(t1, t2));
            hi = Math.min(hi, Math.max(t1, t2));
          }
        }
        // Kalau titik asal sudah di dalam kotak, abaikan kotak itu.
        if (hi >= lo && lo > 0 && lo < best) best = lo;
      }
    }
    for (let t = 0.5; t < best; t += 0.5) {
      if (groundAt(ox + dx * t, oz + dz * t) > oy + dy * t) return Math.max(0, t - 0.5);
    }
    return best;
  }
}

/** Pemain dianggap tercebur kalau berada di bawah permukaan air. */
export const inWater = (y: number) => y < WATER_LEVEL - 0.4;
