import * as THREE from 'three';
import { polyShape, starShape } from '@/game/mesh/MeshBuilder';
import { isLight, shade, type PartBuilder, type PartContext } from './context';

const GOLD = '#FFC524';
const WHITE = '#F6F8FC';

/** Tinggi alas topi di atas kepala (rambut otomatis dibuat rata saat memakai topi). */
const crown = (c: PartContext) => (c.config.hair === 'rambut-botak' ? 0 : c.covered ? 0.1 : 0.08);

export const HAT: Record<string, PartBuilder> = {
  'topi-upacara'(c, col) {
    const [w, h, d] = c.dims.head;
    const y = h + crown(c);
    const m = c.lit.head;
    m.box([w + 0.13, 0.22, d + 0.13], col, { pos: [0, y - 0.01, -0.01], bevel: 0.09 });
    m.box([w * 0.92, 0.045, 0.3], shade(col, -0.05), { pos: [0, y - 0.1, d / 2 + 0.17], rot: [0.12, 0, 0], bevel: 0.02 });
    m.box([w + 0.14, 0.055, d + 0.14], WHITE, { pos: [0, y - 0.09, -0.01], bevel: 0.02 });
    m.box([0.13, 0.13, 0.03], GOLD, { pos: [0, y + 0.02, d / 2 + 0.065], rot: [0, 0, Math.PI / 4], bevel: 0.015 });
  },
  'topi-bisbol'(c, col) {
    const [w, h, d] = c.dims.head;
    const y = h + crown(c);
    const m = c.lit.head;
    m.box([w + 0.13, 0.16, d + 0.13], col, { pos: [0, y - 0.03, -0.01], bevel: 0.07 });
    m.box([w + 0.02, 0.13, d + 0.02], col, { pos: [0, y + 0.09, -0.01], bevel: 0.065 });
    m.box([w * 0.94, 0.05, 0.36], shade(col, -0.08), { pos: [0, y - 0.09, d / 2 + 0.2], rot: [0.14, 0, 0], bevel: 0.022 });
    m.box([0.24, 0.17, 0.03], isLight(col) ? '#13215C' : WHITE, { pos: [0, y + 0.02, d / 2 + 0.06], bevel: 0.015 });
    m.sphere(0.045, shade(col, -0.08), { pos: [0, y + 0.16, -0.01], seg: 8 });
  },
  'topi-kupluk'(c, col) {
    const [w, h, d] = c.dims.head;
    const y = h + crown(c);
    const m = c.lit.head;
    m.box([w + 0.15, 0.15, d + 0.15], shade(col, 0.08), { pos: [0, y - 0.08, -0.01], bevel: 0.06 });
    m.box([w + 0.09, 0.2, d + 0.09], col, { pos: [0, y + 0.04, -0.01], bevel: 0.08 });
    m.box([w * 0.72, 0.15, d * 0.72], col, { pos: [0, y + 0.16, -0.03], bevel: 0.07 });
    m.sphere(0.12, WHITE, { pos: [0, y + 0.3, -0.03], seg: 10, shade: 0.15 });
  },
  'topi-caping'(c, col) {
    const [, h] = c.dims.head;
    const y = h + crown(c);
    const m = c.lit.head;
    m.cone(0.86, 0.46, col, { pos: [0, y + 0.12, 0], seg: 20, shade: 0.25 });
    m.cylinder(0.87, 0.85, 0.03, shade(col, -0.14), { pos: [0, y - 0.1, 0], seg: 20 });
    for (const [r, dy] of [[0.58, 0.06], [0.3, 0.21]] as const) m.torus(r, 0.014, shade(col, -0.16), { pos: [0, y + dy - 0.02, 0], rot: [Math.PI / 2, 0, 0], seg: 20 });
  },
  'topi-koki'(c, col) {
    const [w, h, d] = c.dims.head;
    const y = h + crown(c);
    const m = c.lit.head;
    m.cylinder(0.44, 0.44, 0.24, shade(col, -0.05), { pos: [0, y + 0.03, 0], seg: 16, scale: [w / 0.8, 1, d / 0.76] });
    for (let i = 0; i < 6; i++) m.sphere(0.21, col, { pos: [Math.cos((i * Math.PI) / 3) * 0.25, y + 0.27, Math.sin((i * Math.PI) / 3) * 0.23], seg: 10, shade: 0.12 });
    m.sphere(0.28, col, { pos: [0, y + 0.33, 0], seg: 10 });
  },
  'topi-baling'(c, col) {
    const [w, h, d] = c.dims.head;
    const y = h + crown(c);
    const m = c.lit.head;
    const colors = [col, '#E83F57', '#365CE8', '#1BAF68'];
    for (let i = 0; i < 4; i++) {
      const [sx, sz] = [i < 2 ? 1 : -1, i % 2 ? 1 : -1];
      m.box([w / 2 + 0.055, 0.2, d / 2 + 0.055], colors[i]!, { pos: [sx * (w / 4 + 0.027), y, sz * (d / 4 + 0.027)], bevel: 0.06 });
    }
    m.box([w * 0.55, 0.05, 0.22], shade(col, -0.1), { pos: [0, y - 0.07, d / 2 + 0.12], rot: [0.15, 0, 0], bevel: 0.02 });
    m.cylinder(0.022, 0.022, 0.16, '#8A97B1', { pos: [0, y + 0.17, 0], seg: 6 });
    c.dynamic({
      bone: 'head',
      pivot: [0, y + 0.26, 0],
      build: (lit) => {
        lit.box([0.62, 0.03, 0.12], '#E83F57', { rot: [0.25, 0, 0], bevel: 0.012 });
        lit.box([0.12, 0.03, 0.62], '#365CE8', { rot: [0, 0, 0.25], bevel: 0.012 });
        lit.sphere(0.045, WHITE, { seg: 8 });
      },
      animate: (o, t, mo) => {
        o.rotation.y = t * (3 + Math.min(22, mo.speed * 2 + (mo.grounded ? 0 : 14)));
      },
    });
  },
  'topi-penyihir'(c, col) {
    const [, h] = c.dims.head;
    const y = h + crown(c);
    const m = c.lit.head;
    m.cylinder(0.72, 0.74, 0.05, col, { pos: [0, y - 0.05, 0], seg: 18 });
    m.cylinder(0.33, 0.45, 0.28, col, { pos: [0, y + 0.1, 0], seg: 14 });
    m.cylinder(0.19, 0.33, 0.28, col, { pos: [0.02, y + 0.36, -0.03], rot: [-0.1, 0, -0.08], seg: 12 });
    m.cone(0.2, 0.36, col, { pos: [0.08, y + 0.63, -0.09], rot: [-0.25, 0, -0.35], seg: 10 });
    m.cylinder(0.445, 0.46, 0.08, GOLD, { pos: [0, y + 0.01, 0], seg: 14 });
    c.glow.head.extrude(starShape(0.1), 0.03, '#FFE596', { pos: [0, y + 0.2, 0.42], rot: [-0.35, 0, 0] });
    c.glow.head.extrude(starShape(0.06), 0.03, '#FFE596', { pos: [0.22, y + 0.32, 0.24], rot: [-0.3, 0.7, 0] });
    c.glow.head.extrude(starShape(0.06), 0.03, '#FFE596', { pos: [-0.24, y + 0.12, 0.34], rot: [-0.3, -0.6, 0] });
  },
  'topi-bajak-laut'(c, col) {
    const [w, h, d] = c.dims.head;
    const y = h + crown(c);
    const m = c.lit.head;
    m.box([w + 0.12, 0.17, d + 0.12], col, { pos: [0, y - 0.01, 0], bevel: 0.07 });
    const brim = polyShape([[-0.62, 0.05], [-0.46, -0.13], [0.46, -0.13], [0.62, 0.05], [0.3, 0.2], [0, 0.32], [-0.3, 0.2]]);
    for (const s of [1, -1]) {
      m.extrude(brim, 0.06, col, { pos: [0, y + 0.06, s * (d / 2 + 0.07)], rot: [-s * 0.18, 0, 0] });
      m.box([w + 0.18, 0.035, 0.03], GOLD, { pos: [0, y - 0.06, s * (d / 2 + 0.13)], bevel: 0.01 });
    }
    // Lambang: tanda silang harta di peta.
    for (const s of [-1, 1]) m.box([0.24, 0.055, 0.03], WHITE, { pos: [0, y + 0.1, d / 2 + 0.115], rot: [-0.18, 0, s * 0.78], bevel: 0.015 });
  },
  'helm-astronot'(c, col) {
    const [w, h, d] = c.dims.head;
    const m = c.lit.head;
    // Cangkang belakang, kerah, dan bingkai kaca.
    m.box([w + 0.38, h + 0.34, d * 0.5], col, { pos: [0, h / 2 + 0.05, -d * 0.34], bevel: 0.18 });
    m.box([w + 0.34, 0.15, d + 0.32], '#8A97B1', { pos: [0, -0.03, 0], bevel: 0.07 });
    m.box([w + 0.4, 0.05, 0.09], '#F0A800', { pos: [0, h + 0.19, -0.03], bevel: 0.022 });
    for (const s of [-1, 1]) {
      m.box([0.05, h + 0.16, 0.09], '#F0A800', { pos: [s * (w / 2 + 0.18), h / 2 + 0.06, -0.03], bevel: 0.022 });
      m.cylinder(0.14, 0.14, 0.08, '#F0A800', { pos: [s * (w / 2 + 0.2), h * 0.5, -0.12], rot: [0, 0, Math.PI / 2], seg: 16 });
      m.cylinder(0.08, 0.08, 0.1, '#4A5A94', { pos: [s * (w / 2 + 0.205), h * 0.5, -0.12], rot: [0, 0, Math.PI / 2], seg: 14 });
    }
    c.glass.box([w + 0.36, h + 0.3, d + 0.34], '#BFE9FF', { pos: [0, h / 2 + 0.05, 0.03], bevel: 0.2 });
    c.glow.head.box([0.04, 0.22, 0.01], '#FFFFFF', { pos: [w * 0.39, h * 0.8, d / 2 + 0.2], rot: [0, 0, -0.5], bevel: 0 });
    c.glow.head.box([0.03, 0.1, 0.01], '#FFFFFF', { pos: [w * 0.28, h * 0.86, d / 2 + 0.2], rot: [0, 0, -0.5], bevel: 0 });
  },
  'mahkota-dimensi'(c, col) {
    const [, h] = c.dims.head;
    const y = h + crown(c) + 0.06;
    c.lit.head.torus(0.4, 0.045, '#E6ECF8', { pos: [0, y, 0], rot: [Math.PI / 2, 0, 0], seg: 20 });
    c.dynamic({
      bone: 'head',
      pivot: [0, y + 0.18, 0],
      build: (_lit, glow) => {
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const s = i % 2 ? 0.12 : 0.16;
          glow.box([s, s, s], i % 2 ? '#37E6C8' : col, { pos: [Math.cos(a) * 0.4, i % 2 ? 0 : 0.05, Math.sin(a) * 0.4], rot: [0.6, a, 0.78], bevel: 0.02 });
        }
      },
      animate: (o, t) => {
        o.rotation.y = t * 0.9;
        o.position.y = y + 0.18 + Math.sin(t * 2) * 0.03;
      },
    });
  },
  'mahkota-emas'(c, col) {
    const [, h] = c.dims.head;
    const y = h + crown(c);
    const m = c.lit.head;
    m.cylinder(0.45, 0.43, 0.14, col, { pos: [0, y + 0.03, 0], seg: 16 });
    m.cylinder(0.465, 0.465, 0.035, shade(col, -0.12), { pos: [0, y - 0.03, 0], seg: 16 });
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 2;
      const tall = i % 2 ? 0.16 : 0.27;
      m.cone(0.115, tall, col, { pos: [Math.cos(a) * 0.4, y + 0.09 + tall / 2, Math.sin(a) * 0.4], rot: [0, -a, 0], seg: 4 });
      if (i % 2 === 0) {
        m.sphere(0.045, shade(col, 0.15), { pos: [Math.cos(a) * 0.4, y + 0.38, Math.sin(a) * 0.4], seg: 8 });
        c.glow.head.box([0.075, 0.075, 0.075], ['#FA6478', '#43BAF0', '#37C680', '#9B78F8'][i / 2]!, { pos: [Math.cos(a) * 0.44, y + 0.035, Math.sin(a) * 0.44], rot: [0, -a, Math.PI / 4], bevel: 0.015 });
      }
    }
  },
};

