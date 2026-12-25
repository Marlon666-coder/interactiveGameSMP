import { Crosshair } from '@phosphor-icons/react';
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { sfx } from '@/audio/engine';
import { Button, cx, Logo } from '@/components/kit';
import { hasWebGL } from '@/game/quality';
import { hasDemoSave } from '@/services/localBackend';
import { onlineConfigured } from '@/services/supabase';
import { startDemo, useSession } from '@/stores/session';
import type { Point } from './HeroScene';

const HeroScene = lazy(() => import('./HeroScene'));
const TryQuestion = lazy(() => import('./TryQuestion'));

const num = (v: number) => (v < 0 ? `−${-v}` : `${v}`);
const text = (p: Point) => `(${num(p.x)},\u00A0${num(p.y)})`;
const TARGETS: Point[] = [{ x: 3, y: -2 }, { x: -4, y: 1 }, { x: -2, y: -3 }, { x: 4, y: 2 }, { x: -3, y: -1 }, { x: 1, y: -3 }];

function useVisible<T extends HTMLElement>(margin = '0px') {
  const ref = useRef<T>(null);
  const [visible, set] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => set(!!e?.isIntersecting), { rootMargin: margin });
    o.observe(ref.current!);
    return () => o.disconnect();
  }, [margin]);
  return [ref, visible] as const;
}

