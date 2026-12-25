import type { Category, Item, Rarity, Slot } from './types';

const CATEGORY_OF: Record<Slot, Category> = {
  hair: 'hair', eyes: 'face', mouth: 'face', top: 'clothing', bottom: 'clothing', shoes: 'clothing', hat: 'hats',
  glasses: 'accessories', head: 'accessories', back: 'accessories', aura: 'effects', particle: 'effects', trail: 'effects',
};

const item = (slot: Slot, id: string, name: string, rarity: Rarity, price: number, about: string, color?: string, level = 1): Item => ({
  id, name, category: CATEGORY_OF[slot], slot, rarity, price, level, about, color,
});

/**
 * Seluruh item kosmetik. Berkas ini adalah sumber tunggal: tabel items di database
 * dibuat dari sini lewat `npm run seed`. Bentuk 3D tiap id ada di folder parts/.
 */
export const ITEMS: readonly Item[] = [
  // Rambut dan kerudung
  item('hair', 'rambut-rapi', 'Rapi Pendek', 'common', 0, 'Potongan rapi yang lolos razia sekolah.', '#2B1B17'),
  item('hair', 'rambut-poni', 'Poni Samping', 'common', 0, 'Poni menyamping yang santai.', '#3B2219'),
  item('hair', 'rambut-bob', 'Bob Manis', 'common', 0, 'Rambut sebahu dengan poni rata.', '#2B1B17'),
  item('hair', 'rambut-panjang', 'Panjang Lurus', 'common', 0, 'Rambut panjang sampai punggung.', '#1F1512'),
  item('hair', 'kerudung-segiempat', 'Kerudung Segi Empat', 'common', 0, 'Kerudung rapi menutup dada.', '#F4F6FB'),
  item('hair', 'kerudung-pashmina', 'Kerudung Pashmina', 'common', 0, 'Pashmina dengan ujung tersampir di bahu.', '#8FB8DE'),
  item('hair', 'rambut-botak', 'Plontos', 'common', 0, 'Ringan, tanpa sisir.'),
  item('hair', 'rambut-kuncir', 'Ekor Kuda', 'common', 50, 'Kuncir tinggi yang bergoyang saat berlari.', '#5A3220'),
  item('hair', 'rambut-cepol', 'Cepol Dua', 'common', 60, 'Dua cepol bulat di atas kepala.', '#3B2219'),
  item('hair', 'rambut-spiky', 'Spiky', 'uncommon', 100, 'Rambut jabrik penuh energi.', '#F2A73B'),
  item('hair', 'rambut-kribo', 'Kribo', 'uncommon', 100, 'Besar, bulat, percaya diri.', '#2B1B17'),
  item('hair', 'rambut-kepang', 'Kepang Dua', 'uncommon', 120, 'Dua kepang dengan pita di ujungnya.', '#7A3E22'),
  item('hair', 'rambut-undercut', 'Undercut', 'uncommon', 140, 'Sisi tipis, atas bervolume.', '#4A4F63'),
  item('hair', 'rambut-mohawk', 'Mohawk', 'rare', 250, 'Satu garis rambut tegak dari depan ke belakang.', '#EE4358'),
  item('hair', 'rambut-ombak', 'Ombak Samudra', 'rare', 280, 'Rambut panjang bergelombang dua warna.', '#1FA8E0'),
  item('hair', 'rambut-galaksi', 'Rambut Galaksi', 'epic', 500, 'Bertabur bintang kecil yang menyala.', '#4B2FA8'),
  item('hair', 'rambut-api', 'Rambut Api Biru', 'legendary', 1000, 'Nyala api biru yang tidak pernah padam.', '#36A3FF'),

  // Wajah: mata
  item('eyes', 'mata-bulat', 'Mata Bulat', 'common', 0, 'Tatapan ramah.', '#2A2F45'),
  item('eyes', 'mata-ceria', 'Mata Ceria', 'common', 0, 'Mata menyipit karena senang.', '#2A2F45'),
  item('eyes', 'mata-tenang', 'Mata Tenang', 'common', 0, 'Kelopak setengah turun, kalem.', '#2A2F45'),
  item('eyes', 'mata-serius', 'Mata Serius', 'common', 50, 'Alis turun, siap mengerjakan soal sulit.', '#2A2F45'),
  item('eyes', 'mata-kedip', 'Mata Kedip', 'common', 60, 'Mengedip sebelah mata.', '#2A2F45'),
  item('eyes', 'mata-berbinar', 'Mata Berbinar', 'uncommon', 100, 'Besar dan penuh kilau.', '#2C66D9'),
  item('eyes', 'mata-ngantuk', 'Mata Ngantuk', 'uncommon', 100, 'Jam pelajaran terakhir.', '#2A2F45'),
  item('eyes', 'mata-pusing', 'Mata Pusing', 'rare', 250, 'Setelah mengerjakan 40 soal.', '#2A2F45'),
  item('eyes', 'mata-hati', 'Mata Hati', 'rare', 250, 'Jatuh cinta pada matematika.', '#EE4358'),
  item('eyes', 'mata-bintang', 'Mata Bintang', 'epic', 500, 'Bintang emas di kedua mata.', '#FFB000'),
  // Wajah: mulut
  item('mouth', 'mulut-senyum', 'Senyum', 'common', 0, 'Senyum tipis.'),
  item('mouth', 'mulut-tawa', 'Tertawa', 'common', 0, 'Tawa lebar.'),
  item('mouth', 'mulut-datar', 'Datar', 'common', 0, 'Tanpa ekspresi.'),
  item('mouth', 'mulut-nyengir', 'Nyengir', 'common', 50, 'Senyum miring yang usil.'),
  item('mouth', 'mulut-kaget', 'Kaget', 'common', 50, 'Jawabannya ternyata nol!'),
  item('mouth', 'mulut-cemberut', 'Cemberut', 'common', 50, 'Lupa bawa penggaris.'),
  item('mouth', 'mulut-melet', 'Melet', 'uncommon', 100, 'Lidah menjulur, lucu.'),
  item('mouth', 'mulut-kucing', 'Mulut Kucing', 'uncommon', 120, 'Bentuk W yang menggemaskan.'),
  item('mouth', 'mulut-kelinci', 'Gigi Kelinci', 'rare', 250, 'Dua gigi depan yang ikonik.'),
  item('mouth', 'mulut-kumis', 'Kumis Profesor', 'rare', 280, 'Terlihat 30 tahun lebih bijak.'),

  // Pakaian: atasan
  item('top', 'seragam-smp', 'Seragam Putih', 'common', 0, 'Kemeja putih dengan dasi biru dan lambang di saku.', '#F6F8FC'),
  item('top', 'kaos-polos', 'Kaos Polos', 'common', 0, 'Kaos nyaman segala warna.', '#365CE8'),
  item('top', 'kaos-garis', 'Kaos Garis', 'common', 50, 'Garis mendatar yang saling sejajar.', '#EE4358'),
  item('top', 'kaos-pi', 'Kaos Pi', 'common', 60, 'Bergambar π besar di dada.', '#1BAF68'),
  item('top', 'hoodie-santai', 'Hoodie Santai', 'common', 75, 'Hoodie dengan kantong kanguru.', '#7C52EC'),
  item('top', 'jersey-prima', 'Jersey Nomor 7', 'uncommon', 100, 'Nomor punggung bilangan prima.', '#F0A800'),
  item('top', 'kemeja-batik', 'Kemeja Batik Kubus', 'uncommon', 120, 'Motif belah ketupat berulang, khas MATHVERSE.', '#8A4B2A'),
  item('top', 'jaket-varsity', 'Jaket Varsity', 'uncommon', 140, 'Lengan putih, dada berhuruf M.', '#1E379B'),
  item('top', 'hoodie-kucing', 'Hoodie Kucing', 'rare', 250, 'Tudungnya bertelinga.', '#F59CC0'),
  item('top', 'jas-profesor', 'Jas Profesor', 'rare', 300, 'Jas lab putih lengkap dengan pulpen di saku.', '#FFFFFF'),
  item('top', 'jaket-penjelajah', 'Jaket Penjelajah', 'rare', 0, 'Hadiah untuk pemain yang mencapai level 5.', '#5B7F3A', 5),
  item('top', 'baju-astronot', 'Baju Astronot', 'epic', 500, 'Panel kontrol di dada masih menyala.', '#F1F4FA'),
  item('top', 'zirah-kristal', 'Zirah Kristal', 'legendary', 1000, 'Pelat kristal bercahaya di dada dan bahu.', '#43BAF0'),
  // Pakaian: bawahan
  item('bottom', 'celana-smp', 'Celana Biru SMP', 'common', 0, 'Celana pendek biru seragam.', '#1B2E7A'),
  item('bottom', 'rok-smp', 'Rok Biru SMP', 'common', 0, 'Rok biru seragam selutut.', '#1B2E7A'),
  item('bottom', 'rok-panjang', 'Rok Panjang', 'common', 0, 'Rok panjang sampai mata kaki.', '#1B2E7A'),
  item('bottom', 'celana-panjang', 'Celana Panjang', 'common', 0, 'Celana panjang polos.', '#3A4668'),
  item('bottom', 'celana-jogger', 'Jogger', 'common', 50, 'Bergaris di samping, karet di ujung.', '#2A2F45'),
  item('bottom', 'celana-kargo', 'Celana Kargo', 'uncommon', 100, 'Kantong samping muat busur derajat.', '#7D7146'),
  item('bottom', 'rok-kotak', 'Rok Kotak', 'uncommon', 120, 'Rok bermotif kotak seperti buku matematika.', '#BD2740'),
  item('bottom', 'celana-astronot', 'Celana Astronot', 'epic', 500, 'Pasangan Baju Astronot.', '#F1F4FA'),
  // Pakaian: sepatu
  item('shoes', 'sepatu-sekolah', 'Sepatu Sekolah', 'common', 0, 'Hitam polos sesuai tata tertib.', '#20242F'),
  item('shoes', 'sepatu-kets', 'Sneakers', 'common', 0, 'Sol putih, nyaman dipakai menjelajah.', '#EE4358'),
  item('shoes', 'sandal-jepit', 'Sandal Jepit', 'common', 40, 'Legenda warung sebelah.', '#2F80ED'),
  item('shoes', 'sepatu-bot', 'Bot Petualang', 'common', 60, 'Tahan lumpur Zona Petualangan.', '#7A4A2A'),
  item('shoes', 'sepatu-lampu', 'Sepatu Lampu', 'rare', 250, 'Solnya menyala.', '#F6F8FC'),
  item('shoes', 'sepatu-roket', 'Sepatu Roket', 'epic', 550, 'Semburan api kecil di tumit.', '#C9D3E8'),

  // Topi
  item('hat', 'topi-upacara', 'Topi Upacara', 'common', 40, 'Topi biru untuk hari Senin.', '#1B2E7A'),
  item('hat', 'topi-bisbol', 'Topi Bisbol', 'common', 50, 'Pelindung silau serbaguna.', '#EE4358'),
  item('hat', 'topi-kupluk', 'Kupluk', 'common', 50, 'Hangat, dengan pompom.', '#7C52EC'),
  item('hat', 'topi-caping', 'Caping', 'uncommon', 100, 'Kerucut sejati: hitung sendiri luas selimutnya.', '#D9B36C'),
  item('hat', 'topi-koki', 'Topi Koki', 'uncommon', 100, 'Siap meracik rumus.', '#FFFFFF'),
  item('hat', 'topi-baling', 'Topi Baling-baling', 'uncommon', 120, 'Baling-balingnya berputar.', '#FFC524'),
  item('hat', 'topi-penyihir', 'Topi Penyihir', 'rare', 250, 'Berhias bintang yang menyala.', '#4B2FA8'),
  item('hat', 'topi-bajak-laut', 'Topi Bajak Laut', 'rare', 280, 'Pemburu harta koordinat.', '#20242F'),
  item('hat', 'helm-astronot', 'Helm Astronot', 'epic', 500, 'Kaca helm bening berlapis.', '#F1F4FA'),
  item('hat', 'mahkota-dimensi', 'Mahkota Dimensi', 'epic', 0, 'Hadiah untuk pemain yang mencapai level 20.', '#7C52EC', 20),
  item('hat', 'mahkota-emas', 'Mahkota Emas', 'legendary', 1000, 'Emas murni bertatah permata.', '#FFC524'),

  // Aksesori
  item('glasses', 'kacamata-bulat', 'Kacamata Bulat', 'common', 50, 'Dua lingkaran sempurna.', '#2A2F45'),
  item('glasses', 'kacamata-hitam', 'Kacamata Hitam', 'uncommon', 100, 'Terlalu silau oleh nilai seratus.', '#20242F'),
  item('glasses', 'kacamata-piksel', 'Kacamata Piksel', 'rare', 250, 'Tersusun dari kotak-kotak kecil.', '#13215C'),
  item('glasses', 'visor-neon', 'Visor Neon', 'epic', 500, 'Layar bercahaya selebar wajah.', '#37E6C8'),
  item('head', 'pita-besar', 'Pita Besar', 'common', 50, 'Pita manis di atas kepala.', '#F59CC0'),
  item('head', 'bando-kucing', 'Bando Kucing', 'uncommon', 100, 'Sepasang telinga kucing.', '#2A2F45'),
  item('head', 'headphone', 'Headphone', 'uncommon', 140, 'Fokus mode: aktif.', '#EE4358'),
  item('head', 'antena-robot', 'Antena Robot', 'rare', 250, 'Menangkap sinyal jawaban (tidak benar-benar).', '#8A97B1'),
  item('head', 'lingkar-cahaya', 'Lingkar Cahaya', 'epic', 500, 'Cincin cahaya melayang di atas kepala.', '#FFE596'),
  item('back', 'ransel-sekolah', 'Ransel Sekolah', 'common', 60, 'Muat semua buku kotak-kotakmu.', '#EE4358'),
  item('back', 'jubah-pahlawan', 'Jubah Pahlawan', 'rare', 250, 'Berkibar saat berlari.', '#E83F57'),
  item('back', 'sayap-kupu', 'Sayap Kupu-kupu', 'rare', 300, 'Simetri lipat yang indah.', '#43BAF0'),
  item('back', 'sayap-kubus', 'Sayap Kubus', 'epic', 0, 'Hadiah untuk pemain yang mencapai level 15.', '#365CE8', 15),
  item('back', 'ransel-jet', 'Ransel Jet', 'epic', 500, 'Dua tabung pendorong di punggung.', '#C9D3E8'),
  item('back', 'sayap-cahaya', 'Sayap Cahaya', 'epic', 600, 'Bulu cahaya yang mengepak pelan.', '#FFF1B8'),
  item('back', 'sayap-naga', 'Sayap Naga', 'legendary', 1000, 'Sayap lebar dengan urat menyala.', '#BD2740'),

  // Efek
  item('aura', 'aura-koordinat', 'Aura Koordinat', 'uncommon', 120, 'Sumbu X dan Y berputar di kakimu.'),
  item('aura', 'aura-cincin', 'Cincin Energi', 'rare', 250, 'Cincin cahaya naik turun mengelilingi tubuh.'),
  item('aura', 'aura-api', 'Aura Api', 'epic', 500, 'Lidah api hangat di sekelilingmu.'),
  item('aura', 'aura-semesta', 'Aura Semesta', 'legendary', 0, 'Hadiah untuk pemain yang mencapai level 30.', undefined, 30),
  item('aura', 'aura-rumus', 'Aura Rumus', 'legendary', 1000, 'Lambang + − × : mengorbit tubuhmu.'),
  item('particle', 'partikel-bintang', 'Kerlip Bintang', 'uncommon', 100, 'Bintang kecil berkelip di sekitarmu.'),
  item('particle', 'partikel-kelopak', 'Kelopak Gugur', 'uncommon', 100, 'Kelopak merah muda berjatuhan pelan.'),
  item('particle', 'partikel-hati', 'Hati Melayang', 'rare', 250, 'Hati kecil melayang ke atas.'),
  item('particle', 'partikel-salju', 'Butir Salju', 'rare', 250, 'Salju pribadi di daerah tropis.'),
  item('trail', 'jejak-kotak', 'Jejak Kotak', 'common', 60, 'Kotak-kotak kecil tertinggal saat bergerak.'),
  item('trail', 'jejak-awan', 'Jejak Awan', 'uncommon', 100, 'Kepulan awan di belakang langkahmu.'),
  item('trail', 'jejak-petir', 'Jejak Petir', 'rare', 0, 'Hadiah untuk pemain yang mencapai level 10.', undefined, 10),
  item('trail', 'jejak-pelangi', 'Jejak Pelangi', 'epic', 500, 'Tujuh warna mengikuti larimu.'),
];

const byId = new Map(ITEMS.map((i) => [i.id, i]));
export const itemById = (id: string | null | undefined) => (id ? byId.get(id) : undefined);
export const itemsOfSlot = (slot: Slot) => ITEMS.filter((i) => i.slot === slot);

/** Item gratis tanpa syarat level: dimiliki semua pemain sejak awal. */
export const isStarter = (i: Item) => i.price === 0 && i.level <= 1;
export const isOwned = (i: Item, inventory: readonly string[]) => isStarter(i) || inventory.includes(i.id);
