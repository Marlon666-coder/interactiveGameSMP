import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { useSettings } from '@/stores/settings';
import { attachCamera } from './input';
import { live, useWorld } from './live';
import { reportFps, useQuality } from './quality';
import { Landmarks } from './scene/Landmarks';
import { Lights } from './scene/Lights';
import { Npcs } from './scene/Npcs';
import { LocalPlayer } from './scene/Player';
import { Props } from './scene/Props';
import { RemotePlayers } from './scene/Remote';
import { Sky } from './scene/Sky';
import { Structures } from './scene/Structures';
import { Terrain } from './scene/Terrain';
import { Chest, GridMarker } from './scene/Treasure';
import { Water } from './scene/Water';

/** Menghitung FPS dan menandai dunia siap setelah beberapa frame pertama tergambar. */
function Meter() {
  const count = useRef({ frames: 0, since: 0, total: 0 });
  useFrame(() => {
    const c = count.current;
    const now = performance.now();
    c.frames++;
    if (++c.total === 3) useWorld.setState({ ready: true });
    if (!c.since) c.since = now;
    // Tab baru aktif lagi: abaikan jeda panjang.
    if (now - c.since > 3000) (c.since = now), (c.frames = 0);
    if (now - c.since >= 1000) {
      const fps = Math.round((c.frames * 1000) / (now - c.since));
      useWorld.setState({ fps });
      if (c.total > 90) reportFps(fps);
      c.since = now;
      c.frames = 0;
    }
  });
  return null;
}
function CameraControls() {
  const el = useThree((s) => s.gl.domElement);
  useEffect(() => {
    el.style.touchAction = 'none';
    return attachCamera(el, () => useSettings.getState());
  }, [el]);
  return null;
}

/** Dunia 3D utama. paused = true menghentikan render saat halaman buku menutupi layar. */
export default function WorldCanvas({ paused, navigate, onLost }: { paused: boolean; navigate: (path: string) => void; onLost(): void }) {
  const q = useQuality();
  // Antialias hanya bisa dipilih saat kanvas dibuat, jadi tidak ikut berubah di tengah permainan.
  const [antialias] = useState(q.antialias);
  useEffect(() => () => useWorld.setState({ ready: false, near: null, npc: null }), []);
  return (
    <Canvas
      flat
      shadows={q.shadows ? 'percentage' : false}
      frameloop={paused ? 'never' : 'always'}
      dpr={[q.dpr[0] * q.scale, q.dpr[1] * q.scale]}
      gl={{ antialias, powerPreference: 'high-performance' }}
      camera={{ fov: 58, near: 0.12, far: 900, position: [0, 4, 14] }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          onLost();
        });
      }}
    >
      <Sky clouds={q.clouds} />
      <Lights focus={live.body} shadows={q.shadows} shadowSize={q.shadowSize} />
      <Terrain />
      <Water />
      <Props detail={q.detail} />
      <Structures />
      <Landmarks />
      <GridMarker />
      <Chest />
      <Npcs />
      <RemotePlayers />
      <LocalPlayer navigate={navigate} />
      <CameraControls />
      <Meter />
    </Canvas>
  );
}
