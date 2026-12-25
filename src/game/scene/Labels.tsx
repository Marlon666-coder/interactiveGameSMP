import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { FONT_BODY, FONT_TITLE, useFontsReady } from './Structures';

export interface TagSpec {
  title: string;
  /** Baris kecil, mis. "Level 4" atau "NPC". */
  sub?: string;
  tone?: 'player' | 'self' | 'npc' | 'bubble';
}
const TONE = {
  player: { bg: 'rgba(19,33,92,.86)', fg: '#FFFFFF', sub: '#BCCEFF' },
  self: { bg: 'rgba(255,197,36,.96)', fg: '#13215C', sub: '#13215C' },
  npc: { bg: 'rgba(255,255,255,.95)', fg: '#13215C', sub: '#4A5A94' },
  bubble: { bg: '#FFFFFF', fg: '#13215C', sub: '#4A5A94' },
};

function draw({ title, sub, tone = 'player' }: TagSpec) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  const bubble = tone === 'bubble';
  const big = bubble ? 40 : 38;
  const titleFont = bubble ? `600 ${big}px ${FONT_BODY}` : `700 ${big}px ${FONT_TITLE}`;
  const subFont = `600 26px ${FONT_BODY}`;
  g.font = titleFont;
  // Gelembung chat dipecah menjadi beberapa baris.
  const lines: string[] = [];
  if (bubble) {
    let line = '';
    for (const w of title.split(' ')) {
      if (line && g.measureText(`${line} ${w}`).width > 460) {
        lines.push(line);
        line = w;
      } else line = line ? `${line} ${w}` : w;
    }
    lines.push(line);
  } else lines.push(title);
  let w = Math.max(...lines.map((l) => g.measureText(l).width));
  g.font = subFont;
  if (sub) w = Math.max(w, g.measureText(sub).width);
  const padX = 24;
  const tail = bubble ? 20 : 0;
  c.width = Math.ceil(w + padX * 2);
  c.height = Math.ceil(lines.length * (big + 8) + (sub ? 32 : 0) + 22 + tail);
  const t = TONE[tone];
  g.fillStyle = t.bg;
  g.beginPath();
  g.roundRect(0, 0, c.width, c.height - tail, 14);
  g.fill();
  if (bubble) {
    g.beginPath();
    g.moveTo(c.width / 2 - 16, c.height - tail - 1);
    g.lineTo(c.width / 2 + 16, c.height - tail - 1);
    g.lineTo(c.width / 2, c.height);
    g.fill();
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = t.fg;
  g.font = titleFont;
  lines.forEach((l, i) => g.fillText(l, c.width / 2, 13 + (big + 8) * (i + 0.5)));
  if (sub) {
    g.font = subFont;
    g.fillStyle = t.sub;
    g.fillText(sub, c.width / 2, 13 + lines.length * (big + 8) + 13);
  }
  return c;
}

/** Papan nama atau gelembung chat yang selalu menghadap kamera. */
export function Tag({ y, scale = 1, ...spec }: TagSpec & { y: number; scale?: number }) {
  const ready = useFontsReady();
  const { title, sub, tone } = spec;
  const made = useMemo(() => {
    if (!ready) return null;
    const c = draw({ title, sub, tone });
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.generateMipmaps = false;
    map.minFilter = THREE.LinearFilter;
    const material = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false });
    return { map, material, w: c.width / 200, h: c.height / 200 };
  }, [ready, title, sub, tone]);
  useEffect(() => () => {
    made?.map.dispose();
    made?.material.dispose();
  }, [made]);
  if (!made) return null;
  return <sprite material={made.material} position={[0, y + (made.h * scale) / 2, 0]} scale={[made.w * scale, made.h * scale, 1]} renderOrder={tone === 'bubble' ? 12 : 10} />;
}
