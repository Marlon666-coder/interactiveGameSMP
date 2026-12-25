import * as THREE from 'three';
import { hasWebGL } from '@/game/quality';
import { AvatarRig } from './AvatarRig';
import { itemById } from './catalog';
import { DEFAULT_AVATAR, equip } from './defaults';
import { drawFace, isDarkSkin } from './parts/face';
import type { AvatarConfig, Slot } from './types';

export type View = 'bust' | 'full' | Slot;

/** Bingkai kamera per bagian: titik tengah (relatif ke bagian tubuh), setengah tinggi yang terlihat, dan sudut. */
function frame(rig: AvatarRig, view: View): { y: number; half: number; angle: number } {
  const { leg, torso, head } = rig.dims;
  const neck = leg[1] + torso[1];
  const headMid = neck + head[1] / 2;
  switch (view) {
    case 'bust':
      return { y: headMid - 0.06, half: 0.74, angle: 0.42 };
    case 'hair':
      return { y: headMid - 0.04, half: 0.82, angle: 0.62 };
    case 'hat':
      return { y: headMid + 0.2, half: 0.92, angle: 0.5 };
    case 'head':
      return { y: headMid + 0.12, half: 0.82, angle: 0.42 };
    case 'glasses':
      return { y: headMid, half: 0.56, angle: 0.4 };
    case 'eyes':
      return { y: headMid + 0.03, half: 0.42, angle: 0.16 };
    case 'mouth':
      return { y: headMid - 0.08, half: 0.42, angle: 0.16 };
    case 'top':
      return { y: leg[1] + torso[1] * 0.46, half: 0.6, angle: 0.4 };
    case 'bottom':
      return { y: leg[1] * 0.62, half: 0.56, angle: 0.46 };
    case 'shoes':
      return { y: 0.2, half: 0.4, angle: 0.72 };
    case 'back':
      return { y: neck - 0.12, half: 1.25, angle: Math.PI + 0.55 };
    case 'aura':
    case 'particle':
      return { y: 1.02, half: 1.5, angle: 0.35 };
    case 'trail':
      return { y: 0.92, half: 1.5, angle: 1.25 };
    default: {
      // Seluruh badan, dengan ruang untuk topi tinggi dan sayap.
      const tall = neck + head[1];
      return { y: tall * 0.6, half: Math.max(1.45, tall * 0.74), angle: 0.4 };
    }
  }
}

let kit: { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera } | null = null;
function setup() {
  if (kit) return kit;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#b9c7e6', 1.9));
  const sun = new THREE.DirectionalLight('#fff4dd', 2.3);
  sun.position.set(3, 6, 5);
  const back = new THREE.DirectionalLight('#d5e6ff', 1.2);
  back.position.set(-3, 5, -5);
  scene.add(sun, back);
  return (kit = { renderer, scene, camera: new THREE.PerspectiveCamera(26, 1, 0.1, 60) });
}

function render(config: AvatarConfig, view: View, size: number): string {
  const { renderer, scene, camera } = setup();
  renderer.setSize(size, size, false);
  const rig = new AvatarRig(config, { shadows: false });
  Object.assign(rig, { blinkAt: 99, time: 0 });
  scene.add(rig.root, rig.fx.world);
  const speed = view === 'trail' ? 5 : 0;
  const steps = view === 'aura' || view === 'particle' || view === 'trail' || view === 'full' ? 45 : 2;
  const drift = new THREE.Vector3(0, 0, -speed);
  for (let i = 0; i < steps; i++) rig.update(1 / 30, { speed, grounded: true, vy: 0 }, { position: rig.root.position, yaw: 0, drift });
  const f = frame(rig, view);
  const d = f.half / Math.tan((camera.fov * Math.PI) / 360);
  camera.position.set(Math.sin(f.angle) * d, f.y + d * 0.13, Math.cos(f.angle) * d);
  camera.lookAt(0, f.y, 0);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/webp', 0.92);
  rig.dispose();
  return url;
}

