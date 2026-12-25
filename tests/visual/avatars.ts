/** Lembar kontak semua item avatar untuk pemeriksaan visual (hanya dipakai saat pengembangan). */
import * as THREE from 'three';
import { AvatarRig } from '../../src/avatar/AvatarRig';
import { ITEMS } from '../../src/avatar/catalog';
import { DEFAULT_AVATAR, equip } from '../../src/avatar/defaults';

const q = new URLSearchParams(location.search);
const slots = (q.get('slot') ?? 'hair').split(',');
const size = Number(q.get('size') ?? 220);
const cols = Number(q.get('cols') ?? 6);
const angle = Number(q.get('angle') ?? 0.55);
const zoom = Number(q.get('zoom') ?? 1);
const speed = Number(q.get('speed') ?? 0);
const cy = Number(q.get('cy') ?? 1);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(size, size);
renderer.shadowMap.enabled = true;
const grid = document.getElementById('g')!;
grid.style.gridTemplateColumns = `repeat(${cols}, ${size}px)`;
const items = ITEMS.filter((i) => slots.includes(i.slot));
for (const item of items) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#cfe3f7');
  scene.add(new THREE.HemisphereLight('#ffffff', '#b9c7e6', 1.9));
  const sun = new THREE.DirectionalLight('#fff4dd', 2.3);
  sun.position.set(3, 6, 5);
  scene.add(sun);
  const base = slots.includes('back') ? equip(DEFAULT_AVATAR, 'kaos-polos') : DEFAULT_AVATAR;
  const rig = new AvatarRig(equip(base, item.id), { shadows: false });
  scene.add(rig.root, rig.fx.world);
  const pos = new THREE.Vector3();
  const drift = new THREE.Vector3(0, 0, -speed);
  Object.assign(rig, { blinkAt: 99 });
  for (let i = 0; i < 60; i++) rig.update(1 / 30, { speed, grounded: true, vy: 0 }, { position: pos, yaw: 0, drift });
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  const r = 5.4 / zoom;
  cam.position.set(Math.sin(angle) * r, cy + 0.55 / zoom, Math.cos(angle) * r);
  cam.lookAt(0, cy, 0);
  renderer.render(scene, cam);
  const fig = document.createElement('figure');
  const img = new Image(size, size);
  img.src = renderer.domElement.toDataURL('image/jpeg', 0.9);
  const cap = document.createElement('figcaption');
  cap.textContent = `${item.id} (${item.rarity[0]})`;
  fig.append(img, cap);
  grid.append(fig);
  rig.dispose();
}
document.title = 'siap';
