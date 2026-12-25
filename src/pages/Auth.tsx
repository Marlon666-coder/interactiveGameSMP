import { ArrowLeft, Eye, EyeSlash } from '@phosphor-icons/react';
import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { sfx } from '@/audio/engine';
import { Button, cx, Field, Logo } from '@/components/kit';
import { errorMessage } from '@/services/errors';
import { onlineConfigured } from '@/services/supabase';
import { AuthError, requestPasswordReset, setNewPassword, signIn, signUp, startDemo, useSession } from '@/stores/session';
import { toast } from '@/stores/ui';

type View = 'masuk' | 'daftar' | 'lupa' | 'atur';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const emailProblem = (v: string) => (EMAIL.test(v.trim()) ? null : 'Tulis alamat email yang lengkap, misalnya nama@gmail.com.');
const passwordProblem = (v: string) => (v.length < 8 ? 'Minimal 8 karakter.' : !/[a-z]/i.test(v) || !/\d/.test(v) ? 'Pakai campuran huruf dan angka.' : null);

function Password({ label, value, onChange, error, hint, fresh }: { label: string; value: string; onChange(v: string): void; error?: string | null; hint?: string; fresh?: boolean }) {
  const [show, setShow] = useState(false);
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <div className="relative">
        <input id={id} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={fresh ? 'new-password' : 'current-password'} aria-invalid={!!error} aria-describedby={error || hint ? `${id}-info` : undefined} className={cx('h-12 w-full rounded-blok border-2 bg-white pl-3.5 pr-12 text-base focus:outline-none focus:ring-4', error ? 'border-koreksi-500 focus:ring-koreksi-100' : 'border-kertas-tepi focus:border-biru-500 focus:ring-biru-100')} />
        <button type="button" aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-tinta-soft">
          {show ? <EyeSlash size={21} weight="bold" aria-hidden /> : <Eye size={21} weight="bold" aria-hidden />}
        </button>
      </div>
      {(error || hint) && <p id={`${id}-info`} className={cx('mt-1.5 text-sm', error ? 'font-medium text-koreksi-600' : 'text-tinta-soft')}>{error || hint}</p>}
    </div>
  );
}

function Shell({ title, about, children, footer }: { title: string; about?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="kertas-kotak grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
      <aside className="di-gelap relative hidden overflow-hidden bg-biru-700 text-white lg:block">
        <img src="./gambar/pulau.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-90" />
        <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-biru-900/70 to-transparent p-8 pb-24">
          <Link to="/" aria-label="Ke halaman depan"><Logo light height={36} /></Link>
        </div>
      </aside>
      <main className="flex flex-col px-5 py-6 sm:px-12">
        <div className="flex items-center justify-between lg:justify-end">
          <Link to="/" className="lg:hidden" aria-label="Ke halaman depan"><Logo height={30} /></Link>
          <Link to="/" className="inline-flex h-10 items-center gap-1.5 text-sm font-semibold text-biru-600 hover:underline"><ArrowLeft size={17} weight="bold" aria-hidden /> Halaman depan</Link>
        </div>
        <div className="mx-auto my-auto w-full max-w-md py-10">
          <h1 className="font-judul text-3xl font-bold tracking-[-0.02em]">{title}</h1>
          {about && <p className="mt-2 text-tinta-soft">{about}</p>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-7 border-t-2 border-kertas-tepi pt-5 text-[15px] text-tinta-soft">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
const go = 'font-semibold text-biru-600 underline underline-offset-2';

function DemoOffer() {
  const navigate = useNavigate();
  return (
    <p className="mt-3">
      Belum mau membuat akun?{' '}
      <button type="button" className={go} onClick={() => void startDemo().then(() => navigate(useSession.getState().player ? '/dunia' : '/karakter'))}>Main Mode Demo</button>. Progresnya hanya di perangkat ini.
    </p>
  );
}

function Form({ children, onSubmit }: { children: (busy: boolean, error: string | null) => ReactNode; onSubmit(): Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setError(null);
        onSubmit()
          .catch((err: unknown) => {
            sfx('salah');
            setError(err instanceof AuthError ? err.message : errorMessage(err));
          })
          .finally(() => setBusy(false));
      }}
    >
      {children(busy, error)}
      {error && <p role="alert" className="rounded-blok bg-koreksi-100 px-4 py-3 text-[15px] font-medium text-koreksi-600">{error}</p>}
    </form>
  );
}
/** Menghentikan pengiriman kalau ada isian yang salah. */
class Invalid extends AuthError {}

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bad, setBad] = useState<string | null>(null);
  return (
    <Shell title="Masuk" about="Lanjutkan petualanganmu." footer={<><p>Belum punya akun? <Link to="/daftar" className={go}>Daftar gratis</Link></p><DemoOffer /></>}>
      <Form
        onSubmit={async () => {
          const p = emailProblem(email);
          setBad(p);
          if (p) throw new Invalid('Periksa lagi alamat emailmu.');
          await signIn(email.trim(), password);
        }}
      >
        {(busy) => (
          <>
            <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" error={bad} />
            <Password label="Kata sandi" value={password} onChange={setPassword} />
            <Link to="/lupa-sandi" className="justify-self-start text-sm font-semibold text-biru-600 hover:underline">Lupa kata sandi?</Link>
            <Button type="submit" tone="kapur" size="lg" busy={busy} disabled={!email || !password}>Masuk</Button>
          </>
        )}
      </Form>
    </Shell>
  );
}

