import { Coins as CoinsIcon, GearSix, GraduationCap, IdentificationCard, MapTrifold, PaintBrushBroad, Sword, Target, Trophy, X, type Icon } from '@phosphor-icons/react';
import { Component, lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, type Location } from 'react-router-dom';
import { sfx } from '@/audio/engine';
import { canLeave } from '@/stores/challenge';
import { Button, cx, Problem, Spinner } from './kit';

const Academy = lazy(() => import('@/panels/AcademyPanel'));
const Treasure = lazy(() => import('@/panels/TreasurePanel'));
const Shop = lazy(() => import('@/panels/ShopPanel'));
const Studio = lazy(() => import('@/panels/StudioPanel'));
const Arena = lazy(() => import('@/panels/ArenaPanel'));
const Daily = lazy(() => import('@/panels/DailyPanel'));
const Ranks = lazy(() => import('@/panels/LeaderboardPanel'));
const Profile = lazy(() => import('@/panels/ProfilePanel'));
const MapPanel = lazy(() => import('@/panels/MapPanel'));
const SettingsPanel = lazy(() => import('@/panels/SettingsPanel'));

const TABS: { path: string; label: string; icon: Icon; color: string; edge: string }[] = [
  { path: 'akademi', label: 'Akademi', icon: GraduationCap, color: '#2645C6', edge: '#142360' },
  { path: 'harian', label: 'Misi', icon: Target, color: '#C22F48', edge: '#7C1A2B' },
  { path: 'toko', label: 'Toko', icon: CoinsIcon, color: '#A86A00', edge: '#6B4300' },
  { path: 'studio', label: 'Studio', icon: PaintBrushBroad, color: '#6A42D4', edge: '#432394' },
  { path: 'arena', label: 'Arena', icon: Sword, color: '#20284A', edge: '#0B0F22' },
  { path: 'peringkat', label: 'Peringkat', icon: Trophy, color: '#0B7A48', edge: '#07522F' },
  { path: 'profil', label: 'Profil', icon: IdentificationCard, color: '#0E6C99', edge: '#084966' },
  { path: 'peta', label: 'Peta', icon: MapTrifold, color: '#4A5A94', edge: '#2C3864' },
  { path: 'pengaturan', label: 'Setelan', icon: GearSix, color: '#54607A', edge: '#343D52' },
];

/** Kesalahan di satu halaman tidak menjatuhkan seluruh permainan. */
class PanelBoundary extends Component<{ children: ReactNode; resetKey: string }, { failed: boolean; key: string }> {
  override state = { failed: false, key: this.props.resetKey };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  static getDerivedStateFromProps(props: { resetKey: string }, state: { failed: boolean; key: string }) {
    return props.resetKey === state.key ? null : { failed: false, key: props.resetKey };
  }
  override componentDidCatch(error: unknown) {
    console.error(error);
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Problem title="Halaman ini gagal dibuka" action={<Button tone="biru" onClick={() => window.location.reload()}>Muat ulang</Button>}>
        Biasanya karena koneksi terputus saat memuat. Progresmu aman.
      </Problem>
    );
  }
}

/**
 * Buku catatan pemain: semua halaman permainan ada di sini. Saat tertutup, hanya pembatas
 * warnanya yang terlihat di tepi kanan; saat dibuka, buku bergeser masuk dari kanan.
 */
