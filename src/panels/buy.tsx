import { sfx } from '@/audio/engine';
import { itemById } from '@/avatar/catalog';
import { ItemImage } from '@/components/AvatarImage';
import { Coins, RarityTag } from '@/components/kit';
import { act, useSession } from '@/stores/session';
import { askConfirm, toast } from '@/stores/ui';

/** Konfirmasi lalu beli. Saldo dan kepemilikan diperiksa lagi oleh backend. */
export async function buyItem(id: string): Promise<boolean> {
  const item = itemById(id)!;
  const { coins } = useSession.getState().player!;
  const ok = await askConfirm({
    title: `Beli ${item.name}?`,
    body: (
      <div className="flex items-center gap-4">
        <ItemImage id={id} size={144} className="h-24 w-24 shrink-0 rounded-blok bg-biru-50" />
        <div className="space-y-1.5 text-tinta">
          <RarityTag rarity={item.rarity} />
          <p className="flex items-center gap-2">
            Harga <Coins value={item.price} />
          </p>
          <p className="flex items-center gap-2 text-tinta-soft">
            Sisa koinmu nanti <Coins value={coins - item.price} />
          </p>
        </div>
      </div>
    ),
    confirmText: 'Beli',
  });
  if (!ok) return false;
  const done = await act((b) => b.purchaseItem(id));
  if (!done) return false;
  sfx('beli');
  toast(`${item.name} sekarang milikmu.`, 'good');
  return true;
}
