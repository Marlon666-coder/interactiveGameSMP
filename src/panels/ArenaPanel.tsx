import { Check, Copy, Crown, DoorOpen, HourglassMedium, LinkSimple, Play, SignIn, UserMinus, WifiSlash, X } from '@phosphor-icons/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { sfx } from '@/audio/engine';
import { AvatarImage } from '@/components/AvatarImage';
import { Explanation, QuestionCard, RulerTimer } from '@/components/ChallengeRunner';
import { ChallengeView } from '@/components/ChallengeView';
import { Button, Coins, cx, DifficultyTag, Field, Segmented, Spinner } from '@/components/kit';
import { PanelTitle } from '@/components/Notebook';
import { Confetti } from '@/components/Overlays';
import { topicById } from '@/math/topics';
import type { GivenAnswer, Grade } from '@/math/types';
import { EMOJIS, QUICK_CHAT } from '@/multiplayer/quickChat';
import { roomSync, serverNow, tryRoom, useRoom } from '@/multiplayer/room';
import type { RoomState } from '@/multiplayer/types';
import { appUrl, onlineConfigured } from '@/services/supabase';
import { useChallenge } from '@/stores/challenge';
import { backend, refreshPlayer, usePlayer, useSession } from '@/stores/session';
import { askConfirm, holdCelebrations, toast } from '@/stores/ui';
import type { ChallengeSession } from '@/types/game';

/* ---------- Mode Demo ---------- */

function DemoArena() {
  const player = usePlayer();
  const navigate = useNavigate();
  const [session, setSession] = useState<ChallengeSession | null>(null);
  if (session) {
    return (
      <ChallengeView
        key={session.id}
        session={session}
        title="Latihan sendiri"
        actions={() => <Button tone="kapur" size="lg" onClick={() => navigate('/dunia')}>Kembali ke pulau</Button>}
      />
    );
  }
  return (
    <>
      <PanelTitle>Math Battle</PanelTitle>
      <div className="max-w-2xl rounded-papan border-2 border-kertas-tepi bg-white p-6">
        <h2 className="flex items-center gap-2.5 text-xl font-bold">
          <WifiSlash size={26} weight="bold" className="text-koreksi-500" aria-hidden /> Multiplayer tidak aktif di Mode Demo
        </h2>
        <p className="mt-3 leading-relaxed text-tinta-soft">
          Math Battle mempertemukan 2 sampai 8 pemain sungguhan yang terhubung lewat internet. Karena Mode Demo berjalan di perangkat ini saja, pertandingannya tidak bisa dimulai, dan kami tidak menggantinya dengan lawan buatan.
        </p>
        {onlineConfigured ? (
          <p className="mt-3">
            <Link to="/dunia/pengaturan" className="font-semibold text-biru-600 underline underline-offset-2">Pindah ke akun online</Link> untuk bertanding.
          </p>
        ) : (
          <p className="mt-3 text-tinta-soft">Situs ini belum dihubungkan ke Supabase. Pengelola bisa mengaktifkannya lewat panduan docs/SUPABASE.md.</p>
        )}
        <div className="mt-6 border-t-2 border-kertas-garis pt-5">
          <h3 className="font-semibold">Latihan sendiri sambil menunggu</h3>
          <p className="mt-1 text-[15px] text-tinta-soft">10 soal kilat dengan waktu terbatas, tanpa lawan.</p>
          <Button
            tone="kapur"
            className="mt-4"
            onClick={() => void tryRoom(async () => setSession(await backend().startChallenge({ mode: 'speed', grade: player.grade, difficulty: 'auto' })))}
          >
            Mulai latihan
          </Button>
        </div>
      </div>
    </>
  );
}

/* ---------- Pintu masuk ---------- */

