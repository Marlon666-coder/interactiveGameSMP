import * as THREE from 'three';
import { MeshBuilder, heartShape, polyShape, starShape } from '@/game/mesh/MeshBuilder';
import { createRng } from '@/systems/rng';
import type { AvatarConfig } from '../types';
import type { Motion } from './context';

const glowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
/** Warna per instans dikalikan dengan warna titik (putih). */
const tintMaterial = new THREE.MeshBasicMaterial({ toneMapped: false });
const petalMaterial = new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide });

const M = new THREE.Matrix4();
const P = new THREE.Vector3();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const S = new THREE.Vector3();
const C = new THREE.Color();

const built = (fn: (b: MeshBuilder) => void) => {
  const b = new MeshBuilder();
  fn(b);
  return b.build();
};
function instanced(geometry: THREE.BufferGeometry, material: THREE.Material, count: number) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  return mesh;
}
const put = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, scale: number, rx = 0, ry = 0, rz = 0) => {
  M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.setScalar(Math.max(0.0001, scale)));
  mesh.setMatrixAt(i, M);
};

interface Layer {
  local?: THREE.Object3D;
  world?: THREE.Object3D;
  update(dt: number, t: number, ctx: FxContext): void;
}
export interface FxContext {
  position: THREE.Vector3;
  yaw: number;
  motion: Motion;
  /** Pergeseran jejak per detik, dipakai saat avatar berlari di tempat (Avatar Studio). */
  drift?: THREE.Vector3;
}

const SYMBOLS: ((b: MeshBuilder, col: string) => void)[] = [
  (b, col) => b.box([0.26, 0.07, 0.07], col, { bevel: 0.02 }).box([0.07, 0.26, 0.07], col, { bevel: 0.02 }),
  (b, col) => b.box([0.26, 0.07, 0.07], col, { bevel: 0.02 }),
  (b, col) => b.box([0.28, 0.07, 0.07], col, { rot: [0, 0, 0.785], bevel: 0.02 }).box([0.28, 0.07, 0.07], col, { rot: [0, 0, -0.785], bevel: 0.02 }),
  (b, col) => b.box([0.26, 0.06, 0.07], col, { bevel: 0.02 }).box([0.075, 0.075, 0.075], col, { pos: [0, 0.12, 0], bevel: 0.02 }).box([0.075, 0.075, 0.075], col, { pos: [0, -0.12, 0], bevel: 0.02 }),
  (b, col) => b.box([0.26, 0.055, 0.07], col, { pos: [0, 0.07, 0], bevel: 0.02 }).box([0.26, 0.055, 0.07], col, { pos: [0, -0.07, 0], bevel: 0.02 }),
  (b, col) => b.box([0.3, 0.055, 0.07], col, { pos: [0, 0.11, 0], bevel: 0.02 }).box([0.055, 0.24, 0.07], col, { pos: [-0.075, -0.02, 0], bevel: 0.02 }).box([0.055, 0.24, 0.07], col, { pos: [0.075, -0.02, 0], bevel: 0.02 }),
];
const BRIGHT = ['#FFC524', '#43BAF0', '#FA6478', '#37C680', '#9B78F8', '#FF9A3D'];

