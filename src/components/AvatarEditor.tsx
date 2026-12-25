import { Check, LockSimple, Palette, Prohibit, ShuffleAngular } from '@phosphor-icons/react';
import { lazy, Suspense, useState, type CSSProperties, type ReactNode } from 'react';
import { sfx } from '@/audio/engine';
import { isOwned, itemById, itemsOfSlot } from '@/avatar/catalog';
import { BUILDS, CLOTH_COLORS, equip, HAIR_COLORS, randomAvatar, SKIN_TONES, unequip } from '@/avatar/defaults';
import { COLOR_KEY, REQUIRED_SLOTS, SLOT_LABEL, type AvatarConfig, type Item, type Slot } from '@/avatar/types';
import { createRng, randomSeed } from '@/systems/rng';
import { AvatarImage, ItemImage } from './AvatarImage';
import type { StageMotion } from './AvatarStage';
import { Coins, cx, IconButton, RARITY_COLOR, Spinner } from './kit';

const AvatarStage = lazy(() => import('./AvatarStage'));

const GROUPS: { id: string; label: string; slots: Slot[] }[] = [
  { id: 'tubuh', label: 'Tubuh', slots: [] },
  { id: 'rambut', label: 'Rambut', slots: ['hair'] },
  { id: 'wajah', label: 'Wajah', slots: ['eyes', 'mouth'] },
  { id: 'pakaian', label: 'Pakaian', slots: ['top', 'bottom', 'shoes'] },
  { id: 'aksesori', label: 'Aksesori', slots: ['hat', 'glasses', 'head', 'back'] },
  { id: 'spesial', label: 'Spesial', slots: ['aura', 'particle', 'trail'] },
];
const MOTIONS: { id: StageMotion; label: string }[] = [
  { id: 'idle', label: 'Diam' }, { id: 'run', label: 'Lari' }, { id: 'lambai', label: 'Lambai' }, { id: 'sorak', label: 'Sorak' }, { id: 'joget', label: 'Joget' },
];

function Swatches({ label, value, colors, onChange, extra }: { label: string; value: string | null; colors: readonly string[]; onChange(c: string): void; extra?: ReactNode }) {
  const custom = value !== null && !colors.includes(value as never);
  return (
    <div className="mt-4">
      <h3 className="mb-2 text-sm font-semibold">{label}</h3>
      <div className="flex flex-wrap gap-2">
        {extra}
        {colors.map((c) => (
          <button key={c} type="button" aria-label={`Warna ${c}`} aria-pressed={value === c} onClick={() => (sfx('klik'), onChange(c))} style={{ background: c }} className={cx('grid h-10 w-10 place-items-center rounded-[8px] border-2', value === c ? 'border-tinta ring-4 ring-kapur-300' : 'border-tinta/20')}>
            {value === c && <Check size={18} weight="bold" className="text-white [filter:drop-shadow(0_0_2px_#13215C)_drop-shadow(0_0_1px_#13215C)]" aria-hidden />}
          </button>
        ))}
        <label className={cx('relative grid h-10 w-10 cursor-pointer place-items-center rounded-[8px] border-2 focus-within:ring-4 focus-within:ring-langit-300', custom ? 'border-tinta ring-4 ring-kapur-300' : 'border-tinta/20 bg-white')} style={custom ? { background: value } : undefined} title="Warna lain">
          <Palette size={20} weight="bold" className={custom ? 'text-white [filter:drop-shadow(0_0_2px_#13215C)]' : ''} aria-hidden />
          <input type="color" aria-label={`${label}, warna lain`} value={value ?? '#ffffff'} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
      </div>
    </div>
  );
}

function ItemTile({ item, on, owned, onClick }: { item: Item; on: boolean; owned: boolean; onClick(): void }) {
  const r = RARITY_COLOR[item.rarity];
  return (
    <button type="button" aria-pressed={on} onClick={() => (sfx('klik'), onClick())} style={{ '--tepi': on ? '#13215C' : r.bg } as CSSProperties} className={cx('balok pilih-mati relative overflow-hidden rounded-blok text-left', on ? 'bg-kapur-200' : 'bg-white hover:bg-biru-50')}>
      <ItemImage id={item.id} className={cx('w-full', !owned && 'opacity-70')} />
      <span className="block px-2 pb-2 pt-0.5">
        <span className="block truncate text-[13px] font-semibold">{item.name}</span>
        {!owned && (
          <span className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-tinta-soft">
            <LockSimple size={13} weight="bold" aria-hidden />
            {item.price > 0 ? <Coins value={item.price} size={13} /> : `Level ${item.level}`}
          </span>
        )}
      </span>
      {on && (
        <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-[5px] bg-tinta text-white">
          <Check size={15} weight="bold" aria-label="Dipakai" />
        </span>
      )}
    </button>
  );
}

/** Item yang sedang dicoba tetapi belum dimiliki. */
export const unowned = (c: AvatarConfig, inventory: readonly string[]): Item[] =>
  (['hair', 'eyes', 'mouth', 'top', 'bottom', 'shoes', 'hat', 'glasses', 'head', 'back', 'aura', 'particle', 'trail'] as const).flatMap((s) => {
    const item = itemById(c[s]);
    return item && !isOwned(item, inventory) ? [item] : [];
  });

