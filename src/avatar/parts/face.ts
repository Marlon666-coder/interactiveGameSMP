import * as THREE from 'three';

type Ctx = CanvasRenderingContext2D;
/** Semua gambar memakai kanvas 256 x 256 dengan titik nol di tengah wajah (y ke bawah). */
const SIZE = 256;
const EX = 50;
const EY = 2;
const INK = '#2A2F45';

function ellipse(g: Ctx, x: number, y: number, rx: number, ry: number, fill: string) {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
}
function stroke(g: Ctx, color: string, width: number, path: () => void) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  path();
  g.stroke();
}
function heart(g: Ctx, x: number, y: number, r: number, fill: string) {
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(x, y + r);
  g.bezierCurveTo(x - r * 1.5, y - r * 0.05, x - r * 0.9, y - r * 1.1, x, y - r * 0.35);
  g.bezierCurveTo(x + r * 0.9, y - r * 1.1, x + r * 1.5, y - r * 0.05, x, y + r);
  g.fill();
}
function star(g: Ctx, x: number, y: number, r: number, fill: string) {
  g.fillStyle = fill;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * 0.48 : r;
    g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  g.closePath();
  g.fill();
}
const blush = (g: Ctx) => {
  for (const s of [-1, 1]) ellipse(g, s * 82, 38, 17, 10, 'rgba(240, 96, 120, .32)');
};
const closedEye = (g: Ctx, x: number, color: string) => stroke(g, color, 8, () => g.arc(x, EY - 6, 17, 0.2 * Math.PI, 0.8 * Math.PI));
/** Mata dasar dengan kilau putih. */
function dot(g: Ctx, x: number, color: string, rx = 15, ry = 23, y = EY) {
  ellipse(g, x, y, rx, ry, color);
  ellipse(g, x - rx * 0.3, y - ry * 0.42, rx * 0.36, ry * 0.26, '#FFFFFF');
}

type Eye = (g: Ctx, color: string, closed: boolean) => void;
const bothEyes = (draw: (g: Ctx, x: number, s: number, color: string) => void, blinks = true): Eye => (g, color, closed) => {
  for (const s of [-1, 1]) {
    if (closed && blinks) closedEye(g, s * EX, color);
    else draw(g, s * EX, s, color);
  }
};

