import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { DEFAULT_AVATAR, equip } from '@/avatar/defaults';
import { worldData } from '@/game/world';
import { PLACES, toWorld } from '@/game/world/terrain';
import { landMaterial } from '@/game/scene/Terrain';
import { FONT_TITLE, useFontsReady } from '@/game/scene/Structures';
import { useRig } from '@/game/scene/useRig';

export interface Point {
  x: number;
  y: number;
}
const LIMIT = { x: 4, y: 3 };
const HERO = equip(equip(equip(DEFAULT_AVATAR, 'hoodie-santai'), 'ransel-sekolah'), 'headphone');
const inside = (p: Point) => Math.abs(p.x) <= LIMIT.x && Math.abs(p.y) <= LIMIT.y;

/** Lantai kertas kotak-kotak yang menyatu dengan latar halaman di tepinya. */
function Paper({ onPick, onHover }: { onPick(p: Point): void; onHover(p: Point | null): void }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        uniforms: { uFade: { value: new THREE.Vector2(-1, 1) } },
        vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: /* glsl */ `
          uniform vec2 uFade;
          varying vec2 vP;
          float line(float v, float w) { float d = abs(fract(v - 0.5) - 0.5); float a = fwidth(v); return 1.0 - smoothstep(w, w + a * 1.4, d); }
          void main() {
            vec3 paper = vec3(0.9725, 0.9843, 1.0);
            vec3 grid = vec3(0.70, 0.80, 0.95);
            float g = max(line(vP.x, 0.012), line(vP.y, 0.012));
            vec3 col = mix(paper, grid, g);
            float ax = 1.0 - smoothstep(0.045, 0.045 + fwidth(vP.y) * 1.4, abs(vP.y));
            float ay = 1.0 - smoothstep(0.045, 0.045 + fwidth(vP.x) * 1.4, abs(vP.x));
            col = mix(col, vec3(0.98, 0.39, 0.47), ax * step(abs(vP.x), 4.75));
            col = mix(col, vec3(0.11, 0.69, 0.41), ay * step(abs(vP.y), 3.75));
            float r = length(vP / vec2(1.45, 1.0));
            // Di layar lebar, sisi kiri memudar supaya judul tetap mudah dibaca.
            float left = smoothstep(uFade.x, uFade.x + 0.16, gl_FragCoord.x / uFade.y);
            gl_FragColor = vec4(col, (1.0 - smoothstep(4.6, 8.2, r)) * left);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  const { size, gl } = useThree();
  useEffect(() => {
    material.uniforms.uFade!.value.set(size.width > 900 ? 0.3 : -1, size.width * gl.getPixelRatio());
  }, [material, size, gl]);
  useEffect(() => () => material.dispose(), [material]);
  const at = (e: ThreeEvent<PointerEvent | MouseEvent>): Point => ({ x: Math.round(e.point.x) || 0, y: Math.round(-e.point.z) || 0 });
  return (
    <>
      <mesh
        rotation-x={-Math.PI / 2}
        material={material}
        onClick={(e) => {
          const p = at(e);
          if (e.delta < 8 && inside(p)) onPick(p);
        }}
        onPointerMove={(e) => {
          const p = at(e);
          onHover(inside(p) ? p : null);
        }}
        onPointerOut={() => onHover(null)}
      >
        <planeGeometry args={[34, 24]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.004} receiveShadow>
        <planeGeometry args={[34, 24]} />
        <shadowMaterial opacity={0.2} color="#13215C" />
      </mesh>
    </>
  );
}

/** Angka di sepanjang sumbu, digambar ke satu tekstur. */
function AxisNumbers() {
  const ready = useFontsReady();
  const group = useMemo(() => {
    if (!ready) return null;
    const g = new THREE.Group();
    const make = (text: string, color: string, x: number, z: number) => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 96;
      const k = c.getContext('2d')!;
      k.font = `700 58px ${FONT_TITLE}`;
      k.textAlign = 'center';
      k.textBaseline = 'middle';
      k.fillStyle = color;
      k.fillText(text, 64, 50);
      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.012, z);
      g.add(m);
    };
    for (let i = -LIMIT.x; i <= LIMIT.x; i++) if (i) make(`${i < 0 ? '−' : ''}${Math.abs(i)}`, '#D23A55', i, 0.36);
    for (let i = -LIMIT.y; i <= LIMIT.y; i++) if (i) make(`${i < 0 ? '−' : ''}${Math.abs(i)}`, '#0F8650', 0.38, -i);
    make('X', '#D23A55', LIMIT.x + 0.95, 0.02);
    make('Y', '#0F8650', 0.02, -LIMIT.y - 0.95);
    return g;
  }, [ready]);
  useEffect(() => () => group?.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    (o.material as THREE.MeshBasicMaterial).map?.dispose();
    (o.material as THREE.Material).dispose();
  }), [group]);
  return group && <primitive object={group} />;
}

/** Bangunan asli dari pulau, diperkecil seperti buku pop-up di atas kertas. */
function Miniatures() {
  const minis = useMemo(() => {
    const { chunks } = worldData().structures;
    return ([['academy', 0, -5.1, 0.098, 0], ['shop', 3.6, -4.7, 0.1, -0.35], ['arena', -3.3, -5.6, 0.066, 0.3], ['mercusuar', 4.95, -1.9, 0.12, 0]] as const).map(([name, x, z, s, yaw]) => {
      const c = chunks.get(name)!;
      const o = toWorld(PLACES[name === 'mercusuar' ? 'lighthouse' : name].x, PLACES[name === 'mercusuar' ? 'lighthouse' : name].y);
      const base = name === 'shop' ? Math.PI / 2 : name === 'arena' ? -Math.PI / 2 : 0;
      return { name, x, z, s, yaw: yaw + base, o, lit: c.lit.empty ? null : c.lit.build(), glow: c.glow.empty ? null : c.glow.build() };
    });
  }, []);
  useEffect(() => () => minis.forEach((m) => {
    m.lit?.dispose();
    m.glow?.dispose();
  }), [minis]);
  return minis.map((m) => (
    <group key={m.name} position={[m.x, 0, m.z]} rotation-y={m.yaw} scale={m.s}>
      <group position={[-m.o.x, 0, -m.o.z]}>
        {m.lit && <mesh geometry={m.lit} material={landMaterial} castShadow />}
        {m.glow && (
          <mesh geometry={m.glow}>
            <meshBasicMaterial vertexColors toneMapped={false} />
          </mesh>
        )}
      </group>
    </group>
  ));
}

function Cursor({ point, tone }: { point: Point | null; tone: string }) {
  if (!point) return null;
  return (
    <group position={[point.x, 0.02, -point.y]}>
      <mesh rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.2, 0.27, 4, 1, Math.PI / 4]} />
        <meshBasicMaterial color={tone} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Walker({ goal, cheer, onArrive }: { goal: Point; cheer: number; onArrive(p: Point): void }) {
  const rig = useRig(HERO);
  const at = useRef({ x: 0, z: 0, yaw: 0.5, speed: 0, there: true }).current;
  const { pointer } = useThree();
  useEffect(() => {
    rig.root.scale.setScalar(0.82);
  }, [rig]);
  useEffect(() => {
    at.there = Math.hypot(goal.x - at.x, -goal.y - at.z) < 0.01;
  }, [goal, at]);
  useEffect(() => {
    if (cheer) rig.play('sorak');
  }, [cheer, rig]);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    const dx = goal.x - at.x;
    const dz = -goal.y - at.z;
    const d = Math.hypot(dx, dz);
    const max = 3.4;
    at.speed += ((d > 0.03 ? max : 0) - at.speed) * (1 - Math.exp(-12 * dt));
    let want = 0.42 + pointer.x * 0.5;
    if (d > 0.03) {
      const step = Math.min(d, at.speed * dt);
      at.x += (dx / d) * step;
      at.z += (dz / d) * step;
      want = Math.atan2(dx, dz);
    } else if (!at.there) {
      at.there = true;
      onArrive(goal);
    }
    at.yaw += Math.atan2(Math.sin(want - at.yaw), Math.cos(want - at.yaw)) * (1 - Math.exp(-9 * dt));
    rig.root.position.set(at.x, 0, at.z);
    rig.root.rotation.y = at.yaw;
    rig.update(dt, { speed: at.speed * 1.5, grounded: true, vy: 0 }, { position: rig.root.position, yaw: at.yaw });
  });
  return null;
}

/** Kamera menaruh titik asal di sisi kanan pada layar lebar, supaya judul tidak tertutup. */
function Framing() {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const wide = size.width > 900;
    const far = wide ? 14.2 : Math.max(12.5, 15 / Math.min(1.25, size.width / size.height));
    cam.position.set(0, far * 0.6, far * 0.86);
    cam.lookAt(0, wide ? 0.4 : 0, wide ? -0.6 : -0.3);
    if (wide) cam.setViewOffset(size.width, size.height, -size.width * 0.175, -size.height * 0.05, size.width, size.height);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

export default function HeroScene({ onReach, cheer, active }: { onReach(p: Point): void; cheer: number; active: boolean }) {
  const [goal, setGoal] = useState<Point>({ x: 0, y: 0 });
  const [hover, setHover] = useState<Point | null>(null);
  return (
    <Canvas flat shadows="percentage" dpr={[1, 1.75]} frameloop={active ? 'always' : 'never'} camera={{ fov: 32, near: 0.5, far: 80 }} gl={{ alpha: true, antialias: true }} style={{ touchAction: 'pan-y', cursor: hover ? 'pointer' : undefined }}>
      <Framing />
      <hemisphereLight args={['#ffffff', '#C5D2EE', 1.9]} />
      <directionalLight position={[5, 9, 5]} color="#FFF2D8" intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-11} shadow-camera-right={11} shadow-camera-top={9} shadow-camera-bottom={-8} shadow-bias={-0.0006} shadow-normalBias={0.03} />
      <Paper onPick={setGoal} onHover={setHover} />
      <AxisNumbers />
      <Miniatures />
      <Cursor point={hover} tone="#365CE8" />
      <Cursor point={goal} tone="#F0A800" />
      <Walker goal={goal} cheer={cheer} onArrive={onReach} />
    </Canvas>
  );
}
