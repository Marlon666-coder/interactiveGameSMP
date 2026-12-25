import { polyShape } from '@/game/mesh/MeshBuilder';
import { shade, type PartBuilder, type PartContext } from './context';

/** Tutup dasar rambut: atas, belakang, dan samping kepala. */
function cap(c: PartContext, col: string, { back = 0.55, side = 0.32, top = 0.14 } = {}) {
  const [w, h, d] = c.dims.head;
  const m = c.lit.head;
  m.box([w + 0.08, top + 0.04, d + 0.08], col, { pos: [0, h - 0.01 + top / 2 - 0.02, 0], bevel: 0.07 });
  m.box([w + 0.08, h * back, 0.14], col, { pos: [0, h - (h * back) / 2 + 0.02, -d / 2 - 0.01], bevel: 0.05, shade: 0.18 });
  for (const s of [-1, 1]) m.box([0.1, h * side, d * 0.72], col, { pos: [s * (w / 2 + 0.01), h - (h * side) / 2 + 0.02, -d * 0.1], bevel: 0.04, shade: 0.12 });
}
/** Rambut tipis di samping dan belakang kepala. */
function shaved(c: PartContext, col: string) {
  const [w, h, d] = c.dims.head;
  const m = c.lit.head;
  m.box([w + 0.015, h * 0.46, 0.05], col, { pos: [0, h * 0.75, -d / 2 + 0.012], bevel: 0.025 });
  for (const s of [-1, 1]) m.box([0.05, h * 0.4, d * 0.76], col, { pos: [s * (w / 2 - 0.012), h * 0.78, -d * 0.09], bevel: 0.025 });
  m.box([w + 0.01, 0.05, d - 0.02], col, { pos: [0, h - 0.008, -0.02], bevel: 0.025 });
}
/** Poni rata di dahi. */
function fringe(c: PartContext, col: string, height = 0.14, width = 1) {
  const [w, h, d] = c.dims.head;
  c.lit.head.box([(w + 0.07) * width, height, 0.1], col, { pos: [0, h - height / 2 + 0.03, d / 2 + 0.005], bevel: 0.04 });
}

/** Kerudung: satu balok besar di belakang wajah, lalu bingkai kain di dahi, pipi, dan dagu. */
function hijab(c: PartContext, col: string) {
  const [w, h, d] = c.dims.head;
  const m = c.lit.head;
  m.box([w + 0.2, h + 0.24, d + 0.1], col, { pos: [0, h / 2 + 0.03, -0.07], bevel: 0.17, shade: 0.1 });
  const z = d / 2 - 0.01;
  m.box([w + 0.12, 0.2, 0.12], col, { pos: [0, h + 0.02, z], bevel: 0.06 });
  for (const s of [-1, 1]) m.box([0.15, h + 0.1, 0.12], col, { pos: [s * (w / 2 + 0.01), h / 2 - 0.01, z], bevel: 0.06 });
  m.box([w + 0.12, 0.17, 0.13], col, { pos: [0, 0.0, z], bevel: 0.06 });
  // Dalaman kerudung di garis dahi.
  m.box([w - 0.12, 0.035, 0.03], shade(col, -0.1), { pos: [0, h - 0.085, z + 0.035], bevel: 0.012 });
}
/** Kain segitiga yang jatuh di dada atau punggung. */
const drape = (w: number, drop: number) => polyShape([[-w / 2, 0.14], [w / 2, 0.14], [w / 2 - 0.02, -0.06], [0.05, -drop], [-0.05, -drop], [-w / 2 + 0.02, -0.06]]);

