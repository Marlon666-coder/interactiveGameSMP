import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { MeshBuilder } from '../mesh/MeshBuilder';
import { mark } from '../world';
import { C } from '../world/structures';
import { landMaterial } from './Terrain';

const portalFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
  void main() {
    // Pusaran kotak-kotak: identitas portal MATHVERSE.
    vec2 p = vUv - 0.5;
    p.x *= 0.85;
    float r = length(p);
    float a = atan(p.y, p.x) + uTime * 0.5 + r * 5.0;
    vec2 polar = vec2(a / 6.2832 * 12.0, 1.0 / (r + 0.12) - uTime * 0.9);
    vec2 cell = floor(polar * vec2(1.0, 1.2));
    float k = hash(cell);
    float pulse = 0.5 + 0.5 * sin(uTime * 2.0 + k * 6.28);
    vec3 col = mix(uColor * 0.55, uColor * 1.15, k * 0.6 + pulse * 0.25);
    col = mix(col, vec3(1.0), smoothstep(0.32, 0.0, r) * 0.75 + step(0.94, k) * 0.45);
    float edge = smoothstep(0.5, 0.44, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)));
    gl_FragColor = vec4(col, 0.93 * edge + 0.05);
    #include <colorspace_fragment>
  }`;

function Portal({ name, color, w = 2.9, h = 3.3 }: { name: string; color: string; w?: number; h?: number }) {
  const m = mark(`portal:${name}`);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: { uTime: { value: Number(name) || 0 }, uColor: { value: new THREE.Color(color) } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: portalFragment,
      }),
    [color, name],
  );
  useEffect(() => () => material.dispose(), [material]);
  useFrame((_, dt) => {
    material.uniforms.uTime!.value += dt;
  });
  return (
    <mesh position={[m.x, m.y + h / 2, m.z]} rotation-y={m.yaw} material={material}>
      <planeGeometry args={[w, h]} />
    </mesh>
  );
}

/** Kubus operasi raksasa yang melayang di atas titik asal: lambang MATHVERSE. */
function OriginCube() {
  const ref = useRef<THREE.Group>(null);
  const m = mark('kubus');
  const [lit, glow] = useMemo(() => {
    const b = new MeshBuilder();
    const g = new MeshBuilder();
    b.box([2.6, 2.6, 2.6], C.blue, { bevel: 0.34 });
    b.box([1.9, 0.12, 1.9], C.gold, { pos: [0, 1.29, 0], bevel: 0.05 }).box([1.9, 0.12, 1.9], C.gold, { pos: [0, -1.29, 0], bevel: 0.05 });
    const sym = (kind: number, rot: readonly [number, number, number], pos: readonly [number, number, number], col: string) =>
      b.within({ pos, rot }, () => {
        if (kind === 0) b.box([1.3, 0.34, 0.16], col, { bevel: 0.05 }).box([0.34, 1.3, 0.16], col, { bevel: 0.05 });
        if (kind === 1) b.box([1.5, 0.34, 0.16], col, { rot: [0, 0, 0.785], bevel: 0.05 }).box([1.5, 0.34, 0.16], col, { rot: [0, 0, -0.785], bevel: 0.05 });
        if (kind === 2) b.box([1.3, 0.34, 0.16], col, { bevel: 0.05 });
        if (kind === 3) b.box([1.3, 0.28, 0.16], col, { bevel: 0.05 }).box([0.36, 0.36, 0.16], col, { pos: [0, 0.55, 0], bevel: 0.05 }).box([0.36, 0.36, 0.16], col, { pos: [0, -0.55, 0], bevel: 0.05 });
      });
    [0, 1, 2, 3].forEach((i) => sym(i, [0, (i * Math.PI) / 2, 0], [Math.sin((i * Math.PI) / 2) * 1.32, 0, Math.cos((i * Math.PI) / 2) * 1.32], C.white));
    g.torus(2.7, 0.06, C.gold, { rot: [Math.PI / 2, 0, 0], seg: 56 });
    for (let i = 0; i < 4; i++) g.box([0.26, 0.26, 0.26], [C.coral, C.green, C.sky, C.purple][i]!, { pos: [Math.cos((i * Math.PI) / 2) * 2.7, 0, Math.sin((i * Math.PI) / 2) * 2.7], rot: [0.6, 0, 0.78], bevel: 0.05 });
    return [b.build(), g.build()];
  }, []);
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (ref.current) {
      ref.current.rotation.y = t * 0.45;
      ref.current.position.y = m.y + Math.sin(t * 0.9) * 0.28;
    }
    if (ring.current) ring.current.rotation.set(0.35 + Math.sin(t * 0.5) * 0.12, -t * 0.7, 0);
  });
  return (
    <group ref={ref} position={[m.x, m.y, m.z]}>
      <mesh geometry={lit} material={landMaterial} castShadow />
      <mesh ref={ring} geometry={glow}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Lampu mercusuar yang menyapu. */
function LighthouseBeam() {
  const m = mark('mercusuar');
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.elapsedTime * 0.5;
  });
  return (
    <group ref={ref} position={[m.x, m.y, m.z]}>
      {[0, Math.PI].map((a) => (
        <mesh key={a} rotation={[0, a, Math.PI / 2]} position={[Math.cos(a) * 9, 0, -Math.sin(a) * 9]}>
          <coneGeometry args={[2.4, 17, 14, 1, true]} />
          <meshBasicMaterial color="#FFF4C4" transparent opacity={0.17} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Kubus skor yang berputar di tengah arena. */
function ArenaCube() {
  const m = mark('papan-skor');
  const ref = useRef<THREE.Group>(null);
  const [lit, glow] = useMemo(() => {
    const b = new MeshBuilder();
    const g = new MeshBuilder();
    b.box([3, 2.1, 3], C.ink, { bevel: 0.16 }).box([3.3, 0.24, 3.3], C.gold, { pos: [0, 1.1, 0], bevel: 0.08 }).box([3.3, 0.24, 3.3], C.gold, { pos: [0, -1.1, 0], bevel: 0.08 });
    for (let i = 0; i < 4; i++) g.within({ rot: [0, (i * Math.PI) / 2, 0] }, () => {
      // "VS" dari balok.
      const z = 1.53;
      g.box([0.16, 0.95, 0.04], C.coral, { pos: [-0.72, 0, z], rot: [0, 0, 0.36], bevel: 0 }).box([0.16, 0.95, 0.04], C.coral, { pos: [-0.4, 0, z], rot: [0, 0, -0.36], bevel: 0 });
      for (const [x, y, w, h] of [[0.52, 0.4, 0.66, 0.15], [0.52, 0, 0.66, 0.15], [0.52, -0.4, 0.66, 0.15], [0.26, 0.2, 0.15, 0.5], [0.78, -0.2, 0.15, 0.5]] as const) g.box([w, h, 0.04], C.teal, { pos: [x, y, z], bevel: 0 });
    });
    return [b.build(), g.build()];
  }, []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = clock.elapsedTime * 0.35;
    ref.current.position.y = m.y + Math.sin(clock.elapsedTime * 1.1) * 0.16;
  });
  return (
    <group ref={ref} position={[m.x, m.y, m.z]}>
      <mesh geometry={lit} material={landMaterial} castShadow />
      <mesh geometry={glow}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
    </group>
  );
}

export function Landmarks() {
  return (
    <>
      <OriginCube />
      <ArenaCube />
      <LighthouseBeam />
      <Portal name="7" color="#37C680" />
      <Portal name="8" color="#43BAF0" />
      <Portal name="9" color="#9B78F8" />
    </>
  );
}