/** Penyunting avatar dengan pratinjau 3D. Dipakai di Avatar Studio dan saat membuat karakter pertama. */
export function AvatarEditor({ value, onChange, inventory, starterOnly, footer }: { value: AvatarConfig; onChange(c: AvatarConfig): void; inventory: readonly string[]; starterOnly?: boolean; footer?: ReactNode }) {
  const [group, setGroup] = useState('tubuh');
  const [focus, setFocus] = useState<Slot | null>(null);
  const [motion, setMotion] = useState<StageMotion>('idle');
  const g = GROUPS.find((x) => x.id === group)!;
  const groups = starterOnly ? GROUPS.filter((x) => !x.slots.length || x.slots.some((s) => itemsOfSlot(s).some((i) => isOwned(i, [])))) : GROUPS;
  const pick = (slot: Slot, id: string | null) => {
    setFocus(slot);
    onChange(id ? equip(value, id) : unequip(value, slot));
  };
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="lg:sticky lg:top-0 lg:self-start">
        <div className="relative overflow-hidden rounded-papan border-2 border-kertas-tepi bg-gradient-to-b from-langit-100 to-white">
          <Suspense fallback={<Spinner className="h-[300px] sm:h-[400px]" />}>
            <AvatarStage avatar={value} focus={focus} motion={motion} className="h-[300px] sm:h-[400px]" />
          </Suspense>
          <IconButton label="Acak penampilan" icon={ShuffleAngular} className="absolute right-3 top-3" onClick={() => (setFocus(null), onChange(randomAvatar(createRng(randomSeed()), (id) => isOwned(itemById(id)!, inventory))))} />
        </div>
        <div className="mt-3 flex gap-1.5" role="group" aria-label="Gerakan pratinjau">
          {MOTIONS.map((m) => (
            <button key={m.id} type="button" aria-pressed={motion === m.id} onClick={() => (sfx('klik'), setMotion(m.id))} className={cx('h-10 flex-1 rounded-[8px] text-sm font-semibold', motion === m.id ? 'bg-tinta text-white' : 'bg-biru-100 text-tinta hover:bg-biru-200')}>
              {m.label}
            </button>
          ))}
        </div>
        {footer}
      </div>

      <div className="min-w-0">
        <div role="tablist" aria-label="Bagian avatar" className="mb-4 flex flex-wrap gap-1.5">
          {groups.map((x) => (
            <button key={x.id} type="button" role="tab" aria-selected={x.id === group} onClick={() => (sfx('klik'), setGroup(x.id), setFocus(x.slots[0] ?? null))} className={cx('h-11 shrink-0 rounded-blok px-3.5 text-[15px] font-semibold', x.id === group ? 'bg-ungu-500 text-white' : 'bg-white text-tinta hover:bg-ungu-100')}>
              {x.label}
            </button>
          ))}
        </div>

        {group === 'tubuh' && (
          <>
            <h3 className="mb-2 text-sm font-semibold">Bentuk tubuh</h3>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {BUILDS.map((b) => (
                <button key={b.id} type="button" aria-pressed={value.build === b.id} onClick={() => (sfx('klik'), setFocus(null), onChange({ ...value, build: b.id }))} style={{ '--tepi': value.build === b.id ? '#13215C' : '#C3D3EF' } as CSSProperties} className={cx('balok pilih-mati rounded-blok p-1 pb-2 text-[13px] font-semibold', value.build === b.id ? 'bg-kapur-200' : 'bg-white')}>
                  <AvatarImage avatar={{ ...value, build: b.id, back: null, aura: null, particle: null, trail: null }} view="full" size={128} />
                  {b.name}
                </button>
              ))}
            </div>
            <Swatches label="Warna kulit" value={value.skin} colors={SKIN_TONES} onChange={(skin) => onChange({ ...value, skin })} />
            <Swatches
              label="Warna tubuh"
              value={value.body}
              colors={CLOTH_COLORS}
              onChange={(body) => onChange({ ...value, body })}
              extra={
                <button type="button" aria-pressed={value.body === null} onClick={() => (sfx('klik'), onChange({ ...value, body: null }))} className={cx('h-10 rounded-[8px] border-2 px-3 text-sm font-semibold', value.body === null ? 'border-tinta bg-kapur-200' : 'border-tinta/20 bg-white')}>
                  Sama dengan kulit
                </button>
              }
            />
          </>
        )}
        {g.slots.map((slot) => {
          const items = itemsOfSlot(slot).filter((i) => !starterOnly || isOwned(i, []));
          if (!items.length) return null;
          const sorted = [...items].sort((a, b) => Number(isOwned(b, inventory)) - Number(isOwned(a, inventory)));
          const color = COLOR_KEY[slot as keyof typeof COLOR_KEY];
          const worn = itemById(value[slot]);
          return (
            <section key={slot} className="mb-7" aria-label={SLOT_LABEL[slot]}>
              <h3 className="mb-2 text-sm font-semibold">{SLOT_LABEL[slot]}</h3>
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-4">
                {!REQUIRED_SLOTS.includes(slot) && (
                  <button type="button" aria-pressed={!value[slot]} onClick={() => (sfx('klik'), pick(slot, null))} style={{ '--tepi': !value[slot] ? '#13215C' : '#C3D3EF' } as CSSProperties} className={cx('balok pilih-mati grid place-items-center rounded-blok py-6 text-[13px] font-semibold', !value[slot] ? 'bg-kapur-200' : 'bg-white hover:bg-biru-50')}>
                    <Prohibit size={34} className="mb-1 text-tinta-soft" aria-hidden />
                    Tanpa
                  </button>
                )}
                {sorted.map((i) => <ItemTile key={i.id} item={i} on={value[slot] === i.id} owned={isOwned(i, inventory)} onClick={() => pick(slot, i.id)} />)}
              </div>
              {color && worn?.color && <Swatches label={`Warna ${SLOT_LABEL[slot].toLowerCase()}`} value={value[color] as string} colors={slot === 'hair' && !worn.id.startsWith('kerudung') ? HAIR_COLORS : CLOTH_COLORS} onChange={(c) => (setFocus(slot), onChange({ ...value, [color]: c }))} />}
            </section>
          );
        })}
      </div>
    </div>
  );
}