const AURAS: Record<string, () => Layer> = {
  'aura-koordinat'() {
    const mesh = new THREE.Mesh(
      built((b) => {
        const flat = [Math.PI / 2, 0, 0] as const;
        b.torus(0.92, 0.022, '#43BAF0', { rot: flat, seg: 40 }).torus(0.58, 0.012, '#7FD2FB', { rot: flat, seg: 32 });
        b.box([2.1, 0.02, 0.03], '#FA6478', { bevel: 0 }).box([0.03, 0.02, 2.1], '#37C680', { bevel: 0 });
        b.cone(0.07, 0.15, '#FA6478', { pos: [1.1, 0, 0], rot: [0, 0, -Math.PI / 2], seg: 4 }).cone(0.07, 0.15, '#37C680', { pos: [0, 0, 1.1], rot: [Math.PI / 2, 0, 0], seg: 4 });
        for (let i = -3; i <= 3; i++) if (i) b.box([0.02, 0.02, 0.11], '#FFFFFF', { pos: [i * 0.29, 0, 0], bevel: 0 }).box([0.11, 0.02, 0.02], '#FFFFFF', { pos: [0, 0, i * 0.29], bevel: 0 });
      }),
      glowMaterial,
    );
    mesh.position.y = 0.05;
    return { local: mesh, update: (_, t) => void (mesh.rotation.y = t * 0.5) };
  },
  'aura-cincin'() {
    const g = new THREE.Group();
    const rings = ['#37E6C8', '#43BAF0', '#9B78F8'].map((col) => new THREE.Mesh(built((b) => b.torus(0.85, 0.026, col, { rot: [Math.PI / 2, 0, 0], seg: 40 })), glowMaterial));
    g.add(...rings);
    return {
      local: g,
      update: (_, t) =>
        rings.forEach((r, i) => {
          const k = (t * 0.32 + i / 3) % 1;
          r.position.y = 0.05 + k * 2;
          const s = Math.sin(k * Math.PI);
          r.scale.set(0.75 + s * 0.3, 1, 0.75 + s * 0.3);
          r.visible = s > 0.06;
        }),
    };
  },
  'aura-api'() {
    const n = 22;
    const mesh = instanced(built((b) => b.cone(0.12, 0.52, '#FF8A1F', { pos: [0, 0.24, 0], seg: 5 }).cone(0.07, 0.32, '#FFE08A', { pos: [0, 0.17, 0.05], seg: 5 })), glowMaterial, n);
    return {
      local: mesh,
      update: (_, t) => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const flick = 0.75 + Math.sin(t * 9 + i * 2.3) * 0.25 + Math.sin(t * 17 + i) * 0.12;
          const r = 0.78 + (i % 2) * 0.13;
          put(mesh, i, Math.cos(a) * r, 0, Math.sin(a) * r, flick * (i % 2 ? 0.8 : 1.05), 0, -a + Math.PI / 2, 0);
        }
        mesh.instanceMatrix.needsUpdate = true;
      },
    };
  },
  'aura-semesta'() {
    const g = new THREE.Group();
    const orbits = [
      { r: 1.02, tilt: 0.35, speed: 1.1, size: 0.12, col: '#FF9A3D', ring: false },
      { r: 1.18, tilt: -0.28, speed: -0.8, size: 0.16, col: '#9B78F8', ring: true },
      { r: 0.88, tilt: 0.1, speed: 1.7, size: 0.075, col: '#7FD2FB', ring: false },
    ].map((o) => {
      const pivot = new THREE.Group();
      pivot.position.y = 1.05;
      pivot.rotation.x = o.tilt;
      const planet = new THREE.Mesh(
        built((b) => {
          b.sphere(o.size, o.col, { seg: 12 });
          if (o.ring) b.torus(o.size * 1.65, 0.016, '#FFE596', { rot: [1.2, 0, 0], seg: 24 });
        }),
        glowMaterial,
      );
      const path = new THREE.Mesh(built((b) => b.torus(o.r, 0.007, '#8FACFF', { rot: [Math.PI / 2, 0, 0], seg: 48 })), glowMaterial);
      pivot.add(planet, path);
      g.add(pivot);
      return { ...o, planet };
    });
    const rng = createRng(7);
    const stars = instanced(built((b) => b.box([0.05, 0.05, 0.05], '#FFFFFF', { bevel: 0 })), glowMaterial, 20);
    const at = Array.from({ length: 20 }, () => [rng.next() * 6.28, 0.7 + rng.next() * 0.6, rng.next() * 2.1, rng.next() * 6] as const);
    g.add(stars);
    return {
      local: g,
      update: (_, t) => {
        for (const o of orbits) {
          o.planet.position.set(Math.cos(t * o.speed) * o.r, 0, Math.sin(t * o.speed) * o.r);
          o.planet.rotation.y = t;
        }
        at.forEach(([a, r, y, ph], i) => put(stars, i, Math.cos(a + t * 0.15) * r, y, Math.sin(a + t * 0.15) * r, 0.3 + Math.abs(Math.sin(t * 1.6 + ph)) * 0.9, t, t, 0));
        stars.instanceMatrix.needsUpdate = true;
      },
    };
  },
  'aura-rumus'() {
    const g = new THREE.Group();
    const nodes = SYMBOLS.map((sym, i) => new THREE.Mesh(built((b) => sym(b, BRIGHT[i]!)), glowMaterial));
    const ring = new THREE.Mesh(built((b) => b.torus(1.02, 0.014, '#FFE596', { rot: [Math.PI / 2, 0, 0], seg: 44 })), glowMaterial);
    ring.position.y = 0.04;
    g.add(...nodes, ring);
    return {
      local: g,
      update: (_, t) =>
        nodes.forEach((n, i) => {
          const a = t * 0.9 + (i / nodes.length) * Math.PI * 2;
          n.position.set(Math.cos(a) * 1.02, 1.05 + Math.sin(t * 1.7 + i * 1.3) * 0.3, Math.sin(a) * 1.02);
          n.rotation.y = -a + Math.PI / 2;
        }),
    };
  },
};

