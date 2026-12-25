import { useOnline } from '@/multiplayer/store';
import { worldRoom } from '@/multiplayer/worldRoom';
import { live, useWorld } from './live';

/**
 * Jendela baca-saja untuk pengujian otomatis dan laporan masalah: tambahkan ?uji=1 di alamat.
 * Tidak memberi kuasa apa pun, karena posisi di layar tidak pernah memengaruhi hadiah.
 */
export function installDebug() {
  Object.assign(window, {
    mathverse: {
      aku: () => ({ x: live.body.x, y: live.body.y, z: live.body.z, speed: live.speed, coord: useWorld.getState().coord, fps: useWorld.getState().fps }),
      lain: () =>
        Object.values(useOnline.getState().players).map((p) => {
          const m = worldRoom.remotes.get(p.id);
          return { username: p.username, level: p.level, hat: p.avatar.hat, build: p.avatar.build, posisi: m?.known ? { x: m.x, y: m.y, z: m.z } : null };
        }),
      pindah: (x: number, z: number) => void (live.teleport = { x, y: 0, z, yaw: 0 }),
    },
  });
}
