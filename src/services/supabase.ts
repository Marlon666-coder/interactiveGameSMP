import type { SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Benar kalau alamat dan kunci Supabase diisi saat build. Kalau tidak, hanya Mode Demo yang tersedia. */
export const onlineConfigured = !!url && !!key && /^https?:\/\//.test(url);

let client: Promise<SupabaseClient> | null = null;
/** Klien Supabase dimuat hanya saat dibutuhkan supaya Mode Demo tetap ringan. */
export function getSupabase(): Promise<SupabaseClient> {
  if (!onlineConfigured) return Promise.reject(new Error('Supabase belum dikonfigurasi'));
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url!, key!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        // PKCE mengembalikan ?code=... di URL sehingga tidak bentrok dengan rute hash (#/...).
        flowType: 'pkce',
        storageKey: 'mathverse:auth',
      },
      realtime: { params: { eventsPerSecond: 12 } },
    }),
  );
  return client;
}

/** Alamat aplikasi tanpa rute hash, untuk tautan konfirmasi email dan atur ulang sandi. */
export const appUrl = () => window.location.origin + window.location.pathname;