export function Notebook({ menuOpen, onMenu }: { menuOpen: boolean; onMenu(open: boolean): void }) {
  const location = useLocation();
  const navigate = useNavigate();
  const open = location.pathname !== '/dunia';
  const [shown, setShown] = useState<Location | null>(open ? location : null);
  const page = useRef<HTMLDivElement>(null);
  const section = location.pathname.split('/')[2] ?? '';

  useEffect(() => {
    if (open) {
      setShown(location);
      return;
    }
    // Isi buku dibuang setelah animasi menutup selesai.
    const timer = setTimeout(() => setShown(null), 320);
    return () => clearTimeout(timer);
  }, [open, location]);
  useEffect(() => {
    page.current?.scrollTo(0, 0);
  }, [location.pathname]);

  const go = async (path: string) => {
    if (section === path) return;
    if (!(await canLeave())) return;
    sfx('buka');
    onMenu(false);
    navigate(`/dunia/${path}`);
  };
  const close = async () => {
    if (!(await canLeave())) return;
    sfx('tutup');
    navigate('/dunia');
  };
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('[data-modal]')) void close();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const active = section === 'harta' ? 'harian' : section;
  return (
    <>
      {open && <button type="button" aria-label="Tutup buku" tabIndex={-1} onClick={() => void close()} className="absolute inset-0 z-20 animate-pudar cursor-default bg-biru-900/45" />}
      <aside className={cx('buku absolute inset-y-0 right-0 z-20 w-full transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)] min-[761px]:w-[min(1120px,calc(100vw-96px))]', !open && 'translate-x-full')}>
        {/* Pembatas di tepi buku (layar lebar) */}
        <nav aria-label="Halaman buku" className="di-gelap absolute right-full top-1/2 hidden -translate-y-1/2 flex-col gap-1.5 min-[761px]:flex">
          {TABS.map((t) => {
            const on = open && active === t.path;
            return (
              <button
                key={t.path}
                type="button"
                aria-current={on ? 'page' : undefined}
                onClick={() => void go(t.path)}
                style={{ background: on ? '#F8FBFF' : t.color, color: on ? t.color : '#fff', boxShadow: `0 3px 0 0 ${on ? '#C3D3EF' : t.edge}`, height: 'min(62px, 9.6vh)' }}
                className={cx('pilih-mati flex w-[78px] flex-col items-center justify-center gap-0.5 rounded-l-[12px] text-[11px] font-semibold leading-none transition-transform duration-150', on ? '' : 'translate-x-1.5 hover:translate-x-0 focus-visible:translate-x-0')}
              >
                <t.icon size={24} weight={on ? 'fill' : 'bold'} aria-hidden />
                {t.label}
              </button>
            );
          })}
        </nav>
        <div className="flex h-full flex-col border-tinta bg-kertas min-[761px]:border-l-[5px]">
          {/* Pembatas di atas halaman (ponsel) */}
          <div className="tanpa-gulir flex shrink-0 gap-1 overflow-x-auto border-b-[3px] border-tinta bg-biru-100 px-2 pt-2 min-[761px]:hidden">
            {open && <MobileTabs active={active} go={go} />}
          </div>
          <div ref={page} className="kertas-kotak geser-tipis relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
            <button type="button" aria-label="Tutup buku" onClick={() => void close()} style={{ '--tepi': '#C3D3EF' } as CSSProperties} className="balok sticky top-3 z-10 float-right mr-3 mt-3 grid h-11 w-11 place-items-center rounded-blok bg-white sm:mr-5">
              <X size={22} weight="bold" aria-hidden />
            </button>
            <div className="mx-auto max-w-[1000px] px-4 pb-14 pt-6 sm:px-8 sm:pt-8">
              {shown && (
                <PanelBoundary resetKey={shown.pathname}>
                  <Suspense fallback={<Spinner className="py-32" />}>
                    <Routes location={shown}>
                      <Route path="akademi" element={<Academy />} />
                      <Route path="akademi/:topic" element={<Academy />} />
                      <Route path="harta" element={<Treasure />} />
                      <Route path="harian" element={<Daily />} />
                      <Route path="toko" element={<Shop />} />
                      <Route path="toko/:item" element={<Shop />} />
                      <Route path="studio" element={<Studio />} />
                      <Route path="arena" element={<Arena />} />
                      <Route path="arena/:code" element={<Arena />} />
                      <Route path="peringkat" element={<Ranks />} />
                      <Route path="profil" element={<Profile />} />
                      <Route path="peta" element={<MapPanel />} />
                      <Route path="pengaturan" element={<SettingsPanel />} />
                      <Route path="*" element={<Navigate to="/dunia" replace />} />
                    </Routes>
                  </Suspense>
                </PanelBoundary>
              )}
            </div>
          </div>
        </div>
      </aside>
      {menuOpen && !open && (
        <div className="absolute inset-0 z-30 flex items-end bg-biru-900/50 min-[761px]:hidden" onClick={() => onMenu(false)}>
          <nav aria-label="Halaman buku" className="aman-bawah grid w-full animate-muncul grid-cols-3 gap-2.5 rounded-t-papan bg-white p-4">
            {TABS.map((t) => (
              <button key={t.path} type="button" onClick={() => void go(t.path)} style={{ background: t.color, '--tepi': t.edge } as CSSProperties} className="balok pilih-mati flex h-20 flex-col items-center justify-center gap-1.5 rounded-blok text-sm font-semibold text-white">
                <t.icon size={28} weight="bold" aria-hidden />
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}

function MobileTabs({ active, go }: { active: string; go(path: string): Promise<void> }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [active]);
  return TABS.map((t) => {
    const on = active === t.path;
    return (
      <button key={t.path} ref={on ? ref : undefined} type="button" aria-current={on ? 'page' : undefined} onClick={() => void go(t.path)} style={{ background: on ? '#F8FBFF' : t.color, color: on ? t.color : '#fff' }} className="pilih-mati flex h-12 shrink-0 items-center gap-1.5 rounded-t-[10px] px-3 text-sm font-semibold">
        <t.icon size={20} weight={on ? 'fill' : 'bold'} aria-hidden />
        {t.label}
      </button>
    );
  });
}

export function PanelTitle({ children, about, right }: { children: ReactNode; about?: ReactNode; right?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pr-14">
      <div>
        <h1 className="font-judul text-[26px] font-bold leading-tight tracking-[-0.02em] sm:text-[32px]">{children}</h1>
        {about && <p className="mt-1.5 max-w-[60ch] text-tinta-soft">{about}</p>}
      </div>
      {right}
    </header>
  );
}
