# Pengujian

Halaman ini menjelaskan apa yang diuji, bagaimana, dan apa yang **belum** diuji.

## Yang diuji otomatis

**`npm test`** (155 uji)

- Semua materi dan semua bentuk soal dengan 250 benih acak: kunci sah, empat pilihan berbeda, notasi bisa dibaca, dan batas waktu masuk akal. Soal "Hitung …" dihitung ulang dengan kalkulator terpisah; persamaan dan akar kuadrat dimasukkan kembali ke soalnya.
- Dunia: semua titik penting bisa dicapai dengan berjalan dari Spawn Plaza, dan titik harta berada di darat serta sesuai petunjuknya.
- Mode Demo: hadiah, kesulitan adaptif, toko, misi, harta, dan penyimpanan.
- Sambungan multiplayer: bergabung lagi setelah server menutup channel, batas presence, dan pindah dunia saat penuh.

**`npm run test:sql`** (54 uji, memakai PostgreSQL sungguhan)

- Aturan level, hadiah, pembacaan angka, dan nama pemain sama persis antara SQL dan TypeScript.
- Seluruh 1.135 soal di bank soal: kuncinya diterima dan jawaban salah ditolak.
- Pemain tidak bisa menulis tabel, membaca kunci jawaban, atau melihat data pemain lain.
- Klik beli bersamaan, dua pembelian dengan saldo pas-pasan, klaim ganda, dan penyelesaian ganda.
- Room penuh saat banyak yang masuk bersamaan, host keluar, pemain terputus, waktu habis, tanding ulang, dan hadiah yang cair sekali.

**`npm run test:e2e`** (38 langkah, memakai Chrome dan hasil build produksi)

- *Demo*: halaman depan, membuat karakter, berjalan, NPC, portal, tantangan, naik level, semua 32 materi, toko, Studio, harta, muat ulang, tampilan tanpa WebGL, layar ponsel dengan joystick, dan pengalihan alamat di GitHub Pages.
- *Online*: tiga sampai empat browser terpisah mendaftar, saling melihat posisi, avatar, dan pesan cepat, lalu memainkan satu Math Battle penuh. Di tengah jalan satu sambungan diputus, satu halaman dibuka ulang, dan beberapa channel ditutup dari sisi server.

Jalankan sebagian saja dengan `npm run test:e2e -- demo` atau `-- online`. Isi `CHROME_PATH` kalau Chrome tidak ditemukan.

## Tentang emulator

Uji online memakai `tests/emulator/server.ts`, bukan server Supabase. Yang asli: PostgreSQL, semua migrasi dan RLS proyek ini, serta pustaka `supabase-js`. Yang ditiru: server Auth, REST, dan Realtime. Izin channel tetap diperiksa lewat RLS yang sama, dan aturan yang tertulis di dokumentasi Realtime ikut ditiru, seperti batas presence dan penutupan channel.

Artinya logika permainan dan kliennya sudah teruji, tetapi perilaku layanan Supabase sebenarnya belum.

Berkas migrasi dan seed juga sudah dijalankan sekali memakai Supabase CLI 3.8 yang asli ke PostgreSQL lokal, dengan hasil 32 materi, 104 item, dan 1.135 soal.

## Yang belum diuji

- **Proyek Supabase sungguhan.** Setelah menyelesaikan [SUPABASE.md](SUPABASE.md), jalankan bagian "Coba" dengan dua perangkat.
- **Email** konfirmasi dan atur ulang sandi, karena membutuhkan SMTP.
- **Perangkat fisik.** Tampilan ponsel diuji lewat emulasi Chrome, bukan ponsel sungguhan, dan FPS diukur tanpa kartu grafis. Safari dan Firefox belum dicoba.
- **Beban ramai.** Paling banyak empat pemain bersamaan yang pernah dijalankan.
