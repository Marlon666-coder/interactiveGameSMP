import { ArrowCounterClockwise, FloppyDisk } from '@phosphor-icons/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { sfx } from '@/audio/engine';
import { itemById } from '@/avatar/catalog';
import { AvatarEditor, unowned } from '@/components/AvatarEditor';
import { Button, Coins } from '@/components/kit';
import { PanelTitle } from '@/components/Notebook';
import { buyItem } from '@/panels/buy';
import { useChallenge } from '@/stores/challenge';
import { act, usePlayer } from '@/stores/session';
import { askConfirm, toast } from '@/stores/ui';

export default function StudioPanel() {
  const player = usePlayer();
  const [draft, setDraft] = useState(player.avatar);
  const [busy, setBusy] = useState(false);
  const changed = useMemo(() => JSON.stringify(draft) !== JSON.stringify(player.avatar), [draft, player.avatar]);
  const missing = unowned(draft, player.inventory);

  const save = async () => {
    setBusy(true);
    const ok = await act((b) => b.saveAvatar(draft));
    setBusy(false);
    if (ok) {
      sfx('beli');
      toast('Avatar tersimpan.', 'good');
    }
    return !!ok;
  };
  const latest = useRef({ changed, save, missing: 0 });
  latest.current = { changed, save, missing: missing.length };
  useEffect(() => {
    useChallenge.setState({
      guard: async () => {
        const now = latest.current;
        if (!now.changed) return true;
        if (now.missing) return askConfirm({ title: 'Tinggalkan percobaan ini?', body: 'Kamu masih mencoba item yang belum dibeli, jadi penampilan ini tidak disimpan.', confirmText: 'Tinggalkan', cancelText: 'Tetap di Studio' });
        const keep = await askConfirm({ title: 'Simpan penampilan baru?', body: 'Avatarmu sudah diubah tetapi belum disimpan.', confirmText: 'Simpan', cancelText: 'Buang perubahan' });
        return keep ? now.save() : true;
      },
    });
    return () => useChallenge.setState({ guard: null });
  }, []);

  return (
    <>
      <PanelTitle about="Seret avatar untuk memutarnya. Item bergembok bisa dicoba dulu sebelum dibeli." right={<Coins value={player.coins} size={22} className="text-xl" />}>
        Avatar Studio
      </PanelTitle>
      <AvatarEditor
        value={draft}
        onChange={setDraft}
        inventory={player.inventory}
        footer={
          <div className="mt-4 space-y-3">
            {missing.map((i) => (
              <div key={i.id} className="flex items-center justify-between gap-3 rounded-blok bg-kapur-100 px-3.5 py-2.5 text-[15px]">
                <span>
                  Mencoba <b className="font-semibold">{i.name}</b>
                </span>
                {i.price > 0 ? (
                  <Button size="sm" tone="kapur" disabled={player.coins < i.price} onClick={() => void buyItem(i.id)}>
                    Beli <Coins value={i.price} size={15} />
                  </Button>
                ) : (
                  <span className="text-sm font-medium text-tinta-soft">Terbuka di level {itemById(i.id)!.level}</span>
                )}
              </div>
            ))}
            <div className="flex gap-3">
              <Button tone="biru" icon={FloppyDisk} busy={busy} disabled={!changed || missing.length > 0} onClick={() => void save()} className="flex-1">
                Simpan avatar
              </Button>
              <Button icon={ArrowCounterClockwise} disabled={!changed} onClick={() => setDraft(player.avatar)}>
                Batal
              </Button>
            </div>
          </div>
        }
      />
    </>
  );
}