const EYES: Record<string, Eye> = {
  'mata-bulat': bothEyes((g, x, _, c) => dot(g, x, c)),
  'mata-ceria': (g, c) => {
    for (const s of [-1, 1]) stroke(g, c, 10, () => g.arc(s * EX, EY + 11, 19, 1.12 * Math.PI, 1.88 * Math.PI));
    blush(g);
  },
  'mata-tenang': bothEyes((g, x, _, c) => {
    g.save();
    g.beginPath();
    g.rect(x - 30, EY - 5, 60, 40);
    g.clip();
    dot(g, x, c, 17, 21);
    g.restore();
    stroke(g, c, 8, () => {
      g.moveTo(x - 20, EY - 6);
      g.lineTo(x + 20, EY - 6);
    });
  }),
  'mata-serius': (g, c, closed) => {
    for (const s of [-1, 1]) {
      if (closed) closedEye(g, s * EX, c);
      else dot(g, s * EX, c, 14, 18, EY + 5);
      stroke(g, INK, 11, () => {
        g.moveTo(s * (EX - 25), EY - 18);
        g.lineTo(s * (EX + 23), EY - 32);
      });
    }
  },
  'mata-kedip': (g, c, closed) => {
    if (closed) closedEye(g, -EX, c);
    else dot(g, -EX, c);
    stroke(g, c, 9, () => {
      g.moveTo(EX + 18, EY - 13);
      g.lineTo(EX - 14, EY + 1);
      g.lineTo(EX + 18, EY + 13);
    });
    blush(g);
  },
  'mata-berbinar': (g, c, closed) => {
    for (const s of [-1, 1]) {
      const x = s * EX;
      if (closed) {
        closedEye(g, x, INK);
        continue;
      }
      ellipse(g, x, EY, 25, 31, INK);
      const iris = g.createLinearGradient(0, EY - 20, 0, EY + 28);
      iris.addColorStop(0, INK);
      iris.addColorStop(1, c);
      g.fillStyle = iris;
      g.beginPath();
      g.ellipse(x, EY + 3, 20, 25, 0, 0, Math.PI * 2);
      g.fill();
      ellipse(g, x - 7, EY - 12, 8.5, 10, '#FFFFFF');
      ellipse(g, x + 8, EY + 12, 4.5, 5.5, 'rgba(255,255,255,.85)');
      stroke(g, INK, 6, () => {
        g.moveTo(x + s * 21, EY - 18);
        g.lineTo(x + s * 32, EY - 27);
      });
    }
    blush(g);
  },
  'mata-ngantuk': (g, c) => {
    for (const s of [-1, 1]) {
      const x = s * EX;
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, EY, 14, 0, Math.PI);
      g.fill();
      stroke(g, c, 8, () => {
        g.moveTo(x - 21, EY);
        g.lineTo(x + 21, EY);
      });
      stroke(g, 'rgba(60, 40, 90, .35)', 5, () => g.arc(x, EY + 8, 20, 0.28 * Math.PI, 0.72 * Math.PI));
    }
  },
  'mata-pusing': (g, c) => {
    for (const s of [-1, 1])
      stroke(g, c, 6.5, () => {
        for (let i = 0; i <= 46; i++) {
          const a = i * 0.37;
          const r = 2 + i * 0.52;
          g.lineTo(s * EX + Math.cos(a) * r * s, EY + Math.sin(a) * r);
        }
      });
  },
  'mata-hati': (g, c) => {
    for (const s of [-1, 1]) {
      heart(g, s * EX, EY - 1, 23, c);
      ellipse(g, s * EX - 9, EY - 9, 5, 4, 'rgba(255,255,255,.8)');
    }
    blush(g);
  },
  'mata-bintang': (g, c) => {
    for (const s of [-1, 1]) {
      star(g, s * EX, EY, 32, INK);
      star(g, s * EX, EY, 25, c);
      star(g, s * EX - 3, EY - 4, 10, '#FFF6D0');
    }
  },
};

const MY = 58;
const DARK = '#7A1F33';
/** Mulut terbuka berbentuk D dengan lidah. */
function openMouth(g: Ctx, w: number, h: number, teeth = true) {
  g.save();
  g.beginPath();
  g.moveTo(-w, MY - 10);
  g.lineTo(w, MY - 10);
  g.bezierCurveTo(w, MY + h, -w, MY + h, -w, MY - 10);
  g.closePath();
  g.fillStyle = DARK;
  g.fill();
  g.clip();
  ellipse(g, 0, MY + h * 0.72, w * 0.62, h * 0.42, '#F0607C');
  if (teeth) {
    g.fillStyle = '#FFFFFF';
    g.fillRect(-w, MY - 10, w * 2, 9);
  }
  g.restore();
}

