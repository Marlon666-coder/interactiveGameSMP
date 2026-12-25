import { JUMP_SPEED } from '@/game/physics';
import { worldData } from '@/game/world';

const GRAVITY = 25;
/** Prediksi berhenti setelah selang ini kalau tidak ada kabar baru. */
const MAX_PREDICT = 1.6;

export type Packet = [x: number, y: number, z: number, yaw: number, vx: number, vz: number, flags: number];
export const FLAG_GROUNDED = 1;
export const FLAG_JUMP = 2;

const finite = (v: unknown, limit: number) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= limit;
/** Paket dari pemain lain tidak dipercaya begitu saja: bentuk dan batasnya diperiksa. */
export function readPacket(raw: unknown): Packet | null {
  if (!Array.isArray(raw) || raw.length !== 7) return null;
  const [x, y, z, yaw, vx, vz, flags] = raw as number[];
  if (!finite(x, 20000) || !finite(y, 5000) || !finite(z, 20000) || !finite(yaw, 2000) || !finite(vx, 200) || !finite(vz, 200) || !finite(flags, 7)) return null;
  return [x! / 100, y! / 100, z! / 100, yaw! / 100, vx! / 10, vz! / 10, flags!];
}
export const writePacket = ([x, y, z, yaw, vx, vz, flags]: Packet): number[] => [Math.round(x * 100), Math.round(y * 100), Math.round(z * 100), Math.round(yaw * 100), Math.round(vx * 10), Math.round(vz * 10), flags];

const angleDelta = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const damp = (k: number, dt: number) => 1 - Math.exp(-k * dt);

/** Posisi pemain lain: diprediksi dari paket terakhir lalu dihaluskan, jadi tetap mulus walau paketnya jarang. */
export class RemoteMotion {
  x = 0;
  y = 0;
  z = 0;
  yaw = 0;
  vy = 0;
  speed = 0;
  grounded = true;
  /** Sudah menerima posisi pertama. */
  known = false;
  lastAt = 0;
  private last: Packet = [0, 0, 0, 0, 0, 0, 1];

  receive(p: Packet, now: number) {
    this.last = p;
    this.lastAt = now;
    if (p[6] & FLAG_JUMP && this.grounded) {
      this.vy = JUMP_SPEED;
      this.grounded = false;
    }
    if (!this.known || Math.hypot(p[0] - this.x, p[2] - this.z) > 14) {
      [this.x, this.y, this.z, this.yaw] = p;
      this.known = true;
    }
  }
  get moving() {
    return Math.hypot(this.last[4], this.last[5]) > 0.4;
  }
  update(dt: number, now: number) {
    const [px, py, pz, pyaw, vx, vz, flags] = this.last;
    const age = Math.min(MAX_PREDICT, (now - this.lastAt) / 1000);
    const world = worldData().collision;
    let tx = px + vx * age;
    let tz = pz + vz * age;
    // Prediksi tidak boleh menembus bangunan.
    if (world.blocked(tx, this.y, tz)) [tx, tz] = [px, pz];
    const k = damp(9, dt);
    const [ox, oz] = [this.x, this.z];
    this.x += (tx - this.x) * k;
    this.z += (tz - this.z) * k;
    this.speed += (Math.hypot(this.x - ox, this.z - oz) / Math.max(dt, 1e-3) - this.speed) * damp(12, dt);
    this.yaw += angleDelta(this.yaw, pyaw) * damp(10, dt);

    const floor = Math.max(world.floorAt(this.x, this.z, Math.max(this.y, py) + 0.7), py - 6);
    if (!this.grounded) {
      this.vy -= GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.vy <= 0 && this.y <= floor) {
        this.y = floor;
        this.vy = 0;
        this.grounded = true;
      }
    } else {
      const goal = flags & FLAG_GROUNDED ? floor : py;
      this.y += (goal - this.y) * damp(14, dt);
    }
  }
}
