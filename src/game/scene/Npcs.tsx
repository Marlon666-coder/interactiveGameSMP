import { createPortal, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { AvatarRig } from '@/avatar/AvatarRig';
import { ITEMS } from '@/avatar/catalog';
import { randomAvatar } from '@/avatar/defaults';
import type { AvatarConfig } from '@/avatar/types';
import { useSession } from '@/stores/session';
import { jakartaDate } from '@/systems/daily';
import { createRng, hashString } from '@/systems/rng';
import type { LeaderboardRow } from '@/types/game';
import { live, useWorld } from '../live';
import { NPCS, type Npc } from '../npcs';
import { mark } from '../world';
import type { Mark } from '../world/WorldBuilder';
import { Tag, type TagSpec } from './Labels';
import { useRig } from './useRig';

const angleDelta = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** Avatar yang tidak dikendalikan pemain. Berhenti dianimasikan dan disembunyikan saat jauh. */
function Actor({ avatar, at, tag, faces, onReady }: { avatar: AvatarConfig; at: Mark; tag?: TagSpec; faces?: boolean; onReady?(rig: AvatarRig): void }) {
  const rig = useRig(avatar);
  const [anchor] = useState(() => new THREE.Group());
  const yaw = useRef(at.yaw);
  const skip = useRef(0);
  useEffect(() => {
    rig.root.position.set(at.x, at.y, at.z);
    rig.root.rotation.y = at.yaw;
    rig.root.add(anchor);
    onReady?.(rig);
    return () => void anchor.removeFromParent();
  }, [rig, anchor, at, onReady]);
  useFrame((_, dt) => {
    const dx = live.body.x - at.x;
    const dz = live.body.z - at.z;
    const d = Math.hypot(dx, dz);
    rig.root.visible = d < 85;
    anchor.visible = d < 34;
    if (d > 60) return;
    skip.current += dt;
    if (d > 26 && skip.current < 0.06) return;
    const want = faces && d < 6 ? Math.atan2(dx, dz) : at.yaw;
    yaw.current += angleDelta(yaw.current, want) * (1 - Math.exp(-5 * skip.current));
    rig.root.rotation.y = yaw.current;
    rig.update(skip.current, { speed: 0, grounded: true, vy: 0 }, { position: rig.root.position, yaw: yaw.current });
    skip.current = 0;
  });
  return createPortal(tag ? <Tag {...tag} y={rig.height + 0.6} /> : null, anchor);
}

function NpcActor({ npc }: { npc: Npc }) {
  const rig = useRef<AvatarRig | null>(null);
  const talking = useWorld((s) => s.npc === npc.id);
  const near = useWorld((s) => s.near?.id === `npc:${npc.id}`);
  useEffect(() => {
    if (near) rig.current?.play('lambai');
  }, [near]);
  useEffect(() => {
    if (talking) rig.current?.play('pikir');
  }, [talking]);
  const ready = useMemo(() => (r: AvatarRig) => void (rig.current = r), []);
  return <Actor avatar={npc.avatar} at={mark(`npc:${npc.id}`)} faces tag={{ title: npc.name, sub: `NPC, ${npc.role}`, tone: 'npc' }} onReady={ready} />;
}

/** Manekin etalase memakai koleksi yang berganti tiap hari. */
function Mannequins() {
  const looks = useMemo(() => {
    const fancy = new Set(ITEMS.filter((i) => i.price >= 100).map((i) => i.id));
    return [1, 2].map((n) => ({ n, avatar: randomAvatar(createRng(hashString(`${jakartaDate()}:${n}`)), (id) => fancy.has(id)) }));
  }, []);
  return looks.map((l) => <Actor key={l.n} avatar={l.avatar} at={mark(`manekin:${l.n}`)} />);
}

/** Patung tiga pemain teratas di Leaderboard Hall. Di Mode Demo hanya berisi pemain ini. */
function Statues() {
  const backend = useSession((s) => s.backend);
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  useEffect(() => {
    let alive = true;
    const load = () => backend?.getLeaderboard('xp').then((r) => alive && setRows(r.filter((x) => x.rank <= 3).slice(0, 3)), () => {});
    void load();
    const timer = setInterval(load, 180_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [backend]);
  const demo = backend?.kind === 'demo';
  return rows.map((r) => (
    <Actor key={r.id} avatar={r.avatar} at={mark(`patung:${r.rank}`)} tag={{ title: r.username, sub: demo ? 'Mode Demo, hanya kamu' : `Level ${r.level}, ${r.xp.toLocaleString('id-ID')} XP`, tone: r.rank === 1 ? 'self' : 'player' }} />
  ));
}

export function Npcs() {
  return (
    <>
      {NPCS.map((n) => <NpcActor key={n.id} npc={n} />)}
      <Mannequins />
      <Statues />
    </>
  );
}
