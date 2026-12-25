import { SignOut } from '@phosphor-icons/react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { sfx } from '@/audio/engine';
import { Button, Field, Segmented, Slider, Toggle } from '@/components/kit';
import { PanelTitle } from '@/components/Notebook';
import { useWorld } from '@/game/live';
import { useQuality } from '@/game/quality';
import type { Grade } from '@/math/types';
import { errorMessage } from '@/services/errors';
import { onlineConfigured } from '@/services/supabase';
import { act, backend, signOut, usePlayer, useSession } from '@/stores/session';
import { useSettings, type Quality } from '@/stores/settings';
import { askConfirm, toast } from '@/stores/ui';
import { usernameProblem } from '@/systems/username';
import { GameError } from '@/types/game';

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mb-6 rounded-papan border-2 border-kertas-tepi bg-white p-5">
    <h2 className="mb-1 font-judul text-lg font-bold">{title}</h2>
    {children}
  </section>
);
const LEVEL = { low: 'rendah', medium: 'sedang', high: 'tinggi' };
const KEYS: [string, string][] = [
  ['W A S D atau panah', 'Berjalan'], ['Shift', 'Berlari'], ['Spasi', 'Melompat'], ['Seret mouse', 'Memutar kamera'], ['Roda mouse', 'Memperbesar atau memperkecil'],
  ['E', 'Berinteraksi'], ['G', 'Menggali di titik koordinat'], ['M', 'Peta'], ['T', 'Pesan cepat dan gerakan'], ['Esc', 'Profil, atau menutup buku'],
];

function Account() {
  const player = usePlayer();
  const { mode, email } = useSession();
  const navigate = useNavigate();
  const [name, setName] = useState(player.username);
  const [grade, setGrade] = useState<Grade>(player.grade);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmName, setConfirmName] = useState('');
  const demo = mode === 'demo';
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const problem = usernameProblem(name);
    if (problem) return setError(errorMessage(new GameError(problem)));
    setError(null);
    setBusy(true);
    if (await act((b) => b.updateProfile(name, grade))) {
      sfx('beli');
      toast('Profil tersimpan.', 'good');
    }
    setBusy(false);
  };
  const leave = async () => {
    const ok = await askConfirm(
      demo
        ? { title: 'Keluar dari Mode Demo?', body: 'Progres demo tetap tersimpan di perangkat ini. Kamu bisa melanjutkannya dari halaman depan.', confirmText: 'Keluar' }
        : { title: 'Keluar dari akun?', body: 'Progresmu aman di server. Login lagi kapan saja untuk melanjutkan.', confirmText: 'Keluar' },
    );
    if (!ok) return;
    navigate('/');
    await signOut();
  };
  const remove = async () => {
    const ok = await askConfirm({
      title: demo ? 'Hapus progres demo?' : 'Hapus akun ini?',
      body: demo ? 'Level, koin, item, dan avatar demo di perangkat ini akan hilang. Tindakan ini tidak bisa dibatalkan.' : 'Akun, level, koin, item, dan riwayatmu dihapus permanen dari server. Tindakan ini tidak bisa dibatalkan.',
      confirmText: 'Hapus permanen',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await backend().deleteAccount(confirmName);
      navigate('/');
      await signOut();
      toast(demo ? 'Progres demo dihapus.' : 'Akunmu sudah dihapus.', 'info');
    } catch (e) {
      toast(errorMessage(e), 'bad');
    }
  };
  return (
    <Section title="Akun">
      <p className="mb-4 text-[15px] text-tinta-soft">{demo ? 'Kamu bermain di Mode Demo. Progres hanya ada di perangkat ini dan multiplayer tidak aktif.' : `Login sebagai ${email ?? 'akun online'}. Progres tersimpan di server.`}</p>
      {demo && (
        <div className="mb-5 rounded-blok bg-kapur-100 p-4 text-[15px]">
          {onlineConfigured ? (
            <>
              <p>Akun online menyimpan progres di server dan membuka multiplayer. Progres demo tidak ikut dipindahkan, supaya peringkat online tetap adil.</p>
              <Button size="sm" tone="kapur" className="mt-3" onClick={() => void (async () => { navigate('/daftar'); await signOut(); })()}>Buat akun online</Button>
            </>
          ) : (
            <p>Situs ini belum dihubungkan ke Supabase, jadi akun online dan multiplayer belum tersedia. Pengelola bisa mengaktifkannya lewat panduan docs/SUPABASE.md di repositori.</p>
          )}
        </div>
      )}
      <form onSubmit={(e) => void save(e)} className="grid gap-4 sm:max-w-md">
        <Field label="Nama pemain" value={name} onChange={(e) => setName(e.target.value)} error={error} maxLength={16} autoComplete="off" />
        <div>
          <p className="mb-1.5 text-sm font-semibold">Kelas</p>
          <Segmented<Grade> label="Kelas" value={grade} onChange={setGrade} options={[7, 8, 9].map((g) => ({ value: g as Grade, label: `Kelas ${g}` }))} className="w-full" />
        </div>
        <Button type="submit" tone="biru" busy={busy} disabled={name.trim() === player.username && grade === player.grade} className="justify-self-start">Simpan profil</Button>
      </form>
      <div className="mt-6 flex flex-wrap gap-3 border-t-2 border-kertas-garis pt-5">
        <Button icon={SignOut} onClick={() => void leave()}>{demo ? 'Keluar dari Mode Demo' : 'Keluar dari akun'}</Button>
      </div>
      <details className="mt-5">
        <summary className="cursor-pointer py-1 font-semibold text-koreksi-600">{demo ? 'Hapus progres demo' : 'Hapus akun'}</summary>
        <div className="mt-3 grid gap-3 sm:max-w-md">
          <Field label={`Ketik "${player.username}" untuk melanjutkan`} value={confirmName} onChange={(e) => setConfirmName(e.target.value)} autoComplete="off" />
          <Button tone="merah" disabled={confirmName.trim().toLowerCase() !== player.username.toLowerCase()} onClick={() => void remove()} className="justify-self-start">{demo ? 'Hapus progres demo' : 'Hapus akun saya'}</Button>
        </div>
      </details>
    </Section>
  );
}

