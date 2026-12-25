import { polyShape, taperBox } from '@/game/mesh/MeshBuilder';
import { SHOULDER_DROP } from './body';
import { isLight, shade, type PartBuilder, type PartContext } from './context';

const GOLD = '#FFC524';
const WHITE = '#F6F8FC';

/** Badan baju: membungkus torso. */
function shirt(c: PartContext, col: string, grow = 0.035) {
  const [w, h, d] = c.dims.torso;
  c.lit.torso.box([w + grow, h + 0.02, d + grow], col, { pos: [0, h / 2 + 0.005, 0], bevel: 0.07, shade: 0.1 });
}
/** Lengan baju sepanjang sebagian lengan (0-1). */
function sleeves(c: PartContext, col: string, length: number, grow = 0.045) {
  const [w, h, d] = c.dims.arm;
  c.both((_, arm) => {
    const len = h * length;
    c.lit[arm].box([w + grow, len, d + grow], col, { pos: [0, SHOULDER_DROP + 0.012 - len / 2, 0], bevel: 0.06, shade: 0.08 });
  });
}
function cuffs(c: PartContext, col: string, at: number, height = 0.06) {
  const [w, h, d] = c.dims.arm;
  c.both((_, arm) => c.lit[arm].box([w + 0.065, height, d + 0.065], col, { pos: [0, SHOULDER_DROP - h * at, 0], bevel: 0.025 }));
}
function collar(c: PartContext, col: string) {
  const [, h, d] = c.dims.torso;
  for (const s of [-1, 1]) c.lit.torso.box([0.17, 0.06, 0.12], col, { pos: [s * 0.11, h + 0.005, d / 2 - 0.02], rot: [0.35, 0, -s * 0.5], bevel: 0.02 });
}
function hood(c: PartContext, col: string) {
  const [w, h, d] = c.dims.torso;
  c.lit.torso.box([w * 0.86, 0.2, 0.2], col, { pos: [0, h - 0.03, -d / 2 - 0.08], rot: [0.25, 0, 0], bevel: 0.08 });
  c.lit.torso.box([w * 0.72, 0.09, d * 0.9], shade(col, -0.08), { pos: [0, h + 0.015, 0.02], bevel: 0.04 });
}
function hoodie(c: PartContext, col: string) {
  shirt(c, col, 0.09);
  sleeves(c, col, 0.8, 0.075);
  cuffs(c, shade(col, -0.1), 0.79);
  hood(c, col);
  const [w, h, d] = c.dims.torso;
  c.lit.torso.box([w + 0.1, 0.08, d + 0.1], shade(col, -0.1), { pos: [0, 0.04, 0], bevel: 0.03 });
  c.lit.torso.box([w * 0.62, h * 0.32, 0.05], shade(col, -0.05), { pos: [0, h * 0.3, d / 2 + 0.05], bevel: 0.03 });
  for (const s of [-1, 1]) c.lit.torso.box([0.028, 0.2, 0.028], isLight(col) ? '#8A97B1' : WHITE, { pos: [s * 0.08, h - 0.13, d / 2 + 0.055], bevel: 0.01 });
}
/** Huruf π dari balok. */
function pi(c: PartContext, col: string, y: number, size: number, z: number) {
  const m = c.lit.torso;
  m.box([size, size * 0.18, 0.03], col, { pos: [0, y + size * 0.36, z], bevel: 0.01 });
  m.box([size * 0.17, size * 0.75, 0.03], col, { pos: [-size * 0.23, y - size * 0.04, z], bevel: 0.01 });
  m.box([size * 0.17, size * 0.75, 0.03], col, { pos: [size * 0.23, y - size * 0.04, z], bevel: 0.01 });
}
function seven(c: PartContext, col: string, y: number, size: number, z: number, flip = false) {
  const m = c.lit.torso;
  const s = flip ? -1 : 1;
  m.box([size * 0.72, size * 0.2, 0.03], col, { pos: [0, y + size * 0.4, z], bevel: 0.01 });
  m.box([size * 0.2, size * 0.92, 0.03], col, { pos: [s * size * 0.08, y - size * 0.08, z], rot: [0, 0, -s * 0.36], bevel: 0.01 });
}