function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bad, setBad] = useState<{ email: string | null; password: string | null }>({ email: null, password: null });
  const [sent, setSent] = useState(false);
  if (sent) {
    return (
      <Shell title="Cek emailmu" footer={<p>Tidak ada di kotak masuk? Lihat folder spam, atau <button type="button" className={go} onClick={() => setSent(false)}>daftar dengan email lain</button>.</p>}>
        <p className="text-lg leading-relaxed">Kami mengirim tautan konfirmasi ke <strong>{email}</strong>. Buka tautan itu di browser yang sama, lalu kamu langsung bisa membuat karakter.</p>
      </Shell>
    );
  }
  return (
    <Shell title="Buat akun" about="Progres, item, dan peringkatmu tersimpan di server." footer={<><p>Sudah punya akun? <Link to="/masuk" className={go}>Masuk</Link></p><DemoOffer /></>}>
      <Form
        onSubmit={async () => {
          const next = { email: emailProblem(email), password: passwordProblem(password) };
          setBad(next);
          if (next.email || next.password) throw new Invalid('Ada isian yang perlu diperbaiki.');
          if ((await signUp(email.trim(), password)) === 'confirm') setSent(true);
        }}
      >
        {(busy) => (
          <>
            <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" error={bad.email} hint="Hanya dipakai untuk masuk dan mengatur ulang sandi. Pemain lain tidak bisa melihatnya." />
            <Password label="Kata sandi" value={password} onChange={setPassword} error={bad.password} hint="Minimal 8 karakter, campuran huruf dan angka." fresh />
            <Button type="submit" tone="kapur" size="lg" busy={busy} disabled={!email || !password}>Buat akun</Button>
          </>
        )}
      </Form>
    </Shell>
  );
}

function Forgot() {
  const [email, setEmail] = useState('');
  const [bad, setBad] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  return (
    <Shell title="Atur ulang kata sandi" about={sent ? undefined : 'Tulis email akunmu. Kami kirimkan tautan untuk membuat kata sandi baru.'} footer={<p>Ingat lagi? <Link to="/masuk" className={go}>Masuk</Link></p>}>
      {sent ? (
        <p className="text-lg leading-relaxed">Kalau <strong>{email}</strong> terdaftar, tautannya akan sampai dalam beberapa menit. Buka tautan itu di browser yang sama.</p>
      ) : (
        <Form
          onSubmit={async () => {
            const p = emailProblem(email);
            setBad(p);
            if (p) throw new Invalid('Periksa lagi alamat emailmu.');
            await requestPasswordReset(email.trim());
            setSent(true);
          }}
        >
          {(busy) => (
            <>
              <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" error={bad} />
              <Button type="submit" tone="kapur" size="lg" busy={busy} disabled={!email}>Kirim tautan</Button>
            </>
          )}
        </Form>
      )}
    </Shell>
  );
}

function Reset() {
  const navigate = useNavigate();
  const { mode, phase } = useSession();
  const [password, setPassword] = useState('');
  const [bad, setBad] = useState<string | null>(null);
  if (mode !== 'online') {
    return (
      <Shell title="Tautannya sudah tidak berlaku" footer={<p><Link to="/masuk" className={go}>Kembali ke halaman masuk</Link></p>}>
        <p className="text-lg leading-relaxed">Buka tautan terbaru dari emailmu di browser yang sama, atau <Link to="/lupa-sandi" className={go}>minta tautan baru</Link>.</p>
      </Shell>
    );
  }
  return (
    <Shell title="Kata sandi baru">
      <Form
        onSubmit={async () => {
          const p = passwordProblem(password);
          setBad(p);
          if (p) throw new Invalid('Kata sandinya belum memenuhi syarat.');
          await setNewPassword(password);
          toast('Kata sandi baru tersimpan.', 'good');
          navigate(phase === 'needs-character' ? '/karakter' : '/dunia');
        }}
      >
        {(busy) => (
          <>
            <Password label="Kata sandi baru" value={password} onChange={setPassword} error={bad} hint="Minimal 8 karakter, campuran huruf dan angka." fresh />
            <Button type="submit" tone="kapur" size="lg" busy={busy} disabled={!password}>Simpan kata sandi</Button>
          </>
        )}
      </Form>
    </Shell>
  );
}

export default function Auth({ view }: { view: View }) {
  const { phase, mode } = useSession();
  const navigate = useNavigate();
  useEffect(() => {
    if (onlineConfigured) return;
    toast('Akun online belum tersedia di situs ini. Kamu bisa bermain di Mode Demo.', 'info');
    navigate('/', { replace: true });
  }, [navigate]);
  if (!onlineConfigured) return null;
  if (view === 'atur') return <Reset />;
  if (mode === 'online' && phase === 'ready') return <Navigate to="/dunia" replace />;
  if (mode === 'online' && phase === 'needs-character') return <Navigate to="/karakter" replace />;
  return view === 'masuk' ? <Login /> : view === 'daftar' ? <Register /> : <Forgot />;
}