const GRADES = [{ value: 7, label: 'Kelas 7' }, { value: 8, label: 'Kelas 8' }, { value: 9, label: 'Kelas 9' }, { value: 0, label: 'Campuran' }];
function Entrance({ code: initial }: { code: string }) {
  const player = usePlayer();
  const navigate = useNavigate();
  const [grade, setGrade] = useState<number>(player.grade);
  const [max, setMax] = useState(4);
  const [code, setCode] = useState(initial);
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const error = useRoom((s) => s.error);
  const run = async (kind: 'create' | 'join', fn: () => Promise<string>) => {
    setBusy(kind);
    const got = await tryRoom(fn);
    setBusy(null);
    if (got) {
      sfx('mulai');
      navigate(`/dunia/arena/${got}`, { replace: true });
    }
  };
  return (
    <>
      <PanelTitle about="2 sampai 8 pemain menjawab 10 soal yang sama. Jawaban benar 100 poin, ditambah bonus kecepatan paling banyak 50.">Math Battle</PanelTitle>
      {error && <p className="mb-5 rounded-blok bg-koreksi-100 px-4 py-3 font-medium text-koreksi-600">{error}</p>}
      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-papan border-2 border-kertas-tepi bg-white p-5">
          <h2 className="text-xl font-bold">Buat room</h2>
          <p className="mt-1 text-[15px] text-tinta-soft">Kamu menjadi host dan mendapat kode untuk dibagikan.</p>
          <p className="mb-1.5 mt-5 text-sm font-semibold">Soal dari</p>
          <Segmented<number> label="Kelas soal" value={grade} onChange={setGrade} options={GRADES} className="w-full flex-wrap" />
          <p className="mb-1.5 mt-4 text-sm font-semibold">Pemain paling banyak</p>
          <Segmented<number> label="Pemain paling banyak" value={max} onChange={setMax} options={[2, 3, 4, 5, 6, 7, 8].map((n) => ({ value: n, label: n }))} className="w-full" />
          <Button tone="kapur" size="lg" className="mt-6 w-full" busy={busy === 'create'} disabled={!!busy} onClick={() => void run('create', () => roomSync.create((grade || null) as Grade | null, max))}>
            Buat room
          </Button>
        </section>
        <section className="rounded-papan border-2 border-kertas-tepi bg-white p-5">
          <h2 className="text-xl font-bold">Gabung dengan kode</h2>
          <p className="mt-1 text-[15px] text-tinta-soft">Minta kode 6 karakter dari temanmu yang menjadi host.</p>
          <form
            className="mt-5"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              void run('join', () => roomSync.join(code));
            }}
          >
            <Field label="Kode room" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} placeholder="contoh: K7MPQ2" autoComplete="off" autoCapitalize="characters" spellCheck={false} className="[&_input]:h-14 [&_input]:text-center [&_input]:font-judul [&_input]:text-2xl [&_input]:tracking-[0.16em]" />
            <Button type="submit" tone="biru" size="lg" icon={SignIn} className="mt-6 w-full" busy={busy === 'join'} disabled={code.length !== 6 || !!busy}>
              Gabung
            </Button>
          </form>
        </section>
      </div>
      <p className="mt-6 text-[15px] text-tinta-soft">Hadiah: peringkat 1 mendapat 60 XP dan 50 koin, peringkat 2 40 XP dan 30 koin, dan seterusnya, ditambah 4 XP per jawaban benar. Hadiah dihitung server setelah minimal dua pemain ikut menjawab.</p>
    </>
  );
}

/* ---------- Bagian bersama ---------- */