export const TOP: Record<string, PartBuilder> = {
  'seragam-smp'(c, col) {
    shirt(c, col);
    sleeves(c, col, 0.5);
    collar(c, shade(col, -0.02));
    const [w, h, d] = c.dims.torso;
    const z = d / 2 + 0.03;
    c.lit.torso.box([0.1, 0.09, 0.05], '#1B2E7A', { pos: [0, h - 0.07, z], bevel: 0.02 });
    c.lit.torso.extrude(polyShape([[-0.045, 0.16], [0.045, 0.16], [0.075, -0.14], [0, -0.21], [-0.075, -0.14]]), 0.03, '#1B2E7A', { pos: [0, h - 0.27, z] });
    c.lit.torso.box([w * 0.27, 0.17, 0.02], shade(col, -0.05), { pos: [w * 0.27, h * 0.63, z - 0.008], bevel: 0.005 });
    c.lit.torso.box([0.08, 0.08, 0.015], GOLD, { pos: [w * 0.27, h * 0.63, z + 0.004], rot: [0, 0, Math.PI / 4], bevel: 0.005 });
  },
  'kaos-polos'(c, col) {
    shirt(c, col);
    sleeves(c, col, 0.46);
    const [, h, d] = c.dims.torso;
    c.lit.torso.box([0.34, 0.045, d * 0.8], shade(col, -0.09), { pos: [0, h + 0.012, 0.05], bevel: 0.02 });
  },
  'kaos-garis'(c, col) {
    shirt(c, WHITE);
    sleeves(c, WHITE, 0.46);
    const [w, h, d] = c.dims.torso;
    const [aw, ah, ad] = c.dims.arm;
    for (let i = 0; i < 4; i++) c.lit.torso.box([w + 0.047, h * 0.105, d + 0.047], col, { pos: [0, h * (0.12 + i * 0.235), 0], bevel: 0.02 });
    c.both((_, arm) => {
      for (let i = 0; i < 2; i++) c.lit[arm].box([aw + 0.057, ah * 0.09, ad + 0.057], col, { pos: [0, SHOULDER_DROP - ah * (0.17 + i * 0.2), 0], bevel: 0.02 });
    });
  },
  'kaos-pi'(c, col) {
    TOP['kaos-polos']!(c, col);
    const [, h, d] = c.dims.torso;
    pi(c, isLight(col) ? '#13215C' : WHITE, h * 0.52, 0.34, d / 2 + 0.025);
  },
  'hoodie-santai': hoodie,
  'jersey-prima'(c, col) {
    shirt(c, col);
    sleeves(c, WHITE, 0.44);
    const [w, h, d] = c.dims.torso;
    const ink = isLight(col) ? '#13215C' : WHITE;
    for (const s of [-1, 1]) c.lit.torso.box([0.05, h, d * 0.6], WHITE, { pos: [s * (w / 2 + 0.012), h / 2, 0], bevel: 0.015 });
    c.lit.torso.box([0.32, 0.045, d * 0.8], WHITE, { pos: [0, h + 0.012, 0.05], bevel: 0.02 });
    seven(c, ink, h * 0.5, 0.34, d / 2 + 0.025);
    seven(c, ink, h * 0.5, 0.42, -d / 2 - 0.025, true);
  },
  'kemeja-batik'(c, col) {
    shirt(c, col);
    sleeves(c, col, 0.52);
    collar(c, shade(col, 0.08));
    const [w, h, d] = c.dims.torso;
    const light = '#F2D9A0';
    const dark = shade(col, -0.12);
    for (const side of [1, -1]) {
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
        const x = ((k + 0.5 + (r % 2 ? 0.5 : 0)) / 4 - 0.5) * w;
        if (Math.abs(x) > w / 2 - 0.05) continue;
        const pos = [x, h * (0.19 + r * 0.22), side * (d / 2 + 0.018)] as const;
        c.lit.torso.box([0.12, 0.12, 0.014], light, { pos, rot: [0, 0, Math.PI / 4], bevel: 0 });
        c.lit.torso.box([0.06, 0.06, 0.02], dark, { pos, rot: [0, 0, Math.PI / 4], bevel: 0 });
      }
    }
    const [aw, ah] = c.dims.arm;
    c.both((s, arm) => {
      for (let r = 0; r < 2; r++) c.lit[arm].box([0.014, 0.11, 0.11], light, { pos: [s * (aw / 2 + 0.024), SHOULDER_DROP - ah * (0.15 + r * 0.22), 0], rot: [Math.PI / 4, 0, 0], bevel: 0 });
    });
    c.lit.torso.box([0.035, h, 0.02], dark, { pos: [0, h / 2, d / 2 + 0.022], bevel: 0 });
  },
  'jaket-varsity'(c, col) {
    shirt(c, col, 0.08);
    sleeves(c, WHITE, 0.8, 0.07);
    cuffs(c, col, 0.79);
    const [w, h, d] = c.dims.torso;
    c.lit.torso.box([w + 0.095, 0.09, d + 0.095], WHITE, { pos: [0, 0.045, 0], bevel: 0.03 });
    c.lit.torso.box([w + 0.1, 0.03, d + 0.1], col, { pos: [0, 0.045, 0], bevel: 0.01 });
    c.lit.torso.box([0.05, h - 0.06, 0.03], WHITE, { pos: [0, h / 2 + 0.03, d / 2 + 0.045], bevel: 0.01 });
    // Huruf M di dada kiri.
    const m = c.lit.torso;
    const [x, y, z] = [w * 0.26, h * 0.62, d / 2 + 0.05];
    for (const s of [-1, 1]) {
      m.box([0.04, 0.17, 0.025], GOLD, { pos: [x + s * 0.075, y, z], bevel: 0.006 });
      m.box([0.035, 0.12, 0.025], GOLD, { pos: [x + s * 0.034, y + 0.025, z], rot: [0, 0, -s * 0.55], bevel: 0.006 });
    }
    c.lit.torso.box([w * 0.6, 0.09, d + 0.06], shade(col, -0.08), { pos: [0, h + 0.015, 0], bevel: 0.04 });
  },
  'hoodie-kucing'(c, col) {
    hoodie(c, col);
    const [w, h, d] = c.dims.torso;
    for (const s of [-1, 1]) {
      c.lit.torso.cone(0.09, 0.15, col, { pos: [s * w * 0.27, h + 0.1, -d / 2 - 0.12], rot: [-0.3, 0, -s * 0.2], seg: 4 });
      c.lit.torso.cone(0.05, 0.09, shade(col, 0.12), { pos: [s * w * 0.27, h + 0.09, -d / 2 - 0.075], rot: [-0.3, 0, -s * 0.2], seg: 4 });
    }
    // Jejak kaki kucing di kantong.
    const paw = shade(col, isLight(col) ? -0.25 : 0.25);
    const z = d / 2 + 0.08;
    c.lit.torso.box([0.1, 0.08, 0.02], paw, { pos: [0, h * 0.28, z], bevel: 0.01 });
    for (let i = -1; i <= 1; i++) c.lit.torso.box([0.04, 0.045, 0.02], paw, { pos: [i * 0.055, h * 0.28 + 0.075 - Math.abs(i) * 0.015, z], bevel: 0.01 });
  },
  'jas-profesor'(c, col) {
    const [w, h, d] = c.dims.torso;
    shirt(c, '#8FB8DE', 0.03);
    c.lit.torso.box([0.09, 0.34, 0.03], '#BD2740', { pos: [0, h * 0.62, d / 2 + 0.03], bevel: 0.01 });
    // Jas terbuka di depan, memanjang ke bawah.
    for (const s of [-1, 1]) {
      c.lit.torso.box([w * 0.4, h + 0.24, d + 0.12], col, { pos: [s * (w * 0.31 + 0.02), h / 2 - 0.1, 0], bevel: 0.05, shade: 0.12 });
      c.lit.torso.box([0.09, 0.3, 0.03], shade(col, -0.07), { pos: [s * 0.16, h - 0.16, d / 2 + 0.07], rot: [0, 0, s * 0.28], bevel: 0.01 });
    }
    c.lit.torso.box([w + 0.04, h + 0.24, 0.1], col, { pos: [0, h / 2 - 0.1, -d / 2 - 0.02], bevel: 0.04, shade: 0.12 });
    sleeves(c, col, 0.84, 0.08);
    c.lit.torso.box([0.16, 0.12, 0.02], shade(col, -0.06), { pos: [w * 0.3, h * 0.55, d / 2 + 0.065], bevel: 0.006 });
    ['#E83F57', '#365CE8'].forEach((pen, i) => c.lit.torso.box([0.025, 0.1, 0.02], pen, { pos: [w * 0.27 + i * 0.05, h * 0.64, d / 2 + 0.075], bevel: 0.006 }));
  },
  'jaket-penjelajah'(c, col) {
    shirt(c, col, 0.08);
    sleeves(c, col, 0.8, 0.07);
    cuffs(c, '#C9A15E', 0.79);
    collar(c, '#C9A15E');
    const [w, h, d] = c.dims.torso;
    const z = d / 2 + 0.05;
    c.lit.torso.box([0.03, h, 0.02], '#C9A15E', { pos: [0, h / 2, z], bevel: 0.006 });
    for (const s of [-1, 1]) {
      c.lit.torso.box([w * 0.28, 0.17, 0.04], shade(col, -0.06), { pos: [s * w * 0.26, h * 0.66, z], bevel: 0.015 });
      c.lit.torso.box([w * 0.3, 0.05, 0.05], '#C9A15E', { pos: [s * w * 0.26, h * 0.76, z + 0.004], bevel: 0.015 });
      c.lit.torso.box([w * 0.3, 0.19, 0.04], shade(col, -0.06), { pos: [s * w * 0.26, h * 0.26, z], bevel: 0.015 });
    }
    c.lit.torso.box([w + 0.1, 0.075, d + 0.1], '#6B4423', { pos: [0, 0.06, 0], bevel: 0.02 });
    c.lit.torso.box([0.12, 0.1, 0.03], GOLD, { pos: [0, 0.06, z + 0.012], bevel: 0.015 });
  },
  'baju-astronot'(c, col) {
    shirt(c, col, 0.13);
    sleeves(c, col, 0.8, 0.11);
    cuffs(c, '#F0A800', 0.76, 0.08);
    const [w, h, d] = c.dims.torso;
    const z = d / 2 + 0.075;
    c.lit.torso.box([w * 0.66, 0.1, d + 0.16], '#8A97B1', { pos: [0, h + 0.02, 0], bevel: 0.045 });
    c.lit.torso.box([w * 0.55, h * 0.4, 0.06], '#4A5A94', { pos: [0, h * 0.5, z], bevel: 0.02 });
    ['#37E6C8', '#FFC524', '#FA6478'].forEach((led, i) => c.glow.torso.box([0.075, 0.075, 0.03], led, { pos: [-0.12 + i * 0.12, h * 0.58, z + 0.035], bevel: 0.01 }));
    c.lit.torso.box([w * 0.4, 0.05, 0.03], WHITE, { pos: [0, h * 0.41, z + 0.03], bevel: 0.01 });
    c.lit.torso.box([w + 0.15, 0.06, d + 0.15], '#F0A800', { pos: [0, 0.07, 0], bevel: 0.02 });
    c.lit.torso.box([w * 0.66, h * 0.75, 0.2], '#C9D3E8', { pos: [0, h * 0.5, -d / 2 - 0.13], bevel: 0.06 });
  },
  'zirah-kristal'(c, col) {
    const metal = '#E6ECF8';
    shirt(c, '#3A4668', 0.05);
    sleeves(c, '#3A4668', 0.8, 0.05);
    const [w, h, d] = c.dims.torso;
    const [aw, ah, ad] = c.dims.arm;
    c.lit.torso.box([w + 0.1, h * 0.52, d + 0.12], metal, { pos: [0, h * 0.7, 0], bevel: 0.08 });
    c.lit.torso.box([w * 0.72, h * 0.2, d + 0.1], shade(metal, -0.1), { pos: [0, h * 0.32, 0], bevel: 0.05 });
    c.lit.torso.box([w + 0.1, 0.12, d + 0.12], metal, { pos: [0, 0.09, 0], bevel: 0.04 });
    c.glow.torso.box([0.21, 0.21, 0.09], col, { pos: [0, h * 0.7, d / 2 + 0.05], rot: [0, 0, Math.PI / 4], bevel: 0.03 });
    c.glow.torso.box([0.08, 0.08, 0.13], '#FFFFFF', { pos: [0, h * 0.7, d / 2 + 0.05], rot: [0, 0, Math.PI / 4], bevel: 0.02 });
    c.both((s, arm) => {
      c.lit[arm].box([aw + 0.17, 0.24, ad + 0.16], metal, { pos: [s * 0.03, SHOULDER_DROP - 0.06, 0], bevel: 0.08 });
      for (let i = -1; i <= 1; i++) c.glow[arm].cone(0.06, 0.24 - Math.abs(i) * 0.06, col, { pos: [s * 0.08, SHOULDER_DROP + 0.13, i * 0.1], rot: [i * 0.25, 0, -s * 0.35], seg: 4 });
      c.lit[arm].box([aw + 0.09, ah * 0.3, ad + 0.09], metal, { pos: [0, SHOULDER_DROP - ah * 0.66, 0], bevel: 0.05 });
      c.glow[arm].box([0.02, ah * 0.2, 0.07], col, { pos: [s * (aw / 2 + 0.045), SHOULDER_DROP - ah * 0.66, 0], bevel: 0 });
    });
  },
};