export const GLASSES: Record<string, PartBuilder> = {
  'kacamata-bulat'(c, col) {
    const [w, h, d] = c.dims.head;
    const m = c.lit.head;
    const z = d / 2 + 0.05;
    for (const s of [-1, 1]) {
      m.torus(0.135, 0.02, col, { pos: [s * 0.185, h * 0.5, z], seg: 20 });
      m.box([0.025, 0.03, d * 0.7], col, { pos: [s * (w / 2 + 0.02), h * 0.53, 0.1], bevel: 0.008 });
      m.box([w / 2 - 0.29, 0.025, 0.025], col, { pos: [s * (w / 4 + 0.155), h * 0.53, z - 0.01], bevel: 0.006 });
    }
    m.box([0.11, 0.025, 0.025], col, { pos: [0, h * 0.53, z + 0.005], bevel: 0.006 });
  },
  'kacamata-hitam'(c, col) {
    const [w, h, d] = c.dims.head;
    const m = c.lit.head;
    const z = d / 2 + 0.045;
    for (const s of [-1, 1]) {
      m.box([0.32, 0.2, 0.05], col, { pos: [s * 0.19, h * 0.5, z], rot: [0, 0, s * 0.04], bevel: 0.024 });
      m.box([0.1, 0.02, 0.01], '#B2E5FF', { pos: [s * 0.19 + 0.05, h * 0.55, z + 0.026], rot: [0, 0, 0.5], bevel: 0 });
      m.box([0.03, 0.04, d * 0.7], col, { pos: [s * (w / 2 + 0.02), h * 0.55, 0.1], bevel: 0.01 });
    }
    m.box([w + 0.03, 0.045, 0.045], col, { pos: [0, h * 0.585, z - 0.004], bevel: 0.012 });
  },
  'kacamata-piksel'(c, col) {
    const [w, h, d] = c.dims.head;
    const z = d / 2 + 0.05;
    const p = 0.062;
    // Peta piksel: # bingkai, o kilau.
    const rows = ['#############', '.#oo##.#oo##.', '.#o###.#o###.', '..###...###..'];
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch === '.') return;
        c.lit.head.box([p, p, 0.05], ch === 'o' ? WHITE : col, { pos: [(x - 6) * p, h * 0.62 - y * p, z], bevel: 0 });
      }),
    );
    for (const s of [-1, 1]) c.lit.head.box([0.035, p, d * 0.7], col, { pos: [s * (w / 2 + 0.02), h * 0.62, 0.1], bevel: 0 });
  },
  'visor-neon'(c, col) {
    const [w, h, d] = c.dims.head;
    c.lit.head.box([w + 0.1, 0.27, 0.13], '#20284A', { pos: [0, h * 0.52, d / 2 + 0.015], bevel: 0.05 });
    for (const s of [-1, 1]) c.lit.head.box([0.08, 0.2, d * 0.66], '#20284A', { pos: [s * (w / 2 + 0.03), h * 0.52, 0.06], bevel: 0.03 });
    c.glow.head.box([w - 0.04, 0.145, 0.03], col, { pos: [0, h * 0.52, d / 2 + 0.075], bevel: 0.012 });
    for (let i = -1; i <= 1; i++) c.glow.head.box([0.13, 0.022, 0.012], '#FFFFFF', { pos: [i * 0.2, h * 0.52 + 0.035, d / 2 + 0.094], bevel: 0 });
  },
};

