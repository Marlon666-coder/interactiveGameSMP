import { ArrowRight, Check, Lightning, X } from '@phosphor-icons/react';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { sfx } from '@/audio/engine';
import { answerText } from '@/math/check';
import { TYPE_LABEL, type AnswerKey, type GivenAnswer, type PublicQuestion } from '@/math/types';
import { Button, cx } from './kit';
import { Figure } from './Figure';
import { MathText } from './MathText';

export type Verdict = { correct: boolean; answer: AnswerKey } | null;

/** Penggaris yang memendek: sisa waktu bisa dibaca dari ujungnya. */
export function RulerTimer({ total, endsAt, stopped, onExpire }: { total: number; endsAt: number; stopped: boolean; onExpire(): void }) {
  const [left, setLeft] = useState(() => Math.max(0, (endsAt - Date.now()) / 1000));
  const fired = useRef(false);
  const expire = useRef(onExpire);
  expire.current = onExpire;
  useEffect(() => {
    fired.current = false;
  }, [endsAt]);
  useEffect(() => {
    if (stopped) return;
    let beeped = Infinity;
    const tick = () => {
      const s = Math.max(0, (endsAt - Date.now()) / 1000);
      setLeft(s);
      const whole = Math.ceil(s);
      if (whole <= 5 && whole > 0 && whole < beeped) {
        beeped = whole;
        sfx('detik');
      }
      if (s <= 0 && !fired.current) {
        fired.current = true;
        expire.current();
      }
    };
    tick();
    const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
  }, [endsAt, stopped]);
  const pct = Math.min(100, (left / total) * 100);
  const low = left <= Math.max(5, total * 0.2);
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-8 flex-1 overflow-hidden rounded-[6px] bg-biru-100" aria-hidden>
        <div
          className={cx('h-full rounded-[6px] border-b-[5px] transition-[width] duration-200 ease-linear', low ? 'border-koreksi-600 bg-koreksi-400' : 'border-kapur-600 bg-kapur-400')}
          style={{ width: `${pct}%`, backgroundImage: 'repeating-linear-gradient(90deg, rgba(19,33,92,.65) 0 2px, transparent 2px 40px), repeating-linear-gradient(90deg, rgba(19,33,92,.5) 0 1.5px, transparent 1.5px 8px)', backgroundSize: '100% 14px, 100% 8px', backgroundRepeat: 'no-repeat' }}
        />
      </div>
      <span role="timer" aria-label={`Sisa ${Math.ceil(left)} detik`} className={cx('angka w-14 text-right font-judul text-lg font-bold', low ? 'text-koreksi-600' : 'text-tinta')}>
        {Math.floor(Math.ceil(left) / 60) > 0 ? `${Math.floor(Math.ceil(left) / 60)}:${String(Math.ceil(left) % 60).padStart(2, '0')}` : Math.ceil(left)}
      </span>
    </div>
  );
}

const LETTERS = ['A', 'B', 'C', 'D'];
/** Coretan pena merah guru: melingkari jawaban benar atau mencoret jawaban salah. */
const RedPen = ({ kind }: { kind: 'circle' | 'strike' }) => (
  <svg aria-hidden viewBox="0 0 200 60" preserveAspectRatio="none" className="pointer-events-none absolute -inset-x-2 -inset-y-1.5 h-[calc(100%+12px)] w-[calc(100%+16px)] overflow-visible">
    <path
      d={kind === 'circle' ? 'M34 6C90 -3 170 0 192 20c12 14-8 34-70 38C60 62 4 54 5 30 6 14 50 2 110 4' : 'M8 34C60 24 130 38 192 24'}
      fill="none"
      stroke="#E83F57"
      strokeWidth="3.500"
      strokeLinecap="round"
      vectorEffect="non-scaling-stroke"
      pathLength={1}
      style={{ strokeDasharray: 1, animation: 'coret .5s ease-out both' }}
    />
  </svg>
);