const star3 = () => new THREE.ExtrudeGeometry(starShape(0.075), { depth: 0.02, bevelEnabled: false });
const PARTICLES: Record<string, { geometry(): THREE.BufferGeometry; material: THREE.Material; colors: string[]; mode: 'twinkle' | 'fall' | 'rise'; count: number }> = {
  'partikel-bintang': { geometry: star3, material: tintMaterial, colors: ['#FFE07A', '#FFFFFF', '#FFC524'], mode: 'twinkle', count: 16 },
  'partikel-kelopak': { geometry: () => new THREE.CircleGeometry(0.06, 5), material: petalMaterial, colors: ['#F59CC0', '#FFC2D8', '#EE7FAE'], mode: 'fall', count: 16 },
  'partikel-hati': { geometry: () => new THREE.ExtrudeGeometry(heartShape(0.07), { depth: 0.02, bevelEnabled: false }), material: tintMaterial, colors: ['#FA6478', '#FF9DB0', '#E83F57'], mode: 'rise', count: 12 },
  'partikel-salju': { geometry: () => new THREE.OctahedronGeometry(0.04), material: tintMaterial, colors: ['#FFFFFF', '#DDF4FF'], mode: 'fall', count: 22 },
};
function particleLayer(id: string): Layer | null {
  const def = PARTICLES[id];
  if (!def) return null;
  const mesh = instanced(def.geometry(), def.material, def.count);
  const rng = createRng(id.length * 97);
  const seeds = Array.from({ length: def.count }, (_, i) => {
    mesh.setColorAt(i, C.set(def.colors[i % def.colors.length]!));
    return { a: rng.next() * Math.PI * 2, r: 0.55 + rng.next() * 0.55, o: rng.next(), v: 0.16 + rng.next() * 0.16 };
  });
  return {
    local: mesh,
    update: (_, t) => {
      seeds.forEach((s, i) => {
        const k = (t * s.v + s.o) % 1;
        const a = s.a + t * 0.25;
        const fade = Math.min(1, Math.min(k, 1 - k) * 6);
        if (def.mode === 'twinkle') {
          const blink = Math.abs(Math.sin(t * (1.2 + s.v * 5) + s.o * 9));
          put(mesh, i, Math.cos(a) * s.r, 0.2 + s.o * 2, Math.sin(a) * s.r, blink * 1.25, 0, t + s.a, 0);
        } else if (def.mode === 'fall') {
          put(mesh, i, Math.cos(a) * s.r + Math.sin(t * 1.6 + s.a) * 0.1, 2.5 - k * 2.5, Math.sin(a) * s.r, fade * 1.1, t * 1.4 + s.a, t * 1.1, s.a);
        } else {
          put(mesh, i, Math.cos(a) * s.r, 0.3 + k * 2.2, Math.sin(a) * s.r, fade * 1.15, 0, Math.sin(t + s.a) * 0.8, Math.sin(t * 2 + s.a) * 0.25);
        }
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

interface TrailDef {
  geometry(): THREE.BufferGeometry;
  material: THREE.Material;
  colors: string[];
  count: number;
  life: number;
  /** Jarak tempuh antarpartikel. */
  every: number;
  size(k: number): number;
  spread: number;
  height: number;
  rise: number;
  aligned?: boolean;
}
const TRAILS: Record<string, TrailDef> = {
  'jejak-kotak': { geometry: () => new THREE.BoxGeometry(0.17, 0.17, 0.17), material: tintMaterial, colors: ['#FFC524', '#43BAF0', '#FA6478', '#37C680', '#9B78F8'], count: 26, life: 0.95, every: 0.3, size: (k) => 1 - k, spread: 0.32, height: 0.14, rise: 0.35 },
  'jejak-awan': { geometry: () => new THREE.IcosahedronGeometry(0.15, 1), material: tintMaterial, colors: ['#FFFFFF', '#E9F4FF', '#DCEBFB'], count: 26, life: 0.85, every: 0.24, size: (k) => Math.sin(Math.min(1, k * 1.15) * Math.PI) * 1.35, spread: 0.24, height: 0.12, rise: 0.5 },
  'jejak-petir': { geometry: () => new THREE.ExtrudeGeometry(polyShape([[0.02, 0.26], [-0.11, -0.02], [-0.02, -0.02], [-0.05, -0.26], [0.11, 0.05], [0.02, 0.05], [0.1, 0.26]]), { depth: 0.03, bevelEnabled: false }), material: tintMaterial, colors: ['#FFE04D', '#FFF7C2', '#FFC524'], count: 22, life: 0.42, every: 0.36, size: (k) => 1.15 * (1 - k * k), spread: 0.42, height: 0.55, rise: 0 },
  'jejak-pelangi': { geometry: () => built((b) => ['#F0465C', '#FF9A3D', '#FFD83D', '#3CCB82', '#43BAF0', '#4A6BF5', '#9B78F8'].forEach((col, i) => b.box([0.05, 0.085, 0.34], col, { pos: [0, 0.98 - i * 0.085, 0], bevel: 0 }))), material: glowMaterial, colors: ['#FFFFFF'], count: 34, life: 1.05, every: 0.28, size: () => 1, spread: 0, height: 0, rise: 0, aligned: true },
};
function trailLayer(id: string): Layer | null {
  const def = TRAILS[id];
  if (!def) return null;
  const mesh = instanced(def.geometry(), def.material, def.count);
  const rng = createRng(id.length * 31);
  const parts = Array.from({ length: def.count }, (_, i) => {
    mesh.setColorAt(i, C.set(def.colors[i % def.colors.length]!));
    return { x: 0, y: -99, z: 0, yaw: 0, spin: rng.next() * 6, age: 99 };
  });
  let next = 0;
  let travelled = 0;
  const last = new THREE.Vector3(NaN, 0, 0);
  return {
    world: mesh,
    update(dt, _t, { position, yaw, motion, drift }) {
      const moved = drift ? motion.speed * dt : Number.isNaN(last.x) ? 0 : Math.min(2, position.distanceTo(last));
      last.copy(position);
      travelled += moved;
      if (motion.speed < 0.6 && motion.grounded) travelled = 0;
      while (travelled > def.every) {
        travelled -= def.every;
        const p = parts[next]!;
        next = (next + 1) % def.count;
        const side = (rng.next() - 0.5) * 2 * def.spread;
        const back = def.aligned ? 0.35 : 0.2;
        p.x = position.x + Math.cos(yaw) * side - Math.sin(yaw) * back;
        p.z = position.z - Math.sin(yaw) * side - Math.cos(yaw) * back;
        p.y = position.y + def.height + (def.aligned ? 0 : rng.next() * 0.18);
        p.yaw = yaw;
        p.age = 0;
      }
      parts.forEach((p, i) => {
        p.age += dt;
        const k = p.age / def.life;
        if (drift && k < 1) {
          p.x += drift.x * dt;
          p.y += drift.y * dt;
          p.z += drift.z * dt;
        }
        if (k >= 1) put(mesh, i, 0, -99, 0, 0);
        else if (def.aligned) {
          M.compose(P.set(p.x, p.y + 0.1 * k, p.z), Q.setFromEuler(E.set(0, p.yaw, 0)), S.set(1, 1 - k, 1));
          mesh.setMatrixAt(i, M);
        } else put(mesh, i, p.x, p.y + def.rise * k, p.z, def.size(k), p.spin + k * 2, p.spin + k * 2, id === 'jejak-petir' ? p.spin * 0.12 : 0);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Semua efek kosmetik milik satu avatar. */
export class AvatarFx {
  /** Efek yang ikut bergerak bersama avatar. */
  readonly local = new THREE.Group();
  /** Efek yang tertinggal di dunia (jejak). Tambahkan ke akar scene. */
  readonly world = new THREE.Group();
  private layers: Layer[] = [];

  constructor(config: Pick<AvatarConfig, 'aura' | 'particle' | 'trail'>) {
    const list = [config.aura && AURAS[config.aura]?.(), config.particle && particleLayer(config.particle), config.trail && trailLayer(config.trail)];
    for (const layer of list) {
      if (!layer) continue;
      this.layers.push(layer);
      if (layer.local) this.local.add(layer.local);
      if (layer.world) this.world.add(layer.world);
    }
  }
  update(dt: number, t: number, ctx: FxContext) {
    for (const layer of this.layers) layer.update(dt, t, ctx);
  }
  dispose() {
    for (const root of [this.local, this.world]) {
      root.removeFromParent();
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
    }
  }
}
