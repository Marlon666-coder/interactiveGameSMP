/** Menampilkan dunia dari satu sudut kamera untuk pemeriksaan visual. ?cam=x,y,z&look=x,y,z */
import '@fontsource-variable/unbounded';
import '@fontsource-variable/lexend';
import { Canvas, useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Landmarks } from '../../src/game/scene/Landmarks';
import { Lights } from '../../src/game/scene/Lights';
import { Props } from '../../src/game/scene/Props';
import { Sky } from '../../src/game/scene/Sky';
import { Structures, useFontsReady } from '../../src/game/scene/Structures';
import { Terrain } from '../../src/game/scene/Terrain';
import { Water } from '../../src/game/scene/Water';

const q = new URLSearchParams(location.search);
const v = (k: string, d: string) => (q.get(k) ?? d).split(',').map(Number) as [number, number, number];
const look = v('look', '0,0,0');

function Shoot() {
  const { camera, advance, gl } = useThree();
  const ready = useFontsReady();
  useEffect(() => {
    if (!ready) return;
    camera.lookAt(...look);
    setTimeout(() => {
      advance(1);
      advance(1.1);
      console.info('calls', gl.info.render.calls, 'tris', gl.info.render.triangles);
      document.title = 'siap';
    }, 300);
  }, [ready, camera, advance, gl]);
  return null;
}
createRoot(document.getElementById('r')!).render(
  <Canvas flat shadows frameloop="never" gl={{ preserveDrawingBuffer: true }} camera={{ position: v('cam', '0,60,90'), fov: Number(q.get('fov') ?? 50), far: 900 }}>
    <Sky />
    <Lights focus={{ x: Number(q.get('fx') ?? look[0]), y: 0, z: Number(q.get('fz') ?? look[2]) }} shadows shadowSize={2048} />
    <Terrain />
    <Water />
    <Props detail="high" />
    <Structures />
    <Landmarks />
    <Shoot />
  </Canvas>,
);
