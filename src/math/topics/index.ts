import type { Topic } from '../dsl';
import type { Grade } from '../types';
import aritmetikaSosial from './kelas7/aritmetika-sosial';
import bangunDatar from './kelas7/bangun-datar';
import bentukAljabar from './kelas7/bentuk-aljabar';
import bilanganBulat from './kelas7/bilangan-bulat';
import fpbKpk from './kelas7/fpb-kpk';
import garisSudut from './kelas7/garis-sudut';
import himpunan from './kelas7/himpunan';
import operasiCampuran from './kelas7/operasi-campuran';
import pecahan from './kelas7/pecahan';
import penyajianData from './kelas7/penyajian-data';
import perbandingan from './kelas7/perbandingan';
import plsv from './kelas7/plsv';
import bangunRuangDatar from './kelas8/bangun-ruang-datar';
import koordinatKartesius from './kelas8/koordinat-kartesius';
import lingkaran from './kelas8/lingkaran';
import peluang from './kelas8/peluang';
import persamaanGaris from './kelas8/persamaan-garis';
import polaBilangan from './kelas8/pola-bilangan';
import pythagoras from './kelas8/pythagoras';
import relasiFungsi from './kelas8/relasi-fungsi';
import spldv from './kelas8/spldv';
import statistika from './kelas8/statistika';
import bangunRuangLengkung from './kelas9/bangun-ruang-lengkung';
import bentukAkar from './kelas9/bentuk-akar';
import bilanganBerpangkat from './kelas9/bilangan-berpangkat';
import fungsiKuadrat from './kelas9/fungsi-kuadrat';
import kekongruenan from './kelas9/kekongruenan';
import kesebangunan from './kelas9/kesebangunan';
import peluangLanjutan from './kelas9/peluang-lanjutan';
import persamaanKuadrat from './kelas9/persamaan-kuadrat';
import statistikaLanjutan from './kelas9/statistika-lanjutan';
import transformasi from './kelas9/transformasi';

/** Seluruh materi, berurutan sesuai kelas. Tambahkan materi baru di sini. */
export const TOPICS: readonly Topic[] = [
  // Kelas 7
  bilanganBulat, pecahan, operasiCampuran, fpbKpk, perbandingan, aritmetikaSosial,
  bentukAljabar, plsv, himpunan, garisSudut, bangunDatar, penyajianData,
  // Kelas 8
  polaBilangan, koordinatKartesius, relasiFungsi, persamaanGaris, spldv,
  pythagoras, lingkaran, bangunRuangDatar, statistika, peluang,
  // Kelas 9
  bilanganBerpangkat, bentukAkar, persamaanKuadrat, fungsiKuadrat, transformasi,
  kesebangunan, kekongruenan, bangunRuangLengkung, statistikaLanjutan, peluangLanjutan,
];

export function topicById(id: string): Topic {
  const t = TOPICS.find((x) => x.id === id);
  if (!t) throw new Error(`Materi "${id}" tidak ditemukan.`);
  return t;
}
export const topicsOf = (grade: Grade) => TOPICS.filter((t) => t.grade === grade);