function useMe(state: RoomState) {
  const id = useSession((s) => s.player!.id);
  return state.players.find((p) => p.id === id);
}
function RoomChat() {
  const chat = useRoom((s) => s.chat);
  const [open, setOpen] = useState(false);
  const say = (id: string) => {
    if (!roomSync.say(id)) toast('Tunggu sebentar sebelum mengirim lagi.', 'info');
    setOpen(false);
  };
  return (
    <section aria-label="Pesan cepat room" className="mt-4">
      <ol className="mb-2 space-y-1 text-sm" aria-live="polite">
        {chat.map((c) => (
          <li key={c.id} className="w-fit animate-pudar rounded-[7px] bg-white px-2.5 py-1">
            <b className="font-semibold text-biru-600">{c.who}:</b> {c.text}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-1">
        {EMOJIS.slice(0, 6).map((e) => (
          <button key={e.id} type="button" aria-label={`Kirim emoji ${e.name}`} onClick={() => say(e.id)} className="grid h-10 w-10 place-items-center rounded-[7px] text-xl hover:bg-white">{e.char}</button>
        ))}
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="h-10 rounded-[7px] px-3 text-sm font-semibold text-biru-600 hover:bg-white">Pesan lain</button>
      </div>
      {open && (
        <div className="mt-2 flex animate-pudar flex-wrap gap-1.5">
          {QUICK_CHAT.flatMap((g) => g.items).map((m) => <button key={m.id} type="button" onClick={() => say(m.id)} className="h-9 rounded-[7px] bg-white px-3 text-sm font-medium hover:bg-biru-100">{m.text}</button>)}
        </div>
      )}
    </section>
  );
}
const LinkNotice = () => {
  const { link, error } = useRoom();
  if (link !== 'reconnecting' && !error) return null;
  return <p role="status" className="mb-4 flex items-center gap-2 rounded-blok bg-kapur-100 px-4 py-2.5 text-[15px] font-medium"><WifiSlash size={20} weight="bold" aria-hidden /> Koneksi terganggu. Menyambung ulang, kamu tetap berada di room.</p>;
};
async function leaveRoom(playing: boolean, navigate: (p: string) => void) {
  const ok = await askConfirm(
    playing
      ? { title: 'Keluar dari pertandingan?', body: 'Kamu tidak bisa masuk lagi ke pertandingan ini dan tidak mendapat hadiah.', confirmText: 'Keluar', cancelText: 'Lanjut bertanding', tone: 'danger' }
      : { title: 'Keluar dari room?', body: 'Kamu bisa bergabung lagi dengan kode yang sama selama room belum penuh.', confirmText: 'Keluar' },
  );
  if (ok && (await tryRoom(async () => (await roomSync.leave(), true)))) navigate('/dunia/arena');
}

/* ---------- Lobby ---------- */

function Lobby({ state }: { state: RoomState }) {
  const navigate = useNavigate();
  const me = useMe(state);
  const { room, players } = state;
  const host = room.hostId === me?.id;
  const [busy, setBusy] = useState(false);
  const others = players.filter((p) => p.id !== room.hostId);
  const allReady = others.length > 0 && others.every((p) => p.ready);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    await tryRoom(fn);
    setBusy(false);
  };
  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(`${what} disalin.`, 'good');
    } catch {
      toast(`Salin manual: ${text}`, 'info', 8000);
    }
  };
  return (
    <>
      <LinkNotice />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-5 pr-14">
        <div>
          <p className="font-medium text-tinta-soft">Kode room</p>
          <p className="font-judul text-5xl font-bold tracking-[0.08em]" aria-label={[...room.code].join(' ')}>{room.code}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button size="sm" icon={Copy} onClick={() => void copy(room.code, 'Kode')}>Salin kode</Button>
          <Button size="sm" icon={LinkSimple} onClick={() => void copy(`${appUrl()}#/dunia/arena/${room.code}`, 'Tautan')}>Salin tautan</Button>
        </div>
      </div>
      <div className="grid gap-6 md:grid-cols-[1fr_290px]">
        <div>
          <h2 className="mb-3 font-judul text-lg font-bold">Pemain ({players.length} dari {room.maxPlayers})</h2>
          <ul className="grid gap-2.5">
            {players.map((p) => (
              <li key={p.id} className={cx('flex items-center gap-3 rounded-papan border-2 bg-white p-2.5', p.id === me?.id ? 'border-kapur-400' : 'border-kertas-tepi', !p.online && 'opacity-60')}>
                <AvatarImage avatar={p.avatar} size={96} className="h-14 w-14 rounded-blok bg-biru-50" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <span className="truncate">{p.username}</span>
                    {p.id === room.hostId && <Crown size={18} weight="fill" className="shrink-0 text-kapur-500" aria-label="Host" />}
                  </p>
                  <p className="text-sm text-tinta-soft">Level {p.level}{!p.online && ', terputus'}</p>
                </div>
                <span className={cx('rounded-[6px] px-2.5 py-1 text-sm font-semibold', p.id === room.hostId ? 'bg-kapur-100 text-kapur-600' : p.ready ? 'bg-daun-100 text-daun-600' : 'bg-biru-50 text-tinta-soft')}>{p.id === room.hostId ? 'Host' : p.ready ? 'Siap' : 'Belum siap'}</span>
                {host && p.id !== me?.id && (
                  <button type="button" aria-label={`Keluarkan ${p.username}`} onClick={() => void run(() => roomSync.kick(p.id))} className="grid h-10 w-10 place-items-center rounded-blok text-tinta-soft hover:bg-koreksi-100 hover:text-koreksi-600"><UserMinus size={20} weight="bold" aria-hidden /></button>
                )}
              </li>
            ))}
            {Array.from({ length: Math.min(3, room.maxPlayers - players.length) }, (_, i) => (
              <li key={i} className="flex h-[74px] items-center rounded-papan border-2 border-dashed border-kertas-tepi px-4 text-tinta-soft">Menunggu pemain…</li>
            ))}
          </ul>
        </div>
        <aside>
          <div className="rounded-papan bg-tinta p-5 text-white">
            <p className="text-sm text-biru-200">Soal</p>
            <p className="text-lg font-semibold">{room.grade ? `Kelas ${room.grade}` : 'Campuran kelas 7–9'}, {room.total} soal</p>
            {host ? (
              <>
                <Button tone="kapur" size="lg" icon={Play} className="mt-5 w-full" busy={busy} disabled={!allReady} onClick={() => void run(roomSync.start)}>Mulai</Button>
                <p className="mt-3 text-sm text-biru-100">{others.length === 0 ? 'Butuh minimal 1 teman lagi.' : allReady ? 'Semua sudah siap.' : `Menunggu ${others.filter((p) => !p.ready).length} pemain menekan Siap.`}</p>
              </>
            ) : (
              <>
                <Button tone={me?.ready ? 'kertas' : 'kapur'} size="lg" icon={me?.ready ? X : Check} className="mt-5 w-full" busy={busy} onClick={() => void run(() => roomSync.ready(!me?.ready))}>{me?.ready ? 'Batal siap' : 'Siap'}</Button>
                <p className="mt-3 text-sm text-biru-100">{me?.ready ? 'Menunggu host memulai pertandingan.' : 'Tekan Siap kalau sudah siap bertanding.'}</p>
              </>
            )}
          </div>
          <Button icon={DoorOpen} className="mt-3 w-full" onClick={() => void leaveRoom(false, navigate)}>Keluar room</Button>
          <RoomChat />
        </aside>
      </div>
    </>
  );
}

