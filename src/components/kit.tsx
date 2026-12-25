import { CircleNotch, WarningCircle, type Icon } from '@phosphor-icons/react';
import { useId, type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type ReactNode } from 'react';
import { sfx } from '@/audio/engine';
import { RARITY_LABEL, type Rarity } from '@/avatar/types';
import { fmt } from '@/math/format';
import { DIFFICULTY_LABEL, type Difficulty } from '@/math/types';

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

type Tone = 'kapur' | 'biru' | 'kertas' | 'merah' | 'daun' | 'ungu' | 'gelap';
const TONES: Record<Tone, [string, string]> = {
  kapur: ['bg-kapur-400 text-tinta hover:bg-kapur-300', '#B87900'],
  biru: ['bg-biru-500 text-white hover:bg-biru-400', '#192D7C'],
  kertas: ['border-2 border-[#DDE7FF] bg-white text-tinta hover:bg-biru-50', '#C3D3EF'],
  merah: ['bg-koreksi-500 text-white hover:bg-koreksi-400', '#8E1C30'],
  daun: ['bg-daun-600 text-white hover:bg-daun-500', '#07522F'],
  ungu: ['bg-ungu-500 text-white hover:bg-ungu-400', '#432394'],
  gelap: ['bg-biru-800 text-white hover:bg-biru-700', '#0B1540'],
};
const SIZES = { sm: 'h-10 px-4 text-sm', md: 'h-12 px-5 text-base', lg: 'h-14 px-7 text-lg' };

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone;
  size?: keyof typeof SIZES;
  icon?: Icon;
  busy?: boolean;
  /** Tanpa bunyi klik, untuk tombol yang punya bunyi sendiri. */
  quiet?: boolean;
}
export function Button({ tone = 'kertas', size = 'md', icon: IconCmp, busy, quiet, className, children, disabled, onClick, style, ...rest }: ButtonProps) {
  const [cls, edge] = TONES[tone];
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || busy}
      onClick={(e) => {
        if (!quiet) sfx('klik');
        onClick?.(e);
      }}
      style={{ '--tepi': edge, ...style } as CSSProperties}
      className={cx('balok pilih-mati inline-flex shrink-0 items-center justify-center gap-2 rounded-blok font-semibold leading-none disabled:cursor-not-allowed disabled:opacity-55 disabled:saturate-50', cls, SIZES[size], className)}
    >
      {busy ? <CircleNotch size={20} weight="bold" className="animate-putar" aria-hidden /> : IconCmp && <IconCmp size={size === 'sm' ? 18 : 22} weight="bold" aria-hidden />}
      {children}
    </button>
  );
}

export function IconButton({ label, icon: IconCmp, tone = 'kertas', size = 44, className, onClick, ...rest }: { label: string; icon: Icon; tone?: Tone; size?: number } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>) {
  const [cls, edge] = TONES[tone];
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...rest}
      onClick={(e) => {
        sfx('klik');
        onClick?.(e);
      }}
      style={{ width: size, height: size, '--tepi': edge } as CSSProperties}
      className={cx('balok pilih-mati inline-grid shrink-0 place-items-center rounded-blok disabled:opacity-50', cls, className)}
    >
      <IconCmp size={size * 0.52} weight="bold" aria-hidden />
    </button>
  );
}

