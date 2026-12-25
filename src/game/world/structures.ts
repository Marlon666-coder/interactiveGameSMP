import { polyShape, starShape, taperBox } from '../mesh/MeshBuilder';
import { PLACES, toWorld, type PlaceId } from './terrain';
import { WorldBuilder } from './WorldBuilder';

export const C = {
  wall: '#F8F4EA', cool: '#E9EEF9', stone: '#CBD5E9', stoneDark: '#A9B6D0', slab: '#DDE5F3',
  blue: '#365CE8', deep: '#2645C6', navy: '#1B2E7A', gold: '#FFC524', amber: '#F0A800',
  coral: '#FA6478', red: '#E83F57', green: '#37C680', leaf: '#1BAF68', purple: '#9B78F8', violet: '#7C52EC',
  sky: '#7FD2FB', glass: '#A9E1FF', teal: '#37E6C8', dark: '#3A4668', ink: '#20284A',
  wood: '#B07B48', woodDark: '#875A31', rope: '#E2C891', white: '#FFFFFF',
} as const;

const place = (id: PlaceId) => toWorld(PLACES[id].x, PLACES[id].y);
const flat = [Math.PI / 2, 0, 0] as const;

/** Lambang operasi hitung dari balok. s = ukuran. */
export function symbol(b: WorldBuilder, kind: '+' | '−' | '×' | ':' | 'π' | '=', x: number, y: number, z: number, s: number, color: string, glow = false) {
  const t = s * 0.24;
  const o = { solid: false, glow, bevel: t * 0.2, shade: 0 };
  const bar = (dx: number, dy: number, w: number, h: number, rz = 0) => b.box(x + dx, y + dy - h / 2, z, w, h, t, color, { ...o, rot: [0, 0, rz] });
  if (kind === '+') {
    bar(0, 0, s, t);
    bar(0, 0, t, s);
  } else if (kind === '−') {
    bar(0, 0, s, t);
  } else if (kind === '×') {
    bar(0, 0, s * 1.1, t, Math.PI / 4);
    bar(0, 0, s * 1.1, t, -Math.PI / 4);
  } else if (kind === ':') {
    bar(0, s * 0.27, t * 1.2, t * 1.2);
    bar(0, -s * 0.27, t * 1.2, t * 1.2);
  } else if (kind === '=') {
    bar(0, s * 0.2, s, t);
    bar(0, -s * 0.2, s, t);
  } else {
    bar(0, s * 0.38, s * 1.1, t);
    bar(-s * 0.26, -s * 0.08, t, s * 0.8);
    bar(s * 0.26, -s * 0.08, t, s * 0.8);
  }
}

function lamp(b: WorldBuilder, x: number, z: number) {
  b.cyl(x, 0, z, 0.22, 0.28, 0.3, C.ink, { seg: 8 });
  b.cyl(x, 0.3, z, 0.07, 0.09, 2.7, C.dark, { solid: false, seg: 6 });
  b.deco(x, 2.95, z, 0.62, 0.1, 0.62, C.ink);
  b.deco(x, 3.05, z, 0.44, 0.44, 0.44, '#FFF0B8', { glow: true });
  b.deco(x, 3.49, z, 0.66, 0.12, 0.66, C.ink);
}
function bench(b: WorldBuilder, x: number, z: number, turned = false) {
  const [w, d] = turned ? [0.62, 2.2] : [2.2, 0.62];
  b.box(x, 0.42, z, w, 0.14, d, C.wood);
  for (const s of [-0.8, 0.8]) b.deco(x + (turned ? 0 : s), 0, z + (turned ? s : 0), turned ? 0.5 : 0.16, 0.42, turned ? 0.16 : 0.5, C.dark);
}
function planter(b: WorldBuilder, x: number, z: number, s: number, flowers: string[]) {
  b.box(x, 0, z, s, 0.5, s, C.stone);
  b.deco(x, 0.46, z, s - 0.3, 0.12, s - 0.3, '#7A5334');
  for (let i = 0; i < 9; i++) {
    const fx = x + ((i % 3) - 1) * s * 0.26;
    const fz = z + (Math.floor(i / 3) - 1) * s * 0.26;
    b.deco(fx, 0.55, fz, 0.09, 0.32, 0.09, C.leaf, { bevel: 0 });
    b.deco(fx, 0.84, fz, 0.26, 0.2, 0.26, flowers[i % flowers.length]!, { bevel: 0.07 });
  }
}
/** Tiang penunjuk arah dengan koordinat tujuan. Papan utara dan selatan memakai panah naik dan turun. */
function signpost(b: WorldBuilder, x: number, z: number, arms: { text: string; coord: string; dir: 'e' | 'w' | 'n' | 's'; color: string }[]) {
  b.cyl(x, 0, z, 0.1, 0.12, 3.5, C.woodDark, { seg: 8 });
  b.deco(x, 3.5, z, 0.3, 0.2, 0.3, C.gold);
  arms.forEach((a, i) => {
    const y = 2.95 - i * 0.58;
    const side = a.dir === 'e' ? 1 : a.dir === 'w' ? -1 : 0;
    const cx = x + side * 1.05;
    b.deco(cx, y - 0.22, z + (side ? 0 : 0.16), side ? 2.1 : 2.6, 0.46, 0.12, a.color, { bevel: 0.05 });
    if (side) b.raw((lit) => lit.cone(0.33, 0.34, a.color, { pos: [x + side * 2.22, y + 0.01, z], rot: [0, 0, (-side * Math.PI) / 2], seg: 4, scale: [1, 1, 0.3] }));
    else b.raw((lit) => lit.cone(0.15, 0.26, C.white, { pos: [x - 1.08, y + 0.01, z + 0.24], rot: [0, 0, a.dir === 's' ? Math.PI : 0], seg: 4, scale: [1, 1, 0.2] }).cone(0.15, 0.26, C.white, { pos: [x - 1.08, y + 0.01, z + 0.08], rot: [0, 0, a.dir === 's' ? Math.PI : 0], seg: 4, scale: [1, 1, 0.2] }));
    const w = side ? 1.9 : 2;
    const sx = side ? cx : x + 0.2;
    b.sign(a.text, sx, y + 0.01, z + (side ? 0.075 : 0.235), w, 0.4, { sub: a.coord, bg: a.color });
    b.sign(a.text, side ? cx : x, y + 0.01, z - (side ? 0.075 : -0.085), w, 0.4, { sub: a.coord, bg: a.color, yaw: Math.PI });
  });
}
/** Portal bercahaya. Bidang cahayanya digambar terpisah supaya bisa beranimasi. */
function portal(b: WorldBuilder, name: string, x: number, y: number, z: number, color: string, w = 3.2, h = 4) {
  b.box(x - w / 2 - 0.3, y, z, 0.6, h, 0.9, C.cool);
  b.box(x + w / 2 + 0.3, y, z, 0.6, h, 0.9, C.cool);
  b.box(x, y + h, z, w + 1.5, 0.65, 1.05, C.cool);
  for (const s of [-1, 1]) b.deco(x + s * (w / 2 + 0.3), y + 0.4, z + 0.47, 0.22, h - 0.9, 0.06, color, { glow: true, bevel: 0 });
  b.deco(x, y, z, w + 0.2, 0.09, 1.5, color, { glow: true, bevel: 0.02 });
  b.mark(`portal:${name}`, x, y, z);
}