/** Avatar datar dari kotak-kotak, dipakai kalau WebGL tidak tersedia. */
function renderFlat(c: AvatarConfig, view: View, size: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d')!;
  const full = view !== 'bust' && !['hair', 'eyes', 'mouth', 'hat', 'glasses', 'head'].includes(view);
  const u = size / (full ? 300 : 190);
  g.scale(u, u);
  g.translate(full ? 150 : 95, full ? 22 : 24);
  const box = (x: number, y: number, w: number, h: number, color: string, r = 7) => {
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  };
  const body = c.body ?? c.skin;
  if (full) {
    box(-38, 178, 34, 70, c.bottomColor);
    box(4, 178, 34, 70, c.bottomColor);
    box(-40, 236, 37, 18, c.shoesColor);
    box(3, 236, 37, 18, c.shoesColor);
  }
  box(-74, 112, 30, 74, c.topColor);
  box(44, 112, 30, 74, c.topColor);
  box(-73, 168, 28, 20, body);
  box(45, 168, 28, 20, body);
  box(-42, 108, 84, 80, c.topColor);
  const veil = c.hair.startsWith('kerudung');
  if (veil) box(-56, -6, 112, 128, c.hairColor, 18);
  else if (/panjang|ombak|galaksi|kepang/.test(c.hair)) box(-54, 4, 108, 118, c.hairColor, 14);
  box(-46, 8, 92, 98, c.skin, 12);
  g.save();
  g.translate(-52, 6);
  g.scale(104 / 256, 104 / 256);
  drawFace(g, c.eyes, c.eyeColor, c.mouth, false, isDarkSkin(c.skin));
  g.restore();
  if (c.hair !== 'rambut-botak') box(-50, -4, 100, veil ? 22 : 30, c.hairColor, 11);
  if (c.hat) {
    box(-54, -14, 108, 26, c.hatColor, 8);
    box(-36, -22, 72, 16, c.hatColor, 8);
  }
  return canvas.toDataURL('image/png');
}

const cache = new Map<string, string>();
const LIMIT = 260;
const waiting: { key: string; config: AvatarConfig; view: View; size: number; done: ((url: string) => void)[] }[] = [];
let busy = false;

function pump() {
  const job = waiting.shift();
  if (!job) {
    busy = false;
    return;
  }
  let url: string;
  try {
    url = (hasWebGL() ? render : renderFlat)(job.config, job.view, job.size);
  } catch {
    url = renderFlat(job.config, job.view, job.size);
  }
  cache.set(job.key, url);
  if (cache.size > LIMIT) cache.delete(cache.keys().next().value!);
  job.done.forEach((fn) => fn(url));
  // Satu gambar per giliran supaya halaman tidak tersendat.
  setTimeout(pump, 0);
}
const keyOf = (config: AvatarConfig, view: View, size: number) => `${view}|${size}|${JSON.stringify(config)}`;
export const cachedImage = (config: AvatarConfig, view: View, size: number) => cache.get(keyOf(config, view, size)) ?? null;

export function avatarImage(config: AvatarConfig, view: View, size: number): Promise<string> {
  const key = keyOf(config, view, size);
  const hit = cache.get(key);
  if (hit) return Promise.resolve(hit);
  return new Promise((resolve) => {
    const same = waiting.find((w) => w.key === key);
    if (same) return void same.done.push(resolve);
    waiting.push({ key, config, view, size, done: [resolve] });
    if (!busy) {
      busy = true;
      setTimeout(pump, 0);
    }
  });
}

/** Pakaian dasar untuk gambar item: polos supaya itemnya menonjol. */
const PLAIN = equip(equip(DEFAULT_AVATAR, 'kaos-polos'), 'celana-panjang');
export function itemConfig(id: string): AvatarConfig {
  const slot = itemById(id)!.slot;
  const base = slot === 'top' ? { ...PLAIN, bottomColor: '#4A5A94' } : slot === 'back' ? { ...PLAIN, topColor: '#DDE7FF' } : slot === 'bottom' || slot === 'shoes' ? { ...PLAIN, topColor: '#DDE7FF', bottomColor: '#8A97B1' } : PLAIN;
  return equip(base, id);
}
