import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createRng } from '@/systems/rng';
import { MeshBuilder } from '../mesh/MeshBuilder';
import { FOG } from './Water';

const skyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: { uHorizon: { value: new THREE.Color(FOG.color) } },
  vertexShader: /* glsl */ `
    varying vec3 vDir;
    void main() {
      vDir = position;
      vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
      gl_Position = p.xyww;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uHorizon;
    varying vec3 vDir;
    void main() {
      vec3 d = normalize(vDir);
      float h = max(d.y, 0.0);
      vec3 top = vec3(0.17, 0.51, 0.93);
      vec3 mid = vec3(0.42, 0.76, 0.99);
      vec3 col = mix(uHorizon, mid, smoothstep(0.0, 0.26, h));
      col = mix(col, top, smoothstep(0.2, 0.85, h));
      float sun = max(dot(d, normalize(vec3(0.55, 0.62, 0.45))), 0.0);
      col += vec3(1.0, 0.92, 0.7) * (smoothstep(0.9965, 0.9985, sun) * 0.9 + pow(sun, 90.0) * 0.32);
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
});

function cloudGeometry(seed: number) {
  const rng = createRng(seed);
  const b = new MeshBuilder();
  const n = 5 + Math.floor(rng.next() * 3);
  for (let i = 0; i < n; i++) {
    const w = 5 + rng.next() * 7;
    b.box([w, 2 + rng.next() * 2.4, 4 + rng.next() * 4], '#FFFFFF', { pos: [(i - n / 2) * 4 + rng.next() * 2, rng.next() * 2, (rng.next() - 0.5) * 5], bevel: 0.8, shade: 0.16 });
  }
  return b.build();
}

export function Sky({ clouds = 16 }: { clouds?: number }) {
  const group = useRef<THREE.Group>(null);
  const shapes = useMemo(() => [1, 2, 3].map((s) => cloudGeometry(s * 91)), []);
  const material = useMemo(() => new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#C9DDF5', emissiveIntensity: 0.42 }), []);
  const spots = useMemo(() => {
    const rng = createRng(5);
    return Array.from({ length: clouds }, (_, i) => {
      const a = (i / clouds) * Math.PI * 2 + rng.next() * 0.3;
      const r = 90 + rng.next() * 110;
      return { x: Math.cos(a) * r, y: 40 + rng.next() * 26, z: Math.sin(a) * r, s: 0.9 + rng.next() * 1.1, k: i % 3, turn: rng.next() * 3 };
    });
  }, [clouds]);
  useEffect(() => () => {
    shapes.forEach((g) => g.dispose());
    material.dispose();
  }, [shapes, material]);
  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.0035;
  });
  return (
    <>
      <mesh material={skyMaterial} frustumCulled={false} renderOrder={-10}>
        <sphereGeometry args={[1, 24, 16]} />
      </mesh>
      <group ref={group}>
        {spots.map((c, i) => (
          <mesh key={i} geometry={shapes[c.k]} material={material} position={[c.x, c.y, c.z]} scale={c.s} rotation-y={c.turn} />
        ))}
      </group>
    </>
  );
}