function plaza(b: WorldBuilder) {
  b.at('plaza', 0, 0, 0, () => {
    // Bidang koordinat di lantai: garis petak tiap satu satuan, sumbu X merah dan sumbu Y hijau.
    for (let i = -4; i <= 4; i++) {
      const len = Math.sqrt(17 * 17 - (i * 4) ** 2) * 2;
      if (i !== 0) {
        b.deco(i * 4, 0, 0, 0.07, 0.02, len, '#FFFFFF', { bevel: 0, shade: 0 });
        b.deco(0, 0, i * 4, len, 0.02, 0.07, '#FFFFFF', { bevel: 0, shade: 0 });
      }
    }
    b.deco(0, 0, 0, 33.6, 0.03, 0.2, C.coral, { bevel: 0, shade: 0 }).deco(0, 0, 0, 0.2, 0.034, 33.6, C.green, { bevel: 0, shade: 0 });
    b.raw((lit) => {
      lit.cone(0.55, 1, C.coral, { pos: [17.2, 0.02, 0], rot: [0, 0, -Math.PI / 2], seg: 4, scale: [1, 1, 0.05] });
      lit.cone(0.55, 1, C.green, { pos: [0, 0.02, -17.2], rot: [-Math.PI / 2, 0, 0], seg: 4, scale: [1, 0.05, 1] });
      lit.torus(16.9, 0.16, C.blue, { pos: [0, 0.03, 0], rot: flat, seg: 72 });
      lit.torus(3.1, 0.12, C.gold, { pos: [0, 0.03, 0], rot: flat, seg: 48 });
    });
    for (const i of [-4, -3, -2, -1, 1, 2, 3, 4]) {
      b.sign(`${i < 0 ? '−' : ''}${Math.abs(i)}`, i * 4 + 0.55, 0.045, 0.62, 0.8, 0.8, { bg: 'transparent', fg: '#FA6478', pitch: -Math.PI / 2 });
      b.sign(`${i < 0 ? '−' : ''}${Math.abs(i)}`, 0.62, 0.045, -i * 4 + 0.55, 0.8, 0.8, { bg: 'transparent', fg: '#1BAF68', pitch: -Math.PI / 2 });
    }
    b.sign('X', 16.1, 0.045, 1.05, 1.2, 1.2, { bg: 'transparent', fg: '#E83F57', pitch: -Math.PI / 2 }).sign('Y', 1.05, 0.045, -16.1, 1.2, 1.2, { bg: 'transparent', fg: '#0F8650', pitch: -Math.PI / 2 });
    b.mark('spawn', 0, 0, 4.6, Math.PI);
    b.mark('kubus', 0, 10.4, 0);

    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      planter(b, sx * 8.4, sz * 8.4, 2.6, sx * sz > 0 ? [C.coral, C.gold, '#F59CC0'] : [C.purple, C.white, C.sky]);
      lamp(b, sx * 4.4, sz * 13.6);
      lamp(b, sx * 13.6, sz * 4.4);
      bench(b, sx * 5.4, sz * 10.4);
      bench(b, sx * 10.4, sz * 5.4, true);
      b.sign({ '1,-1': 'Kuadran I', '-1,-1': 'Kuadran II', '-1,1': 'Kuadran III', '1,1': 'Kuadran IV' }[`${sx},${sz}`]!, sx * 5.9, 0.045, sz * 5.7, 4.2, 1, { sub: { '1,-1': '(+, +)', '-1,-1': '(−, +)', '-1,1': '(−, −)', '1,1': '(+, −)' }[`${sx},${sz}`]!, bg: 'transparent', fg: '#4A5A94', pitch: -Math.PI / 2 });
    }
    signpost(b, 4.3, -2.6, [
      { text: 'Avatar Shop', coord: '(12, 0)', dir: 'e', color: C.coral },
      { text: 'Arena', coord: '(−12, 0)', dir: 'w', color: C.violet },
    ]);
    signpost(b, -4.3, -2.6, [
      { text: 'Math Academy', coord: '(0, 12)', dir: 'n', color: C.deep },
      { text: 'Petualangan', coord: '(0, −12)', dir: 's', color: C.leaf },
    ]);
    // Papan misi harian.
    b.box(-6.6, 0, 2.6, 0.24, 2.6, 0.24, C.woodDark).box(-9.8, 0, 2.6, 0.24, 2.6, 0.24, C.woodDark);
    b.box(-8.2, 0.9, 2.6, 3.7, 2, 0.24, C.wood).deco(-8.2, 2.85, 2.6, 4.1, 0.2, 0.6, C.red);
    b.sign('Misi Harian', -8.2, 1.95, 2.735, 3.3, 1.55, { sub: 'Hadiah baru setiap hari', bg: '#FFF4D1', fg: '#13215C' });
    b.mark('papan-harian', -8.2, 0, 4.2, Math.PI);
    b.mark('npc:sigma', -5.4, 0, 3.4, 0.5);
  });
}

