import { useEffect, useState } from 'react';
import { itemById } from '@/avatar/catalog';
import type { AvatarConfig } from '@/avatar/types';
import { cx } from './kit';

type Thumbs = typeof import('@/avatar/thumbs');
let loaded: Thumbs | null = null;
const load = () => import('@/avatar/thumbs').then((m) => (loaded = m));

function useImage(make: (t: Thumbs) => { config: AvatarConfig; view: import('@/avatar/thumbs').View }, key: string, size: number) {
  const [url, setUrl] = useState<string | null>(() => {
    if (!loaded) return null;
    const { config, view } = make(loaded);
    return loaded.cachedImage(config, view, size);
  });
  useEffect(() => {
    let alive = true;
    void load().then((t) => {
      const { config, view } = make(t);
      return t.avatarImage(config, view, size).then((u) => alive && setUrl(u));
    });
    return () => {
      alive = false;
    };
    // make hanya bergantung pada key.
  }, [key, size]);
  return url;
}

/** Potret avatar (dirender dari model 3D yang sama dengan di dunia). */
export function AvatarImage({ avatar, view = 'bust', size = 96, className, alt = '' }: { avatar: AvatarConfig; view?: 'bust' | 'full'; size?: number; className?: string; alt?: string }) {
  const url = useImage(() => ({ config: avatar, view }), JSON.stringify(avatar) + view, size);
  return (
    <span className={cx('block aspect-square overflow-hidden', className)}>
      {url ? <img src={url} alt={alt} width={size} height={size} draggable={false} className="h-full w-full object-contain" /> : <span className="block h-full w-full animate-pulse rounded-blok bg-biru-100" />}
    </span>
  );
}

/** Gambar satu item kosmetik. */
export function ItemImage({ id, size = 144, className }: { id: string; size?: number; className?: string }) {
  const url = useImage((t) => ({ config: t.itemConfig(id), view: itemById(id)!.slot }), id, size);
  return (
    <span className={cx('block aspect-square overflow-hidden', className)}>
      {url ? <img src={url} alt="" width={size} height={size} draggable={false} className="h-full w-full object-contain" /> : <span className="block h-full w-full animate-pulse rounded-blok bg-biru-50" />}
    </span>
  );
}
