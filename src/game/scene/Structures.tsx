import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { worldData } from '../world';
import type { Sign } from '../world/WorldBuilder';
import { landMaterial } from './Terrain';

const glowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

export const FONT_TITLE = '"Unbounded Variable", system-ui, sans-serif';
export const FONT_BODY = '"Lexend Variable", system-ui, sans-serif';

let fonts: Promise<unknown> | null = null;
/** Menunggu font kanvas siap (maksimal 3 detik) supaya papan nama tidak memakai font cadangan. */
export function useFontsReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    fonts ??= Promise.race([
      Promise.all([document.fonts.load(`700 40px ${FONT_TITLE}`), document.fonts.load(`600 40px ${FONT_BODY}`)]).catch(() => null),
      new Promise((r) => setTimeout(r, 3000)),
    ]);
    void fonts.then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}

function drawSign(g: CanvasRenderingContext2D, s: Sign, x: number, y: number, w: number, h: number) {
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.rect(0, 0, w, h);
  g.clip();
  if (s.bg !== 'transparent') {
    g.fillStyle = s.bg;
    g.beginPath();
    g.roundRect(0, 0, w, h, h * 0.16);
    g.fill();
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = s.fg;
  const fit = (text: string, font: (px: number) => string, px: number, max: number) => {
    g.font = font(px);
    const wide = g.measureText(text).width;
    if (wide > max) g.font = font((px * max) / wide);
  };
  const room = w * (s.bg === 'transparent' ? 0.98 : 0.88);
  fit(s.text, (px) => `700 ${px}px ${FONT_TITLE}`, h * (s.sub ? 0.4 : 0.6), room);
  g.fillText(s.text, w / 2, s.sub ? h * 0.36 : h * 0.53);
  if (s.sub) {
    fit(s.sub, (px) => `600 ${px}px ${FONT_BODY}`, h * 0.29, room);
    g.globalAlpha = 0.88;
    g.fillText(s.sub, w / 2, h * 0.73);
  }
  g.restore();
}

/** Semua papan nama digambar ke satu tekstur besar dan satu mesh, jadi hanya satu draw call. */
function buildSigns(signs: readonly Sign[]) {
  const W = 2048;
  const density = 74;
  const order = signs.map((s, i) => ({ s, i, w: Math.min(W - 4, Math.max(48, Math.round(s.w * density * (s.h < 0.6 ? 1.5 : 1)))), h: 0 }));
  for (const o of order) o.h = Math.max(24, Math.round((o.w * o.s.h) / o.s.w));
  order.sort((a, b) => b.h - a.h);
  const at = new Map<number, [number, number, number, number]>();
  let x = 2;
  let y = 2;
  let row = 0;
  for (const o of order) {
    if (x + o.w + 2 > W) {
      x = 2;
      y += row + 4;
      row = 0;
    }
    at.set(o.i, [x, y, o.w, o.h]);
    x += o.w + 4;
    row = Math.max(row, o.h);
  }
  const H = 2 ** Math.ceil(Math.log2(y + row + 4));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d')!;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const m = new THREE.Matrix4();
  const e = new THREE.Euler(0, 0, 0, 'YXZ');
  const v = new THREE.Vector3();
  signs.forEach((s, i) => {
    const [px, py, pw, ph] = at.get(i)!;
    drawSign(g, s, px, py, pw, ph);
    m.makeRotationFromEuler(e.set(s.pitch ?? 0, s.yaw, 0)).setPosition(s.x, s.y, s.z);
    const n = new THREE.Vector3(0, 0, 1).transformDirection(m);
    const start = pos.length / 3;
    for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      v.set((cx * s.w) / 2, (cy * s.h) / 2, 0).applyMatrix4(m);
      pos.push(v.x, v.y, v.z);
      nor.push(n.x, n.y, n.z);
      uv.push((px + (cx > 0 ? pw : 0)) / W, 1 - (py + (cy > 0 ? 0 : ph)) / H);
    }
    idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(idx);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, toneMapped: false });
  return { geometry, material, map };
}

export function Structures() {
  const ready = useFontsReady();
  const chunks = useMemo(
    () => [...worldData().structures.chunks.entries()].map(([name, c]) => ({ name, lit: c.lit.empty ? null : c.lit.build(), glow: c.glow.empty ? null : c.glow.build() })),
    [],
  );
  const signs = useMemo(() => (ready ? buildSigns(worldData().structures.signs) : null), [ready]);
  useEffect(() => () => chunks.forEach((c) => {
    c.lit?.dispose();
    c.glow?.dispose();
  }), [chunks]);
  useEffect(() => () => {
    signs?.geometry.dispose();
    signs?.material.dispose();
    signs?.map.dispose();
  }, [signs]);
  return (
    <>
      {chunks.map((c) => (
        <group key={c.name}>
          {c.lit && <mesh geometry={c.lit} material={landMaterial} castShadow receiveShadow />}
          {c.glow && <mesh geometry={c.glow} material={glowMaterial} />}
        </group>
      ))}
      {signs && <mesh geometry={signs.geometry} material={signs.material} renderOrder={2} />}
    </>
  );
}