/** Kaki celana sepanjang sebagian kaki (0-1). */
function legs(c: PartContext, col: string, length: number, grow = 0.035) {
  const [w, h, d] = c.dims.leg;
  c.both((_, __, leg) => c.lit[leg].box([w + grow, h * length, d + grow], col, { pos: [0, -(h * length) / 2 + 0.01, 0], bevel: 0.05, shade: 0.08 }));
}
function waist(c: PartContext, col: string, belt?: string) {
  const [w, , d] = c.dims.torso;
  c.lit.torso.box([w + 0.045, 0.1, d + 0.045], col, { pos: [0, 0.035, 0], bevel: 0.03 });
  if (belt) {
    c.lit.torso.box([w + 0.055, 0.055, d + 0.055], belt, { pos: [0, 0.075, 0], bevel: 0.015 });
    c.lit.torso.box([0.1, 0.075, 0.03], '#C9D3E8', { pos: [0, 0.075, d / 2 + 0.03], bevel: 0.012 });
  }
}
/** Rok: menempel di torso supaya tidak terbelah saat kaki melangkah. */
function skirt(c: PartContext, col: string, length: number, flare: number, { pleats, hem }: { pleats?: string; hem?: string } = {}) {
  const [w, , d] = c.dims.torso;
  const len = c.dims.leg[1] * length;
  const top: [number, number] = [w + 0.05, d + 0.06];
  const bottom: [number, number] = [w + 0.05 + flare, d + 0.06 + flare];
  const m = c.lit.torso;
  m.add(taperBox(top, bottom, len), col, { pos: [0, 0.05 - len, 0], shade: 0.16 });
  m.box([bottom[0] + 0.012, 0.045, bottom[1] + 0.012], hem ?? shade(col, -0.05), { pos: [0, 0.07 - len, 0], bevel: 0.015 });
  if (pleats) {
    const tilt = Math.atan2(flare / 2, len);
    for (let i = -2; i <= 2; i++) for (const z of [1, -1]) m.box([0.026, len * 0.97, 0.016], pleats, { pos: [i * w * 0.215, 0.05 - len / 2, z * (d / 2 + 0.034 + flare / 4)], rot: [-z * tilt, 0, 0], bevel: 0 });
    for (const x of [1, -1]) for (const z of [-0.5, 0.5]) m.box([0.016, len * 0.97, 0.026], pleats, { pos: [x * (w / 2 + 0.029 + flare / 4), 0.05 - len / 2, z * d * 0.5], rot: [0, 0, x * tilt], bevel: 0 });
  }
}

