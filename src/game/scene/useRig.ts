import { useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { AvatarRig } from '@/avatar/AvatarRig';
import type { AvatarConfig } from '@/avatar/types';

/** Membuat rig avatar, memasangnya di scene, dan membuangnya saat komponen dilepas. */
export function useRig(avatar: AvatarConfig, shadows = true): AvatarRig {
  const scene = useThree((s) => s.scene);
  // Rig dibuat sekali; perubahan penampilan memakai setConfig.
  const rig = useMemo(() => new AvatarRig(avatar, { shadows }), [shadows]);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    scene.add(rig.root, rig.fx.world);
    return () => {
      mounted.current = false;
      rig.root.removeFromParent();
      rig.fx.world.removeFromParent();
      // Ditunda supaya pemasangan ulang oleh React StrictMode tidak memakai rig yang sudah dibuang.
      setTimeout(() => !mounted.current && rig.dispose());
    };
  }, [scene, rig]);
  useEffect(() => rig.setConfig(avatar), [rig, avatar]);
  return rig;
}
