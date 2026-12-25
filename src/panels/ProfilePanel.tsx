import { Medal, PencilSimple } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import { AvatarImage } from '@/components/AvatarImage';
import { Bar, Coins, cx } from '@/components/kit';
import { PanelTitle } from '@/components/Notebook';
import { fmt } from '@/math/format';
import { TOPICS, topicById } from '@/math/topics';
import { usePlayer, useSession } from '@/stores/session';
import { ACHIEVEMENTS } from '@/systems/achievements';
import { levelProgress } from '@/systems/levels';
import { Mastery } from './AcademyPanel';

const date = (iso: string) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(iso));

export default function ProfilePanel() {
  const p = usePlayer();
  const online = useSession((s) => s.mode === 'online');
  const lv = levelProgress(p.xp);
  const accuracy = p.stats.answered ? Math.round((p.stats.correct / p.stats.answered) * 100) : null;
  const grades = new Set(Object.entries(p.topics).filter(([, t]) => t.correct > 0).map(([id]) => topicById(id).grade)).size;
  const topics = TOPICS.filter((t) => p.topics[t.id]).map((t) => ({ t, s: p.topics[t.id]! })).sort((a, b) => b.s.skill - a.s.skill);
  const facts: [string, string][] = [
    ['Soal dikerjakan', fmt(p.stats.answered)],
    ['Akurasi', accuracy === null ? 'Belum ada' : `${accuracy}%`],
    ['Tantangan selesai', fmt(p.stats.challenges)],
    ['Benar beruntun terbaik', fmt(p.stats.bestStreak)],
    ['Peti dibuka', fmt(p.stats.chests)],
    ['Menang Math Battle', online ? `${p.stats.wins} dari ${p.stats.matches}` : 'Mode online saja'],
  ];
  return (
    <>
      <PanelTitle about={`Kelas ${p.grade}, bergabung ${date(p.createdAt)}${online ? '' : ' (Mode Demo)'}`}>{p.username}</PanelTitle>
      <div className="grid gap-5 md:grid-cols-[260px_1fr]">
        <div className="relative rounded-papan bg-gradient-to-b from-langit-200 to-langit-100 p-3">
          <AvatarImage avatar={p.avatar} view="full" size={384} className="mx-auto w-full max-w-[240px]" alt={`Avatar ${p.username}`} />
          <Link to="/dunia/studio" className="balok absolute bottom-3 right-3 flex h-10 items-center gap-1.5 rounded-blok bg-white px-3 text-sm font-semibold">
            <PencilSimple size={17} weight="bold" aria-hidden /> Ubah
          </Link>
        </div>
        <div>
          <div className="rounded-papan bg-tinta p-5 text-white">
            <div className="flex items-end justify-between gap-4">
              <p className="font-judul text-4xl font-bold">Level {p.level}</p>
              <Coins value={p.coins} size={24} className="text-xl" />
            </div>
            <div className="mt-4">
              <Bar ratio={lv.ratio} tone="bg-kapur-400" track="bg-biru-800" height={16} label="Kemajuan level" />
            </div>
            <p className="angka mt-2 flex flex-wrap justify-between gap-x-4 text-sm text-biru-100">
              <span>Total {fmt(p.xp)} XP</span>
              <span>{lv.isMax ? 'Level maksimum' : `${fmt(lv.needed - lv.current)} XP lagi ke level ${p.level + 1}`}</span>
            </p>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-0.5 overflow-hidden rounded-papan border-2 border-kertas-tepi bg-kertas-garis sm:grid-cols-3">
            {facts.map(([k, v]) => (
              <div key={k} className="bg-white p-3.5">
                <dt className="text-sm text-tinta-soft">{k}</dt>
                <dd className="angka mt-0.5 text-xl font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <h2 className="mb-3 mt-10 font-judul text-xl font-bold">Penguasaan materi</h2>
      {topics.length ? (
        <table className="w-full overflow-hidden rounded-papan bg-white text-left text-[15px]">
          <thead className="bg-biru-100 text-sm">
            <tr>
              <th className="px-4 py-2.5 font-semibold">Materi</th>
              <th className="hidden px-4 py-2.5 font-semibold sm:table-cell">Penguasaan</th>
              <th className="px-4 py-2.5 text-right font-semibold">Akurasi</th>
              <th className="px-4 py-2.5 text-right font-semibold">Soal</th>
            </tr>
          </thead>
          <tbody>
            {topics.map(({ t, s }) => (
              <tr key={t.id} className="border-t-2 border-kertas-garis">
                <td className="px-4 py-2.5">
                  <Link to={`/dunia/akademi/${t.id}`} className="font-semibold hover:underline">{t.name}</Link>
                  <span className="block text-sm text-tinta-soft">Kelas {t.grade}</span>
                </td>
                <td className="hidden px-4 sm:table-cell"><Mastery skill={s.skill} answered={s.answered} /></td>
                <td className="angka px-4 text-right font-semibold">{Math.round((s.correct / s.answered) * 100)}%</td>
                <td className="angka px-4 text-right">{s.answered}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="rounded-papan bg-white p-5 text-tinta-soft">
          Belum ada materi yang dikerjakan. <Link to="/dunia/akademi" className="font-semibold text-biru-600 underline underline-offset-2">Pilih materi pertamamu</Link>
        </p>
      )}

      <h2 className="mb-3 mt-10 font-judul text-xl font-bold">Pencapaian ({p.achievements.length} dari {ACHIEVEMENTS.length})</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {ACHIEVEMENTS.map((a) => {
          const got = p.achievements.find((x) => x.id === a.id);
          const pr = a.progress({ ...p, grades });
          return (
            <li key={a.id} className={cx('flex items-center gap-3.5 rounded-papan border-2 p-3.5', got ? 'border-kapur-400 bg-kapur-100' : 'border-kertas-tepi bg-white')}>
              <span className={cx('grid h-12 w-12 shrink-0 place-items-center rounded-blok', got ? 'bg-kapur-400 text-tinta' : 'bg-biru-50 text-biru-300')}>
                <Medal size={28} weight={got ? 'fill' : 'regular'} aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold leading-tight">{a.name}</h3>
                <p className="text-sm leading-snug text-tinta-soft">{a.about}</p>
                {got ? (
                  <p className="mt-0.5 text-sm font-medium text-kapur-600">Terbuka {date(got.unlockedAt)}</p>
                ) : a.online && !online ? (
                  <p className="mt-0.5 text-sm text-koreksi-600">Hanya di mode online</p>
                ) : (
                  <div className="mt-1.5 flex items-center gap-2.5">
                    <Bar ratio={pr.value / pr.target} height={8} tone="bg-biru-400" label={a.name} />
                    <span className="angka shrink-0 text-xs text-tinta-soft">{a.id === 'math-expert' && pr.target === 90 ? `${pr.value}% dari 90%` : `${Math.min(pr.value, pr.target)}/${pr.target}`}</span>
                  </div>
                )}
              </div>
              <Coins value={a.coins} size={15} className="text-sm" />
            </li>
          );
        })}
      </ul>
    </>
  );
}