function academy(b: WorldBuilder) {
  const { x, z } = place('academy');
  b.at('academy', x, z, 0, () => {
    // Undakan dan lantai.
    b.box(0, 0, 0.6, 35, 0.35, 19.2, C.slab).box(0, 0.35, 0, 33, 0.35, 17, C.wall);
    const top = 0.7;
    // Aula utama dan sayap.
    b.box(0, top, -3.2, 19, 8, 9, C.wall).box(-12.2, top, -3.6, 7.6, 5.6, 8.2, C.cool).box(12.2, top, -3.6, 7.6, 5.6, 8.2, C.cool);
    for (const s of [-1, 1]) {
      b.deco(s * 12.2, top + 5.6, -3.6, 8.3, 0.5, 8.9, C.deep);
      for (let i = -1.5; i <= 1.5; i++) b.deco(s * 12.2 + i * 2.1, top + 6.1, 0.55, 1.1, 0.8, 0.6, C.gold);
      for (const wx of [-2.2, 0, 2.2]) {
        b.deco(s * 12.2 + wx, top + 1.7, 0.52, 1.35, 2.3, 0.14, C.navy).deco(s * 12.2 + wx, top + 1.85, 0.58, 1.05, 2, 0.12, C.glass, { glow: true, bevel: 0 });
        b.deco(s * 12.2 + wx, top + 2.8, 0.66, 1.05, 0.1, 0.05, C.navy, { bevel: 0 });
      }
      for (const wz of [-5.4, -2.6]) b.deco(s * 16.02, top + 1.85, wz, 0.12, 2, 1.2, C.glass, { glow: true, bevel: 0 });
    }
    // Atap limas bertingkat.
    b.deco(0, top + 8, -3.2, 20, 0.6, 10, C.deep);
    b.raw((lit) => {
      lit.add(taperBox([13.5, 5.6], [19.6, 9.6], 1.5), C.blue, { pos: [0, top + 8.6, -3.2], shade: 0.18 });
      lit.add(taperBox([7.6, 3], [13.2, 5.4], 1.4), C.deep, { pos: [0, top + 10.1, -3.2], shade: 0.18 });
    });
    // Menara jam dengan busur derajat di puncaknya.
    b.box(0, top + 8, -4.6, 5.4, 8.2, 5, C.wall).deco(0, top + 16.2, -4.6, 6.2, 0.5, 5.8, C.gold);
    b.raw((lit, glow) => {
      lit.cylinder(1.95, 1.95, 0.3, C.navy, { pos: [0, top + 13.2, -2.05], rot: flat, seg: 28 }).cylinder(1.7, 1.7, 0.36, C.white, { pos: [0, top + 13.2, -2.05], rot: flat, seg: 28 });
      for (let i = 0; i < 12; i++) lit.box([0.12, i % 3 ? 0.22 : 0.4, 0.06], C.navy, { pos: [Math.sin((i * Math.PI) / 6) * 1.4, top + 13.2 + Math.cos((i * Math.PI) / 6) * 1.4, -1.85], rot: [0, 0, (-i * Math.PI) / 6], bevel: 0 });
      lit.box([0.17, 0.95, 0.07], C.navy, { pos: [0.4, top + 13.45, -1.83], rot: [0, 0, -1.05], bevel: 0.02 }).box([0.13, 1.25, 0.07], C.red, { pos: [0, top + 13.8, -1.81], bevel: 0.02 });
      const arc: [number, number][] = [];
      for (let i = 0; i <= 20; i++) arc.push([Math.cos((i / 20) * Math.PI) * 3.4, Math.sin((i / 20) * Math.PI) * 3.4]);
      lit.extrude(polyShape(arc), 0.5, C.gold, { pos: [0, top + 16.7, -4.6] });
      const inner = arc.map(([px, py]): [number, number] => [px * 0.55, py * 0.55 + 0.25]);
      lit.extrude(polyShape(inner), 0.56, C.wall, { pos: [0, top + 16.7, -4.6] });
      for (let i = 1; i < 12; i++) lit.box([0.07, i % 3 ? 0.35 : 0.6, 0.06], C.navy, { pos: [Math.cos((i * Math.PI) / 12) * (i % 3 ? 3.1 : 2.98), top + 16.7 + Math.sin((i * Math.PI) / 12) * (i % 3 ? 3.1 : 2.98), -4.33], rot: [0, 0, (i * Math.PI) / 12 - Math.PI / 2], bevel: 0 });
      glow.sphere(0.3, C.gold, { pos: [0, top + 20.4, -4.6], seg: 10 });
    });
    // Serambi berkolom.
    for (const cx of [-8.6, -5.2, -1.85, 1.85, 5.2, 8.6]) {
      b.box(cx, top, 5, 1.15, 0.4, 1.15, C.stone).cyl(cx, top + 0.4, 5, 0.38, 0.44, 5.5, C.white, { seg: 12 });
      b.deco(cx, top + 5.9, 5, 1.1, 0.35, 1.1, C.stone);
    }
    b.box(0, top + 6.25, 3.2, 19.6, 0.9, 5, C.cool, { bevel: 0.05 });
    b.raw((lit) => {
      lit.extrude(polyShape([[-10.2, 0], [10.2, 0], [0, 3.1]]), 5.2, C.deep, { pos: [0, top + 7.15, 3.2] });
      lit.extrude(polyShape([[-8.2, 0.35], [8.2, 0.35], [0, 2.75]]), 0.12, C.wall, { pos: [0, top + 7.15, 5.84] });
    });
    symbol(b, 'π', 0, top + 8.6, 5.98, 1.5, C.gold);
    b.sign('MATH ACADEMY', 0, top + 6.7, 5.73, 12, 0.72, { bg: C.navy });
    // Tiga portal kelas.
    portal(b, '7', -7, 0.35, 8.1, C.green, 2.9, 3.3);
    portal(b, '8', 0, 0.35, 8.1, C.sky, 2.9, 3.3);
    portal(b, '9', 7, 0.35, 8.1, C.purple, 2.9, 3.3);
    b.sign('Kelas 7', -7, 3.98, 8.66, 3.1, 0.62, { bg: C.leaf }).sign('Kelas 8', 0, 3.98, 8.66, 3.1, 0.62, { bg: C.blue }).sign('Kelas 9', 7, 3.98, 8.66, 3.1, 0.62, { bg: C.violet });
    b.mark('npc:kubus', -3.5, 0.35, 8.6, 0.15);
    b.mark('pintu:academy', 0, 0, 13);
    lamp(b, -3.4, 12);
    lamp(b, 3.4, 12);
    planter(b, -14.6, 11.6, 2.2, [C.gold, C.coral, C.white]);
    planter(b, 14.6, 11.6, 2.2, [C.gold, C.coral, C.white]);
    // Menara angka bertumpuk di halaman.
    [['1', C.coral], ['2', C.gold], ['3', C.green]].forEach(([n, col], i) => {
      b.box(-11.4 + (i % 2) * 0.12, i * 1.2, 12.6, 1.2, 1.2, 1.2, col!, { bevel: 0.12 });
      b.sign(n!, -11.4 + (i % 2) * 0.12, i * 1.2 + 0.6, 13.215, 0.9, 0.9, { bg: 'transparent' });
    });
    b.box(11.4, 0, 12.6, 1.2, 1.2, 1.2, C.violet, { bevel: 0.12 }).box(12.75, 0, 12.6, 1.2, 1.2, 1.2, C.sky, { bevel: 0.12 }).box(12.05, 1.2, 12.6, 1.2, 1.2, 1.2, C.coral, { bevel: 0.12 });
    b.sign('+', 11.4, 0.6, 13.215, 0.9, 0.9, { bg: 'transparent' }).sign('×', 12.75, 0.6, 13.215, 0.9, 0.9, { bg: 'transparent' }).sign('π', 12.05, 1.8, 13.215, 0.9, 0.9, { bg: 'transparent' });
  });
}

