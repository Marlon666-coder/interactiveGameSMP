import * as THREE from 'three';

export type Vec3 = readonly [number, number, number];

/**
 * Kotak dengan tepi tumpul yang hanya memakai 24 titik dan 44 segitiga. Normal tiap sudut
 * mengikuti sisinya, jadi tepinya terlihat membulat halus tanpa banyak poligon.
 */
export function bevelBox(w: number, h: number, d: number, bevel = 0.05): THREE.BufferGeometry {
  const b = Math.min(bevel, w / 2, h / 2, d / 2);
  const [x, y, z] = [w / 2, h / 2, d / 2];
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  // Tiap sudut punya 3 titik: menghadap sumbu X, Y, dan Z.
  const v = (sx: number, sy: number, sz: number, axis: 0 | 1 | 2) => (((sx > 0 ? 1 : 0) * 4 + (sy > 0 ? 1 : 0) * 2 + (sz > 0 ? 1 : 0)) * 3 + axis);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    pos.push(sx * x, sy * (y - b), sz * (z - b), sx * (x - b), sy * y, sz * (z - b), sx * (x - b), sy * (y - b), sz * z);
    nor.push(sx, 0, 0, 0, sy, 0, 0, 0, sz);
  }
  const tri = (a: number, p: number, q: number, out: Vec3) => {
    // Pastikan urutan titik menghadap ke luar.
    const A = new THREE.Vector3().fromArray(pos, a * 3);
    const B = new THREE.Vector3().fromArray(pos, p * 3).sub(A);
    const C = new THREE.Vector3().fromArray(pos, q * 3).sub(A);
    if (B.cross(C).dot(new THREE.Vector3(...out)) >= 0) idx.push(a, p, q);
    else idx.push(a, q, p);
  };
  const quad = (a: number, p: number, q: number, r: number, out: Vec3) => {
    tri(a, p, q, out);
    tri(a, q, r, out);
  };
  for (const s of [-1, 1]) {
    quad(v(s, -1, -1, 0), v(s, 1, -1, 0), v(s, 1, 1, 0), v(s, -1, 1, 0), [s, 0, 0]);
    quad(v(-1, s, -1, 1), v(1, s, -1, 1), v(1, s, 1, 1), v(-1, s, 1, 1), [0, s, 0]);
    quad(v(-1, -1, s, 2), v(1, -1, s, 2), v(1, 1, s, 2), v(-1, 1, s, 2), [0, 0, s]);
    for (const t of [-1, 1]) {
      quad(v(s, t, -1, 0), v(s, t, 1, 0), v(s, t, 1, 1), v(s, t, -1, 1), [s, t, 0]);
      quad(v(s, -1, t, 0), v(s, 1, t, 0), v(s, 1, t, 2), v(s, -1, t, 2), [s, 0, t]);
      quad(v(-1, s, t, 1), v(1, s, t, 1), v(1, s, t, 2), v(-1, s, t, 2), [0, s, t]);
      for (const u of [-1, 1]) tri(v(s, t, u, 0), v(s, t, u, 1), v(s, t, u, 2), [s, t, u]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** Kotak yang ukuran atas dan bawahnya berbeda (rok, atap, cerobong). Alasnya di y = 0. */
export function taperBox(top: readonly [number, number], bottom: readonly [number, number], h: number): THREE.BufferGeometry {
  const [tx, tz] = [top[0] / 2, top[1] / 2];
  const [bx, bz] = [bottom[0] / 2, bottom[1] / 2];
  const g = new THREE.BoxGeometry(1, 1, 1);
  const at = g.getAttribute('position');
  for (let i = 0; i < at.count; i++) {
    const up = at.getY(i) > 0;
    at.setXYZ(i, Math.sign(at.getX(i)) * (up ? tx : bx), up ? h : 0, Math.sign(at.getZ(i)) * (up ? tz : bz));
  }
  g.computeVertexNormals();
  return g;
}

export interface Place {
  pos?: Vec3;
  rot?: Vec3;
  scale?: Vec3 | number;
  /** Menggelapkan bagian bawah bentuk (0-1) sebagai bayangan sudut murah. */
  shade?: number;
}

const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const p = new THREE.Vector3();
const s = new THREE.Vector3();
const n3 = new THREE.Matrix3();
const c = new THREE.Color();
const tmp = new THREE.Vector3();

/** Menggabungkan banyak bentuk berwarna menjadi satu geometri dengan warna per titik (satu draw call). */
export class MeshBuilder {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];
  private base = new THREE.Matrix4();

  get empty() {
    return this.idx.length === 0;
  }

  /** Transformasi tambahan untuk semua bentuk yang ditambahkan di dalam fn. */
  within(place: Place, fn: () => void) {
    const before = this.base.clone();
    this.base.multiply(this.matrix(place).clone());
    fn();
    this.base.copy(before);
  }

  private matrix({ pos = [0, 0, 0], rot = [0, 0, 0], scale = 1 }: Place) {
    p.set(...(pos as [number, number, number]));
    q.setFromEuler(e.set(...(rot as [number, number, number])));
    if (typeof scale === 'number') s.setScalar(scale);
    else s.set(...(scale as [number, number, number]));
    return m.compose(p, q, s);
  }

  add(geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation, place: Place = {}): this {
    const mat = this.base.clone().multiply(this.matrix(place));
    n3.getNormalMatrix(mat);
    c.set(color);
    const start = this.pos.length / 3;
    const gp = geometry.getAttribute('position');
    const gn = geometry.getAttribute('normal');
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < gp.count; i++) {
      tmp.fromBufferAttribute(gp, i).applyMatrix4(mat);
      this.pos.push(tmp.x, tmp.y, tmp.z);
      lo = Math.min(lo, tmp.y);
      hi = Math.max(hi, tmp.y);
      tmp.fromBufferAttribute(gn, i).applyMatrix3(n3).normalize();
      this.nor.push(tmp.x, tmp.y, tmp.z);
    }
    const shade = place.shade ?? 0;
    for (let i = 0; i < gp.count; i++) {
      const t = hi > lo ? (this.pos[(start + i) * 3 + 1]! - lo) / (hi - lo) : 1;
      const k = 1 - shade * (1 - t);
      this.col.push(c.r * k, c.g * k, c.b * k);
    }
    const flip = mat.determinant() < 0;
    const index = geometry.getIndex();
    const count = index ? index.count : gp.count;
    for (let i = 0; i < count; i += 3) {
      const a = index ? index.getX(i) : i;
      const b = index ? index.getX(i + 1) : i + 1;
      const d = index ? index.getX(i + 2) : i + 2;
      if (flip) this.idx.push(start + a, start + d, start + b);
      else this.idx.push(start + a, start + b, start + d);
    }
    return this;
  }

  /** Kotak bertepi tumpul. */
  box(size: Vec3, color: THREE.ColorRepresentation, place: Place & { bevel?: number } = {}): this {
    const bevel = place.bevel ?? Math.min(0.05, Math.min(...size) * 0.2);
    return this.add(bevel > 0 ? bevelBox(size[0], size[1], size[2], bevel) : new THREE.BoxGeometry(...size), color, place);
  }
  cylinder(rTop: number, rBottom: number, h: number, color: THREE.ColorRepresentation, place: Place & { seg?: number; open?: boolean } = {}): this {
    return this.add(new THREE.CylinderGeometry(rTop, rBottom, h, place.seg ?? 14, 1, place.open ?? false), color, place);
  }
  cone(r: number, h: number, color: THREE.ColorRepresentation, place: Place & { seg?: number } = {}): this {
    return this.add(new THREE.ConeGeometry(r, h, place.seg ?? 14), color, place);
  }
  sphere(r: number, color: THREE.ColorRepresentation, place: Place & { seg?: number } = {}): this {
    const seg = place.seg ?? 14;
    return this.add(new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7))), color, place);
  }
  torus(r: number, tube: number, color: THREE.ColorRepresentation, place: Place & { arc?: number; seg?: number } = {}): this {
    return this.add(new THREE.TorusGeometry(r, tube, 8, place.seg ?? 24, place.arc ?? Math.PI * 2), color, place);
  }
  /** Bentuk 2D yang diberi ketebalan, dipusatkan pada sumbu Z. */
  extrude(shape: THREE.Shape, depth: number, color: THREE.ColorRepresentation, place: Place = {}): this {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8 });
    g.translate(0, 0, -depth / 2);
    return this.add(g, color, place);
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    return g;
  }
}

/** Bentuk bintang bersudut n. */
export function starShape(r: number, points = 5, inner = 0.45): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const k = i % 2 ? r * inner : r;
    const a = Math.PI / 2 + (i * Math.PI) / points;
    if (i === 0) shape.moveTo(Math.cos(a) * k, Math.sin(a) * k);
    else shape.lineTo(Math.cos(a) * k, Math.sin(a) * k);
  }
  shape.closePath();
  return shape;
}
export function heartShape(r: number): THREE.Shape {
  const h = new THREE.Shape();
  h.moveTo(0, -r);
  h.bezierCurveTo(-r * 1.4, -r * 0.1, -r * 0.9, r * 0.95, 0, r * 0.35);
  h.bezierCurveTo(r * 0.9, r * 0.95, r * 1.4, -r * 0.1, 0, -r);
  return h;
}
export function polyShape(points: readonly (readonly [number, number])[]): THREE.Shape {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return shape;
}