/** Tantangan kecil di halaman depan: bawa avatar ke titik yang diminta. */
function Mission({ at, target, hits }: { at: Point | null; target: Point; hits: number }) {
  const right = at && at.x === target.x && at.y === target.y;
  const swapped = at && at.x === target.y && at.y === target.x;
  let say: ReactNode = <>Klik titik {text(target)} di kertas</>;
  let help = 'Angka pertama ke kanan atau kiri, angka kedua ke atas atau bawah.';
  if (right) {
    say = <>Tepat! Itu {text(target)}</>;
    help = `${Math.abs(target.x)} ke ${target.x > 0 ? 'kanan' : 'kiri'}, lalu ${Math.abs(target.y)} ke ${target.y > 0 ? 'atas' : 'bawah'}.`;
  } else if (at && (at.x || at.y)) {
    say = <>Itu {text(at)}. Cari {text(target)}</>;
    help = swapped ? 'Angkanya tertukar. Yang pertama selalu arah kanan atau kiri.' : 'Mulai dari titik (0, 0), lalu hitung kotaknya.';
  }
  return (
    <div role="status" className={cx('pilih-mati flex w-fit max-w-[min(400px,100%)] items-center gap-3 rounded-papan px-4 py-3 shadow-blok-lg transition-colors', right ? 'bg-daun-600 text-white [--tepi:#07522F]' : 'bg-tinta text-white [--tepi:#0B1540]')}>
      <Crosshair size={30} weight="bold" className="shrink-0 text-kapur-300" aria-hidden />
      <div>
        <p className="font-semibold">{say}</p>
        <p className="text-sm text-white/80">{help}</p>
      </div>
      {hits > 0 && <span className="angka ml-2 grid h-9 min-w-9 place-items-center rounded-[8px] bg-kapur-400 px-2 font-judul text-sm font-bold text-tinta" aria-label={`${hits} titik ditemukan`}>{hits}</span>}
    </div>
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const phase = useSession((s) => s.phase);
  const player = useSession((s) => s.player);
  const [hero, heroVisible] = useVisible<HTMLElement>();
  const [trial, trialNear] = useVisible<HTMLDivElement>('400px');
  const [trialOn, setTrialOn] = useState(false);
  const [at, setAt] = useState<Point | null>(null);
  const [turn, setTurn] = useState(0);
  const [hits, setHits] = useState(0);
  const target = TARGETS[turn % TARGETS.length]!;
  const webgl = hasWebGL();
  const inGame = phase === 'ready' && player;
  useEffect(() => {
    if (trialNear) setTrialOn(true);
  }, [trialNear]);

  const demo = async () => {
    await startDemo();
    navigate(useSession.getState().player ? '/dunia' : '/karakter');
  };
  const play = () => {
    if (inGame) navigate('/dunia');
    else if (phase === 'needs-character') navigate('/karakter');
    else if (onlineConfigured) navigate('/daftar');
    else void demo();
  };
  const reach = (p: Point) => {
    setAt(p);
    if (p.x !== target.x || p.y !== target.y) return;
    sfx('benar');
    setHits((h) => h + 1);
    setTimeout(() => {
      setTurn((n) => n + 1);
      setAt(null);
    }, 2600);
  };

  return (
    <div className="kertas-kotak min-h-screen overflow-x-hidden" style={{ '--kotak': '32px' } as React.CSSProperties}>
      <header className="relative z-20 mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <Logo height={36} />
        <nav className="flex items-center gap-2 sm:gap-3">
          {inGame ? (
            <Button size="sm" tone="biru" onClick={play}>Lanjut sebagai {player.username}</Button>
          ) : onlineConfigured ? (
            <>
              <Button size="sm" onClick={() => navigate('/masuk')}>Masuk</Button>
              <Button size="sm" tone="biru" onClick={() => navigate('/daftar')}>Daftar</Button>
            </>
          ) : null}
        </nav>
      </header>

      <section ref={hero} className="relative -mt-[72px] pt-[72px] lg:h-[min(860px,100vh)] lg:min-h-[620px]">
        {webgl && (
          <div className="absolute inset-0 hidden lg:block">
            {/* Kanvas layar lebar memenuhi hero; di ponsel kanvasnya ada di bawah judul. */}
            <Wide>
              <Suspense fallback={null}>
                <HeroScene onReach={reach} cheer={hits} active={heroVisible} />
              </Suspense>
            </Wide>
          </div>
        )}
        <div className="pointer-events-none relative z-10 mx-auto flex max-w-[1240px] flex-col px-5 sm:px-8 lg:h-full lg:justify-center lg:pb-28">
          <div className="pt-8 lg:max-w-[500px] lg:pt-0">
            <p className="font-semibold text-biru-600">Explore. Solve. Level Up.</p>
            <h1 className="mt-3 font-judul text-[38px] font-extrabold leading-[1.06] tracking-[-0.035em] sm:text-[54px] lg:text-[58px]">Jelajahi pulau yang bisa dihitung</h1>
            <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-tinta-soft">MATHVERSE adalah game petualangan 3D untuk siswa SMP kelas 7 sampai 9. Pecahkan soal, kumpulkan koin, dandani avatarmu, lalu tantang temanmu di Math Battle.</p>
            <div className="pointer-events-auto mt-7 flex flex-wrap gap-3">
              <Button tone="kapur" size="lg" onClick={play}>{inGame ? 'Lanjut main' : 'Main sekarang'}</Button>
              {!inGame && onlineConfigured && <Button size="lg" onClick={() => void demo()}>{hasDemoSave() ? 'Lanjutkan Mode Demo' : 'Coba tanpa akun'}</Button>}
            </div>
            {!inGame && (
              <p className="mt-4 max-w-[46ch] text-sm text-tinta-soft">
                {onlineConfigured ? 'Tanpa akun, kamu bermain di Mode Demo: progres hanya di perangkat ini dan multiplayer tidak aktif.' : 'Situs ini berjalan dalam Mode Demo: progres tersimpan di perangkat ini dan multiplayer belum aktif.'}
              </p>
            )}
          </div>
          {webgl && (
            <div className="pointer-events-auto relative mt-6 h-[380px] w-full lg:hidden">
              <Narrow>
                <Suspense fallback={null}>
                  <HeroScene onReach={reach} cheer={hits} active={heroVisible} />
                </Suspense>
              </Narrow>
            </div>
          )}
        </div>
        {webgl && (
          <div className="pointer-events-none relative z-10 mx-auto flex max-w-[1240px] px-5 pb-8 sm:px-8 lg:absolute lg:inset-x-0 lg:bottom-7 lg:pb-0">
            <Mission at={at} target={target} hits={hits} />
          </div>
        )}
      </section>

      <main>
        <section className="border-y-[3px] border-tinta bg-white">
          <div ref={trial} className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24">
            <div className="grid gap-10 lg:grid-cols-[360px_1fr] lg:gap-16">
              <div>
                <h2 className="font-judul text-3xl font-bold leading-tight tracking-[-0.025em] sm:text-4xl">Coba satu soalnya</h2>
                <p className="mt-4 text-lg leading-relaxed text-tinta-soft">Ada 32 materi dari bilangan bulat sampai fungsi kuadrat, dengan angka yang selalu berganti. Salah pun tidak apa-apa: caranya ditulis langkah demi langkah, seperti koreksi guru di bukumu.</p>
                <p className="mt-4 text-lg leading-relaxed text-tinta-soft">Sering salah? Soalnya turun tingkat dan kamu mendapat latihan tambahan. Lancar terus? Tingkatnya naik.</p>
              </div>
              <div className="kertas-kotak min-h-[420px] rounded-papan border-2 border-kertas-tepi p-5 sm:p-8">{trialOn && <Suspense fallback={null}><TryQuestion /></Suspense>}</div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24">
          <div className="max-w-2xl">
            <h2 className="font-judul text-3xl font-bold leading-tight tracking-[-0.025em] sm:text-4xl">Dunianya adalah bidang koordinat</h2>
            <p className="mt-4 text-lg leading-relaxed text-tinta-soft">Jalan utamanya sumbu X dan sumbu Y, dan setiap bangunan punya titiknya sendiri. Hitung petunjuk harta, jalan ke koordinatnya, lalu gali.</p>
          </div>
          <figure className="mt-10">
            <img src="./gambar/pulau.webp" alt="Pulau MATHVERSE dilihat dari atas: Spawn Plaza di titik asal, Math Academy di utara, toko di timur, dan arena di barat" width={1600} height={900} loading="lazy" className="w-full rounded-papan border-[3px] border-tinta" />
            <figcaption className="mt-3 text-sm text-tinta-soft">Gambar langsung dari permainan. Spawn Plaza berada di titik (0, 0), Math Academy di (0, 12).</figcaption>
          </figure>
        </section>

        <section className="di-gelap bg-biru-700 text-white">
          <div className="mx-auto grid max-w-[1240px] gap-x-14 gap-y-14 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-2">
            <div>
              <img src="./gambar/avatar.webp" alt="Lima avatar blocky dengan pakaian, topi, sayap, dan efek berbeda" width={1200} height={720} loading="lazy" className="w-full rounded-papan bg-langit-200" />
              <h2 className="mt-6 font-judul text-2xl font-bold tracking-[-0.02em]">Avatar yang kamu rakit sendiri</h2>
              <p className="mt-3 text-lg leading-relaxed text-biru-100">Atur bentuk tubuh, wajah, rambut atau kerudung, pakaian, sampai aura dan jejak kaki. Ada 104 item; koinnya didapat dari menjawab soal, bukan dari uang.</p>
            </div>
            <div>
              <img src="./gambar/arena.webp" alt="Arena Math Battle dengan delapan podium dan tribun warna-warni" width={1200} height={720} loading="lazy" className="w-full rounded-papan" />
              <h2 className="mt-6 font-judul text-2xl font-bold tracking-[-0.02em]">Math Battle melawan pemain sungguhan</h2>
              <p className="mt-3 text-lg leading-relaxed text-biru-100">Buat room, bagikan kodenya, dan adu teliti sekaligus cepat dengan 2 sampai 8 pemain. {onlineConfigured ? 'Butuh akun online yang gratis.' : 'Tersedia setelah situs ini dihubungkan ke server online.'}</p>
            </div>
          </div>
        </section>

        <section className="mx-auto flex max-w-[1240px] flex-col items-start gap-6 px-5 py-16 sm:px-8 sm:py-20 md:flex-row md:items-center md:justify-between">
          <h2 className="max-w-[18ch] font-judul text-3xl font-bold leading-tight tracking-[-0.025em] sm:text-4xl">Titik asalmu di (0, 0)</h2>
          <Button tone="kapur" size="lg" onClick={play}>{inGame ? 'Lanjut main' : 'Main sekarang'}</Button>
        </section>
      </main>

      <footer className="border-t-[3px] border-tinta bg-white">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-6 text-sm text-tinta-soft sm:px-8">
          <Logo height={24} />
          <p>Gratis dan tanpa pembelian uang asli. Pesan antarpemain hanya berupa pilihan siap pakai.</p>
          {onlineConfigured && <Link to="/masuk" className="font-semibold text-biru-600 hover:underline">Masuk</Link>}
        </div>
      </footer>
    </div>
  );
}

/** Hanya satu kanvas yang dibuat, sesuai lebar layar. */
function useWide() {
  const q = '(min-width: 1024px)';
  const [wide, set] = useState(() => matchMedia(q).matches);
  useEffect(() => {
    const m = matchMedia(q);
    const on = () => set(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return wide;
}
const Wide = ({ children }: { children: ReactNode }) => (useWide() ? <>{children}</> : null);
const Narrow = ({ children }: { children: ReactNode }) => (useWide() ? null : <>{children}</>);