export const HAIR: Record<string, PartBuilder> = {
  'rambut-botak': () => {},

  'rambut-rapi'(c, col) {
    cap(c, col, { back: 0.5, side: 0.36 });
    const [w, h, d] = c.dims.head;
    const m = c.lit.head;
    m.box([w + 0.06, 0.15, 0.12], col, { pos: [0, h - 0.015, d / 2 + 0.005], bevel: 0.05 });
    m.box([w * 0.42, 0.13, 0.12], shade(col, 0.04), { pos: [-w * 0.2, h - 0.05, d / 2 + 0.025], rot: [0, 0, 0.12], bevel: 0.05 });
    if (!c.hasHat) {
      m.box([w * 0.92, 0.14, d * 0.9], col, { pos: [0.02, h + 0.12, 0.01], rot: [0, 0, -0.05], bevel: 0.065 });
      m.box([w * 0.55, 0.11, d * 0.5], shade(col, 0.05), { pos: [-0.08, h + 0.2, 0.1], rot: [0, 0, 0.06], bevel: 0.05 });
    }
  },

  'rambut-poni'(c, col) {
    cap(c, col, { back: 0.62, side: 0.46 });
    const [w, h, d] = c.dims.head;
    const m = c.lit.head;
    m.box([w * 0.74, 0.24, 0.12], col, { pos: [w * 0.13, h - 0.07, d / 2 + 0.015], rot: [0, 0, -0.2], bevel: 0.055 });
    m.box([w * 0.4, 0.15, 0.11], shade(col, 0.05), { pos: [-w * 0.29, h - 0.025, d / 2 + 0.015], rot: [0, 0, 0.34], bevel: 0.05 });
    if (!c.hasHat) {
      m.box([w * 0.94, 0.16, d * 0.92], col, { pos: [0.03, h + 0.12, 0], rot: [0, 0, -0.08], bevel: 0.07 });
      m.box([w * 0.5, 0.1, d * 0.6], shade(col, 0.05), { pos: [0.13, h + 0.21, 0.04], rot: [0, 0, -0.12], bevel: 0.045 });
    }
  },

  'rambut-bob'(c, col) {
    cap(c, col, { back: 1.04, side: 0.98 });
    const [w, h, d] = c.dims.head;
    fringe(c, col, 0.19);
    for (const s of [-1, 1]) c.lit.head.box([0.14, h * 0.94, 0.3], col, { pos: [s * (w / 2 + 0.015), h * 0.52, d / 2 - 0.12], bevel: 0.055, shade: 0.12 });
    c.lit.head.box([w + 0.12, 0.16, 0.18], col, { pos: [0, 0.03, -d / 2 - 0.01], bevel: 0.07 });
  },

  'rambut-panjang'(c, col) {
    cap(c, col, { back: 1, side: 0.95 });
    const [w, h, d] = c.dims.head;
    fringe(c, col, 0.13);
    c.lit.head.box([w + 0.02, 0.62, 0.15], col, { pos: [0, -0.2, -d / 2 - 0.01], bevel: 0.06, shade: 0.25 });
    for (const s of [-1, 1]) c.lit.head.box([0.13, h * 0.95 + 0.18, 0.17], col, { pos: [s * (w / 2 + 0.02), h * 0.42, d / 2 - 0.1], bevel: 0.05, shade: 0.15 });
  },

  'kerudung-segiempat'(c, col) {
    hijab(c, col);
    const [w, th, td] = c.dims.torso;
    const m = c.lit.torso;
    m.box([w + 0.2, 0.22, td + 0.18], col, { pos: [0, th - 0.05, -0.01], bevel: 0.1 });
    m.extrude(drape(w + 0.1, 0.4), 0.07, shade(col, -0.02), { pos: [0, th - 0.13, td / 2 + 0.07], rot: [-0.06, 0, 0] });
    m.extrude(drape(w + 0.1, 0.36), 0.07, shade(col, -0.02), { pos: [0, th - 0.13, -td / 2 - 0.08], rot: [0.06, 0, 0] });
    m.box([0.075, 0.075, 0.05], '#FFC524', { pos: [0, th - 0.03, td / 2 + 0.11], rot: [0, 0, Math.PI / 4], bevel: 0.02 });
  },

  'kerudung-pashmina'(c, col) {
    hijab(c, col);
    const [w, th, td] = c.dims.torso;
    const m = c.lit.torso;
    m.box([w + 0.18, 0.26, td + 0.17], col, { pos: [0, th - 0.06, 0], bevel: 0.11 });
    m.box([w + 0.02, 0.17, 0.13], shade(col, 0.04), { pos: [0, th + 0.02, td / 2 + 0.06], rot: [0, 0, 0.13], bevel: 0.06 });
    m.box([w * 0.86, 0.14, 0.12], shade(col, -0.03), { pos: [0.03, th - 0.12, td / 2 + 0.06], rot: [0, 0, -0.1], bevel: 0.05 });
    m.box([0.27, 0.5, 0.08], shade(col, -0.05), { pos: [w * 0.24, th - 0.36, td / 2 + 0.07], rot: [0, 0, 0.07], bevel: 0.035, shade: 0.12 });
    m.box([0.27, 0.035, 0.085], shade(col, 0.12), { pos: [w * 0.24 + 0.012, th - 0.57, td / 2 + 0.07], rot: [0, 0, 0.07], bevel: 0.01 });
  },

  'rambut-kuncir'(c, col) {
    cap(c, col, { back: 0.5, side: 0.36 });
    fringe(c, col, 0.12);
    const [, h, d] = c.dims.head;
    c.lit.head.box([0.18, 0.16, 0.12], '#EE4358', { pos: [0, h * 0.86, -d / 2 - 0.12], bevel: 0.04 });
    c.dynamic({
      bone: 'head',
      pivot: [0, h * 0.86, -d / 2 - 0.18],
      build: (lit) => {
        lit.box([0.24, 0.26, 0.2], col, { pos: [0, -0.08, -0.07], bevel: 0.07 });
        lit.box([0.21, 0.46, 0.17], col, { pos: [0, -0.34, -0.09], bevel: 0.07, shade: 0.2 });
      },
      animate: (o, t, m) => {
        o.rotation.x = -0.15 - Math.min(0.9, m.speed * 0.08) + Math.sin(t * 9) * Math.min(0.18, m.speed * 0.03);
        o.rotation.z = Math.sin(t * 4.5) * (0.03 + Math.min(0.12, m.speed * 0.02));
      },
    });
  },

  'rambut-cepol'(c, col) {
    cap(c, col, { back: 0.7, side: 0.5 });
    fringe(c, col, 0.14);
    const [w, h] = c.dims.head;
    const y = c.hasHat ? h * 0.72 : h + 0.17;
    const x = c.hasHat ? w / 2 + 0.16 : w * 0.34;
    for (const s of [-1, 1]) {
      c.lit.head.sphere(0.185, col, { pos: [s * x, y, -0.05], seg: 12, shade: 0.15 });
      c.lit.head.torus(0.12, 0.035, '#FFC524', { pos: [s * x * 0.9, y - 0.11, -0.05], rot: [Math.PI / 2, 0, 0], seg: 12 });
    }
  },

  'rambut-spiky'(c, col) {
    cap(c, col, { back: 0.55, side: 0.4 });
    const [w, h, d] = c.dims.head;
    const m = c.lit.head;
    for (let i = -2; i <= 2; i++) m.cone(0.11, 0.26, col, { pos: [i * w * 0.2, h - 0.03, d / 2 + 0.02], rot: [2.5, 0, i * 0.12], seg: 5 });
    if (c.hasHat) return;
    const rows: [number, number][] = [[0.2, 0.3], [-0.02, 0.38], [-0.24, 0.32]];
    rows.forEach(([z, len], j) => {
      for (let i = -1; i <= 1; i++) m.cone(0.16, len, i === 0 ? shade(col, 0.05) : col, { pos: [i * w * 0.3, h + 0.18, z], rot: [-0.25 - j * 0.32, 0, -i * 0.42], seg: 5 });
    });
    for (const s of [-1, 1]) m.cone(0.13, 0.3, col, { pos: [s * (w / 2 + 0.08), h * 0.82, -0.12], rot: [-0.4, 0, -s * 1.2], seg: 5 });
  },

  'rambut-kribo'(c, col) {
    const [w, h, d] = c.dims.head;
    const m = c.lit.head;
    const puff: [number, number, number, number][] = c.hasHat
      ? [[0.4, 0.42, -0.06, 0.27], [-0.4, 0.42, -0.06, 0.27], [0, 0.35, -0.38, 0.34]]
      : [[0, 0.86, 0, 0.47], [0.33, 0.68, 0, 0.36], [-0.33, 0.68, 0, 0.36], [0, 0.62, -0.28, 0.42], [0.26, 0.86, 0.17, 0.27], [-0.26, 0.86, 0.17, 0.27], [0.37, 0.4, -0.13, 0.27], [-0.37, 0.4, -0.13, 0.27]];
    if (c.hasHat) cap(c, col, { back: 0.5, side: 0.4 });
    for (const [x, y, z, r] of puff) m.sphere(r, col, { pos: [x * (w / 0.8), y * (h / 0.72), z * (d / 0.72)], seg: 10, shade: 0.2 });
    m.box([w * 0.96, 0.12, 0.12], col, { pos: [0, h - 0.02, d / 2], bevel: 0.05 });
  },

  'rambut-kepang'(c, col) {
    cap(c, col, { back: 0.75, side: 0.55 });
    fringe(c, col, 0.13);
    const [w, h] = c.dims.head;
    c.both((s) =>
      c.dynamic({
        bone: 'head',
        pivot: [s * (w / 2 + 0.05), h * 0.32, -0.12],
        build: (lit) => {
          for (let i = 0; i < 4; i++) lit.box([0.17 - i * 0.012, 0.15, 0.17 - i * 0.012], i % 2 ? shade(col, 0.05) : col, { pos: [s * 0.04, -0.08 - i * 0.135, 0], rot: [0, 0.6, 0], bevel: 0.05 });
          lit.box([0.2, 0.08, 0.11], '#FFC524', { pos: [s * 0.04, -0.6, 0], bevel: 0.03 });
        },
        animate: (o, t, m) => {
          o.rotation.x = -Math.min(0.8, m.speed * 0.07) + Math.sin(t * 9 + s) * Math.min(0.15, m.speed * 0.02);
          o.rotation.z = s * (0.08 + Math.min(0.2, m.speed * 0.02));
        },
      }),
    );
  },

  'rambut-undercut'(c, col) {
    const [w, h, d] = c.dims.head;
    const m = c.lit.head;
    const thin = shade(col, -0.08);
    shaved(c, thin);
    m.box([w + 0.05, 0.14, d + 0.05], col, { pos: [0, h + 0.04, 0], bevel: 0.06 });
    if (!c.hasHat) {
      m.box([w * 0.95, 0.2, d * 0.95], col, { pos: [0.03, h + 0.15, 0.03], rot: [0, 0, 0.06], bevel: 0.08 });
      m.box([w * 0.8, 0.15, 0.2], shade(col, 0.07), { pos: [0.07, h + 0.2, d / 2 - 0.05], rot: [-0.35, 0, 0.08], bevel: 0.06 });
    }
  },

  'rambut-mohawk'(c, col) {
    const [, h, d] = c.dims.head;
    const m = c.lit.head;
    shaved(c, shade(col, -0.14));
    const tall = c.hasHat ? 0.12 : 0.34;
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      const len = tall * (0.75 + Math.sin(t * Math.PI) * 0.45);
      m.box([0.17, len, 0.19], shade(col, i % 2 ? 0.06 : 0), { pos: [0, h + len / 2 - 0.05 - Math.max(0, t - 0.7) * 0.5, d / 2 - 0.06 - t * (d + 0.08)], rot: [0.25 - t * 0.9, 0, 0], bevel: 0.04 });
    }
  },

  'rambut-ombak'(c, col) {
    cap(c, col, { back: 1, side: 0.8 });
    const tip = shade(col, 0.2);
    const [w, h, d] = c.dims.head;
    const m = c.lit.head;
    m.box([w * 0.6, 0.18, 0.11], col, { pos: [-w * 0.2, h - 0.04, d / 2 + 0.01], rot: [0, 0, 0.18], bevel: 0.05 });
    m.box([w * 0.48, 0.14, 0.11], shade(col, 0.06), { pos: [w * 0.26, h - 0.01, d / 2 + 0.01], rot: [0, 0, -0.28], bevel: 0.05 });
    for (let i = 0; i < 5; i++) {
      const y = h * 0.42 - i * 0.17;
      const sway = i % 2 ? 0.05 : -0.05;
      m.box([w * 0.98, 0.22, 0.2], i > 2 ? tip : col, { pos: [sway, y, -d / 2 - 0.03], rot: [0, 0, sway], bevel: 0.06 });
      if (i < 4) for (const s of [-1, 1]) m.box([0.2, 0.24, 0.26], i > 1 ? tip : col, { pos: [s * (w / 2 + 0.02) + sway * 0.8, y + 0.1, d / 2 - 0.17], rot: [0, 0, sway * 3], bevel: 0.055 });
    }
  },

  'rambut-galaksi'(c, col) {
    HAIR['rambut-panjang']!(c, col);
    const [w, h, d] = c.dims.head;
    const g = c.glow.head;
    const stars: [number, number, number][] = [[0.3, 0.9, 0.38], [-0.25, 0.95, 0.38], [0.44, 0.6, 0.1], [-0.45, 0.75, -0.1], [0.45, 0.3, 0.24], [-0.45, 0.35, 0.22], [0.2, 0.7, -0.45], [-0.2, 0.4, -0.46], [0.28, 0.1, -0.46], [-0.1, -0.1, -0.46], [0.15, -0.3, -0.46], [-0.28, -0.32, -0.46], [0.1, 1.13, 0.1], [-0.2, 1.13, -0.15]];
    stars.forEach(([x, y, z], i) => {
      const r = i % 3 === 0 ? 0.05 : 0.032;
      g.box([r, r, r], ['#FFFFFF', '#FFE596', '#7FD2FB', '#F59CF0'][i % 4]!, { pos: [x * (w / 0.8), y * h, z * (d / 0.72)], rot: [0.6, 0.6, 0], bevel: 0 });
    });
    c.lit.head.box([w * 0.9, 0.16, 0.16], '#EE6FD0', { pos: [0, -0.47, -d / 2 - 0.01], bevel: 0.05 });
  },

  'rambut-api'(c, col) {
    const [w, h, d] = c.dims.head;
    c.lit.head.box([w + 0.05, 0.12, d + 0.05], shade(col, -0.18), { pos: [0, h, -0.01], bevel: 0.05 });
    c.lit.head.box([w + 0.05, h * 0.5, 0.1], shade(col, -0.18), { pos: [0, h * 0.75, -d / 2], bevel: 0.04 });
    const flames: [number, number, number, number][] = c.hasHat
      ? [[0.38, 0.75, -0.2, 0.3], [-0.38, 0.75, -0.2, 0.3], [0, 0.7, -0.45, 0.36]]
      : [[0, 1.02, 0.12, 0.62], [0.24, 1, 0.02, 0.5], [-0.24, 1, 0.02, 0.5], [0.12, 1, -0.22, 0.56], [-0.14, 1, -0.24, 0.52], [0.38, 0.86, -0.08, 0.34], [-0.38, 0.86, -0.08, 0.34], [0, 0.98, 0.3, 0.36]];
    flames.forEach(([x, y, z, len], i) =>
      c.dynamic({
        bone: 'head',
        pivot: [x * (w / 0.8), y * h, z],
        build: (_, glow) => {
          glow.cone(0.16, len, col, { pos: [0, len / 2 - 0.02, 0], seg: 6 });
          glow.cone(0.09, len * 0.62, '#E6FAFF', { pos: [0, len * 0.31, 0.07], seg: 6 });
        },
        animate: (o, t, m) => {
          const k = Math.sin(t * 9 + i * 1.7) * 0.14 + Math.sin(t * 15 + i) * 0.07;
          o.scale.set(1 - k * 0.4, 1 + k, 1 - k * 0.4);
          o.rotation.x = -0.12 - Math.min(0.7, m.speed * 0.07);
          o.rotation.z = -x * 0.7 + Math.sin(t * 6 + i) * 0.08;
        },
      }),
    );
  },
};
