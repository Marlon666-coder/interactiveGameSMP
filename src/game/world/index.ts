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
  const props = scatterProps(structures.colliders, clear);
  return (cached = { structures, props, collision: new CollisionWorld([...structures.colliders, ...props.colliders]) });
}
export function mark(name: string): Mark {
  const m = worldData().structures.marks.get(name);
  if (!m) throw new Error(`Titik dunia "${name}" tidak ada.`);
  return m;
}
