import { CheckCircle, LockSimple } from '@phosphor-icons/react';
import { lazy, Suspense, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { sfx } from '@/audio/engine';
import { isOwned, isStarter, itemById, ITEMS } from '@/avatar/catalog';
import { equip } from '@/avatar/defaults';
import { CATEGORY_LABEL, SLOT_LABEL, type Category, type Item } from '@/avatar/types';
import { ItemImage } from '@/components/AvatarImage';
import { Button, Coins, cx, RARITY_COLOR, RarityTag, Spinner, Toggle } from '@/components/kit';
import { PanelTitle } from '@/components/Notebook';
import { act, usePlayer } from '@/stores/session';
import { toast } from '@/stores/ui';
import { buyItem } from './buy';

const AvatarStage = lazy(() => import('@/components/AvatarStage'));
const CATEGORIES = Object.keys(CATEGORY_LABEL) as Category[];
const FOR_SALE = ITEMS.filter((i) => !isStarter(i));

function Tile({ item, selected, owned, short, onSelect }: { item: Item; selected: boolean; owned: boolean; short: boolean; onSelect(): void }) {
  const r = RARITY_COLOR[item.rarity];
  return (
    <button type="button" aria-pressed={selected} onClick={() => (sfx('klik'), onSelect())} style={{ '--tepi': r.bg } as CSSProperties} className={cx('balok pilih-mati overflow-hidden rounded-blok bg-white text-left', selected && 'outline outline-[3px] outline-tinta')}>
      <span className="block" style={{ background: `linear-gradient(${r.soft}, #fff)` }}>
        <ItemImage id={item.id} className="w-full" />
      </span>
      <span className="block px-2.5 pb-2.5">
        <span className="block truncate text-sm font-semibold">{item.name}</span>
        <span className="mt-1 flex h-5 items-center text-[13px] font-semibold">
          {owned ? (
            <span className="flex items-center gap-1 text-daun-600"><CheckCircle size={16} weight="fill" aria-hidden /> Dimiliki</span>
          ) : item.price > 0 ? (
            <Coins value={item.price} size={15} className={short ? 'text-koreksi-600' : ''} />
          ) : (
            <span className="flex items-center gap-1 text-tinta-soft"><LockSimple size={14} weight="bold" aria-hidden /> Level {item.level}</span>
          )}
        </span>
      </span>
    </button>
  );
}

export default function ShopPanel() {
  const player = usePlayer();
  const { item: wanted } = useParams();
  const [category, setCategory] = useState<Category>(itemById(wanted)?.category ?? 'hats');
  const [hideOwned, setHideOwned] = useState(false);
  const list = FOR_SALE.filter((i) => i.category === category && (!hideOwned || !isOwned(i, player.inventory)));
  const [picked, setPicked] = useState<string | null>(wanted ?? null);
  const [busy, setBusy] = useState(false);
  const item = itemById(picked ?? undefined) ?? list[0];
  const owned = item ? isOwned(item, player.inventory) : false;
  const worn = item ? player.avatar[item.slot] === item.id : false;

  const wear = async () => {
    if (!item) return;
    setBusy(true);
    const ok = await act((b) => b.saveAvatar(equip(player.avatar, item.id)));
    setBusy(false);
    if (ok) {
      sfx('beli');
      toast(`${item.name} dipakai.`, 'good');
    }
  };
  const buy = async () => {
    if (!item) return;
    setBusy(true);
    await buyItem(item.id);
    setBusy(false);
  };
  return (
    <>
      <PanelTitle about="Klik barang untuk mencobanya di avatarmu. Barang yang sudah dibeli tidak perlu dibeli lagi." right={<Coins value={player.coins} size={24} className="rounded-blok bg-tinta px-4 py-2.5 text-xl text-white" />}>
        Avatar Shop
      </PanelTitle>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="order-2 min-w-0 lg:order-1">
          <div role="tablist" aria-label="Kategori" className="tanpa-gulir -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {CATEGORIES.map((c) => (
              <button key={c} type="button" role="tab" aria-selected={c === category} onClick={() => (sfx('klik'), setCategory(c), setPicked(null))} className={cx('h-11 shrink-0 rounded-blok px-4 text-[15px] font-semibold', c === category ? 'bg-kapur-400' : 'bg-white hover:bg-kapur-100')}>
                {CATEGORY_LABEL[c]}
              </button>
            ))}
          </div>
          <div className="max-w-sm">
            <Toggle label="Sembunyikan yang sudah dimiliki" checked={hideOwned} onChange={setHideOwned} />
          </div>
          {list.length ? (
            <div className="mt-2 grid grid-cols-2 gap-3 min-[460px]:grid-cols-3 sm:grid-cols-4">
              {list.map((i) => <Tile key={i.id} item={i} selected={item?.id === i.id} owned={isOwned(i, player.inventory)} short={player.coins < i.price} onSelect={() => setPicked(i.id)} />)}
            </div>
          ) : (
            <p className="mt-6 rounded-papan bg-white p-6 text-center text-tinta-soft">Semua barang {CATEGORY_LABEL[category].toLowerCase()} sudah kamu miliki. Keren!</p>
          )}
        </div>
        {item && (
          <section aria-label={`Detail ${item.name}`} className="order-1 self-start overflow-hidden rounded-papan border-2 border-kertas-tepi bg-white lg:sticky lg:top-0 lg:order-2">
            <div style={{ background: `linear-gradient(${RARITY_COLOR[item.rarity].soft}, #fff)` }}>
              <Suspense fallback={<Spinner className="h-60 lg:h-72" />}>
                <AvatarStage avatar={equip(player.avatar, item.id)} focus={item.slot} className="h-60 lg:h-72" />
              </Suspense>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-2 text-sm text-tinta-soft">
                <RarityTag rarity={item.rarity} /> {SLOT_LABEL[item.slot]}
              </div>
              <h2 className="mt-2 text-xl font-bold">{item.name}</h2>
              <p className="mt-1 text-[15px] leading-snug text-tinta-soft">{item.about}</p>
              <div className="mt-4">
                {worn ? (
                  <p className="flex h-12 items-center gap-2 font-semibold text-daun-600"><CheckCircle size={22} weight="fill" aria-hidden /> Sedang dipakai</p>
                ) : owned ? (
                  <Button tone="biru" className="w-full" busy={busy} onClick={() => void wear()}>Pakai</Button>
                ) : item.price === 0 ? (
                  <p className="font-medium text-tinta-soft">Tidak dijual. Kamu mendapatkannya gratis saat mencapai level {item.level}; sekarang levelmu {player.level}.</p>
                ) : player.level < item.level ? (
                  <p className="font-medium text-tinta-soft">Bisa dibeli mulai level {item.level}. Sekarang levelmu {player.level}.</p>
                ) : player.coins < item.price ? (
                  <>
                    <Button className="w-full" disabled>Beli <Coins value={item.price} /></Button>
                    <p className="mt-3 text-[15px] text-tinta-soft">
                      Kurang {item.price - player.coins} koin. <Link to="/dunia/akademi" className="font-semibold text-biru-600 underline underline-offset-2">Kerjakan tantangan</Link>
                    </p>
                  </>
                ) : (
                  <Button tone="kapur" className="w-full" busy={busy} onClick={() => void buy()}>Beli <Coins value={item.price} /></Button>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
