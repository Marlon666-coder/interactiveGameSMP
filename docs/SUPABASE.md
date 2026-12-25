# Mengaktifkan mode online dengan Supabase

Setelah langkah ini, pemain bisa membuat akun, progresnya tersimpan di database, dan multiplayer aktif. Paket gratis Supabase cukup untuk memulai.

Yang perlu **kamu isi sendiri** ditandai dengan ✍️.

## 1. Buat proyek

1. Masuk ke [supabase.com/dashboard](https://supabase.com/dashboard), lalu **New project**.
2. ✍️ Isi nama proyek, dan buat **database password**. Simpan kata sandi ini.
3. Pilih region **Southeast Asia (Singapore)** supaya cepat dari Indonesia.
4. Di bagian **Data access**, biarkan **Enable Data API** tercentang. Pilihan **Grant API access to new tables automatically** boleh dimatikan, karena migrasi proyek ini mengatur hak aksesnya sendiri.
5. Tunggu sampai proyek selesai dibuat, lalu catat **project ref**, yaitu 20 huruf di alamat dashboard: `supabase.com/dashboard/project/`**`abcdefghijklmnopqrst`**.

## 2. Pasang database dan bank soal

Pilih **salah satu** cara. Jangan dicampur, karena CLI tidak tahu berkas mana yang sudah dijalankan lewat SQL Editor.

### Cara A: lewat terminal (disarankan)

Di folder proyek ini:

```bash
npx supabase@3 login
npx supabase@3 link --project-ref abcdefghijklmnopqrst   # ✍️ ganti dengan project ref-mu
npx supabase@3 db push --remote --include-seed
```

- `login` membuka browser untuk memberi izin.
- `db push` menampilkan daftar enam migrasi dan empat berkas isi, lalu meminta persetujuan. Kalau diminta database password, isi dengan kata sandi dari langkah 1.
- `--remote` wajib. Tanpa itu, CLI mencari database di komputermu sendiri.

### Cara B: lewat SQL Editor

Kalau tidak ingin memakai terminal, buka **SQL Editor** di dashboard dan jalankan isi berkas berikut **satu per satu, sesuai urutan, masing-masing satu kali**. Untuk menyalin dari GitHub, buka berkasnya lalu tekan ikon **Copy raw file**.

1. `supabase/migrations/20261225000100_tables.sql`
2. `supabase/migrations/20261225000200_helpers.sql`
3. `supabase/migrations/20261225000300_player.sql`
4. `supabase/migrations/20261225000400_challenges.sql`
5. `supabase/migrations/20261225000500_matches.sql`
6. `supabase/migrations/20261225000600_security.sql`
7. `supabase/seed.sql`
8. `supabase/seed/bank_soal_kelas_7.sql`, lalu kelas 8 dan 9

Untuk berkas nomor 3, 4, dan 5, dashboard memperingatkan "This query includes destructive operations". Itu karena berkasnya berisi fungsi yang menghapus data lama, misalnya sesi tantangan yang ditinggalkan. Tekan **Run query** untuk melanjutkan.

### Periksa hasilnya

Jalankan di SQL Editor:

```sql
select (select count(*) from topics) as materi, (select count(*) from items) as item, (select count(*) from math_questions) as soal;
```

Hasilnya harus `32`, `104`, dan `1135`.

## 3. Atur login

Di dashboard, buka **Authentication**.

**URL Configuration**

- ✍️ **Site URL**: alamat situsmu, misalnya `https://marlon666-coder.github.io/interactiveGameSMP/`
- ✍️ **Redirect URLs**: tambahkan alamat yang sama, dan `http://localhost:5173/` untuk pengembangan

**Sign In / Providers → Email**: tentukan apakah pemain harus mengonfirmasi email.

- **Tanpa konfirmasi** (paling mudah untuk kelas): matikan **Confirm email**. Pemain langsung bisa bermain setelah mendaftar. Kekurangannya, email salah ketik tetap diterima, sehingga pemain itu tidak bisa mengatur ulang kata sandinya.
- **Dengan konfirmasi**: biarkan menyala, tetapi pasang layanan email sendiri di **Authentication → Emails → SMTP Settings**. Server email bawaan Supabase hanya untuk percobaan: saat ini 2 email per jam, dan hanya ke alamat anggota tim proyek.

Fitur "Lupa kata sandi" juga membutuhkan layanan email sendiri. Tautannya harus dibuka di browser yang sama dengan tempat memintanya.

**Rate Limits**: Supabase membatasi 30 pendaftaran per 5 menit untuk satu alamat IP, dan satu sekolah biasanya memakai satu IP. Kalau satu kelas akan mendaftar serentak, naikkan batas pendaftaran di sini lebih dulu, atau minta mereka mendaftar bergantian.

## 4. Ambil alamat dan kunci publik

Tekan tombol **Connect** di bagian atas dashboard, atau buka **Settings → API Keys**. Kamu butuh dua nilai:

- **Project URL**: `https://abcdefghijklmnopqrst.supabase.co`
- **Publishable key**: `sb_publishable_…`

Proyek lama masih punya *anon key* (diawali `eyJ`). Kunci itu juga jalan, tetapi Supabase mulai menghentikannya awal 2027.

> **Jangan** memakai *secret key* (`sb_secret_…`) atau `service_role`. Kunci itu melewati semua aturan keamanan, dan apa pun yang diisikan di situs ini ikut terkirim ke browser pemain. Kalau terlanjur dipakai atau masuk ke repo, segera ganti kuncinya di halaman yang sama.

## 5. Hubungkan situs

**Di GitHub:** buka repo → **Settings → Secrets and variables → Actions → tab Variables → New repository variable**, lalu buat dua variabel ✍️:

| Nama | Isi |
|---|---|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | Publishable key |

Setelah itu buka **Actions → Build dan deploy ke GitHub Pages → Run workflow**. Nilai ini dimasukkan saat build, jadi perubahan baru terlihat setelah workflow dijalankan lagi.

**Di komputer sendiri:** salin `.env.example` menjadi `.env.local`, isi dua nilai yang sama, lalu jalankan ulang `npm run dev`.

## 6. Coba

1. Buka situs. Tombol **Masuk** dan **Daftar** sekarang muncul di kanan atas.
2. Buat akun dan karakter, lalu masuk ke pulau. Di kiri atas tertulis "Hanya kamu di sini".
3. Buka situs di browser lain atau jendela penyamaran dengan akun kedua. Tulisannya berubah menjadi "2 pemain di sini", dan kedua avatar saling terlihat bergerak.
4. Buka **Arena**, buat room, dan bergabung dari akun kedua dengan kodenya.

Untuk satu kelas, tekan status pemain di kiri atas lalu isi **Dunia kelas**, misalnya `kelas-7a`. Semua yang mengetik kode yang sama bertemu di pulau yang sama.

## Kalau ada masalah

| Yang terlihat | Penyebab dan solusi |
|---|---|
| Tombol Daftar tidak muncul | Variabel belum terisi saat build. Periksa namanya, lalu jalankan ulang workflow. |
| "Database belum disiapkan" | Langkah 2 belum selesai, atau **Enable Data API** dimatikan. Jalankan pemeriksaan di akhir langkah 2. |
| "Bank soal untuk pilihan ini masih kosong" | Berkas `supabase/seed/bank_soal_*.sql` belum dijalankan. |
| "Terlalu banyak pendaftaran atau login dari jaringan ini" | Batas per alamat IP tercapai. Tunggu beberapa menit, atau naikkan di **Authentication → Rate Limits** (langkah 3). |
| "Server email bawaan Supabase hanya bisa mengirim ke anggota tim" | Matikan **Confirm email** atau pasang SMTP (langkah 3). |
| "Gagal terhubung" di kiri atas, padahal login berhasil | Buka **Realtime → Settings** dan pastikan layanan Realtime menyala. Pastikan juga migrasi nomor 6 sudah dijalankan, karena izin channel ada di sana. |
| "Menyambung ulang…" sering muncul saat ramai | Kuota pesan Realtime terlampaui. Lihat bagian batas paket gratis di bawah. |
| Build gagal dengan pesan "berisi kunci rahasia" | Yang terisi adalah secret atau service_role key. Ganti dengan publishable key. |
| Situs tiba-tiba tidak bisa login setelah lama tidak dipakai | Supabase menjeda proyek gratis yang sepi selama tujuh hari. Buka proyeknya di dashboard dan pulihkan. |

## Batas paket gratis

Untuk seluruh proyek, paket gratis membatasi Realtime pada 200 sambungan bersamaan dan 100 pesan per detik. Satu siaran dihitung sekali untuk pengirim dan sekali untuk setiap penerima. MATHVERSE menyesuaikan diri:

- Posisi hanya dikirim kalau pemain lain tidak bisa menebaknya, dan makin ramai makin jarang.
- Satu dunia umum berisi paling banyak 12 pemain. Pemain berikutnya masuk ke dunia umum selanjutnya.
- Kalau kuota tetap terlampaui, server menutup channel. Game tersambung lagi sendiri setelah beberapa detik dan mengirim posisi lebih jarang.

Kalau beberapa kelas bermain serentak, pertimbangkan paket berbayar. Angka terbaru ada di [dokumentasi batas Realtime](https://supabase.com/docs/guides/realtime/limits).

## Memperbarui soal atau item

`npm run seed` membuat ulang isi database dari kode. Setelah itu, jalankan berkas yang berubah di **SQL Editor**; semuanya aman dijalankan berulang.

- Mengubah item, materi, pencapaian, atau titik harta: `supabase/seed.sql`
- Mengubah templat soal: `supabase/seed/bank_soal_kelas_*.sql`

`db push --include-seed` tidak cukup untuk pembaruan, karena CLI hanya menjalankan setiap berkas seed satu kali.

## Memakai bank soal rahasia

Repo ini publik, jadi soal dan kunci di `supabase/seed/` bisa dibaca siapa saja. Untuk lomba yang serius, buat bank soal sendiri:

```bash
npm run seed -- --variants 6 --salt "kata rahasia pilihanmu"   # ✍️
```

Hasilnya ada di `supabase/rahasia/`, folder yang diabaikan git. Jalankan ketiga berkasnya di SQL Editor. Bank soal lama otomatis dinonaktifkan. Jangan bagikan kata rahasianya, karena soal yang sama bisa dibuat ulang dari kata itu.

Untuk kembali ke bank soal bawaan, jalankan `update math_questions set active = false where active;`, lalu ketiga berkas di `supabase/seed/`.
