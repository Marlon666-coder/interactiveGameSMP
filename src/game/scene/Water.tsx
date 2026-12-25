import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { CELL, HALF, SIZE, terrain, Tile, WATER_LEVEL } from '../world/terrain';

/** Jarak tiap petak laut ke daratan terdekat, disimpan sebagai tekstur untuk buih dan warna dangkal. */
function shoreTexture() {
  const pad = 16;
  const n = SIZE + pad * 2;
  const { tiles } = terrain();
  const dist = new Float32Array(n * n).fill(99);
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) if (tiles[z * SIZE + x] !== Tile.Water) dist[(z + pad) * n + x + pad] = 0;
  // Transformasi jarak dua arah.
  const relax = (i: number, j: number, w: number) => {
    if (dist[j]! + w < dist[i]!) dist[i] = dist[j]! + w;
  };
  for (let z = 1; z < n - 1; z++) for (let x = 1; x < n - 1; x++) {
    const i = z * n + x;
    relax(i, i - 1, 1), relax(i, i - n, 1), relax(i, i - n - 1, 1.41), relax(i, i - n + 1, 1.41);
  }
  for (let z = n - 2; z > 0; z--) for (let x = n - 2; x > 0; x--) {
    const i = z * n + x;
    relax(i, i + 1, 1), relax(i, i + n, 1), relax(i, i + n + 1, 1.41), relax(i, i + n - 1, 1.41);
  }
  const data = new Uint8Array(n * n);
  for (let i = 0; i < data.length; i++) data[i] = Math.min(255, (dist[i]! / 12) * 255);
  const tex = new THREE.DataTexture(data, n, n, THREE.RedFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return { tex, span: n * CELL, offset: HALF * CELL + pad * CELL };
}

const vertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const fragment = /* glsl */ `
  uniform float uTime;
  uniform sampler2D uShore;
  uniform float uSpan;
  uniform float uOffset;
  uniform vec3 uFog;
  uniform float uNear;
  uniform float uFar;
  varying vec3 vWorld;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec2 p = vWorld.xz;
    vec2 uv = (p + uOffset) / uSpan;
    float d = 1.0;
    if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) d = texture2D(uShore, uv).r;
    float wob = noise(p * 0.22 + uTime * 0.25) * 0.05;
    vec3 shallow = vec3(0.50, 0.87, 0.90);
    vec3 mid = vec3(0.22, 0.70, 0.90);
    vec3 deep = vec3(0.10, 0.50, 0.80);
    float k = clamp(d + wob - 0.02, 0.0, 1.0);
    vec3 col = mix(shallow, mid, smoothstep(0.02, 0.28, k));
    col = mix(col, deep, smoothstep(0.25, 0.95, k));
    // Buih yang bergerak ke pantai.
    float band = sin((d * 60.0) - uTime * 1.5 + noise(p * 0.5) * 2.6);
    float foam = smoothstep(0.72, 0.95, band) * (1.0 - smoothstep(0.05, 0.24, d));
    foam = max(foam, 1.0 - smoothstep(0.022, 0.05, d + wob * 0.4));
    // Kilau kotak-kotak kecil mengikuti gaya blocky.
    vec2 cell = floor(p * 1.1 + vec2(uTime * 0.22, uTime * 0.12));
    float spark = step(0.982, hash(cell)) * step(0.45, noise(p * 0.12 + uTime * 0.18)) * smoothstep(0.1, 0.3, d);
    col = mix(col, vec3(1.0), clamp(foam * 0.82 + spark * 0.34, 0.0, 1.0));
    float dist = distance(cameraPosition, vWorld);
    col = mix(col, uFog, smoothstep(uNear, uFar, dist));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;

export const FOG = { color: '#CDEBFF', near: 90, far: 330 };

export function Water() {
  const { material, tex } = useMemo(() => {
    const shore = shoreTexture();
    const material = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        uTime: { value: 0 },
        uShore: { value: shore.tex },
        uSpan: { value: shore.span },
        uOffset: { value: shore.offset },
        uFog: { value: new THREE.Color(FOG.color) },
        uNear: { value: FOG.near },
        uFar: { value: FOG.far },
      },
    });
    return { material, tex: shore.tex };
  }, []);
  useEffect(() => () => {
    material.dispose();
    tex.dispose();
  }, [material, tex]);
  useFrame((_, dt) => {
    material.uniforms.uTime!.value += dt;
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={WATER_LEVEL} material={material}>
      <planeGeometry args={[900, 900]} />
    </mesh>
  );
}