function shop(b: WorldBuilder) {
  const { x, z } = place('shop');
  b.at('shop', x, z, -1, () => {
    b.box(0, 0, 0, 19, 0.35, 14, C.slab);
    const y = 0.35;
    // Dinding samping, belakang, dan etalase.
    b.box(0, y, -5.6, 17, 6.2, 1, '#FFE9DF').box(-8, y, -0.6, 1, 6.2, 11, '#FFE9DF').box(8, y, -0.6, 1, 6.2, 11, '#FFE9DF');
    b.box(-5.6, y, 4.6, 4, 0.9, 0.7, C.coral).box(5.6, y, 4.6, 4, 0.9, 0.7, C.coral);
    for (const s of [-1, 1]) {
      b.box(s * 3.2, y, 4.6, 0.8, 6.2, 0.9, C.wall).box(s * 7.8, y, 4.6, 0.9, 6.2, 0.9, C.wall);
      b.deco(s * 5.55, y + 0.95, 3.4, 4, 0.12, 2.2, C.gold);
      b.solid(s * 5.6, y, 3.4, 4, 5, 2.4);
      b.mark(`manekin:${s < 0 ? 1 : 2}`, s * 5.55, y + 1.05, 3.5);
    }
    b.box(0, y + 4.9, 4.6, 16.4, 1.4, 0.9, C.wall);
    b.box(0, y + 6.2, -0.5, 18.2, 0.6, 12.2, C.coral);
    // Atap berundak dan kaos raksasa.
    b.deco(0, y + 6.8, -0.5, 15, 0.7, 9.4, '#FFD3D9').deco(0, y + 7.5, -0.5, 11, 0.6, 6.4, C.coral);
    b.raw((lit) => {
      const shirt = polyShape([[-1.1, -1.7], [1.1, -1.7], [1.1, 0.35], [1.95, -0.25], [2.5, 0.65], [1.25, 1.65], [0.5, 1.65], [0, 1.3], [-0.5, 1.65], [-1.25, 1.65], [-2.5, 0.65], [-1.95, -0.25], [-1.1, 0.35]]);
      lit.extrude(shirt, 0.9, C.blue, { pos: [0, y + 10.1, 0.2], scale: 1.15 });
    });
    symbol(b, 'π', 0, y + 9.7, 0.82, 1.35, C.gold);
    // Tenda garis-garis.
    for (let i = 0; i < 12; i++) b.deco(-7.7 + i * 1.4, y + 4.35, 6.1, 1.4, 0.16, 2.6, i % 2 ? C.white : C.coral, { rot: [0.32, 0, 0], bevel: 0.03, shade: 0 });
    for (let i = 0; i < 12; i++) b.deco(-7.7 + i * 1.4, y + 3.65, 7.32, 1.4, 0.45, 0.1, i % 2 ? C.white : C.coral, { bevel: 0.03, shade: 0 });
    b.sign('AVATAR SHOP', 0, y + 5.62, 5.08, 11, 1, { bg: C.red });
    // Isi toko terlihat dari pintu.
    b.box(0, y, -3.6, 6.4, 1.1, 1.1, C.wood).deco(0, y + 1.1, -3.6, 6.8, 0.14, 1.4, C.wall);
    for (let i = 0; i < 5; i++) {
      b.deco(-5.6 + i * 2.8, y + 1.9, -5, 1.2, 1.4, 0.35, [C.violet, C.gold, C.green, C.sky, C.coral][i]!);
      b.deco(-5.6 + i * 2.8, y + 3.35, -5, 1.6, 0.1, 0.4, C.woodDark);
    }
    b.deco(0, y + 5.9, -0.5, 9, 0.12, 0.5, '#FFF0B8', { glow: true });
    b.deco(0, 0.35, 5.6, 4.6, 0.04, 2.6, C.gold, { bevel: 0 });
    b.mark('npc:vira', 0, y, -1.4);
    b.mark('pintu:shop', 0, 0, 9.4);
    b.mark('cermin', -10.6, 0, 6.4, 0.4);
    // Cermin Avatar Studio di luar toko.
    b.box(-11.2, 0, 5.4, 2.6, 0.3, 1.6, C.gold).box(-11.2, 0.3, 5.2, 2.3, 3.5, 0.3, C.gold, { bevel: 0.1 }).deco(-11.2, 0.55, 5.37, 1.9, 3, 0.06, '#D5F2FF', { glow: true, bevel: 0 });
    b.sign('Avatar Studio', -11.2, 4.2, 5.3, 2.7, 0.55, { bg: C.violet });
    lamp(b, -4.4, 9.6);
    lamp(b, 4.4, 9.6);
    planter(b, 10.9, 6.2, 2, ['#F59CC0', C.white, C.coral]);
  });
}