export const BOTTOM: Record<string, PartBuilder> = {
  'celana-smp'(c, col) {
    waist(c, col, '#20242F');
    legs(c, col, 0.6, 0.05);
  },
  'celana-panjang'(c, col) {
    waist(c, col, '#20242F');
    legs(c, col, 0.94);
  },
  'rok-smp'(c, col) {
    waist(c, col);
    skirt(c, col, 0.6, 0.24, { pleats: shade(col, -0.07) });
  },
  'rok-panjang'(c, col) {
    waist(c, col);
    skirt(c, col, 0.9, 0.18);
  },
  'celana-jogger'(c, col) {
    waist(c, col);
    legs(c, col, 0.84, 0.055);
    const [w, h, d] = c.dims.leg;
    const line = isLight(col) ? '#13215C' : WHITE;
    c.both((s, _, leg) => {
      c.lit[leg].box([0.02, h * 0.78, 0.07], line, { pos: [s * (w / 2 + 0.024), -h * 0.4, 0], bevel: 0 });
      c.lit[leg].box([w + 0.02, 0.09, d + 0.02], shade(col, -0.08), { pos: [0, -h * 0.84, 0], bevel: 0.03 });
    });
    for (const s of [-1, 1]) c.lit.torso.box([0.022, 0.12, 0.022], line, { pos: [s * 0.045, -0.01, c.dims.torso[2] / 2 + 0.035], bevel: 0.008 });
  },
  'celana-kargo'(c, col) {
    waist(c, col, '#4A3A20');
    legs(c, col, 0.94, 0.06);
    const [w, h, d] = c.dims.leg;
    c.both((s, _, leg) => {
      c.lit[leg].box([0.06, 0.19, d * 0.62], shade(col, -0.05), { pos: [s * (w / 2 + 0.035), -h * 0.52, 0], bevel: 0.02 });
      c.lit[leg].box([0.07, 0.05, d * 0.66], shade(col, -0.11), { pos: [s * (w / 2 + 0.038), -h * 0.38, 0], bevel: 0.015 });
      c.lit[leg].box([w * 0.7, 0.15, 0.03], shade(col, 0.05), { pos: [0, -h * 0.55, d / 2 + 0.025], bevel: 0.012 });
    });
  },
  'rok-kotak'(c, col) {
    waist(c, col, '#20242F');
    const line = shade(col, 0.22);
    skirt(c, col, 0.56, 0.24, { pleats: line, hem: line });
    const [w, , d] = c.dims.torso;
    const len = c.dims.leg[1] * 0.56;
    for (const k of [0.32, 0.64]) c.lit.torso.box([w + 0.062 + 0.24 * k, 0.024, d + 0.072 + 0.24 * k], line, { pos: [0, 0.05 - len * k, 0], bevel: 0 });
  },
  'celana-astronot'(c, col) {
    waist(c, col, '#F0A800');
    legs(c, col, 0.92, 0.1);
    const [w, h, d] = c.dims.leg;
    c.both((_, __, leg) => {
      c.lit[leg].box([w + 0.12, 0.06, d + 0.12], '#8A97B1', { pos: [0, -h * 0.5, 0], bevel: 0.025 });
      c.lit[leg].box([w * 0.6, 0.15, 0.04], '#4A5A94', { pos: [0, -h * 0.3, d / 2 + 0.05], bevel: 0.015 });
    });
  },
};

