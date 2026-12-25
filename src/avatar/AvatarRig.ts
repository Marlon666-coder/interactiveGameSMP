import * as THREE from 'three';
import { MeshBuilder } from '@/game/mesh/MeshBuilder';
import { buildBody, SHOULDER_DROP } from './parts/body';
import { BOTTOM, SHOES, TOP } from './parts/clothes';
import { BONES, PartContext, type Bone, type Dims, type DynamicPart, type Motion } from './parts/context';
import { AvatarFx } from './parts/effects';
import { faceMaterials, type FaceMaterials } from './parts/face';
import { HAIR } from './parts/hair';
import { BACK, GLASSES, HAT, HEAD } from './parts/wear';
import type { AvatarConfig } from './types';

const litMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });
const glowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide });
const glassMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.24, roughness: 0.08, depthWrite: false });

interface Built {
  dims: Dims;
  meshes: { bone: Bone; lit: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null }[];
  dynamics: { part: DynamicPart; lit: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null }[];
  glass: THREE.BufferGeometry | null;
  users: number;
}

/** Geometri dibagi antar-avatar dengan penampilan sama dan dibuang saat tidak dipakai lagi. */
const cache = new Map<string, Built>();
const CACHE_LIMIT = 24;

function lookKey(c: AvatarConfig) {
  const { aura: _a, particle: _p, trail: _t, eyes: _e, eyeColor: _ec, mouth: _m, ...rest } = c;
  return JSON.stringify(rest);
}
const orNull = (b: MeshBuilder) => (b.empty ? null : b.build());

function build(config: AvatarConfig): Built {
  const c = new PartContext(config);
  buildBody(c);
  SHOES[config.shoes]?.(c, config.shoesColor);
  BOTTOM[config.bottom]?.(c, config.bottomColor);
  TOP[config.top]?.(c, config.topColor);
  HAIR[config.hair]?.(c, config.hairColor);
  if (config.back) BACK[config.back]?.(c, config.backColor);
  if (config.glasses) GLASSES[config.glasses]?.(c, config.glassesColor);
  if (config.head) HEAD[config.head]?.(c, config.headColor);
  if (config.hat) HAT[config.hat]?.(c, config.hatColor);
  return {
    dims: c.dims,
    meshes: BONES.map((bone) => ({ bone, lit: orNull(c.lit[bone]), glow: orNull(c.glow[bone]) })),
    dynamics: c.dynamics.map((part) => {
      const lit = new MeshBuilder();
      const glow = new MeshBuilder();
      part.build(lit, glow);
      return { part, lit: orNull(lit), glow: orNull(glow) };
    }),
    glass: orNull(c.glass),
    users: 0,
  };
}
function acquire(config: AvatarConfig): [string, Built] {
  const key = lookKey(config);
  let hit = cache.get(key);
  if (!hit) {
    hit = build(config);
    cache.set(key, hit);
  } else {
    // Pindahkan ke akhir supaya yang jarang dipakai dibuang lebih dulu.
    cache.delete(key);
    cache.set(key, hit);
  }
  hit.users++;
  return [key, hit];
}
function release(key: string) {
  const hit = cache.get(key);
  if (hit) hit.users--;
  for (const [k, b] of cache) {
    if (cache.size <= CACHE_LIMIT) break;
    if (b.users > 0) continue;
    for (const g of [...b.meshes, ...b.dynamics]) {
      g.lit?.dispose();
      g.glow?.dispose();
    }
    b.glass?.dispose();
    cache.delete(k);
  }
}

export type Emote = 'lambai' | 'sorak' | 'joget' | 'pikir' | 'duduk';
export const EMOTE_SECONDS: Record<Emote, number> = { lambai: 2.4, sorak: 2.2, joget: 8, pikir: 4, duduk: 600 };

const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/** Avatar blocky lengkap dengan tulang, animasi prosedural, dan efek kosmetik. Murni three.js. */
export class AvatarRig {
  /** Titik nol di telapak kaki. */
  readonly root = new THREE.Group();
  fx: AvatarFx;
  dims: Dims;
  private bones: Record<Bone, THREE.Group>;
  private hips = new THREE.Group();
  private body = new THREE.Group();
  private face: THREE.Mesh;
  private faceMat!: FaceMaterials;
  private key = '';
  private look = '';
  private animated: { node: THREE.Group; part: DynamicPart }[] = [];
  private time = Math.random() * 10;
  private phase = 0;
  private walk = 0;
  private run = 0;
  private air = 0;
  private blinkAt = 0.8 + Math.random() * 3;
  private emote: Emote | null = null;
  private emoteTime = 0;
  private shadows: boolean;