/* ---------- Pertandingan ---------- */

function Ranking({ state, meId }: { state: RoomState; meId?: string }) {
  const { players, reveal, room } = state;
  const sorted = [...players].sort((a, b) => Number(a.left) - Number(b.left) || b.score - a.score || b.correct - a.correct || a.username.localeCompare(b.username));
  const H = 58;
  return (
    <ol className="relative" style={{ height: sorted.length * H }} aria-label="Peringkat sementara">
      {/* Urutan DOM tetap; hanya posisinya yang berpindah supaya pergerakannya terlihat. */}
      {players.map((p) => {
        const i = sorted.indexOf(p);
        const gain = reveal?.answers[p.id];
        return (
          <li key={p.id} className={cx('absolute inset-x-0 flex h-[52px] items-center gap-2.5 rounded-blok px-2.5 transition-transform duration-500', p.id === meId ? 'bg-kapur-200' : 'bg-white', (p.left || !p.online) && 'opacity-55')} style={{ transform: `translateY(${i * H}px)` }}>
            <span className="angka w-5 text-right font-judul text-sm font-bold">{i + 1}</span>
            <AvatarImage avatar={p.avatar} size={72} className="h-9 w-9 rounded-[7px] bg-biru-50" />
            <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{p.username}</span>
            {p.left ? <span className="text-xs">keluar</span> : !p.online ? <WifiSlash size={17} weight="bold" aria-label="terputus" /> : room.phase === 'question' && (p.answered ? <Check size={18} weight="bold" className="text-daun-600" aria-label="sudah menjawab" /> : <HourglassMedium size={17} className="text-tinta-soft" aria-label="sedang menjawab" />)}
            {room.phase === 'reveal' && gain && <span className={cx('angka text-sm font-semibold', gain.correct ? 'text-daun-600' : 'text-koreksi-600')}>+{gain.points}</span>}
            <span className="angka w-12 text-right font-judul text-[15px] font-bold">{p.score}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Countdown({ endsAt }: { endsAt: number }) {
  const [n, setN] = useState(() => Math.max(1, Math.ceil((endsAt - serverNow()) / 1000)));
  useEffect(() => {
    const timer = setInterval(() => setN(Math.max(1, Math.ceil((endsAt - serverNow()) / 1000))), 100);
    return () => clearInterval(timer);
  }, [endsAt]);
  useEffect(() => sfx('detik'), [n]);
  return (
    <div className="grid place-items-center py-20 text-center">
      <p className="text-lg text-tinta-soft">Pertandingan dimulai dalam</p>
      <p key={n} className="mt-5 grid h-40 w-40 animate-pantul place-items-center rounded-[32px] bg-kapur-400 font-judul text-7xl font-bold" style={{ boxShadow: '0 10px 0 0 #B87900' }} aria-live="assertive">{n}</p>
      <p className="mt-10 max-w-sm text-tinta-soft">Jawab dengan teliti. Jawaban salah bernilai 0, jadi jangan asal cepat.</p>
    </div>
  );
}

function Battle({ state }: { state: RoomState }) {
  const navigate = useNavigate();
  const me = useMe(state);
  const { room, question: q, reveal } = state;
  const [sending, setSending] = useState(false);
  const mine = me && reveal ? reveal.answers[me.id] : undefined;
  const heard = useRef('');
  useEffect(() => {
    // Bunyi hasil sekali per soal.
    const key = `${room.round}:${room.index}`;
    if (room.phase !== 'reveal' || heard.current === key) return;
    heard.current = key;
    sfx(mine?.correct ? 'benar' : 'salah');
  }, [room.phase, room.round, room.index, mine]);
  const submit = async (a: GivenAnswer) => {
    if (sending || me?.answered) return;
    setSending(true);
    await tryRoom(() => roomSync.answer(room.index, a));
    setSending(false);
  };
  const waiting = state.players.filter((p) => !p.left && p.online && !p.answered).length;
  const endsLocal = (room.endsAt ?? 0) - useRoom.getState().skew;
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Kurung kurawal wajib: di Chrome baru scrollIntoView mengembalikan Promise, dan React mengira itu fungsi pembersih.
    top.current?.scrollIntoView({ block: 'nearest' });
  }, [room.index]);
  return (
    <>
      <LinkNotice />
      <div ref={top} className="mb-5 flex items-center justify-between gap-4 pr-14">
        <div>
          <h1 className="text-lg font-semibold">Soal {room.index + 1} dari {room.total}</h1>
          {q && <p className="mt-0.5 flex items-center gap-2 text-sm text-tinta-soft"><DifficultyTag value={q.difficulty} /> {topicById(q.topic).name}, kelas {q.grade}</p>}
        </div>
        <Button size="sm" icon={DoorOpen} onClick={() => void leaveRoom(true, navigate)}>Keluar</Button>
      </div>
      <div className="grid gap-6 min-[900px]:grid-cols-[minmax(0,1fr)_250px]">
        <div>
          {room.phase === 'question' && <div className="mb-6"><RulerTimer key={room.index} total={Math.max(1, ((room.endsAt ?? 0) - (room.startedAt ?? 0)) / 1000)} endsAt={endsLocal} stopped={false} onExpire={() => undefined} /></div>}
          {q && <QuestionCard key={`${room.round}:${room.index}`} q={q} initial={state.myAnswer ?? undefined} verdict={reveal ? { correct: !!mine?.correct, answer: reveal.answer } : null} submitting={sending} locked={me?.answered} onSubmit={(a) => void submit(a)} />}
          {room.phase === 'question' && me?.answered && (
            <p role="status" className="mt-6 flex items-center gap-2.5 rounded-blok bg-biru-100 px-4 py-3 font-medium">
              <HourglassMedium size={22} weight="bold" aria-hidden /> Jawaban terkirim. {waiting ? `Menunggu ${waiting} pemain lain.` : 'Membuka hasil…'}
            </p>
          )}
          {reveal && q && (
            <div className="mt-6 animate-muncul">
              <Explanation q={q} answer={reveal.answer} steps={reveal.explanation} correct={!!mine?.correct} late={!mine} />
              <NextSoon endsAt={endsLocal} last={room.index + 1 >= room.total} />
            </div>
          )}
        </div>
        <aside>
          <h2 className="mb-2 font-judul text-base font-bold">Peringkat</h2>
          <Ranking state={state} meId={me?.id} />
          <RoomChat />
        </aside>
      </div>
    </>
  );
}
function NextSoon({ endsAt, last }: { endsAt: number; last: boolean }) {
  const [s, setS] = useState(() => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
  useEffect(() => {
    const timer = setInterval(() => setS(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))), 250);
    return () => clearInterval(timer);
  }, [endsAt]);
  return <p className="mt-4 font-medium text-tinta-soft">{last ? 'Hasil akhir' : 'Soal berikutnya'} dalam {s} detik</p>;
}

function Finished({ state }: { state: RoomState }) {
  const navigate = useNavigate();
  const me = useMe(state);
  const rows = state.results ?? [];
  const mine = rows.find((r) => r.playerId === me?.id);
  const host = state.room.hostId === me?.id;
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    sfx(mine?.rank === 1 ? 'menang' : 'koin', 2);
    // Hadiah dihitung server; data pemain dimuat ulang lalu perayaan ditampilkan setelah papan hasil terbaca.
    holdCelebrations(true);
    void refreshPlayer().finally(() => setTimeout(() => holdCelebrations(false), 2200));
  }, [mine]);
  return (
    <>
      {mine?.rank === 1 && <Confetti />}
      <PanelTitle about={mine ? (mine.xp || mine.coins ? `Kamu mendapat ${mine.xp} XP dan ${mine.coins} koin.` : 'Tidak ada hadiah kali ini. Hadiah butuh minimal satu jawaban benar dan dua pemain yang ikut menjawab.') : undefined}>
        {mine?.rank === 1 ? 'Kamu juara!' : mine ? `Peringkat ${mine.rank}` : 'Hasil akhir'}
      </PanelTitle>
      <ol className="overflow-hidden rounded-papan border-2 border-kertas-tepi bg-white" aria-label="Hasil akhir">
        {rows.map((r) => (
          <li key={r.playerId} className={cx('flex items-center gap-3 border-b-2 border-kertas-garis px-3 py-2.5 last:border-0 sm:gap-4 sm:px-4', r.playerId === me?.id && 'bg-kapur-100')}>
            <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-[9px] font-judul text-lg font-bold', r.rank === 1 ? 'bg-kapur-400' : r.rank === 2 ? 'bg-[#C9D3E8]' : r.rank === 3 ? 'bg-[#DE9C64]' : 'bg-biru-50')}>{r.rank}</span>
            <AvatarImage avatar={r.avatar} size={112} className="h-14 w-14 rounded-blok bg-biru-50" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-lg font-semibold">{r.username}</span>
              <span className="text-sm text-tinta-soft">{r.correct} dari {state.room.total} benar</span>
            </span>
            <span className="hidden text-right text-sm font-semibold sm:block">
              <Coins value={r.coins} sign size={15} />
              <span className="angka block">+{r.xp} XP</span>
            </span>
            <span className="angka w-20 text-right font-judul text-xl font-bold">{r.score}</span>
          </li>
        ))}
      </ol>
      <div className="mt-7 flex flex-wrap items-center gap-3">
        {host ? <Button tone="kapur" size="lg" onClick={() => void tryRoom(roomSync.rematch)}>Tanding ulang</Button> : <p className="font-medium text-tinta-soft">Host bisa membuka tanding ulang di room yang sama.</p>}
        <Button size="lg" icon={DoorOpen} onClick={() => void tryRoom(async () => { await roomSync.leave(); navigate('/dunia'); })}>Kembali ke pulau</Button>
      </div>
      <RoomChat />
    </>
  );
}

/* ---------- Halaman ---------- */

function OnlineArena() {
  const { code = '' } = useParams();
  const { id, state } = useRoom();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(!id);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (useRoom.getState().id) return setChecking(false);
    // Kembali ke room yang masih diikuti, atau langsung bergabung lewat tautan.
    void (async () => {
      const got = await tryRoom(() => roomSync.resume());
      if (got) navigate(`/dunia/arena/${got}`, { replace: true });
      else if (/^[A-Z0-9]{6}$/i.test(code)) {
        const joined = await tryRoom(() => roomSync.join(code));
        if (!joined) navigate('/dunia/arena', { replace: true });
      }
      setChecking(false);
    })();
  }, [code, navigate]);
  const phase = state?.room.phase;
  const playing = phase === 'question' || phase === 'reveal' || phase === 'countdown';
  useEffect(() => {
    if (!playing) return;
    useChallenge.setState({ guard: () => askConfirm({ title: 'Tinggalkan layar pertandingan?', body: 'Pertandingan tetap berjalan tanpa jawabanmu. Kamu bisa kembali lewat halaman Arena.', confirmText: 'Tinggalkan', cancelText: 'Tetap di sini' }) });
    return () => useChallenge.setState({ guard: null });
  }, [playing]);
  if (checking || (id && !state)) return <Spinner label="Membuka room…" className="py-28" />;
  if (!state) return <Entrance code={code.toUpperCase()} />;
  if (phase === 'lobby') return <Lobby state={state} />;
  if (phase === 'countdown') return <Countdown endsAt={state.room.endsAt!} />;
  if (phase === 'finished') return <Finished key={state.room.round} state={state} />;
  return <Battle state={state} />;
}

export default function ArenaPanel() {
  const mode = useSession((s) => s.mode);
  return mode === 'online' ? <OnlineArena /> : <DemoArena />;
}
