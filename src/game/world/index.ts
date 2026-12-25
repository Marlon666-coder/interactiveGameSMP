import { CollisionWorld } from '../physics';
import { scatterProps, type PropField } from './props';
import { buildStructures } from './structures';
import type { Mark, WorldBuilder } from './WorldBuilder';

export interface WorldData {
  structures: WorldBuilder;
  props: PropField;
  collision: CollisionWorld;
}
let cached: WorldData | null = null;
/** Data dunia lengkap: bangunan, tumbuhan, dan tabrakan. Dihitung sekali lalu dipakai bersama. */
export function worldData(): WorldData {
  if (cached) return cached;
  const structures = buildStructures();
  const clear = [...structures.marks.entries()].map(([name, m]) => ({ x: m.x, z: m.z, r: name.startsWith('pintu:') ? 5 : 1.8 }));
  // Pandangan ke portal kelas dibiarkan terbuka dari arah plaza.
  for (const [name, m] of structures.marks) if (name.startsWith('portal:')) for (const d of [5, 11, 17, 23]) clear.push({ x: m.x * (1 - d / 46), z: m.z + d, r: 4 });
  const props = scatterProps(structures.colliders, clear);
  return (cached = { structures, props, collision: new CollisionWorld([...structures.colliders, ...props.colliders]) });
}
export function mark(name: string): Mark {
  const m = worldData().structures.marks.get(name);
  if (!m) throw new Error(`Titik dunia "${name}" tidak ada.`);
  return m;
}
