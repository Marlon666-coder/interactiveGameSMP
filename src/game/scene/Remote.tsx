import { createPortal, useFrame } from '@react-three/fiber';
import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { useOnline, type RemoteInfo } from '@/multiplayer/store';
import { worldRoom } from '@/multiplayer/worldRoom';
import { useSettings } from '@/stores/settings';
import { live } from '../live';
import { Tag } from './Labels';
import { useRig } from './useRig';

/** Avatar pemain lain. Hanya muncul setelah posisinya benar-benar diterima dari jaringan. */
function RemoteAvatar({ info }: { info: RemoteInfo }) {
  const rig = useRig(info.avatar);
  const bubble = useOnline((s) => s.bubbles[info.id]);
  const tags = useSettings((s) => s.nameTags);
  const [anchor] = useState(() => new THREE.Group());
  useEffect(() => {
    rig.root.visible = false;
    rig.root.add(anchor);
    return () => void anchor.removeFromParent();
  }, [rig, anchor]);
  useFrame((_, raw) => {
    const m = worldRoom.remotes.get(info.id);
    if (!m?.known) return;
    const dt = Math.min(raw, 0.1);
    m.update(dt, performance.now());
    const d = Math.hypot(m.x - live.body.x, m.z - live.body.z);
    rig.root.visible = d < 110;
    anchor.visible = d < 45;
    rig.root.position.set(m.x, m.y, m.z);
    rig.root.rotation.y = m.yaw;
    const emote = worldRoom.emotes.get(info.id);
    if (emote) {
      worldRoom.emotes.delete(info.id);
      rig.play(emote);
    }
    if (d < 110) rig.update(dt, { speed: m.speed, grounded: m.grounded, vy: m.vy }, { position: rig.root.position, yaw: m.yaw });
  });
  return createPortal(
    <>
      {tags && <Tag title={info.username} sub={`Level ${info.level}`} y={rig.height + 0.42} />}
      {bubble && <Tag key={bubble.id} title={bubble.text} tone="bubble" y={rig.height + (tags ? 1.05 : 0.5)} />}
    </>,
    anchor,
  );
}
export function RemotePlayers() {
  const players = useOnline((s) => s.players);
  return Object.values(players).map((p) => <RemoteAvatar key={p.id} info={p} />);
}
