import { describe, expect, it } from 'vitest';
import { CollisionWorld, JUMP_SPEED, PLAYER_RADIUS, STEP_HEIGHT, type Body } from '@/game/physics';
import { mark, worldData } from '@/game/world';
import { groundAt, HALF, CELL, PLACES, Tile, tileAt, toCoord, toWorld, UNIT } from '@/game/world/terrain';
import { TREASURE_SPOTS, treasuresOfDay } from '@/game/world/treasures';
import { evalMath } from './evalMath';

const { collision, structures } = worldData();

/** Menelusuri semua tempat yang bisa dicapai dari titik awal dengan berjalan, menaiki undakan, dan melompat. */
function reachable() {
  const step = 1;
  const n = (HALF * CELL * 2) / step;
  const best = new Map<number, number>();
  const start = mark('spawn');
  const key = (ix: number, iz: number) => iz * n + ix;
  const toI = (v: number) => Math.round((v + HALF * CELL) / step);
  const queue: [number, number, number][] = [[toI(start.x), toI(start.z), 0]];
  best.set(key(toI(start.x), toI(start.z)), 0);
  const jump = (JUMP_SPEED * JUMP_SPEED) / 50 - 0.15;
  while (queue.length) {
    const [ix, iz, y] = queue.pop()!;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const [jx, jz] = [ix + dx, iz + dz];
      const x = jx * step - HALF * CELL;
      const z = jz * step - HALF * CELL;
      const floor = collision.floorAt(x, z, y + jump, PLAYER_RADIUS);
      if (floor < -0.9 || collision.blocked(x, floor, z, STEP_HEIGHT)) continue;
      const k = key(jx, jz);
      if ((best.get(k) ?? -99) >= floor) continue;
      best.set(k, floor);
      queue.push([jx, jz, floor]);
    }
  }
  return (x: number, z: number, r = 2) => {
    for (let ix = toI(x) - r; ix <= toI(x) + r; ix++) for (let iz = toI(z) - r; iz <= toI(z) + r; iz++) if (best.has(key(ix, iz))) return true;
    return false;
  };
}
const canReach = reachable();

describe('dunia', () => {
  it('koordinat dunia bolak-balik cocok', () => {
    expect(toWorld(-12, 7)).toEqual({ x: -48, z: -28 });
    expect(toCoord(-48, -28)).toEqual({ x: -12, y: 7 });
    expect(toCoord(0.4, 0.3)).toEqual({ x: 0, y: 0 });
  });

  it('keenam lokasi utama bisa dicapai dari Spawn Plaza', () => {
    for (const id of ['academy', 'shop', 'arena', 'hall', 'garden', 'adventure', 'lighthouse'] as const) {
      const m = mark(`pintu:${id}`);
      expect(canReach(m.x, m.z), PLACES[id].name).toBe(true);
    }
  });

  it('portal, NPC, dan titik interaksi bisa didekati', () => {
    for (const [name, m] of structures.marks) {
      if (/^(kubus|papan-skor|patung|manekin|mercusuar)/.test(name)) continue;
      expect(canReach(m.x, m.z, 3), name).toBe(true);
    }
  });

  it('tidak ada tempat muncul atau NPC yang berada di dalam bangunan', () => {
    for (const [name, m] of structures.marks) {
      if (!/^(spawn|npc|pintu)/.test(name)) continue;
      expect(collision.blocked(m.x, m.y + 0.02, m.z), name).toBe(false);
    }
  });

  it.each(TREASURE_SPOTS.map((s) => [`(${s.x}, ${s.y})`, s] as const))('harta di %s ada di darat, kosong, dan bisa dicapai', (_, s) => {
    const { x, z } = toWorld(s.x, s.y);
    expect([Tile.Grass, Tile.Meadow, Tile.Sand, Tile.Dirt, Tile.Path]).toContain(tileAt(x, z));
    expect(groundAt(x, z)).toBeGreaterThan(-0.9);
    expect(canReach(x, z, 1)).toBe(true);
    // Ada titik kosong di sekitar koordinat itu untuk berdiri dan menggali.
    const free = [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].some(([dx, dz]) => !collision.blocked(x + dx!, groundAt(x, z), z + dz!));
    expect(free).toBe(true);
    for (const p of Object.values(PLACES)) expect(Math.hypot(p.x - s.x, p.y - s.y), p.name).toBeGreaterThan(1.5);
  });

  it('petunjuk harta bernilai sama dengan koordinatnya', () => {
    for (const s of TREASURE_SPOTS) {
      expect(evalMath(s.clueX.replaceAll('$', '')), s.clueX).toBeCloseTo(s.x, 9);
      expect(evalMath(s.clueY.replaceAll('$', '')), s.clueY).toBeCloseTo(s.y, 9);
    }
    expect(new Set(TREASURE_SPOTS.map((s) => `${s.x},${s.y}`)).size).toBe(TREASURE_SPOTS.length);
  });

  it('harta harian selalu tiga, tetap dalam sehari, dan berganti', () => {
    expect(treasuresOfDay('2026-12-25')).toHaveLength(3);
    expect(treasuresOfDay('2026-12-25')).toEqual(treasuresOfDay('2026-12-25'));
    const days = Array.from({ length: 10 }, (_, i) => treasuresOfDay(`2026-12-${10 + i}`).map((s) => s.id).join());
    expect(new Set(days).size).toBeGreaterThan(6);
  });
});

describe('fisika', () => {
  const flat = new CollisionWorld([
    { minX: 3, maxX: 5, minY: 0, maxY: 3, minZ: -2, maxZ: 2 },
    { minX: -6, maxX: -3, minY: 0, maxY: 0.5, minZ: -2, maxZ: 2 },
  ]);
  const body = (over: Partial<Body> = {}): Body => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, grounded: true, ...over });
  const run = (w: CollisionWorld, b: Body, seconds: number) => {
    for (let i = 0; i < seconds * 60; i++) w.move(b, 1 / 60);
  };

  it('dinding menahan pemain', () => {
    const b = body({ vx: 9.6 });
    run(flat, b, 1);
    expect(b.x).toBeLessThanOrEqual(3 - PLAYER_RADIUS + 0.01);
    expect(b.x).toBeGreaterThan(2);
  });
  it('menembus dinding tidak terjadi walaupun frame sangat lambat', () => {
    const b = body({ vx: 9.6 });
    for (let i = 0; i < 6; i++) flat.move(b, 0.25);
    expect(b.x).toBeLessThan(3);
  });
  it('undakan 0,5 m dinaiki tanpa melompat', () => {
    const b = body({ vx: -5 });
    run(flat, b, 0.8);
    expect(b.y).toBeCloseTo(0.5, 5);
    expect(b.grounded).toBe(true);
  });
  it('lompat mencapai sekitar 1,5 m lalu mendarat lagi', () => {
    const b = body();
    flat.jump(b);
    let top = 0;
    for (let i = 0; i < 120; i++) {
      flat.move(b, 1 / 60);
      top = Math.max(top, b.y);
    }
    expect(top).toBeGreaterThan(1.35);
    expect(top).toBeLessThan(1.7);
    expect(b.y).toBe(0);
    expect(b.grounded).toBe(true);
  });
  it('kamera berhenti sebelum dinding', () => {
    expect(flat.castRay(0, 1.5, 0, 1, 0, 0, 8)).toBeCloseTo(3, 5);
    expect(flat.castRay(0, 1.5, 0, 0, 0, 1, 8)).toBe(8);
  });
  it('1 satuan koordinat = 4 meter', () => expect(UNIT).toBe(4));
});
