import { createPortal, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { sfx } from '@/audio/engine';
import { useOnline } from '@/multiplayer/store';
import { worldRoom } from '@/multiplayer/worldRoom';
import { useSession } from '@/stores/session';
import { useSettings } from '@/stores/settings';
import { interact, nearest } from '../interact';
import { input } from '../input';
import { live, useWorld } from '../live';
import { inWater, RUN_SPEED, WALK_SPEED } from '../physics';
import { worldData } from '../world';
import { Tile, tileAt, toCoord } from '../world/terrain';
import { Tag } from './Labels';
import { useRig } from './useRig';

const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const angleDelta = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** Karakter pemain: gerak, tabrakan, kamera orang ketiga, dan deteksi objek di sekitar. */
export function LocalPlayer({ navigate }: { navigate: (path: string) => void }) {
  const avatar = useSession((s) => s.player!.avatar);
  const rig = useRig(avatar);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const bubble = useOnline((s) => (s.self ? s.bubbles[s.self] : undefined));
  const state = useRef({
    started: false, air: 0, step: 0, tick: 0, safeAt: 0, safe: [] as { x: number; y: number; z: number }[], camDist: input.distance, focus: new THREE.Vector3(), portalLock: '', drowned: 0,
  }).current;
  const [anchor] = useState(() => new THREE.Group());
  useEffect(() => {
    rig.root.add(anchor);
    return () => void anchor.removeFromParent();
  }, [rig, anchor]);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    const now = performance.now();
    const b = live.body;
    const world = worldData().collision;

    if (live.teleport) {
      const t = live.teleport;
      live.teleport = null;
      Object.assign(b, { x: t.x, y: world.floorAt(t.x, t.z, t.y + 1.2), z: t.z, vx: 0, vy: 0, vz: 0, grounded: true });
      live.yaw = t.yaw;
      state.started = false;
      state.safe = [];
    }

    /* Gerak */
    const free = input.enabled && now > live.frozenUntil;
    let mx = free ? input.move.x + input.touch.x : 0;
    let my = free ? input.move.y + input.touch.y : 0;
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    const settings = useSettings.getState();
    const running = input.run !== settings.autoRun || (input.touch.active && len > 0.9);
    const max = running ? RUN_SPEED : WALK_SPEED;
    const sin = Math.sin(input.yaw);
    const cos = Math.cos(input.yaw);
    const grip = b.grounded ? 11 : 4;
    b.vx = damp(b.vx, (cos * mx - sin * my) * max, grip, dt);
    b.vz = damp(b.vz, (-sin * mx - cos * my) * max, grip, dt);
    state.air = b.grounded ? 0 : state.air + dt;
    if (free && input.jump && state.air < 0.1 && b.vy <= 0.01) {
      world.jump(b);
      state.air = 1;
      sfx('lompat');
    }
    const [px, pz] = [b.x, b.z];
    const landed = world.move(b, dt);
    if (landed > 7) sfx('mendarat', Math.min(1, landed / 16));
    // Kecepatan sebenarnya setelah tabrakan, supaya kaki tidak melangkah saat tertahan dinding.
    const speed = dt > 0 ? Math.hypot(b.x - px, b.z - pz) / dt : 0;
    live.speed = damp(live.speed, speed, 16, dt);
    if (Math.hypot(b.vx, b.vz) > 0.5 && len > 0.05) live.yaw += angleDelta(live.yaw, Math.atan2(b.vx, b.vz)) * (1 - Math.exp(-13 * dt));
    if (b.grounded && live.speed > 1) {
      state.step += live.speed * dt;
      if (state.step > (running ? 3 : 2.1)) {
        state.step = 0;
        sfx('langkah');
      }
    }

    /* Tercebur: kembali ke daratan terakhir */
    if (b.grounded && now - state.safeAt > 350 && tileAt(b.x, b.z) !== Tile.Water) {
      state.safeAt = now;
      state.safe.push({ x: b.x, y: b.y, z: b.z });
      if (state.safe.length > 5) state.safe.shift();
    }
    if (!state.drowned && inWater(b.y)) {
      state.drowned = now + 650;
      live.frozenUntil = now + 900;
      sfx('cebur');
      useWorld.setState({ splash: true });
    }
    if (state.drowned) {
      b.vy = Math.max(b.vy, -2);
      if (now > state.drowned) {
        const s = state.safe[0] ?? { x: 0, y: 0, z: 4.6 };
        Object.assign(b, s, { vx: 0, vy: 0, vz: 0, grounded: true });
        state.drowned = 0;
        state.started = false;
        useWorld.setState({ splash: false });
      }
    }

    /* Avatar */
    if (live.emote) {
      rig.play(live.emote);
      live.emote = null;
    }
    rig.root.position.set(b.x, b.y, b.z);
    rig.root.rotation.y = live.yaw;
    rig.update(dt, { speed: live.speed, grounded: b.grounded || state.air < 0.08, vy: b.vy }, { position: rig.root.position, yaw: live.yaw });

    /* Kamera */
    const eye = rig.height * 0.86;
    if (!state.started) {
      state.started = true;
      state.focus.set(b.x, b.y + eye, b.z);
      state.camDist = input.distance;
    }
    state.focus.x = b.x;
    state.focus.z = b.z;
    state.focus.y = damp(state.focus.y, b.y + eye, 14, dt);
    const cp = Math.cos(input.pitch);
    const dir = { x: sin * cp, y: Math.sin(input.pitch), z: cos * cp };
    const room = world.castRay(state.focus.x, state.focus.y, state.focus.z, dir.x, dir.y, dir.z, input.distance + 0.4) - 0.4;
    state.camDist = room < state.camDist ? Math.max(0.4, room) : damp(state.camDist, Math.min(input.distance, room), 5, dt);
    camera.position.set(state.focus.x + dir.x * state.camDist, state.focus.y + dir.y * state.camDist, state.focus.z + dir.z * state.camDist);
    camera.lookAt(state.focus.x, state.focus.y + 0.12, state.focus.z);
    rig.root.visible = state.camDist > 1.15;
    const fov = 58 + (settings.reduceMotion ? 0 : Math.max(0, live.speed - WALK_SPEED) * 1.1);
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov = damp(camera.fov, fov, 5, dt);
      camera.updateProjectionMatrix();
    }

    worldRoom.tick(now);

    /* Info untuk HUD, 10 kali per detik */
    if (now - state.tick < 100) return;
    state.tick = now;
    const c = toCoord(b.x, b.z);
    const store = useWorld.getState();
    if (c.x !== store.coord.x || c.y !== store.coord.y) useWorld.setState({ coord: c });
    const near = nearest(b.x, b.y, b.z);
    if (near !== store.near) useWorld.setState({ near });
    if (!near?.portal) state.portalLock = '';
    else if (free && state.portalLock !== near.id && Math.hypot(near.at.x - b.x, near.at.z - b.z) < 1.15) {
      state.portalLock = near.id;
      interact(near, navigate);
    }
  });

  return createPortal(bubble ? <Tag key={bubble.id} title={bubble.text} tone="bubble" y={rig.height + 0.55} /> : null, anchor);
}
