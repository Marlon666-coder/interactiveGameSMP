# Arsitektur

## Gambaran besar

```
Tampilan (React)  ->  stores/session.ts  ->  GameBackend
                                              |- LocalBackend     Mode Demo, localStorage
                                              `- SupabaseBackend  fungsi database (RPC)
Dunia 3D (React Three Fiber)  <->  multiplayer/worldRoom.ts  <->  Supabase Realtime
Math Battle  ->  multiplayer/room.ts  ->  fungsi database, diberi tahu lewat Realtime
```

Tampilan tidak pernah menghitung hadiah sendiri. Ia memanggil `GameBackend`, menerima data pemain terbaru, lalu membandingkannya dengan data sebelumnya untuk menampilkan perayaan naik level atau pencapaian.

Aturan permainan ada di `src/systems` (level, hadiah, misi, pencapaian). Aturan yang sama ditulis ulang dalam SQL untuk mode online, dan `tests/sql` memastikan keduanya memberi hasil yang sama.

## Dunia

`src/game/world` adalah data murni tanpa three.js, sehingga dipakai bersama oleh tampilan, tabrakan, peta, dan pengujian.

- Satu satuan koordinat = 4 meter. X ke timur, Y ke utara.
- `terrain.ts` menghitung tinggi dan jenis tanah untuk 96 × 96 petak.
- `structures.ts` menyusun bangunan dari balok. Bentuknya digabung per bagian dunia menjadi sedikit draw call, dan kotak tabrakannya tercatat otomatis.
- `treasures.ts` berisi 30 titik harta; tiga dipilih setiap hari.

Terukur di adegan pembuka: sekitar 90 draw call dan 200 ribu segitiga pada grafik rendah, 140 draw call dan 330 ribu segitiga pada grafik sedang. Tumbuhan memakai instancing, papan nama satu tekstur bersama, dan render dunia dihentikan saat buku catatan menutupi layar. Mode grafik otomatis menurunkan kualitas kalau FPS terus rendah.

## Avatar

Semua item ada di `src/avatar/catalog.ts`, dan bentuk 3D-nya di `src/avatar/parts`. `AvatarRig` merakit bagian-bagian itu dengan tulang dan animasi prosedural. Dipakai di dunia, Studio, toko, dan pembuat gambar kecil.

**Menambah item:** tambahkan baris di `catalog.ts`, tulis bentuknya di berkas `parts/` yang sesuai dengan id yang sama, jalankan `npm run seed`, lalu perbarui database seperti di [SUPABASE.md](SUPABASE.md#memperbarui-soal-atau-item).

## Soal

Setiap materi adalah satu berkas di `src/math/topics`. Isinya templat: fungsi yang menerima pembangkit acak lalu mengembalikan soal, kunci, pengecoh, dan pembahasan.

```ts
num('sisi-persegi', 'easy', (r) => {
  const s = r.int(4, 20);
  return { q: `Keliling sebuah persegi ${4 * s} cm. Berapa panjang sisinya?`, a: s, unit: 'cm', ex: ['Keliling persegi = 4 × sisi.', `Sisi $= ${4 * s} : 4 = ${s}$ cm.`] };
}),
```

Teks di antara `$...$` ditampilkan sebagai notasi matematika. Gambar (bangun datar, grafik, diagram) ditulis sebagai data dan digambar oleh `components/Figure.tsx`.

- **Mode Demo** membuat soal langsung di browser.
- **Mode online** mengambil dari tabel `math_questions`, yang diisi `npm run seed` dari templat yang sama.

**Menambah soal atau materi:** tulis templatnya, daftarkan materi baru di `topics/index.ts`, jalankan `npm test` (250 variasi tiap templat diperiksa) dan `npm run seed`, lalu perbarui database seperti di [SUPABASE.md](SUPABASE.md#memperbarui-soal-atau-item).

## Database

Migrasi ada di `supabase/migrations`, berurutan:

| Berkas | Isi |
|---|---|
| `…100_tables` | 20 tabel: profil, statistik, item, inventori, soal, sesi, misi, buku besar hadiah, room, dan hasil |
| `…200_helpers` | Aturan bersama: kurva level, pemeriksa jawaban, pencairan hadiah |
| `…300_player` | Profil, avatar, toko, papan peringkat, hapus akun |
| `…400_challenges` | Tantangan, misi harian, harta |
| `…500_matches` | Room dan Math Battle |
| `…600_security` | Hak akses, aturan baca RLS, izin channel Realtime |

### Mencegah kecurangan

- **Tidak ada tabel yang bisa ditulis pemain.** Hak `insert`, `update`, dan `delete` dicabut. Perubahan hanya lewat fungsi `security definer`.
- **Kunci jawaban tidak pernah dikirim** sebelum soal dijawab. Tabel soal tidak bisa dibaca pemain, dan jawaban diperiksa di server bersama batas waktunya.
- **Hadiah cair tepat satu kali.** Setiap hadiah punya baris unik `(player_id, source, ref)` di `reward_ledger`. Memanggil ulang fungsi, dari berapa pun tab, tidak menambah apa pun.
- **Saldo tidak bisa negatif dan item tidak bisa dibeli dua kali.** Baris profil dikunci selama transaksi, ditambah batasan `check` dan kunci utama di tabel.
- **Avatar divalidasi**: hanya item yang dimiliki dan sesuai slotnya yang bisa disimpan.
- **Channel privat.** `room:<id>` hanya bisa diikuti anggotanya, `world:<kode>` hanya pemain yang punya profil.

Yang sengaja **tidak** dijaga server: posisi karakter di dunia. Posisi dikirim antarpemain untuk tampilan saja dan tidak memengaruhi hadiah. Menggali harta tetap memerlukan koordinat yang benar dan jawaban soal, tetapi server tidak memeriksa apakah avatar benar-benar berjalan ke sana.

## Multiplayer

**Dunia bersama** (`worldRoom.ts`): Presence memberi tahu siapa yang terhubung beserta avatarnya. Posisi dikirim lewat Broadcast hanya kalau pemain lain tidak bisa menebaknya dari paket sebelumnya, dengan jarak kirim yang melebar saat dunia ramai. Paket yang masuk diperiksa bentuk dan batasnya, lalu gerakannya diprediksi dan dihaluskan (`remoteMotion.ts`).

**Menyambung ulang** (`channel.ts`): supabase-js menyambung lagi saat jaringan terputus, tetapi berhenti kalau server yang menutup channel, misalnya karena kuota pesan terlampaui atau token kedaluwarsa. `LiveChannel` menangani keadaan itu dengan jeda sesuai alasannya. Dunia bersama juga menjaga panggilan presence di bawah batas 5 kali per 30 detik.

**Math Battle** (`room.ts` dan migrasi 500): keadaan pertandingan dihitung database, bukan host.

```
lobby -> hitung mundur 4 dtk -> soal (maks. 60 dtk) <-> hasil 7 dtk -> selesai
```

Setiap kali seorang pemain membaca keadaan room, database memajukan fasenya kalau waktunya sudah lewat atau semua pemain online sudah menjawab. Karena itu pertandingan tetap berjalan walaupun host keluar atau terputus. Siaran `sync` memberi tahu klien kapan harus membaca ulang, dan pembacaan berkala setiap 3 detik menjadi cadangan sekaligus tanda bahwa pemain masih terhubung.

| Kejadian | Yang dilakukan |
|---|---|
| Dua pemain masuk bersamaan ke kursi terakhir | Baris room dikunci; yang kedua mendapat "Room ini sudah penuh" |
| Host keluar atau terputus lebih dari 30 detik | Host berpindah ke pemain terlama yang masih online |
| Pemain terputus saat bertanding | Tidak ditunggu setelah 15 detik, dan bisa kembali kapan saja |
| Halaman dimuat ulang | Dikembalikan otomatis ke room lewat `my_room` |
| Server menutup channel | Pertandingan jalan terus lewat pembacaan berkala, dan channel dibuka lagi sendiri |
| Hadiah | Dihitung saat pertandingan selesai, sekali per pemain, minimal dua pemain ikut menjawab, paling banyak 20 pertandingan berhadiah per hari |

## Rute

Aplikasi memakai `HashRouter`, jadi semua halaman dilayani `index.html` dan aman di GitHub Pages. `public/404.html` mengalihkan alamat tanpa tanda `#` ke rute yang sesuai.

| Rute | Halaman |
|---|---|
| `#/` | Halaman depan |
| `#/masuk`, `#/daftar`, `#/lupa-sandi`, `#/atur-sandi` | Akun |
| `#/karakter` | Membuat karakter pertama |
| `#/dunia` | Dunia 3D |
| `#/dunia/akademi`, `/toko`, `/studio`, `/arena`, `/harian`, `/peringkat`, `/profil`, `/peta`, `/pengaturan` | Halaman buku catatan |