export const HEAD: Record<string, PartBuilder> = {
  'pita-besar'(c, col) {
    const [w, h] = c.dims.head;
    const y = c.hasHat ? h - 0.05 : h + c.hairTop + 0.08;
    const x = c.hasHat ? w / 2 + 0.12 : 0.2;
    c.lit.head.within({ pos: [x, y, 0.1], rot: [0, 0, -0.25] }, () => {
      for (const s of [-1, 1]) {
        c.lit.head.box([0.24, 0.24, 0.12], col, { pos: [s * 0.16, 0.02, 0], rot: [0, 0, s * 0.22], bevel: 0.07 });
        c.lit.head.box([0.1, 0.12, 0.13], shade(col, -0.12), { pos: [s * 0.13, 0.02, 0], bevel: 0.03 });
        c.lit.head.box([0.09, 0.2, 0.06], shade(col, -0.05), { pos: [s * 0.08, -0.13, 0.02], rot: [0, 0, s * 0.4], bevel: 0.025 });
      }
      c.lit.head.box([0.12, 0.14, 0.15], shade(col, 0.08), { bevel: 0.045 });
    });
  },
  'bando-kucing'(c, col) {
    const [w, h] = c.dims.head;
    const y = h + c.hairTop;
    c.lit.head.box([w + 0.12, 0.07, 0.09], col, { pos: [0, y + 0.03, 0.02], bevel: 0.03 });
    for (const s of [-1, 1]) {
      c.lit.head.box([0.05, h * 0.6, 0.09], col, { pos: [s * (w / 2 + 0.05), y - h * 0.27, 0.02], bevel: 0.02 });
      c.lit.head.cone(0.17, 0.27, col, { pos: [s * 0.26, y + 0.17, 0.02], rot: [0, Math.PI / 4, -s * 0.18], seg: 4, scale: [1, 1, 0.55] });
      c.lit.head.cone(0.1, 0.17, '#F59CC0', { pos: [s * 0.255, y + 0.145, 0.065], rot: [0, Math.PI / 4, -s * 0.18], seg: 4, scale: [1, 1, 0.5] });
    }
  },
  headphone(c, col) {
    const [w, h] = c.dims.head;
    const y = h + c.hairTop;
    c.lit.head.box([w + 0.18, 0.07, 0.13], '#20284A', { pos: [0, y + 0.055, -0.02], bevel: 0.03 });
    for (const s of [-1, 1]) {
      c.lit.head.box([0.06, h * 0.56, 0.12], '#20284A', { pos: [s * (w / 2 + 0.1), y - h * 0.22, -0.02], bevel: 0.025 });
      c.lit.head.cylinder(0.18, 0.18, 0.13, col, { pos: [s * (w / 2 + 0.11), h * 0.45, -0.02], rot: [0, 0, Math.PI / 2], seg: 16 });
      c.lit.head.cylinder(0.1, 0.1, 0.145, shade(col, 0.16), { pos: [s * (w / 2 + 0.115), h * 0.45, -0.02], rot: [0, 0, Math.PI / 2], seg: 14 });
    }
  },
  'antena-robot'(c, col) {
    const [w, h] = c.dims.head;
    const y = h + c.hairTop;
    for (const s of [-1, 1]) {
      const x = c.hasHat ? w / 2 + 0.12 : w * 0.3;
      const base = c.hasHat ? h * 0.8 : y;
      c.lit.head.cylinder(0.06, 0.075, 0.08, shade(col, -0.12), { pos: [s * x, base + 0.02, 0], seg: 10 });
      c.dynamic({
        bone: 'head',
        pivot: [s * x, base + 0.05, 0],
        build: (lit, glow) => {
          lit.cylinder(0.018, 0.024, 0.32, col, { pos: [0, 0.16, 0], seg: 6 });
          glow.sphere(0.065, s > 0 ? '#FA6478' : '#37E6C8', { pos: [0, 0.35, 0], seg: 10 });
        },
        animate: (o, t, m) => {
          o.rotation.z = -s * 0.22 + Math.sin(t * 3 + s) * 0.06;
          o.rotation.x = -Math.min(0.6, m.speed * 0.05) + Math.sin(t * 10) * Math.min(0.12, m.speed * 0.015);
        },
      });
    }
  },
  'lingkar-cahaya'(c, col) {
    const [, h] = c.dims.head;
    const y = h + (c.hasHat ? 0.74 : c.hairTop + 0.3);
    c.dynamic({
      bone: 'head',
      pivot: [0, y, 0],
      build: (_lit, glow) => {
        glow.torus(0.33, 0.045, col, { rot: [Math.PI / 2, 0, 0], seg: 28 });
      },
      animate: (o, t) => {
        o.position.y = y + Math.sin(t * 2.2) * 0.035;
        o.rotation.z = Math.sin(t * 1.4) * 0.07;
      },
    });
  },
};

