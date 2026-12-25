import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useMusic } from '@/audio/useMusic';
import { FlatWorld } from '@/components/FlatWorld';
import { Button, Logo } from '@/components/kit';
import { Notebook } from '@/components/Notebook';
import { interact } from '@/game/interact';
import { attachKeyboard, onAction, setInputEnabled } from '@/game/input';
import { useWorld } from '@/game/live';
import { hasWebGL } from '@/game/quality';
import { Hud } from '@/hud/Hud';
import { NpcDialog } from '@/hud/NpcDialog';
import { roomSync, useRoom } from '@/multiplayer/room';
import { connectWorld } from '@/multiplayer/session';
import { worldRoom } from '@/multiplayer/worldRoom';
import { useSession } from '@/stores/session';
import { toast, useUi } from '@/stores/ui';

const WorldCanvas = lazy(() => import('@/game/WorldCanvas'));

function LoadingWorld() {
  return (
    <div role="status" className="di-gelap absolute inset-0 z-40 grid place-items-center bg-biru-700 text-white">
      <div className="text-center">
        <Logo light height={44} />
        <div className="mx-auto mt-8 grid w-fit grid-cols-5 gap-1.5" aria-hidden>
          {Array.from({ length: 10 }, (_, i) => (
            <i key={i} className="block h-6 w-6 animate-pantul rounded-[5px] bg-kapur-400" style={{ animationDelay: `${i * 0.13}s`, animationIterationCount: 'infinite', animationDuration: '1.6s', animationDirection: 'alternate' }} />
          ))}
        </div>
        <p className="mt-5 text-biru-100">Menyusun pulau koordinat…</p>
      </div>
    </div>
  );
}

/** Permainan utama: dunia 3D yang selalu ada, HUD di atasnya, dan buku catatan berisi semua halaman. */
export default function Play() {
  const phase = useSession((s) => s.phase);
  const mode = useSession((s) => s.mode);
  const player = useSession((s) => s.player);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const go = useCallback((path: string) => navigate(path), [navigate]);
  const [menu, setMenu] = useState(false);
  const [lost, setLost] = useState(false);
  const [run, setRun] = useState(0);
  const npc = useWorld((s) => s.npc);
  const ready = useWorld((s) => s.ready);
  const confirming = useUi((s) => !!s.confirm || s.celebrations[0]?.kind === 'level');
  const panel = pathname !== '/dunia';
  const [paused, setPaused] = useState(panel);
  const inGame = phase === 'ready';
  const webgl = hasWebGL();
  const battle = pathname.startsWith('/dunia/arena');
  useMusic(inGame ? (battle ? 'tanding' : 'dunia') : null);

  useEffect(() => attachKeyboard(), []);
  useEffect(() => setInputEnabled(!panel && !npc && !menu && !confirming), [panel, npc, menu, confirming]);
  useEffect(() => () => setInputEnabled(true), []);
  useEffect(() => {
    // Render dihentikan setelah buku selesai terbuka, dan dilanjutkan begitu mulai ditutup.
    if (!panel) return setPaused(false);
    const timer = setTimeout(() => setPaused(true), ready ? 340 : 2500);
    return () => clearTimeout(timer);
  }, [panel, ready]);
  useEffect(
    () =>
      onAction((a) => {
        if (a === 'interact') {
          const { near } = useWorld.getState();
          if (near) interact(near, go);
        } else if (a === 'map') go('/dunia/peta');
        else if (a === 'menu') go('/dunia/profil');
      }),
    [go],
  );

  useEffect(() => {
    if (!inGame || mode !== 'online') return;
    void connectWorld();
    // Kembali ke room yang masih diikuti, mis. setelah halaman dimuat ulang di tengah pertandingan.
    void roomSync.resume().catch(() => undefined);
    return () => {
      worldRoom.disconnect();
      roomSync.close();
    };
  }, [inGame, mode]);
  const battling = useRoom((s) => ['countdown', 'question', 'reveal'].includes(s.state?.room.phase ?? ''));
  const roomCode = useRoom((s) => s.state?.room.code);
  useEffect(() => {
    // Pertandingan dimulai (atau masih berjalan) saat pemain sedang berjalan-jalan: bawa ke arena.
    // Hanya sekali per pertandingan, supaya pemain yang sengaja meninggalkan layar tidak ditarik terus.
    if (!battling || !roomCode || window.location.hash.startsWith('#/dunia/arena')) return;
    toast('Math Battle di room-mu sedang berlangsung.', 'info');
    navigate(`/dunia/arena/${roomCode}`);
  }, [battling, roomCode, navigate]);
  useEffect(() => {
    if (player && mode === 'online') worldRoom.updateMe(player);
  }, [player, mode]);

  if (phase === 'signed-out') return <Navigate to="/" replace />;
  if (phase === 'needs-character') return <Navigate to="/karakter" replace />;
  if (!inGame || !player) return <LoadingWorld />;
  return (
    <main className="fixed inset-0 overflow-hidden bg-langit-200">
      {webgl ? (
        <div className="absolute inset-0">
          <Suspense fallback={null}>
            <WorldCanvas key={run} paused={paused} navigate={go} onLost={() => setLost(true)} />
          </Suspense>
        </div>
      ) : (
        <FlatWorld />
      )}
      {webgl && <Hud hidden={panel || !!npc || !ready} onMenu={() => setMenu(true)} />}
      <NpcDialog />
      <Notebook menuOpen={menu} onMenu={setMenu} />
      {webgl && !ready && !panel && <LoadingWorld />}
      {lost && (
        <div className="absolute inset-0 z-40 grid place-items-center bg-biru-900/70 p-4">
          <div role="alertdialog" className="max-w-sm rounded-papan bg-white p-6 text-center shadow-blok-lg">
            <h2 className="text-xl font-bold">Tampilan 3D terhenti</h2>
            <p className="mt-2 text-tinta-soft">Kartu grafis perangkatmu memutus tampilan. Progresmu aman.</p>
            <Button
              tone="kapur"
              className="mt-5"
              onClick={() => {
                setLost(false);
                setRun((n) => n + 1);
              }}
            >
              Tampilkan lagi
            </Button>
          </div>
        </div>
      )}
    </main>
  );
}