function arena(b: WorldBuilder) {
  const { x, z } = place('arena');
  b.at('arena', x, z, 1, () => {
    b.raw((lit) => {
      lit.cylinder(18.4, 18.8, 0.3, C.slab, { pos: [0, 0.15, 0], seg: 48 });
      lit.cylinder(12.4, 12.4, 0.06, '#4F6FE8', { pos: [0, 0.33, 0], seg: 48 });
      lit.torus(12.2, 0.14, C.white, { pos: [0, 0.36, 0], rot: flat, seg: 64 }).torus(5, 0.12, C.white, { pos: [0, 0.36, 0], rot: flat, seg: 48 });
    });
    b.solid(0, 0, 0, 26, 0.3, 26).solid(0, 0, 0, 34, 0.3, 14).solid(0, 0, 0, 14, 0.3, 34);
    // Tribun melingkar; celah di depan (+z) menjadi pintu masuk.
    const colors = [C.coral, C.gold, C.green, C.sky, C.purple];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      if (Math.cos(a) > 0.88) continue;
      const [sx, sz] = [Math.sin(a), Math.cos(a)];
      const rot = [0, a, 0] as const;
      b.deco(sx * 13.9, 0.3, sz * 13.9, 4.7, 1, 1.7, C.cool, { rot }).deco(sx * 15.5, 0.3, sz * 15.5, 5.2, 2, 1.7, C.stone, { rot }).deco(sx * 17.1, 0.3, sz * 17.1, 5.7, 3.4, 1.6, C.wall, { rot });
      b.deco(sx * 13.9, 1.3, sz * 13.9, 4.4, 0.14, 1.1, colors[i % 5]!, { rot }).deco(sx * 15.5, 2.3, sz * 15.5, 4.8, 0.14, 1.1, colors[(i + 2) % 5]!, { rot });
      b.deco(sx * 17.1, 3.7, sz * 17.1, 5.8, 0.4, 1.9, C.violet, { rot });
      // Tabrakan tribun didekati dengan kotak-kotak kecil.
      for (const [r, h, s] of [[13.9, 1, 2], [15.5, 2, 2.2], [17.1, 3.8, 2.2]] as const) for (const k of [-0.1, 0.05, 0.2]) b.solid(Math.sin(a + k) * r, 0.3, Math.cos(a + k) * r, s, h, s);
      if (i % 4 === 2) {
        b.deco(sx * 17.1, 4.1, sz * 17.1, 0.14, 3.4, 0.14, C.dark, { bevel: 0 }).deco(sx * 17.1 + Math.cos(a) * 0.75, 6, sz * 17.1 - Math.sin(a) * 0.75, 1.5, 1.3, 0.08, colors[i % 5]!, { rot, bevel: 0.02 });
      }
    }
    // Delapan podium pemain.
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const [px, pz] = [Math.sin(a) * 8.6, Math.cos(a) * 8.6];
      b.cyl(px, 0.3, pz, 1, 1.15, 0.55, [C.coral, C.gold, C.green, C.sky, C.purple, C.amber, C.teal, C.blue][i]!, { seg: 18 });
      b.raw((_, glow) => glow.torus(1.02, 0.05, C.white, { pos: [px, 0.87, pz], rot: flat, seg: 20 }));
    }
    // Konsol tengah.
    b.cyl(0, 0.3, 0, 1.5, 1.9, 0.5, C.violet, { seg: 20 }).cyl(0, 0.8, 0, 0.55, 0.75, 0.9, C.ink, { seg: 14 });
    b.raw((_, glow) => glow.torus(1.52, 0.07, C.teal, { pos: [0, 0.82, 0], rot: flat, seg: 28 }));
    b.mark('konsol', 0, 0.3, 0);
    b.mark('papan-skor', 0, 5.2, 0);
    // Gerbang masuk.
    for (const s of [-1, 1]) {
      b.box(s * 4.9, 0, 16.8, 1.9, 6.4, 1.9, C.violet).deco(s * 4.9, 6.4, 16.8, 2.3, 0.4, 2.3, C.gold);
      b.deco(s * 4.9, 0.8, 17.78, 1.1, 4.6, 0.06, C.teal, { glow: true, bevel: 0 });
    }
    b.box(0, 6.1, 16.8, 8.2, 1.9, 1.5, C.violet).deco(0, 8, 16.8, 9, 0.35, 1.9, C.gold);
    b.sign('MATH BATTLE', 0, 7.05, 17.57, 7.4, 1.35, { bg: C.ink, fg: C.gold });
    symbol(b, '+', -4.9, 7.7, 16.8, 1.3, C.coral);
    symbol(b, '×', 4.9, 7.7, 16.8, 1.3, C.sky);
    b.mark('pintu:arena', 0, 0, 20.4);
    b.mark('npc:dito', 3.1, 0.3, 11.4, 0.3);
    lamp(b, -7.6, 18.6);
    lamp(b, 7.6, 18.6);
  });
}