/** Sepasang sayap yang mengepak. shape digambar untuk sisi kiri (+X). */
function wings(c: PartContext, y: number, build: (lit: PartContext['lit']['torso'], glow: PartContext['lit']['torso']) => void, { rest = 0.5, flap = 0.18, speed = 3 } = {}) {
  const d = c.dims.torso[2];
  c.both((s) =>
    c.dynamic({
      bone: 'torso',
      pivot: [s * 0.09, y, -d / 2 - 0.06],
      build: (lit, glow) => {
        lit.within({ scale: [s, 1, 1] }, () => glow.within({ scale: [s, 1, 1] }, () => build(lit, glow)));
      },
      animate: (o, t, m) => {
        const fast = m.grounded ? 1 + Math.min(1.2, m.speed * 0.08) : 3.4;
        const amp = m.grounded ? flap : flap * 2.3;
        o.rotation.y = s * (rest + Math.sin(t * speed * fast) * amp);
      },
    }),
  );
}
const strap = (c: PartContext, col: string) => {
  const [w, h, d] = c.dims.torso;
  for (const s of [-1, 1]) c.lit.torso.box([0.085, h * 0.8, d + 0.13], col, { pos: [s * w * 0.31, h * 0.62, 0.01], bevel: 0.025 });
};

export const BACK: Record<string, PartBuilder> = {
  'ransel-sekolah'(c, col) {
    const [w, h, d] = c.dims.torso;
    const z = -d / 2;
    strap(c, shade(col, -0.12));
    c.lit.torso.box([w * 0.78, h * 0.95, 0.27], col, { pos: [0, h * 0.5, z - 0.17], bevel: 0.08, shade: 0.12 });
    c.lit.torso.box([w * 0.6, h * 0.42, 0.12], shade(col, 0.07), { pos: [0, h * 0.32, z - 0.33], bevel: 0.05 });
    c.lit.torso.box([w * 0.62, 0.05, 0.14], '#FFC524', { pos: [0, h * 0.53, z - 0.325], bevel: 0.02 });
    c.lit.torso.torus(0.075, 0.02, shade(col, -0.12), { pos: [0, h * 1.0, z - 0.17], seg: 14 });
    for (const s of [-1, 1]) c.lit.torso.box([0.09, h * 0.42, 0.17], shade(col, -0.05), { pos: [s * w * 0.42, h * 0.33, z - 0.16], bevel: 0.035 });
  },
  'ransel-jet'(c, col) {
    const [w, h, d] = c.dims.torso;
    const z = -d / 2 - 0.17;
    strap(c, '#4A5A94');
    c.lit.torso.box([w * 0.4, h * 0.6, 0.18], '#4A5A94', { pos: [0, h * 0.55, z + 0.05], bevel: 0.05 });
    c.both((s) => {
      const x = s * w * 0.27;
      c.lit.torso.cylinder(0.14, 0.14, h * 0.72, col, { pos: [x, h * 0.55, z], seg: 14 });
      c.lit.torso.cone(0.14, 0.18, '#E83F57', { pos: [x, h * 0.55 + h * 0.36 + 0.09, z], seg: 14 });
      c.lit.torso.cylinder(0.085, 0.13, 0.11, '#4A5A94', { pos: [x, h * 0.55 - h * 0.36 - 0.05, z], seg: 12 });
      c.lit.torso.cylinder(0.145, 0.145, 0.05, '#F0A800', { pos: [x, h * 0.62, z], seg: 14 });
      c.dynamic({
        bone: 'torso',
        pivot: [x, h * 0.55 - h * 0.36 - 0.1, z],
        build: (_lit, glow) => {
          glow.cone(0.1, 0.42, '#43BAF0', { pos: [0, -0.21, 0], rot: [Math.PI, 0, 0], seg: 8 });
          glow.cone(0.055, 0.28, '#FFFFFF', { pos: [0, -0.14, 0], rot: [Math.PI, 0, 0], seg: 8 });
        },
        animate: (o, t, m) => {
          const power = m.grounded ? 0.22 + Math.min(0.75, m.speed * 0.08) : 1.5;
          o.scale.set(1, power * (0.88 + Math.sin(t * 38 + s) * 0.2), 1);
        },
      });
    });
  },
  'jubah-pahlawan'(c, col) {
    const [w, h, d] = c.dims.torso;
    c.lit.torso.box([w + 0.12, 0.1, d + 0.12], shade(col, -0.08), { pos: [0, h - 0.01, 0], bevel: 0.045 });
    c.lit.torso.box([0.12, 0.12, 0.05], GOLD, { pos: [0, h - 0.03, d / 2 + 0.07], rot: [0, 0, Math.PI / 4], bevel: 0.02 });
    const len = h + c.dims.leg[1] * 0.75;
    c.dynamic({
      bone: 'torso',
      pivot: [0, h - 0.03, -d / 2 - 0.08],
      build: (lit) => {
        const n = 5;
        for (let i = 0; i < n; i++) lit.box([w * (0.92 + i * 0.07), len / n + 0.03, 0.05], i % 2 ? shade(col, -0.02) : col, { pos: [0, -(len / n) * (i + 0.5), -0.01 - i * 0.016], bevel: 0.02 });
        lit.box([w * 1.22, 0.05, 0.055], GOLD, { pos: [0, -len + 0.01, -0.076], bevel: 0.02 });
      },
      animate: (o, t, m) => {
        const wind = Math.min(1.15, m.speed * 0.11) + (m.grounded ? 0 : Math.max(-0.3, Math.min(0.9, -m.vy * 0.08)));
        o.rotation.x = 0.07 + wind + Math.sin(t * (3 + m.speed)) * (0.025 + Math.min(0.09, m.speed * 0.012));
      },
    });
  },
  'sayap-kupu'(c, col) {
    const upper = new THREE.Shape();
    upper.moveTo(0, 0);
    upper.bezierCurveTo(0.1, 0.75, 0.75, 0.95, 0.92, 0.6);
    upper.bezierCurveTo(1, 0.25, 0.6, -0.05, 0, -0.03);
    const lower = new THREE.Shape();
    lower.moveTo(0, -0.02);
    lower.bezierCurveTo(0.55, 0, 0.8, -0.28, 0.6, -0.52);
    lower.bezierCurveTo(0.4, -0.72, 0.08, -0.5, 0, -0.1);
    wings(c, c.dims.torso[1] * 0.68, (lit, glow) => {
      lit.extrude(upper, 0.035, col);
      lit.extrude(lower, 0.035, shade(col, 0.1));
      for (const z of [-0.022, 0.022]) {
        glow.extrude(upper, 0.004, shade(col, 0.24), { pos: [0.16, 0.12, z], scale: 0.62 });
        glow.extrude(lower, 0.004, '#FFE596', { pos: [0.13, -0.09, z], scale: 0.55 });
      }
      for (const [x, y] of [[0.78, 0.68], [0.86, 0.5], [0.58, -0.44]] as const) lit.box([0.07, 0.07, 0.05], '#FFFFFF', { pos: [x, y, 0], rot: [0, 0, 0.6], bevel: 0.015 });
    }, { rest: 0.42, flap: 0.34, speed: 2.6 });
  },
  'sayap-kubus'(c, col) {
    wings(c, c.dims.torso[1] * 0.72, (lit, glow) => {
      const cells: [number, number, number][] = [[0.15, 0.05, 0.2], [0.36, 0.17, 0.2], [0.58, 0.3, 0.2], [0.8, 0.44, 0.18], [1, 0.58, 0.14], [0.36, -0.07, 0.17], [0.57, 0.06, 0.17], [0.78, 0.2, 0.15], [0.55, -0.16, 0.13], [0.74, -0.02, 0.12]];
      cells.forEach(([x, y, s], i) => (i % 3 === 2 ? glow : lit).box([s, s, s * 0.6], i % 3 === 2 ? shade(col, 0.26) : i % 2 ? shade(col, 0.1) : col, { pos: [x, y, 0], bevel: 0.025 }));
    }, { rest: 0.5, flap: 0.16, speed: 2.4 });
  },
  'sayap-cahaya'(c, col) {
    wings(c, c.dims.torso[1] * 0.7, (lit, glow) => {
      for (let i = 0; i < 6; i++) {
        const a = 0.95 - i * 0.32;
        const len = 1.05 - i * 0.12;
        glow.box([len, 0.13, 0.03], i % 2 ? col : '#FFFFFF', { pos: [Math.cos(a) * len * 0.5 + 0.05, Math.sin(a) * len * 0.5 + 0.04, -i * 0.012], rot: [0, 0, a], bevel: 0.012 });
      }
      lit.box([0.5, 0.1, 0.07], '#F0A800', { pos: [0.24, 0.23, 0.01], rot: [0, 0, 0.85], bevel: 0.03 });
    }, { rest: 0.45, flap: 0.2, speed: 2 });
  },
  'sayap-naga'(c, col) {
    const skin = polyShape([[0, 0.02], [0.34, 0.6], [0.72, 0.92], [1.3, 0.72], [1.12, 0.42], [1.16, 0.08], [0.86, 0.12], [0.78, -0.24], [0.52, -0.02], [0.36, -0.34], [0.18, -0.1]]);
    wings(c, c.dims.torso[1] * 0.72, (lit, glow) => {
      lit.extrude(skin, 0.03, shade(col, -0.1));
      const bone = (x1: number, y1: number, x2: number, y2: number, t: number) => {
        const len = Math.hypot(x2 - x1, y2 - y1);
        lit.box([len, t, t], '#20242F', { pos: [(x1 + x2) / 2, (y1 + y2) / 2, 0], rot: [0, 0, Math.atan2(y2 - y1, x2 - x1)], bevel: t * 0.25 });
      };
      bone(0, 0, 0.36, 0.62, 0.075);
      bone(0.36, 0.62, 0.74, 0.94, 0.065);
      bone(0.74, 0.94, 1.32, 0.73, 0.05);
      bone(0.74, 0.94, 1.17, 0.09, 0.035);
      bone(0.74, 0.94, 0.79, -0.23, 0.035);
      bone(0.36, 0.62, 0.37, -0.32, 0.035);
      lit.cone(0.045, 0.17, '#FFF1D0', { pos: [0.77, 1.04, 0], rot: [0, 0, -0.3], seg: 6 });
      for (const [x, y, r] of [[0.95, 0.55, -1.1], [0.77, 0.35, -1.5], [0.55, 0.25, -1.3], [0.36, 0.1, -1.6]] as const) glow.box([0.3, 0.022, 0.045], '#FF8A3D', { pos: [x, y, 0], rot: [0, 0, r], bevel: 0 });
    }, { rest: 0.5, flap: 0.2, speed: 1.9 });
  },
};
