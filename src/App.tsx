import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { Button, Logo, Problem, Spinner } from '@/components/kit';
import { Overlays } from '@/components/Overlays';
import Landing from '@/pages/Landing';
import { boot, startDemo, useSession } from '@/stores/session';
import { useSettings } from '@/stores/settings';

const Auth = lazy(() => import('@/pages/Auth'));
const CharacterSetup = lazy(() => import('@/pages/CharacterSetup'));
const Play = lazy(() => import('@/pages/Play'));

const Loading = () => (
  <div className="di-gelap grid min-h-screen place-items-center bg-biru-700 text-white">
    <div className="text-center">
      <Logo light height={40} />
      <Spinner className="text-biru-100" />
    </div>
  </div>
);

/** Tautan atur ulang sandi membuka aplikasi di halaman mana pun, lalu dibawa ke formulirnya. */
function RecoveryWatcher() {
  const recovery = useSession((s) => s.recovery);
  const navigate = useNavigate();
  useEffect(() => {
    if (recovery) navigate('/atur-sandi');
  }, [recovery, navigate]);
  return null;
}
function BootFailed() {
  const error = useSession((s) => s.error);
  return (
    <div className="kertas-kotak grid min-h-screen place-items-center p-6">
      <Problem
        title="MATHVERSE belum bisa terhubung"
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Button tone="biru" onClick={() => window.location.reload()}>Coba lagi</Button>
            <Button onClick={() => void startDemo()}>Main Mode Demo dulu</Button>
          </div>
        }
      >
        {error}
      </Problem>
    </div>
  );
}

export default function App() {
  const phase = useSession((s) => s.phase);
  const calm = useSettings((s) => s.reduceMotion);
  useEffect(() => void boot(), []);
  useEffect(() => {
    document.documentElement.classList.toggle('gerak-tenang', calm);
  }, [calm]);
  return (
    <HashRouter>
      <RecoveryWatcher />
      {phase === 'loading' ? (
        <Loading />
      ) : phase === 'failed' ? (
        <BootFailed />
      ) : (
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/masuk" element={<Auth view="masuk" />} />
            <Route path="/daftar" element={<Auth view="daftar" />} />
            <Route path="/lupa-sandi" element={<Auth view="lupa" />} />
            <Route path="/atur-sandi" element={<Auth view="atur" />} />
            <Route path="/karakter" element={<CharacterSetup />} />
            <Route path="/dunia/*" element={<Play />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      )}
      <Overlays />
    </HashRouter>
  );
}
