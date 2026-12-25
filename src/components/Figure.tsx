import type { ReactNode } from 'react';
import { fmt } from '@/math/format';
import type { Figure as Fig } from '@/math/types';

const INK = '#13215C';
const SOFT = '#4A5A94';
const GRID = '#D3E0F6';
const LINE = '#365CE8';
const FILL = '#E3ECFF';
const RED = '#E83F57';
/** Palet kategori yang lolos uji buta warna; setiap bagian tetap diberi label langsung. */
const SERIES = ['#365CE8', '#E0901A', '#1B9E6B', '#B45BD6', '#E8566E'];

/** Teks gambar. Huruf tunggal yang berperan sebagai variabel ditulis miring seperti di soal. */
function T({ x, y, children, anchor = 'middle', size = 14, color = INK, weight = 500, halo }: { x: number; y: number; children: string; anchor?: 'start' | 'middle' | 'end'; size?: number; color?: string; weight?: number; halo?: boolean }) {
  const parts = children.split(/(?<![a-zA-Z])(?<!\d )([a-z])(?![a-zA-Z])/);
  return (
    <text x={x} y={y} textAnchor={anchor} dominantBaseline="central" fontSize={size} fill={color} fontWeight={weight} fontFamily='"Lexend Variable", sans-serif' {...(halo ? { stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round', paintOrder: 'stroke' } : {})}>
      {parts.map((p, i) =>
        i % 2 ? (
          <tspan key={i} fontFamily='"STIX Two Text", serif' fontStyle="italic" fontSize={size * 1.2}>
            {p}
          </tspan>
        ) : (
          p
        ),
      )}
    </text>
  );
}
const Svg = ({ w, h, max = w, children }: { w: number; h: number; max?: number; children: ReactNode }) => (
  <svg viewBox={`0 0 ${w} ${h}`} className="mx-auto block h-auto w-full" style={{ maxWidth: max }} role="img">
    {children}
  </svg>
);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

function axisFor(values: number[]) {
  const top = Math.max(...values);
  const g = values.every(Number.isInteger) ? values.reduce(gcd) : 1;
  // Garis bantu tepat di kelipatan yang dipakai data supaya nilainya bisa dibaca dari sumbu.
  if (g > 1 && top / g <= 14) return { step: g, max: top + g, exact: true, every: top / g > 8 ? 2 : 1 };
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find((s) => top / s <= 6) ?? 1000;
  return { step, max: Math.ceil((top + step * 0.4) / step) * step, exact: false, every: 1 };
}

function Chart({ fig }: { fig: Extract<Fig, { k: 'bars' | 'line' }> }) {
  const { step, max, exact, every } = axisFor(fig.values);
  const [W, H, L, B, TOP] = [380, 236, 38, 34, fig.title ? 34 : 14];
  const y = (v: number) => H - B - (v / max) * (H - B - TOP);
  const slot = (W - L - 8) / fig.values.length;
  const x = (i: number) => L + slot * (i + 0.5);
  const ticks = Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
  const bw = Math.min(40, slot * 0.58);
  return (
    <Svg w={W} h={H} max={440}>
      {fig.title && <T x={L} y={13} anchor="start" size={13.5} weight={600}>{fig.title}</T>}
      {ticks.map((t, i) => (
        <g key={t}>
          <line x1={L} x2={W - 6} y1={y(t)} y2={y(t)} stroke={t ? GRID : SOFT} strokeWidth={t ? 1 : 1.5} />
          {i % every === 0 && <T x={L - 7} y={y(t)} anchor="end" size={12} color={SOFT}>{fmt(t)}</T>}
        </g>
      ))}
      {fig.k === 'line' && <polyline points={fig.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={LINE} strokeWidth={2.5} strokeLinejoin="round" />}
      {fig.values.map((v, i) => (
        <g key={i}>
          {fig.k === 'bars' ? (
            <path d={`M${x(i) - bw / 2} ${y(0)}V${y(v) + 4}q0-4 4-4h${bw - 8}q4 0 4 4V${y(0)}z`} fill={LINE} />
          ) : (
            <circle cx={x(i)} cy={y(v)} r={4.5} fill={LINE} stroke="#fff" strokeWidth={2} />
          )}
          {(!exact || fig.k === 'line') && <T x={x(i)} y={y(v) - 12} size={12.5} weight={600} halo>{fmt(v)}</T>}
          <T x={x(i)} y={H - B + 15} size={slot < 58 ? 11 : 12.5}>{fig.labels[i]!}</T>
        </g>
      ))}
    </Svg>
  );
}

function Pie({ fig }: { fig: Extract<Fig, { k: 'pie' }> }) {
  const total = fig.parts.reduce((a, p) => a + p.value, 0);
  const [cx, cy, r] = [190, 112, 78];
  let from = -Math.PI / 2;
  return (
    <Svg w={380} h={224} max={420}>
      {fig.parts.map((p, i) => {
        const to = from + (p.value / total) * Math.PI * 2;
        const mid = (from + to) / 2;
        const at = (a: number, k: number) => [cx + Math.cos(a) * k, cy + Math.sin(a) * k] as const;
        const [x1, y1] = at(from, r);
        const [x2, y2] = at(to, r);
        const [lx, ly] = at(mid, r + 14);
        const right = Math.cos(mid) >= 0;
        const d = `M${cx} ${cy}L${x1} ${y1}A${r} ${r} 0 ${to - from > Math.PI ? 1 : 0} 1 ${x2} ${y2}z`;
        from = to;
        return (
          <g key={p.label}>
            <path d={d} fill={SERIES[i % SERIES.length]} stroke="#fff" strokeWidth={2} strokeLinejoin="round" />
            <T x={lx} y={ly - 8} anchor={right ? 'start' : 'end'} size={13}>{p.label}</T>
            {p.text && <T x={lx} y={ly + 9} anchor={right ? 'start' : 'end'} size={14} weight={700} color={p.text === '?' ? RED : INK}>{p.text}</T>}
          </g>
        );
      })}
    </Svg>
  );
}

function Plane({ fig }: { fig: Extract<Fig, { k: 'plane' }> }) {
  const R = fig.range ?? 6;
  const S = 320;
  const pad = 14;
  const u = (S - pad * 2) / (R * 2);
  const X = (x: number) => S / 2 + x * u;
  const Y = (y: number) => S / 2 - y * u;
  const every = R > 7 ? 2 : 1;
  const curve: string[] = [];
  if (fig.parabola) {
    const { a, b, c } = fig.parabola;
    for (let x = -R; x <= R; x += 0.1) {
      const y = a * x * x + b * x + c;
      if (Math.abs(y) <= R + 0.6) curve.push(`${X(x).toFixed(1)},${Y(y).toFixed(1)}`);
    }
  }
  return (
    <Svg w={S} h={S} max={330}>
      <defs>
        <clipPath id="bidang">
          <rect x={pad} y={pad} width={S - pad * 2} height={S - pad * 2} />
        </clipPath>
      </defs>
      {Array.from({ length: R * 2 + 1 }, (_, i) => i - R).map((i) => (
        <g key={i} stroke={GRID}>
          <line x1={X(i)} x2={X(i)} y1={pad} y2={S - pad} />
          <line y1={Y(i)} y2={Y(i)} x1={pad} x2={S - pad} />
        </g>
      ))}
      <path d={`M${pad - 8} ${S / 2}H${S - pad + 8}m-6-4 6 4-6 4M${S / 2} ${S - pad + 8}V${pad - 8}m-4 6 4-6 4 6`} fill="none" stroke={INK} strokeWidth={1.6} />
      <T x={S - 8} y={S / 2 - 13} size={13} weight={600}>X</T>
      <T x={S / 2 + 14} y={9} size={13} weight={600}>Y</T>
      {Array.from({ length: R * 2 + 1 }, (_, i) => i - R)
        .filter((i) => i !== 0 && i % every === 0)
        .map((i) => (
          <g key={i}>
            <T x={X(i) - (i < 0 ? 3 : 0)} y={S / 2 + 10} size={9.5} color={SOFT} halo>{fmt(i)}</T>
            <T x={S / 2 - 6} y={Y(i)} anchor="end" size={9.5} color={SOFT} halo>{fmt(i)}</T>
          </g>
        ))}
      <g clipPath="url(#bidang)">
        {fig.polys?.map((p, i) => <polygon key={i} points={p.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')} fill={LINE} fillOpacity={0.16} stroke={LINE} strokeWidth={2.4} strokeLinejoin="round" />)}
        {fig.lines?.map((l, i) => <line key={i} x1={X(-R - 1)} y1={Y(l.m * (-R - 1) + l.c)} x2={X(R + 1)} y2={Y(l.m * (R + 1) + l.c)} stroke={LINE} strokeWidth={2.4} />)}
        {curve.length > 0 && <polyline points={curve.join(' ')} fill="none" stroke={LINE} strokeWidth={2.6} strokeLinejoin="round" />}
      </g>
      {fig.points?.map((p, i) => (
        <g key={i}>
          <circle cx={X(p.x)} cy={Y(p.y)} r={5} fill={RED} stroke="#fff" strokeWidth={1.6} />
          {p.label && <T x={X(p.x) + 12} y={Y(p.y) - 11} size={14} weight={700} halo>{p.label}</T>}
        </g>
      ))}
    </Svg>
  );
}

function NumberLine({ fig }: { fig: Extract<Fig, { k: 'numberline' }> }) {
  const W = 420;
  const x = (v: number) => 22 + ((v - fig.from) / (fig.to - fig.from)) * (W - 44);
  const span = fig.to - fig.from;
  const labelled = span > 20 ? 4 : span > 12 ? 2 : 1;
  return (
    <Svg w={W} h={70} max={520}>
      <path d={`M6 40H${W - 6}m-7-4.500 7 4.500-7 4.500M13 35.500 6 40l7 4.500`} fill="none" stroke={INK} strokeWidth={1.6} />
      {Array.from({ length: span + 1 }, (_, i) => fig.from + i).map((v) => (
        <g key={v}>
          <line x1={x(v)} x2={x(v)} y1={v % labelled ? 37 : 34} y2={v % labelled ? 43 : 46} stroke={v === 0 ? INK : SOFT} strokeWidth={v === 0 ? 2 : 1} />
          {v % labelled === 0 && <T x={x(v)} y={58} size={12} color={SOFT}>{fmt(v)}</T>}
        </g>
      ))}
      {fig.marks.map((m) => (
        <g key={m}>
          <circle cx={x(m)} cy={40} r={5.5} fill={RED} stroke="#fff" strokeWidth={1.6} />
          <T x={x(m)} y={20} size={14} weight={700}>{fmt(m)}</T>
        </g>
      ))}
    </Svg>
  );
}

const rad = (d: number) => (d * Math.PI) / 180;
function arc(cx: number, cy: number, r: number, from: number, to: number) {
  const p = (d: number) => `${(cx + Math.cos(rad(d)) * r).toFixed(1)} ${(cy - Math.sin(rad(d)) * r).toFixed(1)}`;
  return `M${p(from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 0 ${p(to)}`;
}
function Angles({ fig }: { fig: Extract<Fig, { k: 'angles' }> }) {
  const { deg, labels, mode } = fig;
  const line = { stroke: INK, strokeWidth: 2.2, strokeLinecap: 'round' as const };
  const label = (cx: number, cy: number, from: number, to: number, r: number, text: string | undefined, i: number, rr = 24) => {
    if (!text) return null;
    const mid = rad((from + to) / 2);
    // Label panjang di sudut sempit dijauhkan supaya tidak menimpa garis.
    r = Math.max(r, Math.min(118, (text.length * 5 + 10) / Math.max(0.2, Math.sin(rad((to - from) / 2)))));
    return (
      <g key={i}>
        <path d={arc(cx, cy, rr, from, to)} fill="none" stroke={text === 'x' ? RED : LINE} strokeWidth={2} />
        <T x={cx + Math.cos(mid) * r} y={cy - Math.sin(mid) * r} size={15} weight={600} color={text === 'x' ? RED : INK} halo>{text}</T>
      </g>
    );
  };
  if (mode === 'straight' || mode === 'right') {
    const [cx, cy, len] = mode === 'straight' ? [180, 128, 158] : [70, 160, 150];
    const end = mode === 'straight' ? 180 : 90;
    return (
      <Svg w={mode === 'straight' ? 360 : 250} h={mode === 'straight' ? 146 : 176} max={mode === 'straight' ? 380 : 260}>
        {mode === 'straight' ? <line x1={cx - len} x2={cx + len} y1={cy} y2={cy} {...line} /> : <path d={`M${cx} ${cy - len}V${cy}H${cx + len}`} fill="none" {...line} />}
        <line x1={cx} y1={cy} x2={cx + Math.cos(rad(deg)) * len * 0.8} y2={cy - Math.sin(rad(deg)) * len * 0.8} {...line} />
        {label(cx, cy, 0, deg, mode === 'right' ? 74 : 66, labels[0], 0, 30)}
        {label(cx, cy, deg, end, mode === 'right' ? 78 : 66, labels[1], 1, 38)}
        <circle cx={cx} cy={cy} r={3.5} fill={INK} />
      </Svg>
    );
  }
  if (mode === 'cross') {
    const [cx, cy] = [180, 95];
    const d = Math.max(35, Math.min(145, deg));
    const half = 150;
    const dx = Math.cos(rad(d)) * 92;
    const dy = Math.sin(rad(d)) * 88;
    const bounds = [[0, d], [d, 180], [180, 180 + d], [180 + d, 360]] as const;
    return (
      <Svg w={360} h={190} max={360}>
        <line x1={cx - half} x2={cx + half} y1={cy} y2={cy} {...line} />
        <line x1={cx - dx} y1={cy + dy} x2={cx + dx} y2={cy - dy} {...line} />
        {bounds.map(([a, b], i) => label(cx, cy, a, b, 62, labels[i], i, 24))}
      </Svg>
    );
  }
  // Dua garis sejajar dipotong satu garis.
  const [y1, y2, mid] = [62, 158, 190];
  const run = Math.cos(rad(deg)) / Math.sin(rad(deg));
  const xAt = (y: number) => mid + ((y1 + y2) / 2 - y) * run;
  const bounds = [[0, deg], [deg, 180], [180, 180 + deg], [180 + deg, 360]] as const;
  return (
    <Svg w={380} h={220} max={390}>
      {[y1, y2].map((y) => (
        <g key={y}>
          <line x1={16} x2={364} y1={y} y2={y} {...line} />
          <path d={`M330 ${y - 5}l8 5-8 5`} fill="none" stroke={INK} strokeWidth={2} />
        </g>
      ))}
      <line x1={xAt(8)} y1={8} x2={xAt(212)} y2={212} {...line} />
      {[y1, y2].map((y, k) =>
        bounds.map(([a, b], i) => {
          const text = labels[k * 4 + i];
          if (!text) return null;
          const [sx, sy] = [i === 0 || i === 3 ? 1 : -1, i < 2 ? -1 : 1];
          return (
            <g key={k * 4 + i}>
              <path d={arc(xAt(y), y, 17, a, b)} fill="none" stroke={text === 'x' ? RED : LINE} strokeWidth={2} />
              <T x={xAt(y) + sx * 32} y={y + sy * 17} anchor={sx > 0 ? 'start' : 'end'} size={15} weight={600} color={text === 'x' ? RED : INK} halo>{text}</T>
            </g>
          );
        }),
      )}
    </Svg>
  );
}

function Clock({ fig }: { fig: Extract<Fig, { k: 'clock' }> }) {
  const hand = (deg: number, len: number, w: number, c: string) => <line x1={100} y1={100} x2={100 + Math.sin(rad(deg)) * len} y2={100 - Math.cos(rad(deg)) * len} stroke={c} strokeWidth={w} strokeLinecap="round" />;
  return (
    <Svg w={200} h={200} max={200}>
      <circle cx={100} cy={100} r={92} fill="#fff" stroke={INK} strokeWidth={4} />
      {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
        <T key={n} x={100 + Math.sin(rad(n * 30)) * 74} y={100 - Math.cos(rad(n * 30)) * 74} size={16} weight={600}>{String(n)}</T>
      ))}
      {hand((fig.hour % 12) * 30 + fig.minute / 2, 44, 6, INK)}
      {hand(fig.minute * 6, 60, 4, RED)}
      <circle cx={100} cy={100} r={5} fill={INK} />
    </Svg>
  );
}

function Poly({ fig }: { fig: Extract<Fig, { k: 'poly' }> }) {
  const xs = fig.pts.map((p) => p[0]);
  const ys = fig.pts.map((p) => p[1]);
  const [w, h] = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
  const k = Math.min(250 / w, 190 / h);
  const longest = Math.max(3, ...(fig.sides ?? []).map((t) => t?.length ?? 0));
  const padX = 24 + longest * 7.6;
  const padY = 36;
  const W = w * k + padX * 2;
  const H = h * k + padY * 2;
  const X = (x: number) => padX + (x - Math.min(...xs)) * k;
  const Y = (y: number) => H - padY - (y - Math.min(...ys)) * k;
  const P = fig.pts.map(([x, y]) => [X(x), Y(y)] as const);
  const cx = P.reduce((a, p) => a + p[0], 0) / P.length;
  const cy = P.reduce((a, p) => a + p[1], 0) / P.length;
  // Arah luar sisi dihitung dari orientasi poligon supaya benar juga untuk bangun cekung.
  const area = P.reduce((a, p, i) => a + p[0] * P[(i + 1) % P.length]![1] - P[(i + 1) % P.length]![0] * p[1], 0);
  return (
    <Svg w={W} h={H} max={Math.min(380, W * 1.1)}>
      <polygon points={P.map((p) => p.join(',')).join(' ')} fill={FILL} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      {fig.right?.map((i) => {
        const p = P[i]!;
        const unit = (q: readonly [number, number]) => {
          const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
          return [((q[0] - p[0]) / d) * 13, ((q[1] - p[1]) / d) * 13] as const;
        };
        const a = unit(P[(i + 1) % P.length]!);
        const b = unit(P[(i + P.length - 1) % P.length]!);
        return <path key={i} d={`M${p[0] + a[0]} ${p[1] + a[1]}l${b[0]} ${b[1]}l${-a[0]} ${-a[1]}`} fill="none" stroke={RED} strokeWidth={1.8} />;
      })}
      {fig.extra?.map((e, i) => {
        const [x1, y1, x2, y2] = [X(e.from[0]), Y(e.from[1]), X(e.to[0]), Y(e.to[1])];
        // Dua diagonal yang berpotongan: label digeser dari tengah supaya tidak bertumpuk.
        const t = (fig.extra?.length ?? 0) > 1 ? 0.28 : 0.5;
        const vertical = Math.abs(x2 - x1) < Math.abs(y2 - y1);
        const wide = (e.label?.length ?? 0) * 4 + 8;
        return (
          <g key={i}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={e.dashed ? SOFT : INK} strokeWidth={2} strokeDasharray={e.dashed ? '6 5' : undefined} />
            {e.ends?.[0] && <T x={x1 - (vertical ? 0 : 14)} y={y1 + (vertical ? 15 : 0)} weight={700}>{e.ends[0]}</T>}
            {e.ends?.[1] && <T x={x2 + (vertical ? 0 : 14)} y={y2} weight={700}>{e.ends[1]}</T>}
            {e.label && <T x={x1 + (x2 - x1) * t + (vertical ? wide : 0)} y={y1 + (y2 - y1) * t + (vertical ? 0 : -13)} weight={600} color={e.label === '?' ? RED : INK} halo>{e.label}</T>}
          </g>
        );
      })}
      {P.map((p, i) => {
        const q = P[(i + 1) % P.length]!;
        const text = fig.sides?.[i];
        if (!text) return null;
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const s = area > 0 ? 1 : -1;
        const [nx, ny] = [((q[1] - p[1]) / len) * s, (-(q[0] - p[0]) / len) * s];
        const [mx, my] = [(p[0] + q[0]) / 2 + nx * 15, (p[1] + q[1]) / 2 + ny * 15];
        return <T key={i} x={mx} y={my} anchor={nx > 0.5 ? 'start' : nx < -0.5 ? 'end' : 'middle'} weight={600} color={text === 'x' ? RED : INK}>{text}</T>;
      })}
      {P.map((p, i) => {
        const inside = fig.corners?.[i];
        const name = fig.names?.[i];
        const d = Math.hypot(p[0] - cx, p[1] - cy) || 1;
        const [ux, uy] = [(p[0] - cx) / d, (p[1] - cy) / d];
        return (
          <g key={i}>
            {inside && <T x={p[0] - ux * 30} y={p[1] - uy * 26} weight={600} color={inside === 'x' ? RED : INK}>{inside}</T>}
            {name && <T x={p[0] + ux * 15} y={p[1] + uy * 15} weight={700}>{name}</T>}
          </g>
        );
      })}
    </Svg>
  );
}

function Circle({ fig }: { fig: Extract<Fig, { k: 'circle' }> }) {
  const [cx, cy] = [125, 118];
  const r = fig.ring ? 66 : 96;
  const outer = 96;
  const a = fig.sector ?? 0;
  const p = (d: number, k = r) => [cx + Math.cos(rad(d)) * k, cy - Math.sin(rad(d)) * k] as const;
  // Juring digambar simetris terhadap arah bawah supaya sudut keliling muat di atasnya.
  const from = fig.inscribed ? 270 - a / 2 : 90 - a;
  const to = from + a;
  const [s, e, top] = [p(from), p(to), p(90)];
  const line = { stroke: INK, strokeWidth: 2.2, strokeLinecap: 'round' as const };
  return (
    <Svg w={250} h={236} max={260}>
      {fig.ring && <circle cx={cx} cy={cy} r={outer} fill="#F6E6BF" stroke={INK} strokeWidth={2.2} />}
      <circle cx={cx} cy={cy} r={r} fill={fig.sector && !fig.inscribed ? '#fff' : FILL} stroke={INK} strokeWidth={2.4} />
      {!!fig.sector && (
        <>
          <path d={`M${cx} ${cy}L${s[0]} ${s[1]}A${r} ${r} 0 ${a > 180 ? 1 : 0} 0 ${e[0]} ${e[1]}z`} fill={LINE} fillOpacity={fig.inscribed ? 0 : 0.22} {...line} />
          <path d={arc(cx, cy, 20, from, to)} fill="none" stroke={RED} strokeWidth={2} />
          {fig.sectorLabel && <T x={p((from + to) / 2, 42)[0]} y={p((from + to) / 2, 42)[1]} weight={600} color={fig.sectorLabel === '?' ? RED : INK} halo>{fig.sectorLabel}</T>}
        </>
      )}
      {fig.inscribed && (
        <>
          <path d={`M${s[0]} ${s[1]}L${top[0]} ${top[1]}L${e[0]} ${e[1]}`} fill="none" stroke={LINE} strokeWidth={2.2} strokeLinejoin="round" />
          <T x={cx} y={cy - r + 42} weight={600} color={fig.inscribed === '?' ? RED : INK} halo>{fig.inscribed}</T>
        </>
      )}
      {fig.radius && !fig.sector && (
        <>
          <line x1={cx} y1={cy} x2={cx + r} y2={cy} {...line} />
          <T x={cx + r / 2} y={cy - 13} weight={600}>{fig.radius}</T>
        </>
      )}
      {fig.radius && !!fig.sector && <T x={p(to, r * 0.56)[0] - 9} y={p(to, r * 0.56)[1]} anchor="end" weight={600} halo>{fig.radius}</T>}
      {fig.ring && (
        <>
          <line x1={cx - r} y1={cy} x2={cx - outer} y2={cy} stroke={RED} strokeWidth={2.4} />
          <T x={cx - (r + outer) / 2} y={cy - 13} weight={600}>{fig.ring}</T>
        </>
      )}
      <circle cx={cx} cy={cy} r={3.5} fill={INK} />
    </Svg>
  );
}

function Solid({ fig }: { fig: Extract<Fig, { k: 'solid' }> }) {
  const L = fig.labels;
  const s = { stroke: INK, strokeWidth: 2.2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const hidden = { stroke: SOFT, strokeWidth: 1.6, strokeDasharray: '5 5', fill: 'none' };
  const face = (d: string, fill = FILL) => <path d={d} fill={fill} {...s} />;
  const text = (x: number, y: number, v: string | undefined, anchor: 'start' | 'middle' | 'end' = 'middle') => v && <T x={x} y={y} anchor={anchor} weight={600} color={v === 's' || v === '?' ? RED : INK} halo>{v}</T>;
  switch (fig.shape) {
    case 'box':
      return (
        <Svg w={344} h={200} max={350}>
          {face('M66 70H236V170H66z')}
          {face('M66 70 116 25H286L236 70z', '#F1F5FF')}
          {face('M236 70 286 25V125L236 170z', '#CFDDFF')}
          <path d="M66 170 116 125H286M116 125V25" {...hidden} />
          {text(151, 187, L.p)}
          {text(270, 156, L.l, 'start')}
          {text(56, 120, L.t, 'end')}
        </Svg>
      );
    case 'prism':
      return (
        <Svg w={300} h={224} max={310}>
          {face('M60 190 190 190 60 100z')}
          {face('M60 100 190 190 250 130 120 40z', '#CFDDFF')}
          <path d="M60 190 120 130H250M120 130V40" {...hidden} />
          <path d="M60 176h14v14" fill="none" stroke={RED} strokeWidth={1.800} />
          {text(125, 207, L.a)}
          {text(50, 146, L.b, 'end')}
          {text(230, 170, L.t, 'start')}
        </Svg>
      );
    case 'pyramid':
      return (
        <Svg w={280} h={222} max={290}>
          {face('M40 180H190L250 130 145 22z')}
          {face('M190 180 250 130 145 22z', '#CFDDFF')}
          <path d="M40 180 100 130H250M100 130 145 22M145 22V155" {...hidden} />
          <path d="M145 143h10v12" fill="none" stroke={RED} strokeWidth={1.600} />
          {text(115, 198, L.s)}
          {text(136, 108, L.t, 'end')}
        </Svg>
      );
    case 'cylinder':
      return (
        <Svg w={240} h={230} max={240}>
          <path d="M40 45V180A75 24 0 0 0 190 180V45" fill={FILL} {...s} />
          <path d="M40 180A75 24 0 0 1 190 180" {...hidden} />
          <ellipse cx={115} cy={45} rx={75} ry={24} fill="#F1F5FF" {...s} />
          <line x1={115} y1={45} x2={190} y2={45} stroke={RED} strokeWidth={2.2} />
          <circle cx={115} cy={45} r={3} fill={INK} />
          {text(152, 33, L.r)}
          {text(200, 114, L.t, 'start')}
        </Svg>
      );
    case 'cone':
      return (
        <Svg w={250} h={230} max={250}>
          <path d="M40 180 120 20 200 180A80 24 0 0 1 40 180z" fill={FILL} {...s} />
          <path d="M40 180A80 24 0 0 1 200 180M120 20V180" {...hidden} />
          <line x1={120} y1={180} x2={200} y2={180} stroke={RED} strokeWidth={2.2} />
          <path d="M120 168h12v12" fill="none" stroke={RED} strokeWidth={1.600} />
          {text(163, 168, L.r)}
          {text(113, 146, L.t, 'end')}
          {text(172, 92, L.s, 'start')}
        </Svg>
      );
    case 'sphere':
      return (
        <Svg w={220} h={210} max={220}>
          <circle cx={110} cy={105} r={88} fill={FILL} {...s} />
          <path d="M22 105A88 26 0 0 0 198 105" fill="none" {...s} />
          <path d="M22 105A88 26 0 0 1 198 105" {...hidden} />
          <line x1={110} y1={105} x2={198} y2={105} stroke={RED} strokeWidth={2.2} />
          <circle cx={110} cy={105} r={3.500} fill={INK} />
          {text(152, 92, L.r)}
        </Svg>
      );
  }
}

function Venn({ fig }: { fig: Extract<Fig, { k: 'venn' }> }) {
  const val = (x: number, y: number, v?: string) => v && <T x={x} y={y} size={18} weight={700} color={v === '?' ? RED : INK}>{v}</T>;
  return (
    <Svg w={340} h={200} max={360}>
      <rect x={6} y={6} width={328} height={188} rx={6} fill="#fff" stroke={INK} strokeWidth={2} />
      <T x={22} y={24} size={15} weight={600}>S</T>
      <circle cx={130} cy={108} r={66} fill={SERIES[0]} fillOpacity={0.16} stroke={SERIES[0]} strokeWidth={2.4} />
      <circle cx={210} cy={108} r={66} fill={SERIES[1]} fillOpacity={0.2} stroke={SERIES[1]} strokeWidth={2.4} />
      <T x={104} y={30} weight={600}>{fig.a}</T>
      <T x={236} y={30} weight={600}>{fig.b}</T>
      {val(100, 110, fig.onlyA)}
      {val(170, 110, fig.both)}
      {val(240, 110, fig.onlyB)}
      {val(306, 172, fig.none)}
    </Svg>
  );
}

function Dots({ fig }: { fig: Extract<Fig, { k: 'dots' }> }) {
  const D = 17;
  const cols = fig.rows.map((r) => Math.max(...r));
  const W = cols.reduce((a, c) => a + c * D + 34, 0);
  const H = Math.max(...fig.rows.map((r) => r.length)) * D + 34;
  let x0 = 17;
  return (
    <Svg w={W} h={H} max={Math.min(460, W * 1.2)}>
      {fig.rows.map((rows, i) => {
        const left = x0;
        x0 += cols[i]! * D + 34;
        return (
          <g key={i}>
            {rows.map((n, j) => Array.from({ length: n }, (_, m) => <circle key={`${j}-${m}`} cx={left + (m + 0.5 + (cols[i]! - n) / 2) * D} cy={H - 34 - (rows.length - 1 - j) * D} r={6} fill={LINE} />))}
            <T x={left + (cols[i]! * D) / 2} y={H - 11} size={12} color={SOFT}>{`Pola ${i + 1}`}</T>
          </g>
        );
      })}
    </Svg>
  );
}

function Mapping({ fig }: { fig: Extract<Fig, { k: 'mapping' }> }) {
  const n = Math.max(fig.left.length, fig.right.length);
  const H = n * 34 + 30;
  const y = (i: number, len: number) => 15 + (H - 30) * ((i + 0.5) / len);
  return (
    <Svg w={340} h={H} max={360}>
      <defs>
        <marker id="panah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0 8 4 0 8z" fill={LINE} />
        </marker>
      </defs>
      {[62, 278].map((x) => <ellipse key={x} cx={x} cy={H / 2} rx={54} ry={H / 2 - 3} fill="#fff" stroke={INK} strokeWidth={2} />)}
      {fig.links.map(([a, b], i) => <line key={i} x1={100} y1={y(a, fig.left.length)} x2={248} y2={y(b, fig.right.length)} stroke={LINE} strokeWidth={2.2} markerEnd="url(#panah)" />)}
      {fig.left.map((t, i) => <g key={t}><T x={58} y={y(i, fig.left.length)}>{t}</T><circle cx={94} cy={y(i, fig.left.length)} r={3.5} fill={INK} /></g>)}
      {fig.right.map((t, i) => <g key={t}><T x={284} y={y(i, fig.right.length)}>{t}</T><circle cx={255} cy={y(i, fig.right.length)} r={3.5} fill={INK} /></g>)}
    </Svg>
  );
}

function BoxPlot({ fig }: { fig: Extract<Fig, { k: 'boxplot' }> }) {
  const W = 400;
  const all = [fig.min, fig.q1, fig.q2, fig.q3, fig.max];
  const [lo, hi] = [Math.floor(fig.min / 5) * 5, Math.ceil(fig.max / 5) * 5];
  const x = (v: number) => 22 + ((v - lo) / (hi - lo)) * (W - 44);
  return (
    <Svg w={W} h={138} max={460}>
      <line x1={x(fig.min)} x2={x(fig.max)} y1={60} y2={60} stroke={INK} strokeWidth={2.2} />
      <rect x={x(fig.q1)} y={38} width={x(fig.q3) - x(fig.q1)} height={44} fill={FILL} stroke={INK} strokeWidth={2.2} />
      {[fig.min, fig.max].map((v) => <line key={v} x1={x(v)} x2={x(v)} y1={48} y2={72} stroke={INK} strokeWidth={2.2} />)}
      <line x1={x(fig.q2)} x2={x(fig.q2)} y1={38} y2={82} stroke={RED} strokeWidth={3} />
      {all.map((v, i) => <T key={i} x={x(v)} y={20} weight={600}>{String(v)}</T>)}
      <line x1={12} x2={W - 12} y1={106} y2={106} stroke={SOFT} strokeWidth={1.4} />
      {Array.from({ length: (hi - lo) / 5 + 1 }, (_, i) => lo + i * 5).map((v) => (
        <g key={v}>
          <line x1={x(v)} x2={x(v)} y1={102} y2={110} stroke={SOFT} strokeWidth={1.4} />
          <T x={x(v)} y={123} size={11.5} color={SOFT}>{String(v)}</T>
        </g>
      ))}
    </Svg>
  );
}

function Table({ fig }: { fig: Extract<Fig, { k: 'table' }> }) {
  return (
    <div className="mx-auto max-w-max overflow-x-auto">
      <table className="angka border-collapse bg-white text-[15px]">
        <tbody>
          {[fig.head, ...fig.rows].map((row, i) => (
            <tr key={i}>
              {row.map((c, j) => {
                const Cell = j ? 'td' : 'th';
                return (
                  <Cell key={j} scope={j ? undefined : 'row'} className={`border-2 border-tinta px-2.5 py-1.5 text-center ${j ? '' : 'bg-biru-100 text-left font-semibold'}`}>
                    {c}
                  </Cell>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Figure({ fig }: { fig: Fig }) {
  switch (fig.k) {
    case 'bars':
    case 'line':
      return <Chart fig={fig} />;
    case 'pie':
      return <Pie fig={fig} />;
    case 'table':
      return <Table fig={fig} />;
    case 'plane':
      return <Plane fig={fig} />;
    case 'numberline':
      return <NumberLine fig={fig} />;
    case 'angles':
      return <Angles fig={fig} />;
    case 'clock':
      return <Clock fig={fig} />;
    case 'poly':
      return <Poly fig={fig} />;
    case 'circle':
      return <Circle fig={fig} />;
    case 'solid':
      return <Solid fig={fig} />;
    case 'venn':
      return <Venn fig={fig} />;
    case 'dots':
      return <Dots fig={fig} />;
    case 'mapping':
      return <Mapping fig={fig} />;
    case 'boxplot':
      return <BoxPlot fig={fig} />;
  }
}