  constructor(config: AvatarConfig, { shadows = true } = {}) {
    this.shadows = shadows;
    this.bones = Object.fromEntries(BONES.map((b) => [b, new THREE.Group()])) as Record<Bone, THREE.Group>;
    this.root.add(this.body);
    this.body.add(this.hips);
    this.hips.add(this.bones.torso, this.bones.legL, this.bones.legR);
    this.bones.torso.add(this.bones.head, this.bones.armL, this.bones.armR);
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(1, 1));
    this.face.renderOrder = 1;
    this.bones.head.add(this.face);
    this.dims = new PartContext(config).dims;
    this.fx = new AvatarFx(config);
    this.root.add(this.fx.local);
    this.setConfig(config, true);
  }

  /** Mengganti penampilan. Tidak melakukan apa-apa kalau penampilannya sama. */
  setConfig(config: AvatarConfig, first = false) {
    const look = JSON.stringify(config);
    if (look === this.look) return;
    this.look = look;
    const [key, built] = acquire(config);
    if (this.key) release(this.key);
    this.key = key;
    this.dims = built.dims;
    this.faceMat = faceMaterials(config.eyes, config.eyeColor, config.mouth, config.skin);
    this.face.material = this.faceMat.open;

    for (const bone of BONES) for (const child of [...this.bones[bone].children]) if (child.userData.part) child.removeFromParent();
    this.animated = [];
    const mesh = (g: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D) => {
      const m = new THREE.Mesh(g, mat);
      m.userData.part = true;
      m.castShadow = this.shadows && mat === litMaterial;
      m.receiveShadow = this.shadows && mat === litMaterial;
      parent.add(m);
    };
    for (const m of built.meshes) {
      if (m.lit) mesh(m.lit, litMaterial, this.bones[m.bone]);
      if (m.glow) mesh(m.glow, glowMaterial, this.bones[m.bone]);
    }
    if (built.glass) {
      mesh(built.glass, glassMaterial, this.bones.head);
      this.bones.head.children.at(-1)!.renderOrder = 2;
    }
    for (const d of built.dynamics) {
      const node = new THREE.Group();
      node.userData.part = true;
      node.position.set(...(d.part.pivot as [number, number, number]));
      if (d.lit) mesh(d.lit, litMaterial, node);
      if (d.glow) mesh(d.glow, glowMaterial, node);
      this.bones[d.part.bone].add(node);
      this.animated.push({ node, part: d.part });
    }

    const { head, torso, arm, leg } = built.dims;
    this.face.position.set(0, head[1] * 0.48, head[2] / 2 + 0.004);
    this.face.scale.set(head[0] * 0.98, head[1] * 1.06, 1);
    this.hips.position.y = leg[1];
    this.bones.head.position.y = torso[1];
    const shoulder = torso[0] / 2 + arm[0] / 2 + 0.012;
    this.bones.armL.position.set(shoulder, torso[1] - SHOULDER_DROP, 0);
    this.bones.armR.position.set(-shoulder, torso[1] - SHOULDER_DROP, 0);
    const hip = Math.min(leg[0] / 2 + 0.012, torso[0] / 2 - leg[0] / 2 + 0.02);
    this.bones.legL.position.x = Math.max(hip, leg[0] / 2 + 0.008);
    this.bones.legR.position.x = -this.bones.legL.position.x;

    if (!first) {
      const parent = this.fx.world.parent;
      this.fx.dispose();
      this.fx = new AvatarFx(config);
      this.root.add(this.fx.local);
      parent?.add(this.fx.world);
    }
  }

  /** Tinggi avatar dari telapak kaki sampai puncak kepala. */
  get height() {
    return this.dims.leg[1] + this.dims.torso[1] + this.dims.head[1];
  }

  play(emote: Emote | null) {
    this.emote = emote;
    this.emoteTime = 0;
  }
  get currentEmote() {
    return this.emote;
  }

  update(dt: number, motion: Motion, fx?: { position: THREE.Vector3; yaw: number; drift?: THREE.Vector3 }) {
    dt = Math.min(dt, 0.1);
    this.time += dt;
    const t = this.time;
    const { speed, grounded, vy } = motion;
    const b = this.bones;
    this.walk = damp(this.walk, Math.min(1, speed / 4), 12, dt);
    this.run = damp(this.run, Math.max(0, Math.min(1, (speed - 5.5) / 4)), 8, dt);
    this.air = damp(this.air, grounded ? 0 : 1, 14, dt);
    this.phase += speed * dt * (1.5 / this.dims.leg[1]) * (1 - this.run * 0.28);
    const w = this.walk * (1 - this.air);
    const swing = Math.sin(this.phase);
    const idle = 1 - this.walk;
    const breathe = Math.sin(t * 1.9);

    let legL = swing * (0.62 + this.run * 0.32) * w;
    let legR = -legL;
    let armLx = -swing * (0.55 + this.run * 0.55) * w + breathe * 0.02 * idle;
    let armRx = -armLx + breathe * 0.04 * idle;
    let armLz = 0.07 + breathe * 0.015 * idle + this.run * 0.1;
    let armRz = -armLz;
    let lean = 0.05 * this.walk + 0.17 * this.run;
    let bob = Math.abs(Math.cos(this.phase)) * (0.045 + this.run * 0.05) * w;
    let headX = -lean * 0.6;
    let headY = Math.sin(t * 0.43) * 0.13 * idle;
    let headZ = 0;
    let twist = swing * 0.07 * w;
    let sit = 0;
    let bodyRoll = 0;

    if (this.air > 0.01) {
      const up = vy > 0 ? 1 : 0.65;
      legL += (0.75 * up - legL) * this.air;
      legR += (-0.35 * up - legR) * this.air;
      armLx += (-0.5 - armLx) * this.air;
      armRx += (-0.5 - armRx) * this.air;
      armLz += (1.15 * up + 0.25 - armLz) * this.air;
      armRz = -armLz;
      headX += (vy > 0 ? -0.16 : 0.16) * this.air;
    }

    if (this.emote) {
      this.emoteTime += dt;
      const e = this.emoteTime;
      const total = EMOTE_SECONDS[this.emote];
      if (e > total || speed > 0.6 || !grounded) this.emote = null;
      else {
        const k = Math.min(1, Math.min(e, total - e) * 6);
        const mix = (from: number, to: number) => from + (to - from) * k;
        switch (this.emote) {
          case 'lambai':
            armRz = mix(armRz, -2.5 + Math.sin(e * 11) * 0.32);
            armRx = mix(armRx, 0.1);
            headZ = mix(0, 0.12);
            break;
          case 'sorak': {
            const hop = Math.abs(Math.sin(e * 7));
            armLz = mix(armLz, 2.65 + Math.sin(e * 14) * 0.18);
            armRz = -armLz;
            armLx = armRx = mix(0, -0.1);
            bob += hop * 0.26 * k;
            legL = mix(legL, hop * 0.22);
            legR = mix(legR, -hop * 0.12);
            headX = mix(headX, -0.2);
            break;
          }
          case 'joget': {
            const beat = e * 7.2;
            const s = Math.sin(beat);
            bodyRoll = s * 0.13 * k;
            twist = Math.sin(beat * 0.5) * 0.5 * k;
            bob += Math.abs(s) * 0.09 * k;
            armLz = mix(armLz, 0.9 + s * 0.85);
            armRz = mix(armRz, -0.9 + s * 0.85);
            armLx = mix(armLx, -0.7 - Math.cos(beat) * 0.4);
            armRx = mix(armRx, -0.7 + Math.cos(beat) * 0.4);
            legL = mix(legL, Math.max(0, s) * -0.45);
            legR = mix(legR, Math.max(0, -s) * -0.45);
            headZ = -s * 0.16 * k;
            break;
          }
          case 'pikir':
            armRx = mix(armRx, -2.05);
            armRz = mix(armRz, 0.42);
            armLx = mix(armLx, -0.95);
            armLz = mix(armLz, -0.45);
            headX = mix(headX, 0.1);
            headZ = mix(0, 0.13 + Math.sin(e * 1.6) * 0.05);
            break;
          case 'duduk':
            sit = k;
            legL = mix(legL, -1.5);
            legR = mix(legR, -1.5);
            armLx = mix(armLx, 0.35);
            armRx = mix(armRx, 0.35);
            armLz = mix(armLz, 0.28);
            armRz = -armLz;
            break;
        }
      }
    }

    b.legL.rotation.x = -legL;
    b.legR.rotation.x = -legR;
    if (sit) b.legL.rotation.x = legL, b.legR.rotation.x = legR;
    b.legL.rotation.z = sit * 0.1;
    b.legR.rotation.z = -sit * 0.1;
    b.armL.rotation.set(armLx, 0, armLz);
    b.armR.rotation.set(armRx, 0, armRz);
    b.torso.rotation.set(lean, twist, 0);
    b.torso.scale.y = 1 + breathe * 0.008 * idle;
    b.head.rotation.set(headX, headY - twist * 0.6, headZ);
    this.body.rotation.z = bodyRoll;
    this.body.position.y = bob - sit * (this.dims.leg[1] - this.dims.leg[2] * 0.42);

    for (const { node, part } of this.animated) part.animate(node, t, motion);

    this.blinkAt -= dt;
    this.face.material = this.blinkAt < 0 ? this.faceMat.closed : this.faceMat.open;
    if (this.blinkAt < -0.12) this.blinkAt = 1.8 + Math.random() * 3.4;

    if (fx) this.fx.update(dt, t, { ...fx, motion });
  }

  dispose() {
    release(this.key);
    this.key = '';
    this.fx.dispose();
    this.face.geometry.dispose();
    this.root.removeFromParent();
  }
}