const MOUTHS: Record<string, (g: Ctx) => void> = {
  'mulut-senyum': (g) => stroke(g, INK, 8, () => g.arc(0, MY - 18, 27, 0.2 * Math.PI, 0.8 * Math.PI)),
  'mulut-tawa': (g) => openMouth(g, 34, 34),
  'mulut-datar': (g) => stroke(g, INK, 8, () => { g.moveTo(-20, MY); g.lineTo(20, MY); }),
  'mulut-nyengir': (g) => {
    g.beginPath();
    g.moveTo(-24, MY + 3);
    g.quadraticCurveTo(8, MY + 14, 36, MY - 16);
    g.quadraticCurveTo(32, MY + 27, -4, MY + 19);
    g.quadraticCurveTo(-20, MY + 15, -24, MY + 3);
    g.closePath();
    g.fillStyle = '#FFFFFF';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 6;
    g.lineJoin = 'round';
    g.stroke();
  },
  'mulut-kaget': (g) => {
    ellipse(g, 0, MY + 3, 14, 18, DARK);
    ellipse(g, 0, MY + 12, 8, 7, '#F0607C');
  },
  'mulut-cemberut': (g) => stroke(g, INK, 8, () => g.arc(0, MY + 24, 25, 1.22 * Math.PI, 1.78 * Math.PI)),
  'mulut-melet': (g) => {
    stroke(g, INK, 8, () => g.arc(0, MY - 22, 30, 0.18 * Math.PI, 0.82 * Math.PI));
    g.fillStyle = '#F0607C';
    g.beginPath();
    g.roundRect(-2, MY + 4, 25, 27, [2, 2, 12, 12]);
    g.fill();
    stroke(g, '#C93B58', 3.5, () => { g.moveTo(10.5, MY + 8); g.lineTo(10.5, MY + 20); });
  },
  'mulut-kucing': (g) => {
    stroke(g, INK, 7.5, () => {
      g.arc(-14, MY - 8, 14, 0.05 * Math.PI, 0.95 * Math.PI);
      g.moveTo(28, MY - 6);
      g.arc(14, MY - 8, 14, 0.05 * Math.PI, 0.95 * Math.PI);
    });
    g.fillStyle = '#F0607C';
    g.beginPath();
    g.moveTo(-8, MY - 16);
    g.lineTo(8, MY - 16);
    g.lineTo(0, MY - 7);
    g.fill();
  },
  'mulut-kelinci': (g) => {
    stroke(g, INK, 8, () => g.arc(0, MY - 24, 31, 0.18 * Math.PI, 0.82 * Math.PI));
    g.fillStyle = '#FFFFFF';
    g.strokeStyle = INK;
    g.lineWidth = 4;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.roundRect(s > 0 ? 0 : -15, MY + 5, 15, 19, 3);
      g.fill();
      g.stroke();
    }
  },
  'mulut-kumis': (g) => {
    g.fillStyle = '#4A3428';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(0, MY - 18);
      g.bezierCurveTo(s * 18, MY - 32, s * 40, MY - 16, s * 58, MY - 24);
      g.bezierCurveTo(s * 50, MY + 4, s * 18, MY + 5, 0, MY - 5);
      g.fill();
    }
    stroke(g, INK, 6, () => g.arc(0, MY + 2, 14, 0.2 * Math.PI, 0.8 * Math.PI));
  },
};

/** Kulit gelap membutuhkan garis terang tipis di sekitar mata dan mulut supaya ekspresinya tetap terbaca. */
export function isDarkSkin(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
  return r * 0.299 + g * 0.587 + b * 0.114 < 96;
}

/** Menggambar wajah ke kanvas. Dipakai juga oleh avatar 2D cadangan. */
export function drawFace(g: Ctx, eyes: string, eyeColor: string, mouth: string, closed = false, dark = false) {
  g.save();
  g.translate(SIZE / 2, SIZE / 2);
  if (dark) {
    g.shadowColor = 'rgba(255, 226, 200, .85)';
    g.shadowBlur = 7;
  }
  (EYES[eyes] ?? EYES['mata-bulat']!)(g, eyeColor, closed);
  (MOUTHS[mouth] ?? MOUTHS['mulut-senyum']!)(g);
  g.restore();
}

export interface FaceMaterials {
  open: THREE.Material;
  closed: THREE.Material;
}
const cache = new Map<string, FaceMaterials>();

/** Material wajah (mata terbuka dan tertutup), dibagi antar-avatar yang wajahnya sama. */
export function faceMaterials(eyes: string, eyeColor: string, mouth: string, skin: string): FaceMaterials {
  const dark = isDarkSkin(skin);
  const key = `${eyes}|${eyeColor}|${mouth}|${dark}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const make = (closed: boolean) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    drawFace(canvas.getContext('2d')!, eyes, eyeColor, mouth, closed, dark);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  };
  const made = { open: make(false), closed: make(true) };
  cache.set(key, made);
  return made;
}