/** Sepatu dasar: badan, ujung, dan sol. */
function shoe(c: PartContext, col: string, sole: string, { height = 0.17, glow = false, grow = 0.05 } = {}) {
  const [w, h, d] = c.dims.leg;
  c.both((_, __, leg) => {
    c.lit[leg].box([w + grow, height, d + grow], col, { pos: [0, -h + height / 2 + 0.03, 0], bevel: 0.05 });
    c.lit[leg].box([w + grow - 0.02, 0.11, 0.16], col, { pos: [0, -h + 0.085, d / 2 + 0.05], bevel: 0.045 });
    (glow ? c.glow : c.lit)[leg].box([w + grow + 0.02, 0.05, d + 0.19], sole, { pos: [0, -h + 0.025, 0.045], bevel: 0.02 });
  });
}
export const SHOES: Record<string, PartBuilder> = {
  'sepatu-sekolah'(c, col) {
    shoe(c, col, shade(col, -0.08));
    const [, h, d] = c.dims.leg;
    c.both((_, __, leg) => c.lit[leg].box([0.16, 0.04, 0.05], shade(col, 0.18), { pos: [0, -h + 0.15, d / 2 + 0.02], bevel: 0.012 }));
  },
  'sepatu-kets'(c, col) {
    shoe(c, col, WHITE);
    const [w, h, d] = c.dims.leg;
    c.both((s, _, leg) => {
      for (let i = 0; i < 2; i++) c.lit[leg].box([w * 0.5, 0.022, 0.03], WHITE, { pos: [0, -h + 0.12 + i * 0.05, d / 2 + 0.03 - i * 0.012], bevel: 0.006 });
      c.lit[leg].box([0.015, 0.06, 0.17], WHITE, { pos: [s * (w / 2 + 0.03), -h + 0.11, 0], rot: [0.5, 0, 0], bevel: 0 });
    });
  },
  'sandal-jepit'(c, col) {
    const [w, h, d] = c.dims.leg;
    c.both((_, __, leg) => {
      c.lit[leg].box([w + 0.03, 0.05, d + 0.2], WHITE, { pos: [0, -h + 0.03, 0.05], bevel: 0.02 });
      c.lit[leg].box([w + 0.04, 0.03, d + 0.21], col, { pos: [0, -h + 0.012, 0.05], bevel: 0.012 });
      c.lit[leg].box([w * 0.9, 0.08, 0.14], c.config.skin, { pos: [0, -h + 0.085, d / 2 + 0.05], bevel: 0.035 });
      for (const s of [-1, 1]) c.lit[leg].box([0.045, 0.035, 0.2], col, { pos: [s * w * 0.23, -h + 0.13, d / 2 + 0.02], rot: [0.3, s * 0.75, 0], bevel: 0.012 });
    });
  },
  'sepatu-bot'(c, col) {
    shoe(c, col, shade(col, -0.16), { height: 0.27, grow: 0.07 });
    const [w, h, d] = c.dims.leg;
    c.both((_, __, leg) => {
      c.lit[leg].box([w + 0.1, 0.06, d + 0.1], shade(col, 0.14), { pos: [0, -h + 0.3, 0], bevel: 0.025 });
      for (let i = 0; i < 2; i++) c.lit[leg].box([w * 0.45, 0.022, 0.02], shade(col, 0.2), { pos: [0, -h + 0.16 + i * 0.06, d / 2 + 0.04], bevel: 0.005 });
    });
  },
  'sepatu-lampu'(c, col) {
    shoe(c, col, '#37E6C8', { glow: true });
    const [w, h] = c.dims.leg;
    c.both((s, _, leg) => c.glow[leg].box([0.015, 0.035, 0.22], '#FF6FD8', { pos: [s * (w / 2 + 0.03), -h + 0.13, 0], bevel: 0 }));
  },
  'sepatu-roket'(c, col) {
    shoe(c, col, '#4A5A94', { height: 0.23, grow: 0.08 });
    const [w, h, d] = c.dims.leg;
    c.both((s, _, leg) => {
      c.lit[leg].box([w + 0.1, 0.05, d + 0.1], '#E83F57', { pos: [0, -h + 0.25, 0], bevel: 0.02 });
      c.lit[leg].cylinder(0.06, 0.075, 0.18, '#8A97B1', { pos: [s * 0.05, -h + 0.15, -d / 2 - 0.09], seg: 8 });
      c.dynamic({
        bone: leg,
        pivot: [s * 0.05, -h + 0.07, -d / 2 - 0.09],
        build: (_lit, glow) => {
          glow.cone(0.06, 0.2, '#FFB03B', { pos: [0, -0.1, 0], rot: [Math.PI, 0, 0], seg: 6 });
          glow.cone(0.032, 0.13, '#FFF6D0', { pos: [0, -0.06, 0], rot: [Math.PI, 0, 0], seg: 6 });
        },
        animate: (o, t, m) => {
          const power = m.grounded ? Math.min(1, m.speed * 0.12) : 1.4;
          o.scale.set(1, Math.max(0.01, power * (0.85 + Math.sin(t * 40) * 0.25)), 1);
        },
      });
    });
  },
};
