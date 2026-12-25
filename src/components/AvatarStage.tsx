import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Emote } from '@/avatar/AvatarRig';
import type { AvatarConfig, Slot } from '@/avatar/types';
import { MeshBuilder } from '@/game/mesh/MeshBuilder';
import { hasWebGL } from '@/game/quality';
import { landMaterial } from '@/game/scene/Terrain';
import { useRig } from '@/game/scene/useRig';
import { AvatarImage } from './AvatarImage';

export type StageMotion = 'idle' | 'run' | Emote;
interface Props {
  avatar: AvatarConfig;
  /** Bagian yang sedang diedit; kamera mendekat ke sana. */
  focus?: Slot | null;
  motion?: StageMotion;
  className?: string;
  spin?: boolean;
}

function Pedestal() {
  const [lit, glow] = useMemo(() => {
    const b = new MeshBuilder();
    const g = new MeshBuilder();
    b.cylinder(1.5, 1.62, 0.22, '#365CE8', { pos: [0, -0.13, 0], seg: 40 }).cylinder(1.38, 1.38, 0.04, '#F8FBFF', { pos: [0, -0.02, 0], seg: 40 });
    // Garis bidang koordinat di permukaan panggung.
    for (let i = -4; i <= 4; i++) {
      const len = Math.sqrt(1.36 * 1.36 - (i * 0.32) ** 2) * 2;
      const c = i ? '#D3E0F6' : '#FA6478';
      b.box([len, 0.004, i ? 0.012 : 0.026], c, { pos: [0, 0.002 + (i ? 0 : 0.002), i * 0.32], bevel: 0 }).box([i ? 0.012 : 0.026, 0.004, len], i ? '#D3E0F6' : '#37C680', { pos: [i * 0.32, 0.0025 + (i ? 0 : 0.002), 0], bevel: 0 });
    }
    g.torus(1.56, 0.03, '#FFC524', { pos: [0, -0.03, 0], rot: [Math.PI / 2, 0, 0], seg: 64 });
    return [b.build(), g.build()];
  }, []);
  useEffect(() => () => {
    lit.dispose();
    glow.dispose();
  }, [lit, glow]);
  return (
    <>
      <mesh geometry={lit} material={landMaterial} receiveShadow />
      <mesh geometry={glow}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
    </>
  );
}

const ZOOM: Partial<Record<Slot, [y: number, half: number]>> = {
  hair: [1.62, 0.8], eyes: [1.62, 0.6], mouth: [1.58, 0.6], glasses: [1.62, 0.66], hat: [1.75, 0.95], head: [1.72, 0.9], top: [1.0, 0.92], bottom: [0.62, 0.86], shoes: [0.4, 0.7],
};

function Subject({ avatar, focus, motion = 'idle', spin = true }: Props) {
  const rig = useRig(avatar);
  const { camera, gl } = useThree();
  const view = useRef({ yaw: 0.45, pitch: 0.12, y: 1.02, half: 1.42, zoom: 1, held: false, idle: 0, lastX: 0, lastY: 0 }).current;
  const drift = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    rig.play(motion === 'idle' || motion === 'run' ? null : motion);
  }, [rig, motion]);
  useEffect(() => {
    // Sayap dan ransel dilihat dari belakang.
    if (focus === 'back') view.yaw = Math.PI + 0.55;
    else if (focus && focus !== 'trail') view.yaw = 0.4;
    view.idle = 0;
  }, [focus, view]);

  useEffect(() => {
    const el = gl.domElement;
    el.style.touchAction = 'pan-y';
    const down = (e: PointerEvent) => {
      view.held = true;
      view.lastX = e.clientX;
      view.lastY = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!view.held) return;
      view.yaw -= (e.clientX - view.lastX) * 0.011;
      if (e.pointerType === 'mouse') view.pitch = Math.max(-0.15, Math.min(0.8, view.pitch + (e.clientY - view.lastY) * 0.006));
      view.lastX = e.clientX;
      view.lastY = e.clientY;
      view.idle = 0;
    };
    const up = () => void (view.held = false);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      view.zoom = Math.max(0.55, Math.min(1.4, view.zoom * (1 + Math.sign(e.deltaY) * 0.08)));
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
    };
  }, [gl, view]);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    const speed = motion === 'run' || focus === 'trail' ? 6 : 0;
    if (motion !== 'idle' && motion !== 'run' && !rig.currentEmote) rig.play(motion);
    drift.set(0, 0, -speed);
    rig.update(dt, { speed, grounded: true, vy: 0 }, { position: rig.root.position, yaw: 0, drift });
    view.idle += dt;
    if (spin && !view.held && view.idle > 3.5) view.yaw += dt * 0.35;
    const [y, half] = (focus && ZOOM[focus]) || [1.06, 1.45];
    const k = 1 - Math.exp(-6 * dt);
    view.y += (y - view.y) * k;
    view.half += (half - view.half) * k;
    const cam = camera as THREE.PerspectiveCamera;
    // Kanvas sempit: mundur supaya lebar avatar tetap muat.
    const d = ((view.half * view.zoom) / Math.tan((cam.fov * Math.PI) / 360)) * Math.max(1, 0.82 / cam.aspect);
    cam.position.set(Math.sin(view.yaw) * Math.cos(view.pitch) * d, view.y + Math.sin(view.pitch) * d, Math.cos(view.yaw) * Math.cos(view.pitch) * d);
    cam.lookAt(0, view.y, 0);
  });
  return null;
}

/** Panggung pratinjau avatar 3D yang bisa diputar. */
export default function AvatarStage(props: Props) {
  if (!hasWebGL()) {
    return (
      <div className={props.className}>
        <AvatarImage avatar={props.avatar} view="full" size={360} className="mx-auto h-full max-h-80" alt="Pratinjau avatar" />
      </div>
    );
  }
  return (
    <div className={props.className} role="img" aria-label="Pratinjau avatar 3D. Seret untuk memutar.">
      <Canvas flat shadows="percentage" dpr={[1, 2]} camera={{ fov: 28, near: 0.1, far: 60, position: [0, 1.4, 6] }} gl={{ alpha: true, antialias: true }}>
        <hemisphereLight args={['#ffffff', '#b9c7e6', 1.9]} />
        <directionalLight position={[3, 6, 5]} color="#FFF4DD" intensity={2.3} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-2} shadow-camera-right={2} shadow-camera-top={3} shadow-camera-bottom={-1} shadow-bias={-0.0008} shadow-normalBias={0.03} shadow-intensity={0.45} />
        <directionalLight position={[-3, 4, -5]} color="#D5E6FF" intensity={1.1} />
        <Pedestal />
        <Subject {...props} />
      </Canvas>
    </div>
  );
}
