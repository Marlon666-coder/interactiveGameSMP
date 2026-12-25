import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { MeshBuilder } from '../mesh/MeshBuilder';
import { worldData } from '../world';
import type { Prop, PropKind } from '../world/props';
import { landMaterial } from './Terrain';

const W = '#FFFFFF';
/** Bentuk tiap jenis. Bagian putih diwarnai per tanaman lewat warna instans. */
const SHAPES: Record<PropKind, { trunk?: (b: MeshBuilder) => void; crown: (b: MeshBuilder) => void; tints: string[]; shadow: boolean }> = {
  oak: {
    trunk: (b) => b.box([0.52, 1.9, 0.52], '#8A5A30', { pos: [0, 0.95, 0], bevel: 0.08, shade: 0.25 }),
    crown: (b) => b.box([2.7, 1.7, 2.7], W, { pos: [0, 2.6, 0], bevel: 0.36, shade: 0.32 }).box([1.9, 1.25, 1.9], W, { pos: [0.14, 3.85, -0.1], bevel: 0.32, shade: 0.12 }).box([1.2, 1, 1.2], W, { pos: [1.1, 2.5, 0.95], bevel: 0.24, shade: 0.28 }).box([1.1, 0.95, 1.1], W, { pos: [-1.15, 2.9, -0.8], bevel: 0.24, shade: 0.28 }),
    tints: ['#5DB85A', '#4FAE55', '#74C95E', '#3F9F58'],
    shadow: true,
  },
  pine: {
    trunk: (b) => b.box([0.46, 1.4, 0.46], '#7A4E2A', { pos: [0, 0.7, 0], bevel: 0.07, shade: 0.25 }),
    crown: (b) => b.box([2.6, 0.95, 2.6], W, { pos: [0, 1.75, 0], bevel: 0.22, shade: 0.3 }).box([2, 0.95, 2], W, { pos: [0, 2.6, 0], bevel: 0.2, shade: 0.26 }).box([1.4, 0.95, 1.4], W, { pos: [0, 3.45, 0], bevel: 0.18, shade: 0.22 }).box([0.75, 1, 0.75], W, { pos: [0, 4.3, 0], bevel: 0.16, shade: 0.15 }),
    tints: ['#2F8F63', '#3A9C6B', '#28805A'],
    shadow: true,
  },
  blossom: {
    trunk: (b) => b.box([0.42, 1.9, 0.42], '#6E4632', { pos: [0, 0.95, 0], bevel: 0.08, shade: 0.25 }).box([0.24, 1, 0.24], '#6E4632', { pos: [0.4, 1.9, 0], rot: [0, 0, -0.8], bevel: 0.05 }),
    crown: (b) => b.box([2.5, 1.35, 2.3], W, { pos: [0, 2.75, 0], bevel: 0.36, shade: 0.22 }).box([1.6, 1.1, 1.7], W, { pos: [0.45, 3.7, 0.1], bevel: 0.3, shade: 0.08 }).box([1.3, 0.95, 1.3], W, { pos: [-1, 3.15, 0.55], bevel: 0.26, shade: 0.14 }),
    tints: ['#FFAFCB', '#FFC4D9', '#F995BA'],
    shadow: true,
  },
  palm: {
    trunk: (b) => {
      for (let i = 0; i < 5; i++) b.box([0.42 - i * 0.03, 0.95, 0.42 - i * 0.03], i % 2 ? '#B98A54' : '#A97A46', { pos: [i * i * 0.045, 0.45 + i * 0.88, 0], rot: [0, 0, -0.04 - i * 0.035], bevel: 0.06 });
      b.box([0.3, 0.3, 0.3], '#7A4E2A', { pos: [0.95, 4.35, 0.24], bevel: 0.1 }).box([0.3, 0.3, 0.3], '#7A4E2A', { pos: [0.62, 4.32, -0.2], bevel: 0.1 });
    },
    crown: (b) => {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        b.within({ pos: [0.78, 4.6, 0], rot: [0, a, 0] }, () => b.box([1.35, 0.1, 0.52], W, { pos: [0.65, 0.12, 0], rot: [0, 0, 0.12], bevel: 0.04 }).box([1.2, 0.09, 0.42], W, { pos: [1.8, -0.1, 0], rot: [0, 0, -0.48], bevel: 0.04, shade: 0.2 }));
      }
    },
    tints: ['#4DB45B', '#63C268'],
    shadow: true,
  },
  bush: {
    crown: (b) => b.box([1.05, 0.72, 0.95], W, { pos: [0, 0.34, 0], bevel: 0.2, shade: 0.32 }).box([0.66, 0.56, 0.66], W, { pos: [0.48, 0.27, 0.27], bevel: 0.16, shade: 0.3 }).box([0.56, 0.5, 0.6], W, { pos: [-0.46, 0.24, -0.18], bevel: 0.15, shade: 0.3 }),
    tints: ['#58B457', '#4CA652', '#6FC65F'],
    shadow: false,
  },
  rock: {
    crown: (b) => b.box([1.15, 0.72, 0.95], W, { pos: [0, 0.3, 0], rot: [0.08, 0.3, 0.05], bevel: 0.2, shade: 0.3 }).box([0.62, 0.46, 0.62], W, { pos: [0.55, 0.18, 0.36], rot: [0, 0.8, 0.1], bevel: 0.14, shade: 0.28 }),
    tints: ['#B7C1D6', '#A9B4CC', '#C5CEE0'],
    shadow: false,
  },
  flower: {
    trunk: (b) => b.box([0.05, 0.4, 0.05], '#3F9F58', { pos: [0, 0.2, 0], bevel: 0 }).box([0.24, 0.04, 0.09], '#4FAE55', { pos: [0.07, 0.15, 0], rot: [0, 0, 0.5], bevel: 0 }).box([0.11, 0.09, 0.11], '#FFD554', { pos: [0, 0.48, 0], bevel: 0.03 }),
    crown: (b) => b.box([0.32, 0.09, 0.11], W, { pos: [0, 0.44, 0], bevel: 0.03 }).box([0.11, 0.09, 0.32], W, { pos: [0, 0.44, 0], bevel: 0.03 }),
    tints: ['#FA6478', '#FFFFFF', '#9B78F8', '#FFC524', '#7FD2FB', '#FF9AC4'],
    shadow: false,
  },
  grass: {
    crown: (b) => b.box([0.09, 0.42, 0.05], W, { pos: [0, 0.2, 0], rot: [0, 0, 0.12], bevel: 0, shade: 0.4 }).box([0.08, 0.32, 0.05], W, { pos: [0.13, 0.15, 0.04], rot: [0.1, 0.5, -0.3], bevel: 0, shade: 0.4 }).box([0.08, 0.36, 0.05], W, { pos: [-0.12, 0.17, -0.05], rot: [0, 1, 0.34], bevel: 0, shade: 0.4 }),
    tints: ['#5DB04E', '#6EC05C', '#4FA24A'],
    shadow: false,
  },
  mushroom: {
    trunk: (b) => b.box([0.18, 0.3, 0.18], '#FFF6E4', { pos: [0, 0.15, 0], bevel: 0.05 }).box([0.1, 0.03, 0.1], W, { pos: [0.1, 0.47, 0.06], bevel: 0 }).box([0.08, 0.03, 0.08], W, { pos: [-0.12, 0.47, -0.05], bevel: 0 }),
    crown: (b) => b.box([0.48, 0.2, 0.48], W, { pos: [0, 0.37, 0], bevel: 0.09, shade: 0.12 }),
    tints: ['#E83F57', '#F0A800', '#9B78F8'],
    shadow: false,
  },
};

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const COLOR = new THREE.Color();

