import { CaretDown, Users, WifiSlash } from '@phosphor-icons/react';
import { useState, type FormEvent } from 'react';
import { AvatarImage } from '@/components/AvatarImage';
import { Button, cx, Field } from '@/components/kit';
import { setInputEnabled } from '@/game/input';
import { useOnline } from '@/multiplayer/store';
import { WORLD_CODE } from '@/multiplayer/worldRoom';
import { joinWorld } from '@/multiplayer/session';

/** Status dunia bersama: siapa saja yang benar-benar terhubung, dan pindah ke dunia kelas. */
export function OnlineStatus() {
  const { status, world, players } = useOnline();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const list = Object.values(players);
  const text = {
    off: 'Tidak terhubung', connecting: 'Menghubungkan…', reconnecting: 'Menyambung ulang…', failed: 'Gagal terhubung', online: list.length ? `${list.length + 1} pemain di sini` : 'Hanya kamu di sini',
  }[status];
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = code.trim().toLowerCase();
    if (!WORLD_CODE.test(v)) return setError('Pakai 3–24 huruf kecil, angka, atau tanda hubung.');
    setError(null);
    setOpen(false);
    joinWorld(v);
  };
  const publicWorld = !world || /^umum-\d+$/.test(world);
  return (
    <div className="relative">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="balok pilih-mati pointer-events-auto flex h-10 items-center gap-2 rounded-blok bg-white px-3 text-sm font-semibold">
        {status === 'failed' || status === 'off' ? <WifiSlash size={18} weight="bold" className="text-koreksi-500" aria-hidden /> : <span className={cx('h-2.5 w-2.5 rounded-[3px]', status === 'online' ? 'bg-daun-500' : 'animate-pulse bg-kapur-500')} />}
        {text}
        <CaretDown size={14} weight="bold" aria-hidden />
      </button>
      {open && (
        <div className="pointer-events-auto absolute left-0 top-full z-20 mt-3 w-[min(340px,calc(100vw-32px))] animate-muncul rounded-papan border-2 border-kertas-tepi bg-white p-4 shadow-blok-lg">
          <h2 className="font-semibold">{publicWorld ? `Dunia umum${world ? ` ${world.split('-')[1]}` : ''}` : `Dunia kelas "${world}"`}</h2>
          {list.length ? (
            <ul className="mt-2 max-h-52 space-y-1 overflow-y-auto">
              {list.map((p) => (
                <li key={p.id} className="flex items-center gap-2.5">
                  <AvatarImage avatar={p.avatar} size={72} className="h-9 w-9 rounded-[7px] bg-biru-50" />
                  <span className="min-w-0 flex-1 truncate font-medium">{p.username}</span>
                  <span className="text-sm text-tinta-soft">Level {p.level}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 flex items-start gap-2 text-sm text-tinta-soft">
              <Users size={18} className="mt-0.5 shrink-0" aria-hidden />
              Belum ada pemain lain. Ajak temanmu masuk ke dunia yang sama.
            </p>
          )}
          <form onSubmit={submit} className="mt-4 border-t-2 border-kertas-garis pt-3">
            <Field label="Dunia kelas" placeholder="contoh: kelas-7a" value={code} onChange={(e) => setCode(e.target.value)} onFocus={() => setInputEnabled(false)} onBlur={() => setInputEnabled(true)} error={error} hint="Semua yang mengetik kode sama akan bertemu di dunia yang sama." autoCapitalize="none" autoCorrect="off" maxLength={24} />
            <div className="mt-3 flex gap-2">
              <Button type="submit" tone="biru" size="sm">Masuk dunia kelas</Button>
              {!publicWorld && <Button size="sm" onClick={() => { setOpen(false); joinWorld(null); }}>Dunia umum</Button>}
              {publicWorld && (status === 'failed' || status === 'off') && <Button size="sm" onClick={() => { setOpen(false); joinWorld(null); }}>Coba lagi</Button>}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