export default function SettingsPanel() {
  const s = useSettings();
  const q = useQuality();
  const fps = useWorld((w) => w.fps);
  return (
    <>
      <PanelTitle>Pengaturan</PanelTitle>
      <div className="gap-6 lg:columns-2 [&>section]:break-inside-avoid">
        <Section title="Audio">
          <Slider label="Volume utama" value={s.master} onChange={(master) => s.set({ master })} />
          <Slider label="Musik" value={s.music} onChange={(music) => s.set({ music })} />
          <Slider label="Efek suara" value={s.sfx} onChange={(v) => s.set({ sfx: v })} />
          <Button size="sm" className="mt-2" quiet onClick={() => sfx('benar')}>Coba suara</Button>
        </Section>
        <Section title="Grafik">
          <p className="mb-2 mt-2 text-sm font-semibold">Kualitas</p>
          <Segmented<Quality> label="Kualitas grafik" value={s.quality} onChange={(quality) => s.set({ quality })} options={[{ value: 'auto', label: 'Otomatis' }, { value: 'low', label: 'Rendah' }, { value: 'medium', label: 'Sedang' }, { value: 'high', label: 'Tinggi' }]} className="flex-wrap" />
          <p className="mt-2 text-sm text-tinta-soft">Sekarang memakai grafik {LEVEL[q.level]}{fps > 0 && `, terakhir ${fps} FPS`}. Mode otomatis menurunkan grafik kalau permainan tersendat.</p>
          <Toggle label="Tampilkan FPS" checked={s.showFps} onChange={(showFps) => s.set({ showFps })} />
          <Toggle label="Kurangi animasi" hint="Mematikan efek gerak di menu dan perubahan sudut pandang saat berlari." checked={s.reduceMotion} onChange={(reduceMotion) => s.set({ reduceMotion })} />
          <Toggle label="Nama pemain lain" hint="Papan nama di atas avatar." checked={s.nameTags} onChange={(nameTags) => s.set({ nameTags })} />
        </Section>
        <Section title="Kontrol">
          <Slider label="Kepekaan kamera" min={0.3} max={2.5} step={0.1} value={s.sensitivity} onChange={(sensitivity) => s.set({ sensitivity })} format={(v) => `${v.toFixed(1).replace('.', ',')}×`} />
          <Toggle label="Balik arah vertikal kamera" checked={s.invertY} onChange={(invertY) => s.set({ invertY })} />
          <Toggle label="Selalu berlari" hint="Shift menjadi tombol berjalan." checked={s.autoRun} onChange={(autoRun) => s.set({ autoRun })} />
          <dl className="mt-3 border-t-2 border-kertas-garis pt-3 text-[15px]">
            {KEYS.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-1">
                <dt className="font-semibold">{k}</dt>
                <dd className="text-right text-tinta-soft">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-sm text-tinta-soft">Di layar sentuh: joystick kiri untuk bergerak (dorong penuh untuk berlari), geser layar untuk memutar kamera, cubit untuk memperbesar.</p>
        </Section>
        <Account />
      </div>
      <Button size="sm" onClick={() => (s.reset(), toast('Audio, grafik, dan kontrol kembali ke setelan awal.', 'info'))}>Kembalikan setelan awal</Button>
    </>
  );
}