function hall(b: WorldBuilder) {
  const { x, z } = place('hall');
  b.at('hall', x, z, 0, () => {
    b.box(0, 0, 0, 18, 0.35, 13, C.slab).box(0, 0.35, -0.4, 16.6, 0.35, 11.4, C.wall);
    const y = 0.7;
    b.box(0, y, -5.4, 16, 6.4, 0.9, C.cool).box(-7.7, y, -2.6, 0.8, 6.4, 5.4, C.cool).box(7.7, y, -2.6, 0.8, 6.4, 5.4, C.cool);
    for (const cx of [-7.5, -3.9, 3.9, 7.5]) b.box(cx, y, 4, 1.1, 0.35, 1.1, C.stone).cyl(cx, y + 0.35, 4, 0.36, 0.42, 5.7, C.white, { seg: 12 });
    b.box(0, y + 6.05, -0.6, 17.4, 0.75, 11, C.wall);
    b.raw((lit, glow) => {
      lit.add(taperBox([12, 6], [17, 10.6], 1.5), C.amber, { pos: [0, y + 6.8, -0.6], shade: 0.2 });
      lit.add(taperBox([5, 2.6], [11.7, 5.7], 1.3), C.gold, { pos: [0, y + 8.3, -0.6], shade: 0.18 });
      glow.extrude(starShape(1.25), 0.4, '#FFE9A6', { pos: [0, y + 11, -0.6] });
      lit.cylinder(0.12, 0.12, 1, C.dark, { pos: [0, y + 9.9, -0.6], seg: 8 });
    });
    b.sign('LEADERBOARD HALL', 0, y + 6.43, 4.96, 11.5, 0.66, { bg: C.navy, fg: C.gold });
    // Podium tiga besar.
    b.box(0, y, -2.4, 3.2, 1.9, 2.6, C.gold).box(-3.3, y, -2.4, 3.1, 1.3, 2.5, '#C9D3E8').box(3.3, y, -2.4, 3.1, 0.85, 2.5, '#D08A52');
    b.sign('1', 0, y + 0.95, -1.08, 1.2, 1.2, { bg: 'transparent' }).sign('2', -3.3, y + 0.65, -1.13, 1, 1, { bg: 'transparent', fg: C.navy }).sign('3', 3.3, y + 0.42, -1.13, 0.75, 0.75, { bg: 'transparent' });
    b.mark('patung:1', 0, y + 1.9, -2.4).mark('patung:2', -3.3, y + 1.3, -2.4).mark('patung:3', 3.3, y + 0.85, -2.4);
    b.deco(0, y + 0.01, 1.6, 4, 0.05, 6, C.red, { bevel: 0.01 });
    b.mark('papan-peringkat', 0, y, 1.6);
    b.mark('pintu:hall', 0, 0, 9);
    lamp(b, -5.6, 8.2);
    lamp(b, 5.6, 8.2);
  });
}

function garden(b: WorldBuilder) {
  const { x, z } = place('garden');
  b.at('garden', x, z, 0, () => {
    // Gazebo.
    b.box(0, 0, 0, 7.4, 0.35, 7.4, C.wood);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) b.box(sx * 3.2, 0.35, sz * 3.2, 0.42, 3.5, 0.42, C.wall);
    b.box(0, 3.85, 0, 8.2, 0.32, 8.2, C.leaf);
    b.raw((lit) => {
      lit.add(taperBox([4.4, 4.4], [8, 8], 1.3), C.green, { pos: [0, 4.17, 0], shade: 0.2 });
      lit.add(taperBox([0.4, 0.4], [4.2, 4.2], 1.3), C.leaf, { pos: [0, 5.47, 0], shade: 0.2 });
      lit.sphere(0.3, C.gold, { pos: [0, 6.9, 0], seg: 10 });
    });
    for (const s of [-1, 1]) b.box(s * 3.2, 0.35, 0, 0.2, 0.9, 5.8, C.wood);
    b.box(0, 0.35, -3.2, 5.8, 0.9, 0.2, C.wood);
    b.mark('npc:poros', 0, 0.35, -0.8);
    b.sign('Taman Kuadran', 0, 4.02, 4.13, 3.8, 0.42, { bg: C.leaf });
    // Kolam ikan.
    b.box(9.8, 0, 2.6, 7.4, 0.42, 0.5, C.stone).box(9.8, 0, -3.2, 7.4, 0.42, 0.5, C.stone).box(6.3, 0, -0.3, 0.5, 0.42, 5.4, C.stone).box(13.3, 0, -0.3, 0.5, 0.42, 5.4, C.stone);
    b.deco(9.8, 0.06, -0.3, 6.6, 0.2, 5.4, C.sky, { glow: true, bevel: 0 });
    for (const [lx, lz, r] of [[8.3, -1.4, 0.55], [11.2, 0.7, 0.7], [10, -2, 0.42]] as const) b.raw((lit) => lit.cylinder(r, r, 0.07, C.leaf, { pos: [lx, 0.3, lz], seg: 10 }).box([0.26, 0.2, 0.26], '#F59CC0', { pos: [lx, 0.42, lz], bevel: 0.08 }));
    // Jam matahari dengan garis sudut.
    b.cyl(-8.6, 0, 0.6, 2.2, 2.4, 0.4, C.stone, { seg: 24 });
    b.raw((lit) => {
      for (let i = 0; i < 12; i++) lit.box([0.1, 0.03, i % 3 ? 0.5 : 0.9], i % 3 ? C.stoneDark : C.red, { pos: [-8.6 + Math.sin((i * Math.PI) / 6) * 1.7, 0.42, 0.6 + Math.cos((i * Math.PI) / 6) * 1.7], rot: [0, (i * Math.PI) / 6, 0], bevel: 0 });
      lit.extrude(polyShape([[0, 0], [1.5, 0], [0, 1.3]]), 0.12, C.gold, { pos: [-8.6, 0.4, 0.6], rot: [0, Math.PI / 2, 0] });
    });
    bench(b, -3.6, 7.2);
    bench(b, 3.6, 7.2);
    lamp(b, -5.4, 5.6);
    lamp(b, 5.4, 5.6);
    b.mark('pintu:garden', 0, 0, 8.6);
  });
}