export function Field({ label, error, hint, className, ...rest }: { label: string; error?: string | null; hint?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        {...rest}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-info` : undefined}
        className={cx('h-12 w-full rounded-blok border-2 bg-white px-3.5 text-base text-tinta placeholder:text-tinta-soft/60 focus:outline-none focus:ring-4', error ? 'border-koreksi-500 focus:ring-koreksi-100' : 'border-kertas-tepi focus:border-biru-500 focus:ring-biru-100')}
      />
      {(error || hint) && (
        <p id={`${id}-info`} className={cx('mt-1.5 text-sm', error ? 'font-medium text-koreksi-600' : 'text-tinta-soft')}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

/** Pilihan tunggal berjajar. */
export function Segmented<T extends string | number>({ value, options, onChange, label, className }: { value: T; options: readonly { value: T; label: ReactNode; disabled?: boolean }[]; onChange(v: T): void; label: string; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cx('inline-flex gap-1 rounded-blok bg-biru-100 p-1', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          disabled={o.disabled}
          onClick={() => {
            sfx('klik');
            onChange(o.value);
          }}
          className={cx('h-9 flex-1 whitespace-nowrap rounded-[7px] px-3 text-sm font-semibold transition-colors disabled:opacity-40', o.value === value ? 'bg-white text-tinta shadow-[0_2px_0_0_#BCCEFF]' : 'text-tinta-soft hover:text-tinta')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function CoinIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden className="shrink-0">
      <path fill="#B87900" d="M5 2h10l3 3v11l-3 3H5l-3-3V5z" />
      <path fill="#FFC524" d="M5 1h10l3 3v10l-3 3H5l-3-3V4z" />
      <path fill="#FFE596" d="M6 3h8l2 2v1L14 4H6L4 6V5z" />
      <path stroke="#B87900" strokeWidth="2.2" strokeLinecap="round" d="m7.300 6.600 5.400 5.400m0-5.400-5.400 5.400" />
    </svg>
  );
}
export function Coins({ value, size = 18, className, sign }: { value: number; size?: number; className?: string; sign?: boolean }) {
  return (
    <span className={cx('angka inline-flex items-center gap-1.5 font-semibold', className)}>
      <CoinIcon size={size} />
      <span>
        {sign && value > 0 ? '+' : ''}
        {fmt(value)}
        <span className="sr-only"> koin</span>
      </span>
    </span>
  );
}

export function Bar({ ratio, tone = 'bg-daun-400', track = 'bg-biru-100', height = 12, label }: { ratio: number; tone?: string; track?: string; height?: number; label?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, ratio)) * 100);
  return (
    <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label} className={cx('w-full overflow-hidden rounded-[4px]', track)} style={{ height }}>
      <div className={cx('h-full rounded-[4px] transition-[width] duration-500', tone)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export const RARITY_COLOR: Record<Rarity, { bg: string; soft: string; text: string }> = {
  common: { bg: '#8A97B1', soft: '#EDF1F8', text: '#54607A' },
  uncommon: { bg: '#1BAF68', soft: '#DFF6E9', text: '#0B6E41' },
  rare: { bg: '#2F7BEF', soft: '#E0EDFF', text: '#1D55B4' },
  epic: { bg: '#7C52EC', soft: '#ECE4FF', text: '#5F37C9' },
  legendary: { bg: '#F0A800', soft: '#FFF1C9', text: '#8A5A00' },
};
export const RarityTag = ({ rarity }: { rarity: Rarity }) => (
  <span className="inline-flex h-6 items-center rounded-[5px] px-2 text-xs font-semibold" style={{ background: RARITY_COLOR[rarity].soft, color: RARITY_COLOR[rarity].text }}>
    {RARITY_LABEL[rarity]}
  </span>
);

const DIFF_CLASS: Record<Difficulty, string> = { easy: 'bg-daun-100 text-daun-600', medium: 'bg-kapur-100 text-[#8A5A00]', hard: 'bg-koreksi-100 text-koreksi-600' };
export const DifficultyTag = ({ value }: { value: Difficulty }) => <span className={cx('inline-flex h-6 items-center rounded-[5px] px-2 text-xs font-semibold', DIFF_CLASS[value])}>{DIFFICULTY_LABEL[value]}</span>;

export const Spinner = ({ label = 'Memuat…', className }: { label?: string; className?: string }) => (
  <div role="status" className={cx('flex items-center justify-center gap-3 py-10 text-tinta-soft', className)}>
    <CircleNotch size={26} weight="bold" className="animate-putar" aria-hidden />
    <span>{label}</span>
  </div>
);
export function Problem({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center gap-3 py-10 text-center">
      <WarningCircle size={40} weight="fill" className="text-koreksi-500" aria-hidden />
      <h3 className="text-lg font-semibold">{title}</h3>
      {children && <div className="text-tinta-soft">{children}</div>}
      {action}
    </div>
  );
}

/** Kotak kertas polos di atas lembar kotak-kotak. */
export const Card = ({ className, children, style }: { className?: string; children: ReactNode; style?: CSSProperties }) => (
  <section className={cx('rounded-papan border-2 border-kertas-tepi bg-white', className)} style={style}>
    {children}
  </section>
);

export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange(v: boolean): void }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <label htmlFor={id} className="cursor-pointer">
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-sm text-tinta-soft">{hint}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => {
          sfx('klik');
          onChange(!checked);
        }}
        className={cx('relative h-8 w-14 shrink-0 rounded-[8px] transition-colors', checked ? 'bg-daun-500' : 'bg-kertas-tepi')}
      >
        <span className={cx('absolute top-1 h-6 w-6 rounded-[5px] bg-white transition-[left]', checked ? 'left-7' : 'left-1')} />
      </button>
    </div>
  );
}
export function Slider({ label, value, min = 0, max = 1, step = 0.05, onChange, format = (v) => `${Math.round(v * 100)}%` }: { label: string; value: number; min?: number; max?: number; step?: number; onChange(v: number): void; format?(v: number): string }) {
  const id = useId();
  return (
    <div className="py-2.5">
      <div className="mb-1 flex justify-between gap-4">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <span className="angka text-sm text-tinta-soft">{format(value)}</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-8 w-full cursor-pointer accent-biru-500" />
    </div>
  );
}

export function Logo({ height = 32, light, className }: { height?: number; light?: boolean; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2.5', className)}>
      <svg height={height} viewBox="4 2 56 60" aria-hidden>
        <path fill="#FFC524" d="M32 4 58 18 32 32 6 18z" />
        <path fill={light ? '#5F83F8' : '#365CE8'} d="M6 18 32 32v28L6 46z" />
        <path fill={light ? '#2645C6' : '#1E379B'} d="M58 18 32 32v28l26-14z" />
        <path stroke="#13215C" strokeWidth="5" strokeLinecap="round" d="M23.500 13.400 40.500 22.600M40.500 13.400 23.500 22.600" />
        <path stroke="#fff" strokeWidth="5" strokeLinecap="round" d="M19 31.500v15M12.500 35.500l13 7M38.500 42.500l13-7" />
      </svg>
      <span className={cx('font-judul font-bold leading-none tracking-[-0.02em]', light ? 'text-white' : 'text-tinta')} style={{ fontSize: height * 0.6 }}>
        MATHVERSE
      </span>
    </span>
  );
}
