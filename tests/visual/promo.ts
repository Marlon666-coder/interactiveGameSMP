/** Menyusun gambar deretan avatar untuk halaman depan dari model 3D yang sama dengan di permainan. */
import { DEFAULT_AVATAR } from '@/avatar/defaults';
import { avatarImage } from '@/avatar/thumbs';
import type { AvatarConfig } from '@/avatar/types';

const look = (o: Partial<AvatarConfig>): AvatarConfig => ({ ...DEFAULT_AVATAR, ...o });
const LINEUP: { a: AvatarConfig; x: number; s: number }[] = [
  { x: 150, s: 610, a: look({ build: 'ramping', skin: '#F2C39B', hair: 'rambut-kepang', hairColor: '#7A3E22', eyes: 'mata-berbinar', eyeColor: '#2C66D9', mouth: 'mulut-tawa', top: 'hoodie-kucing', topColor: '#F59CC0', bottom: 'rok-kotak', bottomColor: '#7C52EC', shoes: 'sepatu-lampu', shoesColor: '#F6F8FC', back: 'sayap-kupu', particle: 'partikel-kelopak' }) },
  { x: 375, s: 640, a: look({ skin: '#A56A42', hair: 'rambut-spiky', hairColor: '#F2A73B', eyes: 'mata-serius', mouth: 'mulut-nyengir', top: 'jaket-varsity', topColor: '#365CE8', bottom: 'celana-jogger', bottomColor: '#20242F', shoes: 'sepatu-kets', shoesColor: '#FFC524', head: 'headphone', headColor: '#EE4358', aura: 'aura-rumus' }) },
  { x: 600, s: 700, a: look({ build: 'kekar', skin: '#C68A5C', hair: 'rambut-rapi', eyes: 'mata-bintang', eyeColor: '#FFB000', mouth: 'mulut-senyum', top: 'zirah-kristal', topColor: '#43BAF0', bottom: 'celana-panjang', bottomColor: '#1B2E7A', shoes: 'sepatu-roket', shoesColor: '#F6F8FC', hat: 'mahkota-emas', hatColor: '#FFC524', back: 'sayap-cahaya', aura: 'aura-koordinat' }) },
  { x: 830, s: 630, a: look({ skin: '#E0A878', hair: 'kerudung-segiempat', hairColor: '#1BAF68', eyes: 'mata-ceria', mouth: 'mulut-senyum', top: 'jas-profesor', topColor: '#F6F8FC', bottom: 'rok-panjang', bottomColor: '#20242F', shoes: 'sepatu-kets', shoesColor: '#F6F8FC', glasses: 'kacamata-bulat', glassesColor: '#2A2F45', back: 'ransel-sekolah', backColor: '#F0A800' }) },
  { x: 1050, s: 610, a: look({ build: 'mungil', skin: '#FBD9BD', hair: 'rambut-kribo', hairColor: '#4A4F63', eyes: 'mata-kedip', mouth: 'mulut-kucing', top: 'baju-astronot', topColor: '#F6F8FC', bottom: 'celana-astronot', bottomColor: '#F6F8FC', shoes: 'sepatu-bot', shoesColor: '#FA6478', glasses: 'visor-neon', glassesColor: '#37E6C8', particle: 'partikel-bintang' }) },
];
const c = document.getElementById('c') as HTMLCanvasElement;
c.width = 1200;
c.height = 720;
const g = c.getContext('2d')!;
const sky = g.createLinearGradient(0, 0, 0, 720);
sky.addColorStop(0, '#6FC4FB');
sky.addColorStop(1, '#DDF4FF');
g.fillStyle = sky;
g.fillRect(0, 0, 1200, 720);
// Lantai kertas kotak-kotak dalam perspektif.
g.fillStyle = '#F8FBFF';
g.beginPath();
g.moveTo(0, 540);
g.lineTo(1200, 540);
g.lineTo(1200, 720);
g.lineTo(0, 720);
g.fill();
g.strokeStyle = '#BCD2F2';
g.lineWidth = 2;
for (let i = -24; i <= 24; i++) {
  g.beginPath();
  g.moveTo(600 + i * 62, 540);
  g.lineTo(600 + i * 150, 720);
  g.stroke();
}
for (const y of [540, 556, 578, 608, 650, 706]) {
  g.beginPath();
  g.moveTo(0, y);
  g.lineTo(1200, y);
  g.stroke();
}
for (const { a, x, s } of LINEUP) {
  const img = new Image();
  img.src = await avatarImage(a, 'full', 900);
  await img.decode();
  g.fillStyle = 'rgba(19,33,92,.16)';
  g.beginPath();
  g.ellipse(x, 642, s * 0.17, s * 0.035, 0, 0, Math.PI * 2);
  g.fill();
  g.drawImage(img, x - s / 2, 642 - s * 0.9, s, s);
}
document.title = 'siap';