function adventure(b: WorldBuilder) {
  // Jembatan kayu tepat di sumbu Y negatif.
  const z1 = 26.5;
  const z2 = 38.5;
  b.at('jembatan', 0, 0, 0, () => {
    b.solid(0, -0.45, (z1 + z2) / 2, 4.6, 0.6, z2 - z1);
    for (let i = 0; i <= 15; i++) b.deco(0, -0.03, z1 + 0.4 + i * 0.75, 4.6, 0.18, 0.66, i % 2 ? C.wood : '#A06C3B', { bevel: 0.03 });
    for (const s of [-1, 1]) {
      b.box(s * 2.3, 0.85, (z1 + z2) / 2, 0.18, 0.16, z2 - z1, C.rope, { solid: false });
      b.solid(s * 2.35, 0, (z1 + z2) / 2, 0.24, 1.1, z2 - z1);
      for (let i = 0; i <= 4; i++) b.box(s * 2.3, -1.6, z1 + 0.4 + i * 2.8, 0.32, 2.8, 0.32, C.woodDark, { solid: false });
    }
  });
  const { x, z } = place('adventure');
  b.at('petualangan', x, z, 0, () => {
    // Gerbang.
    for (const s of [-1, 1]) {
      b.box(s * 3.7, 0, -5.4, 1.2, 5.2, 1.2, C.woodDark).deco(s * 3.7, 5.2, -5.4, 1.6, 0.4, 1.6, C.leaf);
      b.deco(s * 3.7, 1.6, -4.76, 0.7, 0.7, 0.1, C.gold, { rot: [0, 0, Math.PI / 4] });
    }
    b.box(0, 4.5, -5.4, 8.8, 0.7, 0.8, C.wood);
    b.sign('ZONA PETUALANGAN', 0, 5.75, -5.4, 7.6, 1.15, { bg: C.leaf }).sign('ZONA PETUALANGAN', 0, 5.75, -5.44, 7.6, 1.15, { bg: C.leaf, yaw: Math.PI });
    b.mark('pintu:adventure', 0, 0, -7.4, Math.PI);
    b.mark('npc:raka', 3.4, 0, -1.4, -0.4 + Math.PI);
    // Perkemahan.
    b.raw((lit, glow) => {
      lit.within({ pos: [8.4, 0, 1.4], rot: [0, -0.6, 0] }, () => lit.extrude(polyShape([[-2, 0], [2, 0], [0, 2.7]]), 3.6, C.amber, { pos: [0, 0, 0] }).extrude(polyShape([[-0.75, 0], [0.75, 0], [0, 1.9]]), 0.1, C.ink, { pos: [0, 0, 1.82] }));
      for (let i = 0; i < 5; i++) lit.cylinder(0.13, 0.13, 1.5, C.woodDark, { pos: [5.2, 0.16, 4.4], rot: [Math.PI / 2 - 0.12, 0, (i * Math.PI) / 5], seg: 7 });
      for (let i = 0; i < 9; i++) lit.box([0.42, 0.32, 0.42], C.stoneDark, { pos: [5.2 + Math.sin(i * 0.7) * 1.05, 0.14, 4.4 + Math.cos(i * 0.7) * 1.05], rot: [0, i, 0], bevel: 0.1 });
      glow.cone(0.45, 1.1, '#FF8A1F', { pos: [5.2, 0.75, 4.4], seg: 6 }).cone(0.26, 0.7, '#FFE08A', { pos: [5.2, 0.6, 4.5], seg: 6 });
    });
    b.solid(8.4, 0, 1.4, 3.4, 2, 3.4).solid(5.2, 0, 4.4, 1.6, 0.6, 1.6);
    b.box(2.7, 0, 5.4, 2, 0.5, 0.6, C.wood).box(5.4, 0, 7.4, 2, 0.5, 0.6, C.wood);

    // Menara Pangkat Dua: pijakan melingkar bertuliskan 1, 2, 4, 8, ... 256.
    const [tx, tz] = [19.4, 12.4];
    b.cyl(tx, 0, tz, 2.1, 2.5, 9.6, C.cool, { seg: 16 }).deco(tx, 9.6, tz, 5.6, 0.4, 5.6, C.gold);
    b.solid(tx, 9.4, tz, 5.6, 0.6, 5.6);
    for (let i = 0; i < 9; i++) {
      const a = -0.6 + i * 0.86;
      const [px, pz] = [tx + Math.sin(a) * 4.4, tz + Math.cos(a) * 4.4];
      const col = [C.coral, C.gold, C.green, C.sky, C.purple][i % 5]!;
      b.box(px, i * 1.05 + 0.35, pz, 2.1, 0.5, 2.1, col, { bevel: 0.12 });
      b.sign(String(2 ** i), px, i * 1.05 + 0.865, pz, 1.4, 1.1, { bg: 'transparent', pitch: -Math.PI / 2 });
    }
    b.raw((lit) => {
      for (const s of [-1, 1]) lit.box([0.3, 2.6, 0.3], C.woodDark, { pos: [tx + s * 1.3, 11.3, tz], bevel: 0.05 });
      lit.box([3.4, 0.35, 0.6], C.woodDark, { pos: [tx, 12.7, tz], bevel: 0.08 });
      lit.cylinder(0.32, 0.72, 1, C.amber, { pos: [tx, 11.8, tz], seg: 14 }).cylinder(0.76, 0.76, 0.14, C.gold, { pos: [tx, 11.32, tz], seg: 14 }).sphere(0.17, C.dark, { pos: [tx, 11.18, tz], seg: 8 });
    });
    b.mark('lonceng', tx, 10, tz);
    b.sign('Menara Pangkat Dua', tx - 6.4, 1.7, tz - 2.4, 3.4, 0.8, { sub: 'Bunyikan loncengnya!', bg: C.violet, yaw: -0.5 });
    b.box(tx - 6.4, 0, tz - 2.5, 0.2, 1.4, 0.2, C.woodDark);

    // Reruntuhan bilangan.
    for (const [rx, rz, h] of [[-14, 3, 3.4], [-10.6, 1.4, 1.6], [-16.4, 6.4, 2.4], [-12.2, 7.2, 4.2]] as const) {
      b.box(rx, 0, rz, 1.5, 0.4, 1.5, C.stoneDark).cyl(rx, 0.4, rz, 0.48, 0.54, h, C.stone, { seg: 10 });
    }
    b.box(-13.1, 4.6, 5.1, 1, 0.6, 5, C.stone, { solid: false, rot: [0, 0.42, 0.04] });
    symbol(b, '=', -12.4, 1.1, 3.9, 1.6, C.gold);
    symbol(b, '+', -16.6, 0.9, 2, 1.3, C.coral);
  });
}