function Choices({ q, picked, verdict, onPick, disabled }: { q: PublicQuestion; picked: GivenAnswer; verdict: Verdict; onPick(a: GivenAnswer): void; disabled: boolean }) {
  const options: { value: number | boolean; text: string }[] = q.kind === 'boolean' ? [{ value: true, text: 'Benar' }, { value: false, text: 'Salah' }] : q.choices!.map((text, value) => ({ value, text }));
  useEffect(() => {
    if (disabled) return;
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      const i = q.kind === 'boolean' ? ['b', 's'].indexOf(k) : 'abcd'.indexOf(k) >= 0 ? 'abcd'.indexOf(k) : '1234'.indexOf(k);
      if (i >= 0 && options[i]) onPick(options[i].value);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  return (
    <div role="radiogroup" aria-label="Pilihan jawaban" className="grid gap-3 sm:grid-cols-2">
      {options.map((o, i) => {
        const isPicked = picked === o.value;
        const right = verdict && verdict.answer === o.value;
        const wrong = verdict && isPicked && !verdict.correct;
        const look: CSSProperties = right ? { background: '#D9F6E6', '--tepi': '#37C680' } as CSSProperties : wrong ? ({ background: '#FFE2E6', '--tepi': '#FA6478' } as CSSProperties) : isPicked ? ({ background: '#365CE8', color: '#fff', '--tepi': '#192D7C' } as CSSProperties) : ({ '--tepi': '#C3D3EF' } as CSSProperties);
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={isPicked}
            disabled={disabled}
            onClick={() => {
              sfx('klik');
              onPick(o.value);
            }}
            style={look}
            className={cx('balok pilih-mati relative flex min-h-[60px] items-center gap-3 rounded-blok bg-white px-4 py-3 text-left text-lg font-medium disabled:cursor-default', !disabled && !isPicked && 'hover:bg-biru-50', verdict && !right && !wrong && 'opacity-55')}
          >
            <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-[6px] text-sm font-bold', right ? 'bg-daun-600 text-white' : wrong ? 'bg-koreksi-500 text-white' : isPicked ? 'bg-white text-biru-600' : 'bg-biru-100')}>
              {right ? <Check size={18} weight="bold" aria-label="Jawaban benar" /> : wrong ? <X size={18} weight="bold" aria-label="Jawabanmu, salah" /> : q.kind === 'boolean' ? (o.value ? 'B' : 'S') : LETTERS[i]}
            </span>
            <MathText>{o.text}</MathText>
            {right && !verdict.correct && <RedPen kind="circle" />}
            {wrong && <RedPen kind="strike" />}
          </button>
        );
      })}
    </div>
  );
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '−', '/', '⌫'];
function Typed({ q, value, verdict, onChange, disabled, onSubmit, autoFocus }: { q: PublicQuestion; value: string; verdict: Verdict; onChange(v: string): void; disabled: boolean; onSubmit(): void; autoFocus: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [pad] = useState(() => matchMedia('(pointer: coarse)').matches);
  const numeric = q.kind === 'number';
  useEffect(() => {
    if (autoFocus && !disabled && !(pad && numeric)) input.current?.focus({ preventScroll: true });
  }, [autoFocus, disabled, q.id, pad, numeric]);
  return (
    <div>
      <form
        className="flex items-center gap-3"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <label className="relative flex-1 sm:max-w-sm">
          <span className="sr-only">Jawabanmu</span>
          <input
            ref={input}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            inputMode={numeric ? (pad ? 'none' : 'text') : 'text'}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={24}
            placeholder={numeric ? 'Ketik angka' : 'Ketik jawaban'}
            className={cx('h-16 w-full rounded-blok border-[3px] bg-white px-4 font-rumus text-2xl placeholder:font-sans placeholder:text-base placeholder:text-tinta-soft/60 focus:outline-none', verdict ? (verdict.correct ? 'border-daun-500 bg-daun-100' : 'border-koreksi-400 bg-koreksi-100') : 'border-tinta focus:border-biru-500')}
          />
          {verdict && !verdict.correct && value && <RedPen kind="strike" />}
        </label>
        {q.unit && <span className="text-xl font-medium">{q.unit}</span>}
      </form>
      <p className="mt-2 text-sm text-tinta-soft">{q.hint ?? (numeric ? 'Boleh memakai koma desimal (2,5) atau pecahan (5/2).' : '')}</p>
      {pad && numeric && !disabled && (
        <div className="mt-3 grid max-w-sm grid-cols-5 gap-2" aria-label="Papan angka">
          {KEYS.map((k) => (
            <button key={k} type="button" aria-label={k === '⌫' ? 'Hapus' : k} onClick={() => (sfx('klik'), onChange(k === '⌫' ? value.slice(0, -1) : (value + k).slice(0, 24)))} className={cx('balok pilih-mati h-12 rounded-blok bg-white text-xl font-semibold', k === '⌫' && 'col-span-2 bg-biru-100')}>
              {k}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const PAIR = ['#365CE8', '#C77A0A', '#14865A', '#A044C4'];
/** Menjodohkan: pilih satu di kiri lalu pasangannya di kanan. Warna dan nomor menandai pasangan. */
function Match({ q, value, verdict, onChange, disabled }: { q: PublicQuestion; value: (number | null)[]; verdict: Verdict; onChange(v: (number | null)[]): void; disabled: boolean }) {
  const { left, right } = q.pairs!;
  const [active, setActive] = useState(0);
  const key = verdict?.answer as number[] | undefined;
  const choose = (r: number) => {
    sfx('klik');
    const next = value.map((v) => (v === r ? null : v));
    next[active] = r;
    onChange(next);
    const empty = next.findIndex((v) => v === null);
    if (empty >= 0) setActive(empty);
  };
  const badge = (n: number) => <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[6px] text-sm font-bold text-white" style={{ background: PAIR[n] }}>{n + 1}</span>;
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-3 sm:gap-x-10">
      <div className="grid content-start gap-3">
        {left.map((t, i) => {
          const ok = key && key[i] === value[i];
          return (
            <button key={t} type="button" disabled={disabled} aria-pressed={active === i} onClick={() => (sfx('klik'), setActive(i))} style={{ '--tepi': key ? (ok ? '#37C680' : '#FA6478') : active === i ? PAIR[i] : '#C3D3EF', outline: !key && active === i ? `3px solid ${PAIR[i]}` : undefined } as CSSProperties} className={cx('balok pilih-mati flex min-h-14 items-center gap-2.5 rounded-blok px-3 py-2 text-left font-medium', key ? (ok ? 'bg-daun-100' : 'bg-koreksi-100') : 'bg-white')}>
              {badge(i)}
              <MathText>{t}</MathText>
            </button>
          );
        })}
      </div>
      <div className="grid content-start gap-3">
        {right.map((t, r) => {
          const owner = key ? key.indexOf(r) : value.indexOf(r);
          return (
            <button key={t} type="button" disabled={disabled} onClick={() => choose(r)} style={{ '--tepi': owner >= 0 ? PAIR[owner] : '#C3D3EF' } as CSSProperties} className="balok pilih-mati flex min-h-14 items-center gap-2.5 rounded-blok bg-white px-3 py-2 text-left font-medium">
              {owner >= 0 ? badge(owner) : <span className="h-7 w-7 shrink-0 rounded-[6px] border-2 border-dashed border-kertas-tepi" />}
              <MathText>{t}</MathText>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Pembahasan yang ditulis baris demi baris seperti koreksi guru di buku tulis. */
export function Explanation({ q, answer, steps, correct, late }: { q: PublicQuestion; answer: AnswerKey; steps: string[]; correct: boolean; late?: boolean }) {
  return (
    <div className={cx('rounded-papan border-l-[6px] bg-white p-5', correct ? 'border-daun-500' : 'border-koreksi-500')}>
      <p className={cx('font-judul text-xl font-bold', correct ? 'text-daun-600' : 'text-koreksi-600')}>{correct ? praise(q.id) : late ? 'Waktunya habis' : 'Belum tepat'}</p>
      {!correct && q.kind !== 'match' && (
        <p className="mt-1 text-lg">
          Jawaban yang benar: <strong><MathText>{answerText(q, answer)}</MathText></strong>
        </p>
      )}
      <h3 className="mt-4 text-sm font-semibold text-tinta-soft">Caranya</h3>
      <ol className="mt-1 space-y-2 text-[17px] leading-relaxed">
        {steps.map((s, i) => (
          <li key={i} className="flex animate-tulis gap-3" style={{ animationDelay: `${0.15 + i * 0.28}s` }}>
            <span className="angka mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-[5px] bg-biru-100 text-sm font-semibold">{i + 1}</span>
            <MathText className="min-w-0">{s}</MathText>
          </li>
        ))}
      </ol>
    </div>
  );
}
const PRAISE = ['Tepat sekali!', 'Benar!', 'Mantap, benar!', 'Hitunganmu pas!', 'Betul, lanjutkan!'];
const praise = (id: string) => PRAISE[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % PRAISE.length]!;

export const emptyAnswer = (q: PublicQuestion): GivenAnswer | (number | null)[] => (q.kind === 'match' ? q.pairs!.left.map(() => null) : q.kind === 'number' || q.kind === 'text' ? '' : null);

/** Kartu soal: teks, gambar, dan cara menjawab sesuai jenisnya. Dipakai di tantangan dan Math Battle. */
export function QuestionCard({ q, verdict, submitting, locked, initial, autoFocus = true, onSubmit, children }: { q: PublicQuestion; autoFocus?: boolean; verdict: Verdict; submitting: boolean; locked?: boolean; /** Jawaban yang sudah terkirim sebelumnya, mis. setelah halaman dimuat ulang. */ initial?: GivenAnswer; onSubmit(a: GivenAnswer): void; children?: ReactNode }) {
  const [value, setValue] = useState<GivenAnswer | (number | null)[]>(() => initial ?? emptyAnswer(q));
  const shownId = useRef(q.id);
  useEffect(() => {
    if (shownId.current === q.id) return;
    shownId.current = q.id;
    setValue(emptyAnswer(q));
  }, [q]);
  const ready = useMemo(() => (Array.isArray(value) ? value.every((v) => v !== null) : typeof value === 'string' ? value.trim() !== '' : value !== null), [value]);
  const disabled = !!verdict || submitting || !!locked;
  const submit = useCallback(() => {
    if (ready && !disabled) onSubmit(value as GivenAnswer);
  }, [ready, disabled, onSubmit, value]);
  useEffect(() => {
    if (q.kind === 'number' || q.kind === 'text') return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || (e.target as HTMLElement).closest('button, a, input')) return;
      submit();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [submit, q.kind]);
  return (
    <div data-soal={q.id} data-cara={q.kind}>
      <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-tinta-soft">
        {q.type === 'speed' && <Lightning size={16} weight="fill" className="text-kapur-500" aria-hidden />}
        {TYPE_LABEL[q.type]}
      </p>
      <div className={cx('gap-6', q.figure && 'md:grid md:grid-cols-[1.15fr_1fr] md:items-center')}>
        <h2 className="text-[21px] font-medium leading-[1.55] sm:text-2xl sm:leading-[1.5]">
          <MathText>{q.prompt}</MathText>
        </h2>
        {q.figure && (
          <div className="mt-4 rounded-papan bg-white p-3 md:mt-0">
            <Figure fig={q.figure} />
          </div>
        )}
      </div>
      <div className="mt-6">
        {(q.kind === 'choice' || q.kind === 'boolean') && <Choices q={q} picked={value as GivenAnswer} verdict={verdict} onPick={setValue} disabled={disabled} />}
        {(q.kind === 'number' || q.kind === 'text') && <Typed q={q} value={value as string} verdict={verdict} onChange={setValue} disabled={disabled} onSubmit={submit} autoFocus={autoFocus} />}
        {q.kind === 'match' && <Match key={q.id} q={q} value={value as (number | null)[]} verdict={verdict} onChange={setValue} disabled={disabled} />}
      </div>
      {!verdict && !locked && (
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Button tone="kapur" size="lg" quiet disabled={!ready} busy={submitting} onClick={submit}>
            Kirim jawaban
          </Button>
          {children}
        </div>
      )}
    </div>
  );
}
export const NextButton = ({ onClick, children, autoFocus }: { onClick(): void; children: ReactNode; autoFocus?: boolean }) => {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus({ preventScroll: true });
  }, [autoFocus]);
  return (
    <button ref={ref} type="button" onClick={() => (sfx('klik'), onClick())} style={{ '--tepi': '#192D7C' } as CSSProperties} className="balok pilih-mati inline-flex h-14 items-center gap-2.5 rounded-blok bg-biru-500 px-7 text-lg font-semibold text-white hover:bg-biru-400">
      {children}
      <ArrowRight size={22} weight="bold" aria-hidden />
    </button>
  );
};
