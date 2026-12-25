# MATHVERSE

**Explore. Solve. Level Up.** Game petualangan matematika 3D multiplayer untuk siswa SMP kelas 7–9.

![Pulau MATHVERSE: Spawn Plaza di titik asal, Math Academy di utara, toko di timur, arena di barat](public/gambar/sampul.jpg)

Pulau di MATHVERSE adalah bidang koordinat. Jalan utamanya sumbu X dan sumbu Y, setiap bangunan punya titiknya sendiri, dan peti harta disembunyikan di balik hitungan. Pemain menjawab soal, mengumpulkan XP dan koin, merakit avatar blocky, lalu bertanding dengan pemain lain di Math Battle.

- **32 materi** kelas 7, 8, dan 9 dengan sekitar 380 bentuk soal yang angkanya selalu berganti, tujuh tipe tantangan, dan pembahasan langkah demi langkah
- **Kesulitan adaptif**: sering salah berarti soalnya turun tingkat dan ada latihan tambahan
- **Dunia 3D** dengan NPC, portal, jembatan, menara yang bisa dipanjat, dan tiga peti harta baru setiap hari
- **Avatar Studio dan Avatar Shop** berisi 104 item, semuanya model 3D buatan sendiri
- **Level sampai 100**, koin, misi harian, 11 pencapaian, dan papan peringkat
- **Multiplayer** lewat Supabase Realtime: dunia bersama, lobby 2–8 pemain, Math Battle 10 soal, pesan cepat dan emoji
- Desktop dengan keyboard dan mouse, ponsel dan tablet dengan joystick virtual

## Dua mode

| | Mode Demo | Mode online |
|---|---|---|
| Butuh server | Tidak | Supabase (paket gratis cukup) |
| Progres | Di browser perangkat itu saja | Di database, bisa login dari mana saja |
| Tantangan, avatar, toko, misi, harta | Ada | Ada, dihitung dan divalidasi database |
| Multiplayer dan papan peringkat | **Tidak aktif**, dan ditulis jelas di layar | Ada |

Selama `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` kosong, situs berjalan dalam Mode Demo. Tidak ada pemain atau peringkat buatan yang ditampilkan seolah-olah online.

## Menjalankan di komputer sendiri

Butuh [Node.js](https://nodejs.org) 22.12 atau lebih baru.

```bash
git clone https://github.com/Marlon666-coder/interactiveGameSMP.git
cd interactiveGameSMP
npm install
npm run dev
```

Buka alamat yang muncul di terminal (biasanya http://localhost:5173).

## Menerbitkan ke GitHub Pages

Workflow [`deploy.yml`](.github/workflows/deploy.yml) sudah tersedia. Setiap push ke `main` akan menjalankan unit test, membangun situs, lalu menerbitkannya.

**Sekali saja, di awal:**

1. Buka repo di GitHub, lalu **Settings → Pages**.
2. Di bagian **Build and deployment**, ubah **Source** menjadi **GitHub Actions**.
3. Buka tab **Actions**, pilih **Build dan deploy ke GitHub Pages**, lalu **Run workflow**.

Setelah selesai, situs ada di **https://marlon666-coder.github.io/interactiveGameSMP/**.

> GitHub Pages gratis untuk repo publik. Untuk repo privat dibutuhkan GitHub Pro.

Kalau membuat repo baru dari nol: buat repo kosong di GitHub, lalu

```bash
git init -b main
git add .
git commit -m "MATHVERSE"
git remote add origin https://github.com/NAMA/REPO.git
git push -u origin main
```

dan ulangi tiga langkah di atas. Nama repo tidak perlu ditulis di mana pun karena semua path bersifat relatif.

## Mengaktifkan mode online

Panduan lengkapnya ada di **[docs/SUPABASE.md](docs/SUPABASE.md)**. Ringkasnya:

1. Buat proyek di [supabase.com](https://supabase.com).
2. Pasang database dan bank soal:

   ```bash
   npx supabase@3 login
   npx supabase@3 link --project-ref <ref>
   npx supabase@3 db push --remote --include-seed
   ```

3. Atur login email dan alamat situs di dashboard Supabase.
4. Di GitHub, buka **Settings → Secrets and variables → Actions → Variables**, lalu tambahkan:

   | Nama | Isi |
   |---|---|
   | `VITE_SUPABASE_URL` | `https://<ref>.supabase.co` |
   | `VITE_SUPABASE_ANON_KEY` | *publishable key* (`sb_publishable_…`) |

5. Jalankan ulang workflow.

**Jangan pernah** mengisi `service_role` atau *secret key*, karena kunci yang dipakai situs ikut terkirim ke browser setiap pemain. Build sengaja digagalkan kalau yang terisi adalah kunci rahasia.

## Perintah

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` | Pemeriksaan TypeScript lalu build ke `dist/` |
| `npm test` | Unit test: semua bentuk soal, dunia, aturan Mode Demo, dan sambungan multiplayer |
| `npm run test:sql` | Uji database: migrasi, RLS, transaksi, dan pertandingan (butuh PostgreSQL 15+) |
| `npm run test:e2e` | Memainkan aplikasi di Chrome, mode demo dan online |
| `npm run seed` | Membuat ulang seed dari katalog item dan pembuat soal |
| `npm run emulator` | Supabase tiruan lokal untuk mencoba mode online tanpa akun |

## Struktur

```
src/
  avatar/       katalog item, bentuk 3D, animasi, dan pratinjau avatar
  game/         dunia 3D: medan, bangunan, fisika, kamera, NPC, harta
  math/         pembuat soal 32 materi, notasi, dan pemeriksa jawaban
  multiplayer/  dunia bersama, room, dan pesan cepat lewat Realtime
  services/     dua backend: Mode Demo (lokal) dan Supabase (online)
  systems/      aturan level, hadiah, misi, dan pencapaian
  pages/ panels/ hud/ components/   tampilan
supabase/       migrasi SQL, RLS, fungsi transaksi, dan bank soal
tests/          unit, SQL, emulator, dan uji di browser
docs/           panduan Supabase, arsitektur, dan pengujian
```

Bacaan lanjutan: [docs/ARSITEKTUR.md](docs/ARSITEKTUR.md) (cara kerja, keamanan, dan cara menambah materi atau item) dan [docs/PENGUJIAN.md](docs/PENGUJIAN.md) (apa yang sudah dan belum diuji).

## Aset

Semua model 3D, tekstur, ikon item, musik, dan efek suara dibuat dari kode di repo ini. Tidak ada aset Roblox atau aset berbayar. Font (Unbounded, Lexend, STIX Two) berlisensi SIL Open Font License, dan ikon antarmuka memakai Phosphor Icons (MIT).
