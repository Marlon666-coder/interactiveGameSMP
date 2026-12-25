import { DEFAULT_AVATAR } from '@/avatar/defaults';
import type { AvatarConfig } from '@/avatar/types';

export interface DialogChoice {
  text: string;
  /** Membuka halaman di buku catatan. */
  open?: string;
  /** Melanjutkan ke bagian percakapan lain. */
  go?: string;
}
export interface DialogNode {
  /** Beberapa kalimat dipilih bergantian supaya percakapan tidak selalu sama. */
  say: string[];
  choices: DialogChoice[];
}
export interface Npc {
  id: string;
  name: string;
  role: string;
  avatar: AvatarConfig;
  dialog: Record<string, DialogNode>;
}
const look = (over: Partial<AvatarConfig>): AvatarConfig => ({ ...DEFAULT_AVATAR, ...over });
const bye: DialogChoice = { text: 'Sampai nanti!' };

export const NPCS: readonly Npc[] = [
  {
    id: 'sigma',
    name: 'Bu Sigma',
    role: 'Pemandu misi harian',
    avatar: look({ build: 'ramping', skin: '#C68A5C', hair: 'kerudung-pashmina', hairColor: '#7C52EC', eyes: 'mata-ceria', top: 'kemeja-batik', topColor: '#7C52EC', bottom: 'rok-panjang', bottomColor: '#20242F', shoes: 'sepatu-kets', shoesColor: '#F6F8FC', glasses: 'kacamata-bulat', glassesColor: '#2A2F45' }),
    dialog: {
      mulai: {
        say: ['Selamat datang di MATHVERSE! Pulau ini adalah bidang koordinat raksasa, dan kamu sedang berdiri di dekat titik asal (0, 0).', 'Senang melihatmu lagi! Misi harian dan petunjuk harta sudah kutempel di papan.'],
        choices: [{ text: 'Lihat misi hari ini', open: '/dunia/harian' }, { text: 'Bagaimana cara mencari harta?', go: 'harta' }, { text: 'Aku harus ke mana dulu?', go: 'arah' }, bye],
      },
      harta: {
        say: ['Setiap hari ada tiga peti yang terkubur. Petunjuknya berupa hitungan, misalnya x = 3 × (−2) dan y = 8 − 5. Hitung dulu, jalan ke titik (−6, 3), lalu tekan Gali. Kamu perlu menjawab satu soal untuk membuka petinya.'],
        choices: [{ text: 'Buka petunjuk harta', open: '/dunia/harian' }, { text: 'Kembali', go: 'mulai' }, bye],
      },
      arah: {
        say: ['Mulai dari Math Academy di titik (0, 12): ikuti jalan ke utara. Kerjakan satu tantangan, lalu pakai koinmu di Avatar Shop di titik (12, 0). Koordinatmu selalu terlihat di dekat peta kecil.'],
        choices: [{ text: 'Buka peta', open: '/dunia/peta' }, { text: 'Kembali', go: 'mulai' }, bye],
      },
    },
  },
  {
    id: 'kubus',
    name: 'Prof. Kubus',
    role: 'Kepala Math Academy',
    avatar: look({ build: 'mungil', skin: '#F2C39B', hair: 'rambut-kribo', hairColor: '#E6ECF8', eyes: 'mata-bulat', mouth: 'mulut-kumis', top: 'jas-profesor', topColor: '#F6F8FC', bottom: 'celana-panjang', bottomColor: '#8A4B2A', shoes: 'sepatu-sekolah', shoesColor: '#20242F', glasses: 'kacamata-bulat', glassesColor: '#20242F' }),
    dialog: {
      mulai: {
        say: ['Halo! Masuk lewat portal kelasmu, pilih materi, dan aku akan menyesuaikan tingkat kesulitannya dengan jawabanmu.', 'Ada 32 materi dari kelas 7 sampai 9 di sini. Salah itu tidak apa-apa: selalu ada pembahasan langkah demi langkah.'],
        choices: [{ text: 'Pilih materi', open: '/dunia/akademi' }, { text: 'Beri aku tips belajar', go: 'tips' }, bye],
      },
      tips: {
        say: [
          'Kalau menjumlahkan pecahan, samakan penyebutnya dulu. Jangan pernah menjumlahkan penyebut!',
          'Mengurangi bilangan negatif sama dengan menambah. Contohnya 5 − (−3) = 5 + 3 = 8.',
          'Untuk soal cerita, tulis dulu apa yang diketahui dan apa yang ditanya. Baru setelah itu menghitung.',
          'Perbandingan senilai: kalau satu naik, yang lain ikut naik. Berbalik nilai: kalau satu naik, yang lain turun.',
          'Cek jawaban persamaan dengan memasukkannya kembali ke soal. Kalau ruas kiri sama dengan ruas kanan, kamu benar.',
        ],
        choices: [{ text: 'Tips lain', go: 'tips' }, { text: 'Pilih materi', open: '/dunia/akademi' }, bye],
      },
    },
  },
  {
    id: 'vira',
    name: 'Kak Vira',
    role: 'Penjaga Avatar Shop',
    avatar: look({ skin: '#FBD9BD', hair: 'rambut-kuncir', hairColor: '#F59CC0', eyes: 'mata-berbinar', eyeColor: '#7C52EC', mouth: 'mulut-tawa', top: 'hoodie-santai', topColor: '#FA6478', bottom: 'rok-kotak', bottomColor: '#1B2E7A', shoes: 'sepatu-kets', shoesColor: '#FFC524', head: 'pita-besar', headColor: '#FFC524' }),
    dialog: {
      mulai: {
        say: ['Hai! Semua barang di sini bisa langsung kamu coba di avatarmu sebelum dibeli.', 'Cari gaya baru? Yang legendary memang mahal, tapi kelihatan dari ujung pulau!'],
        choices: [{ text: 'Lihat koleksi toko', open: '/dunia/toko' }, { text: 'Ganti penampilan', open: '/dunia/studio' }, { text: 'Bagaimana cara dapat koin?', go: 'koin' }, bye],
      },
      koin: {
        say: ['Koin datang dari soal yang kamu jawab benar: sampai 10 untuk tantangan mudah, 20 untuk sedang, dan 35 untuk sulit. Masih ada bonus dari misi harian, peti harta, naik level, dan Math Battle.'],
        choices: [{ text: 'Kerjakan tantangan', open: '/dunia/akademi' }, { text: 'Kembali', go: 'mulai' }, bye],
      },
    },
  },
  {
    id: 'dito',
    name: 'Coach Dito',
    role: 'Pelatih Math Battle',
    avatar: look({ build: 'kekar', skin: '#A56A42', hair: 'rambut-undercut', hairColor: '#20242F', eyes: 'mata-serius', mouth: 'mulut-nyengir', top: 'jersey-prima', topColor: '#E83F57', bottom: 'celana-jogger', bottomColor: '#20242F', shoes: 'sepatu-kets', shoesColor: '#FFC524', head: 'headphone', headColor: '#FFC524' }),
    dialog: {
      mulai: {
        say: ['Siap adu cepat? Di Math Battle, 2 sampai 8 pemain mendapat 10 soal yang sama.', 'Arena ini tempatnya yang teliti sekaligus cepat. Ajak temanmu, buat room, dan bagikan kodenya!'],
        choices: [{ text: 'Masuk arena', open: '/dunia/arena' }, { text: 'Bagaimana skornya dihitung?', go: 'skor' }, bye],
      },
      skor: {
        say: ['Jawaban benar bernilai 100 poin, ditambah bonus kecepatan paling banyak 50. Jawaban salah bernilai 0, jadi jangan asal cepat. Waktunya maksimal 60 detik per soal.'],
        choices: [{ text: 'Masuk arena', open: '/dunia/arena' }, { text: 'Kembali', go: 'mulai' }, bye],
      },
    },
  },
  {
    id: 'raka',
    name: 'Raka Penjelajah',
    role: 'Penjaga Zona Petualangan',
    avatar: look({ build: 'tinggi', skin: '#C68A5C', hair: 'rambut-spiky', hairColor: '#8A4B2A', eyes: 'mata-ceria', top: 'kaos-garis', topColor: '#1BAF68', bottom: 'celana-kargo', bottomColor: '#5B7F3A', shoes: 'sepatu-bot', shoesColor: '#8A4B2A', hat: 'topi-kupluk', hatColor: '#F0A800', back: 'ransel-sekolah', backColor: '#F0A800' }),
    dialog: {
      mulai: {
        say: ['Selamat datang di kuadran bawah! Di sini semua nilai y negatif. Banyak peti harta terkubur di sekitar bukit.', 'Hati-hati di tepi pantai. Kalau tercebur, kamu akan kembali ke daratan terakhir.'],
        choices: [{ text: 'Lihat petunjuk harta', open: '/dunia/harian' }, { text: 'Menara apa yang di sana itu?', go: 'menara' }, bye],
      },
      menara: {
        say: ['Itu Menara Pangkat Dua. Pijakannya bernomor 1, 2, 4, 8, dan seterusnya: tiap pijakan dua kali sebelumnya. Pijakan ke-9 adalah 2 pangkat 8, yaitu 256. Panjat sampai puncak dan bunyikan loncengnya!'],
        choices: [{ text: 'Kembali', go: 'mulai' }, bye],
      },
    },
  },
  {
    id: 'poros',
    name: 'Pak Poros',
    role: 'Penjaga Taman Kuadran',
    avatar: look({ skin: '#E0A878', hair: 'rambut-rapi', hairColor: '#4A4F63', eyes: 'mata-tenang', mouth: 'mulut-senyum', top: 'kemeja-batik', topColor: '#0F8650', bottom: 'celana-panjang', bottomColor: '#20242F', shoes: 'sandal-jepit', shoesColor: '#8A4B2A', hat: 'topi-caping', hatColor: '#E2C891' }),
    dialog: {
      mulai: {
        say: ['Duduklah sebentar. Kita berada di Kuadran II, di titik (−11, 9): 11 satuan ke barat dan 9 satuan ke utara dari titik asal.'],
        choices: [{ text: 'Kuadran itu apa?', go: 'kuadran' }, { text: 'Bagaimana membaca koordinat?', go: 'baca' }, bye],
      },
      kuadran: {
        say: ['Sumbu X dan sumbu Y membagi pulau menjadi empat kuadran. Kuadran I (+, +) di timur laut, II (−, +) di barat laut, III (−, −) di barat daya, dan IV (+, −) di tenggara.'],
        choices: [{ text: 'Bagaimana membaca koordinat?', go: 'baca' }, { text: 'Latihan koordinat', open: '/dunia/akademi/koordinat-kartesius' }, bye],
      },
      baca: {
        say: ['Angka pertama untuk arah timur dan barat, angka kedua untuk utara dan selatan. Titik (4, −2) berarti 4 satuan ke timur lalu 2 satuan ke selatan. Coba lihat angka di dekat peta kecilmu sambil berjalan.'],
        choices: [{ text: 'Kuadran itu apa?', go: 'kuadran' }, { text: 'Latihan koordinat', open: '/dunia/akademi/koordinat-kartesius' }, bye],
      },
    },
  },
];
export const npcById = (id: string) => NPCS.find((n) => n.id === id);
