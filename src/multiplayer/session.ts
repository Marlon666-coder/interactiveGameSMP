import { getSupabase } from '@/services/supabase';
import { useSession } from '@/stores/session';
import { useOnline } from './store';
import { worldRoom } from './worldRoom';

const KEY = 'mathverse:dunia';
const saved = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/** Masuk ke dunia bersama. code = null berarti dunia umum. Hanya jalan di mode online. */
export function joinWorld(code: string | null) {
  try {
    if (code) localStorage.setItem(KEY, code);
    else localStorage.removeItem(KEY);
  } catch {
    /* penyimpanan diblokir */
  }
  void connectWorld();
}
export async function connectWorld() {
  const { mode, player } = useSession.getState();
  if (mode !== 'online' || !player) return;
  useOnline.setState({ status: 'connecting' });
  try {
    await worldRoom.connect(await getSupabase(), player, saved());
  } catch {
    useOnline.setState({ status: 'failed' });
  }
}
