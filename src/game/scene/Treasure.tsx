import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { input } from '../input';
import { live, useWorld, type ChestState } from '../live';
import { MeshBuilder } from '../mesh/MeshBuilder';
import { worldData } from '../world';
import { C } from '../world/structures';
import { Tile, tileAt, toWorld } from '../world/terrain';
import { FONT_TITLE, useFontsReady } from './Structures';
import { landMaterial } from './Terrain';

/** Penanda titik koordinat bulat terdekat di tanah: dunia ini adalah bidang koordinat. */
export function GridMarker() {
  const ready = useFontsReady();
  const coord = useWorld((s) => s.coord);
  const mesh = useRef<THREE.Mesh>(null);
  const { canvas, map, material } = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, toneMapped: false });
    return { canvas, map, material };
  }, []);
  useEffect(() => () => {
    map.dispose();
    material.dispose();
  }, [map, material]);
  useEffect(() => {
    const g = canvas.getContext('2d')!;
    g.clearRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(19,33,92,.55)';
    g.lineWidth = 15;
    const corners = (inset: number, len: number) => {
      for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
        const [x, y] = [128 + sx * inset, 128 + sy * inset];
        g.beginPath();
        g.moveTo(x - sx * len, y);
        g.lineTo(x, y);
        g.lineTo(x, y - sy * len);
        g.stroke();
      }
    };
    corners(104, 44);
    g.strokeStyle = '#FFFFFF';
    g.lineWidth = 8;
    corners(104, 44);
    const text = `(${coord.x}, ${coord.y})`.replaceAll('-', '−');
    g.font = `700 ${text.length > 8 ? 38 : 46}px ${FONT_TITLE}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 10;
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(19,33,92,.75)';
    g.strokeText(text, 128, 130);
    g.fillStyle = '#FFFFFF';
    g.fillText(text, 128, 130);
    map.needsUpdate = true;
    const { x, z } = toWorld(coord.x, coord.y);
    const m = mesh.current;
    if (m) {
      m.position.set(x, worldData().collision.floorAt(x, z, live.body.y + 2.2, 0.2) + 0.06, z);
      m.visible = tileAt(x, z) !== Tile.Water;
    }
  }, [canvas, map, coord, ready]);
  useFrame(() => {
    // Tulisan diputar per 90° supaya selalu terbaca dari arah kamera.
    if (mesh.current) mesh.current.rotation.z = Math.round(input.yaw / (Math.PI / 2)) * (Math.PI / 2);
  });
  return (
    <mesh ref={mesh} rotation-x={-Math.PI / 2} material={material} renderOrder={3}>
      <planeGeometry args={[2.7, 2.7]} />
    </mesh>
  );
}

function ChestModel({ chest }: { chest: ChestState }) {
  const root = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const coins = useRef<THREE.InstancedMesh>(null);
  const time = useRef(0);
  const openAt = useRef(0);
  const geo = useMemo(() => {
    const body = new MeshBuilder();
    body.box([1.5, 0.8, 1], C.wood, { pos: [0, 0.4, 0], bevel: 0.06, shade: 0.2 }).box([1.58, 0.16, 1.08], C.gold, { pos: [0, 0.08, 0], bevel: 0.03 }).box([1.4, 0.06, 0.9], '#3A2412', { pos: [0, 0.78, 0], bevel: 0 });
    for (const s of [-1, 1]) body.box([0.17, 0.84, 1.08], C.gold, { pos: [s * 0.55, 0.42, 0], bevel: 0.03 });
    const top = new MeshBuilder();
    top.box([1.56, 0.44, 1.04], C.wood, { pos: [0, 0.22, 0.5], bevel: 0.14, shade: 0.1 });
    for (const s of [-1, 1]) top.box([0.18, 0.5, 1.1], C.gold, { pos: [s * 0.55, 0.23, 0.5], bevel: 0.12 });
    top.box([0.32, 0.36, 0.12], C.gold, { pos: [0, 0.02, 1.05], bevel: 0.05 }).box([0.1, 0.14, 0.05], C.ink, { pos: [0, 0, 1.12], bevel: 0.01 });
    const coin = new MeshBuilder();
    coin.box([0.26, 0.26, 0.08], C.gold, { bevel: 0.05 });
    return { body: body.build(), top: top.build(), coin: coin.build() };
  }, []);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);
  const M = useMemo(() => new THREE.Object3D(), []);
  useFrame((_, dt) => {
    time.current += dt;
    const t = time.current;
    const rise = Math.min(1, t / 0.55);
    const ease = 1 - (1 - rise) ** 3;
    if (root.current) {
      root.current.position.y = chest.y - 1.2 * (1 - ease) + (rise < 1 ? Math.sin(t * 50) * 0.03 : 0);
      root.current.scale.setScalar(1 + Math.sin(rise * Math.PI) * 0.1);
    }
    if (chest.open) openAt.current += dt;
    const o = Math.min(1, openAt.current / 0.35);
    if (lid.current) lid.current.rotation.x = -1.9 * (1 - (1 - o) ** 2);
    if (coins.current) {
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4;
        const k = Math.max(0, openAt.current - 0.12 - i * 0.03);
        const up = k * 5.2 - k * k * 6;
        const s = k > 0 && k < 1.15 ? 1 : 0;
        M.position.set(Math.cos(a) * k * 1.3, 0.9 + up, Math.sin(a) * k * 1.3);
        M.rotation.set(k * 7 + i, k * 9, 0);
        M.scale.setScalar(s);
        M.updateMatrix();
        coins.current.setMatrixAt(i, M.matrix);
      }
      coins.current.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <group ref={root} position={[chest.x, chest.y - 1.2, chest.z]} rotation-y={live.yaw + Math.PI}>
      <mesh geometry={geo.body} material={landMaterial} castShadow />
      <group ref={lid} position={[0, 0.8, -0.5]}>
        <mesh geometry={geo.top} material={landMaterial} castShadow />
      </group>
      <instancedMesh ref={coins} args={[geo.coin, landMaterial, 14]} frustumCulled={false} />
    </group>
  );
}
export function Chest() {
  const chest = useWorld((s) => s.chest);
  return chest && <ChestModel key={`${chest.x},${chest.z}`} chest={chest} />;
}