function lighthouse(b: WorldBuilder) {
  const { x, z } = place('lighthouse');
  // Dermaga dari pulau utama ke mercusuar.
  const [z1, z2] = [16.4, 35.5];
  b.at('dermaga', x, 0, 0, () => {
    b.solid(0, -0.45, (z1 + z2) / 2, 3.4, 0.6, z2 - z1);
    for (let i = 0; i <= 25; i++) b.deco(0, -0.03, z1 + 0.35 + i * 0.735, 3.4, 0.18, 0.64, i % 2 ? C.wood : '#A06C3B', { bevel: 0.03 });
    for (let i = 0; i <= 5; i++) for (const s of [-1, 1]) b.box(s * 1.75, -1.8, z1 + 0.6 + i * 3.6, 0.36, 2.8, 0.36, C.woodDark, { solid: false }).deco(s * 1.75, 0.95, z1 + 0.6 + i * 3.6, 0.42, 0.12, 0.42, C.white);
    // Perahu layar.
    b.raw((lit) => {
      for (const [bx, bz, col] of [[-5.4, 24, C.coral], [6, 29, C.sky]] as const) {
        lit.add(taperBox([2.2, 5], [1.3, 3.6], 1), C.woodDark, { pos: [bx, -1.35, bz], shade: 0.2 }).box([2.3, 0.18, 5.1], C.wall, { pos: [bx, -0.32, bz], bevel: 0.05 });
        lit.cylinder(0.07, 0.08, 4.8, C.woodDark, { pos: [bx, 2, bz], seg: 6 });
        lit.extrude(polyShape([[0.15, 0], [2.3, 0.2], [0.15, 3.9]]), 0.08, col, { pos: [bx, 0.3, bz], rot: [0, Math.PI / 2, 0] }).extrude(polyShape([[-0.15, 0.2], [-1.5, 0.3], [-0.15, 3.2]]), 0.08, C.white, { pos: [bx, 0.3, bz], rot: [0, Math.PI / 2, 0] });
      }
    });
  });
  b.at('mercusuar', x, z, 0, () => {
    b.cyl(0, 0, 0, 3.6, 4, 0.7, C.stone, { seg: 24 });
    let r = 2.5;
    for (let i = 0; i < 6; i++) {
      b.cyl(0, 0.7 + i * 2, 0, r - 0.2, r, 2, i % 2 ? C.red : C.wall, { seg: 20, shade: 0.06 });
      r -= 0.2;
    }
    b.deco(0, 12.7, 0, 4.2, 0.35, 4.2, C.ink);
    b.raw((lit, glow) => {
      glow.cylinder(0.85, 0.85, 1.6, '#FFF0B8', { pos: [0, 13.85, 0], seg: 14 });
      lit.cone(1.7, 1.5, C.red, { pos: [0, 15.4, 0], seg: 16, shade: 0.2 }).sphere(0.22, C.gold, { pos: [0, 16.25, 0], seg: 8 });
      for (let i = 0; i < 8; i++) lit.box([0.1, 0.8, 0.1], C.ink, { pos: [Math.sin((i * Math.PI) / 4) * 1.9, 13.4, Math.cos((i * Math.PI) / 4) * 1.9], bevel: 0 });
    });
    b.deco(0, 0.7, 2.42, 1.3, 2.3, 0.3, C.woodDark);
    b.mark('mercusuar', 0, 14, 0);
    b.mark('pintu:lighthouse', 0, 0, -7, Math.PI);
    b.box(-4.6, 0, -4.6, 0.2, 1.3, 0.2, C.woodDark);
    b.sign('Tinggi 16 m', -4.6, 1.7, -4.6, 2.6, 0.9, { sub: 'Berapa panjang bayangannya?', bg: C.deep, yaw: Math.PI });
  });
}

function roads(b: WorldBuilder) {
  b.at('jalan', 0, 0, 0, () => {
    for (const x of [-22, -29, 22, 29]) for (const s of [-1, 1]) if ((x / 7) % 2 > 0 === s > 0) lamp(b, x, s * 3.6);
    for (const z of [-20, -28]) for (const s of [-1, 1]) lamp(b, s * 3.6, z);
    for (const x of [-34, -18, 18, 34]) lamp(b, x, -20.6);
  });
}

let cached: WorldBuilder | null = null;
/** Seluruh bangunan dunia. Dihitung sekali. */
export function buildStructures(): WorldBuilder {
  if (cached) return cached;
  const b = new WorldBuilder();
  plaza(b);
  academy(b);
  shop(b);
  arena(b);
  hall(b);
  garden(b);
  adventure(b);
  lighthouse(b);
  roads(b);
  return (cached = b);
}
