import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/** Menggagalkan build kalau kunci yang diisikan adalah kunci rahasia Supabase. */
function assertPublicKey(key: string | undefined) {
  if (!key) return;
  let role = '';
  try {
    role = JSON.parse(Buffer.from(key.split('.')[1] ?? '', 'base64url').toString() || '{}').role ?? '';
  } catch {
    /* bukan JWT: kunci format baru (sb_publishable_... / sb_secret_...) */
  }
  if (role === 'service_role' || key.startsWith('sb_secret_')) {
    throw new Error(
      'VITE_SUPABASE_ANON_KEY berisi kunci rahasia (service_role/secret). Ganti dengan anon atau publishable key, lalu buat ulang kunci rahasia yang terlanjur dipakai.',
    );
  }
}

/** Pratinjau tautan (WhatsApp, media sosial) butuh alamat gambar yang lengkap, bukan relatif. */
const shareImage = (site: string | undefined): Plugin => ({
  name: 'mathverse:gambar-pratinjau',
  transformIndexHtml: (html) => (site ? html.replace('content="./gambar/sampul.jpg"', `content="${new URL('gambar/sampul.jpg', `${site.replace(/\/+$/, '')}/`).href}"`) : html),
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  assertPublicKey(env.VITE_SUPABASE_ANON_KEY);
  return {
    // Path relatif membuat hasil build jalan di https://<user>.github.io/<repo>/
    // tanpa perlu tahu nama repo-nya. Bisa ditimpa lewat VITE_BASE_PATH.
    base: env.VITE_BASE_PATH || './',
    plugins: [react(), shareImage(env.VITE_SITE_URL)],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    build: {
      target: 'es2022',
      // three.js + React Three Fiber memang besar, tapi hanya diunduh saat dunia 3D dibuka.
      chunkSizeWarningLimit: 1100,
    },
    server: { host: true },
  };
});
