/** Masukan pemain dari keyboard, mouse, dan layar sentuh. Dibaca langsung oleh loop game, bukan lewat React. */
export const input = {
  /** Arah gerak -1..1 relatif terhadap kamera: x ke kanan, y ke depan. */
  move: { x: 0, y: 0 },
  run: false,
  jump: false,
  /** Sudut kamera (radian). */
  yaw: 0,
  pitch: 0.28,
  distance: 7.5,
  /** false saat dialog atau panel terbuka. */
  enabled: true,
  touch: { x: 0, y: 0, active: false },
};

const keys = new Set<string>();
type Action = 'interact' | 'map' | 'chat' | 'menu';
const listeners = new Set<(a: Action) => void>();
export function onAction(fn: (a: Action) => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}
export const fireAction = (a: Action) => listeners.forEach((fn) => fn(a));

const typing = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
};
function sync() {
  const on = (...codes: string[]) => (codes.some((c) => keys.has(c)) ? 1 : 0);
  input.move.x = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft');
  input.move.y = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown');
  input.run = !!on('ShiftLeft', 'ShiftRight');
}
const ACTIONS: Record<string, Action> = { KeyE: 'interact', KeyM: 'map', KeyT: 'chat', Escape: 'menu' };

export function attachKeyboard() {
  const down = (e: KeyboardEvent) => {
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!input.enabled) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.code === 'Space') input.jump = true;
    if (!e.repeat && ACTIONS[e.code]) fireAction(ACTIONS[e.code]!);
    keys.add(e.code);
    sync();
  };
  const up = (e: KeyboardEvent) => {
    if (e.code === 'Space') input.jump = false;
    keys.delete(e.code);
    sync();
  };
  const clear = () => releaseAll();
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', clear);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('blur', clear);
    clear();
  };
}
/** Melepas semua tombol, dipakai saat panel dibuka supaya karakter tidak terus berjalan. */
export function releaseAll() {
  keys.clear();
  input.jump = false;
  input.touch = { x: 0, y: 0, active: false };
  sync();
}
export function setInputEnabled(on: boolean) {
  input.enabled = on;
  if (!on) releaseAll();
}

/** Memutar dan memperbesar kamera dengan mouse atau jari di atas kanvas. */
export function attachCamera(el: HTMLElement, options: () => { sensitivity: number; invertY: boolean }) {
  const pointers = new Map<number, { x: number; y: number }>();
  let pinch = 0;
  const down = (e: PointerEvent) => {
    if (!input.enabled) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    el.setPointerCapture(e.pointerId);
    (document.activeElement as HTMLElement | null)?.blur?.();
  };
  const move = (e: PointerEvent) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) zoom((pinch - d) * 0.02);
      pinch = d;
      return;
    }
    const { sensitivity, invertY } = options();
    const k = 0.0052 * sensitivity;
    input.yaw -= dx * k;
    input.pitch = Math.max(-0.35, Math.min(1.25, input.pitch + dy * k * (invertY ? -1 : 1)));
  };
  const up = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    pinch = 0;
  };
  const zoom = (d: number) => {
    input.distance = Math.max(3, Math.min(15, input.distance + d));
  };
  const wheel = (e: WheelEvent) => {
    if (!input.enabled) return;
    e.preventDefault();
    zoom(Math.sign(e.deltaY) * 0.8);
  };
  const menu = (e: Event) => e.preventDefault();
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', wheel, { passive: false });
  el.addEventListener('contextmenu', menu);
  return () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', up);
    el.removeEventListener('wheel', wheel);
    el.removeEventListener('contextmenu', menu);
  };
}
