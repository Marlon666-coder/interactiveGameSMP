import { useState, type CSSProperties, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { sfx } from '@/audio/engine';
import { DEFAULT_AVATAR, randomAvatar } from '@/avatar/defaults';
import { AvatarEditor } from '@/components/AvatarEditor';
import { Button, cx, Field, Logo } from '@/components/kit';
import type { Grade } from '@/math/types';
import { errorCode, errorMessage } from '@/services/errors';
import { createCharacter, signOut, useSession } from '@/stores/session';
import { toast } from '@/stores/ui';
import { createRng, randomSeed } from '@/systems/rng';
import { USERNAME_RULE, usernameProblem } from '@/systems/username';
import { GameError } from '@/types/game';

const GRADES: { value: Grade; about: string }[] = [
  { value: 7, about: 'Bilangan, aljabar dasar, himpunan' },
  { value: 8, about: 'Koordinat, Pythagoras, lingkaran' },
  { value: 9, about: 'Akar, kuadrat, transformasi' },
];

/** Membuat karakter pertama: nama, kelas, dan penampilan awal. */
export default function CharacterSetup() {
  const { phase, mode } = useSession();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [grade, setGrade] = useState<Grade | null>(null);
  const [avatar, setAvatar] = useState(() => (Math.random() < 0.5 ? DEFAULT_AVATAR : randomAvatar(createRng(randomSeed()))));
  const [error, setError] = useState<{ name?: string; grade?: string }>({});
  const [busy, setBusy] = useState(false);
  if (phase === 'signed-out') return <Navigate to="/" replace />;
  if (phase === 'ready' && !busy) return <Navigate to="/dunia" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const problem = usernameProblem(name);
    const next = { name: problem ? errorMessage(new GameError(problem)) : undefined, grade: grade ? undefined : 'Pilih kelasmu dulu.' };
    setError(next);
    if (next.name || !grade) {
      sfx('salah');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setBusy(true);
    try {
      await createCharacter(name.trim(), grade, avatar);
      sfx('level');
      navigate('/dunia', { replace: true });
    } catch (err) {
      sfx('salah');
      if (errorCode(err).startsWith('USERNAME')) setError({ name: errorMessage(err) });
      else toast(errorMessage(err), 'bad');
      setBusy(false);
    }
  };
  return (
    <div className="kertas-kotak min-h-screen">
      <header className="mx-auto flex max-w-[1120px] items-center justify-between px-5 py-4 sm:px-8">
        <Logo height={30} />
        <button type="button" className="h-10 text-sm font-semibold text-biru-600 hover:underline" onClick={() => void signOut()}>{mode === 'demo' ? 'Batal' : 'Keluar dari akun'}</button>
      </header>
      <main className="mx-auto max-w-[1120px] px-5 pb-16 pt-4 sm:px-8">
        <h1 className="font-judul text-3xl font-bold tracking-[-0.025em] sm:text-4xl">Buat karaktermu</h1>
        <p className="mt-2 text-tinta-soft">
          Semuanya bisa diubah lagi nanti di Avatar Studio.
          {mode === 'demo' && ' Kamu bermain di Mode Demo: karakter ini hanya tersimpan di perangkat ini.'}
        </p>
        <form onSubmit={(e) => void submit(e)}>
          <div className="mb-8 mt-7 grid gap-6 rounded-papan border-2 border-kertas-tepi bg-white p-5 md:grid-cols-[300px_1fr]">
            <Field label="Nama pemain" value={name} onChange={(e) => setName(e.target.value)} error={error.name} hint={USERNAME_RULE} maxLength={16} autoComplete="off" spellCheck={false} placeholder="contoh: Rani_07" autoFocus />
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">Kelas</legend>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {GRADES.map((g) => {
                  const on = g.value === grade;
                  return (
                    <label key={g.value} style={{ '--tepi': on ? '#192D7C' : '#C3D3EF' } as CSSProperties} className={cx('balok pilih-mati cursor-pointer rounded-blok px-4 py-2.5 focus-within:ring-4 focus-within:ring-langit-300', on ? 'bg-biru-500 text-white' : 'bg-biru-50 hover:bg-biru-100')}>
                      <input type="radio" name="kelas" className="sr-only" checked={on} onChange={() => (sfx('klik'), setGrade(g.value), setError((x) => ({ ...x, grade: undefined })))} />
                      <span className="block text-lg font-semibold">Kelas {g.value}</span>
                      <span className={cx('block text-[13px] leading-snug', on ? 'text-biru-100' : 'text-tinta-soft')}>{g.about}</span>
                    </label>
                  );
                })}
              </div>
              {error.grade && <p className="mt-2 text-sm font-medium text-koreksi-600">{error.grade}</p>}
            </fieldset>
          </div>
          <AvatarEditor
            value={avatar}
            onChange={setAvatar}
            inventory={[]}
            starterOnly
            footer={
              <Button type="submit" tone="kapur" size="lg" busy={busy} className="mt-5 w-full">
                Masuk ke pulau
              </Button>
            }
          />
        </form>
      </main>
    </div>
  );
}
