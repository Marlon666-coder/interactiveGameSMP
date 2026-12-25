import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { FOG } from './Water';

const SUN = new THREE.Vector3(34, 46, 28);

/** Matahari dengan peta bayangan kecil yang mengikuti pemain, langit, dan kabut. */
export function Lights({ focus, shadows, shadowSize = 1024 }: { focus: { x: number; y: number; z: number }; shadows: boolean; shadowSize?: number }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    scene.fog = new THREE.Fog(FOG.color, FOG.near, FOG.far);
    return () => {
      scene.fog = null;
    };
  }, [scene]);
  useEffect(() => {
    const light = sun.current;
    if (!light) return;
    scene.add(light.target);
    return () => void scene.remove(light.target);
  }, [scene]);
  useFrame(() => {
    const light = sun.current;
    if (!light) return;
    // Digeser per 2 meter supaya tepi bayangan tidak berkedip.
    const x = Math.round(focus.x / 2) * 2;
    const z = Math.round(focus.z / 2) * 2;
    light.position.set(x + SUN.x, SUN.y, z + SUN.z);
    light.target.position.set(x, 0, z);
  });
  return (
    <>
      <hemisphereLight args={['#E8F4FF', '#A9C08F', 1.75]} />
      <directionalLight
        ref={sun}
        color="#FFF0D2"
        intensity={2.35}
        castShadow={shadows}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.05}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-camera-near={5}
        shadow-camera-far={120}
      />
    </>
  );
}
