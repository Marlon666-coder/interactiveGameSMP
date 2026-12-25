import type { PartContext } from './context';

/** Jarak bahu ke ujung atas lengan. */
export const SHOULDER_DROP = 0.1;

export function buildBody(c: PartContext) {
  const { skin } = c.config;
  const body = c.config.body ?? skin;
  const { head, torso, arm, leg } = c.dims;
  c.lit.head.box(head, skin, { pos: [0, head[1] / 2, 0], bevel: 0.1 });
  c.lit.torso.box(torso, body, { pos: [0, torso[1] / 2, 0], bevel: 0.07 });
  c.both((_, armBone, legBone) => {
    const hand = 0.17;
    c.lit[armBone].box([arm[0], arm[1] - hand + 0.04, arm[2]], body, { pos: [0, SHOULDER_DROP - (arm[1] - hand + 0.04) / 2, 0], bevel: 0.06 });
    c.lit[armBone].box([arm[0] * 0.98, hand, arm[2] * 0.98], skin, { pos: [0, SHOULDER_DROP - arm[1] + hand / 2, 0], bevel: 0.06 });
    c.lit[legBone].box(leg, body, { pos: [0, -leg[1] / 2, 0], bevel: 0.05 });
  });
}