function instances(geometry: THREE.BufferGeometry, list: Prop[], tints: string[] | null, shadow: boolean) {
  const mesh = new THREE.InstancedMesh(geometry, landMaterial, list.length);
  list.forEach((p, i) => {
    M.compose(new THREE.Vector3(p.x, p.y, p.z), Q.setFromAxisAngle(UP, p.rot), new THREE.Vector3(p.scale, p.scale, p.scale));
    mesh.setMatrixAt(i, M);
    if (tints) mesh.setColorAt(i, COLOR.set(tints[Math.floor(p.tint * tints.length)]!));
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

export function Props({ detail }: { detail: 'low' | 'high' }) {
  const meshes = useMemo(() => {
    const { items } = worldData().props;
    return (Object.keys(items) as PropKind[]).flatMap((kind) => {
      const shape = SHAPES[kind];
      // Grafik rendah mengurangi tanaman kecil.
      const small = kind === 'grass' || kind === 'flower';
      const list = detail === 'low' && small ? items[kind].filter((_, i) => i % 3 === 0) : items[kind];
      if (!list.length) return [];
      const parts: THREE.InstancedMesh[] = [];
      const crown = new MeshBuilder();
      shape.crown(crown);
      parts.push(instances(crown.build(), list, shape.tints, shape.shadow));
      if (shape.trunk) {
        const trunk = new MeshBuilder();
        shape.trunk(trunk);
        parts.push(instances(trunk.build(), list, null, shape.shadow));
      }
      return parts;
    });
  }, [detail]);
  useEffect(() => () => meshes.forEach((m) => {
    m.geometry.dispose();
    m.dispose();
  }), [meshes]);
  return meshes.map((m) => <primitive key={m.uuid} object={m} />);
}
