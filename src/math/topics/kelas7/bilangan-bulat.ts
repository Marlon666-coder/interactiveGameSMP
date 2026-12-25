import { fill, match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, par } from '../../format';

export default topic('bilangan-bulat', 7, 'Bilangan Bulat', 'Menjumlah, mengurang, mengali, dan membagi bilangan positif dan negatif.', [
  num('jumlah-negatif', 'easy', (r) => {
    const a = r.int(-15, 20);
    const b = -r.int(3, 18);
    return {
      q: `Hitung hasil dari $${fmt(a)} + ${par(b)}$.`,
      a: a + b,
      ex: [
        `Menjumlahkan bilangan negatif sama dengan mengurangi: $${fmt(a)} + ${par(b)} = ${fmt(a)} − ${fmt(-b)}$.`,
        `Mulai dari ${fmt(a)} di garis bilangan, melangkah ${fmt(-b)} satuan ke kiri.`,
        `Hasilnya $${fmt(a + b)}$.`,
      ],
    };
  }),
  mc('terkecil', 'easy', (r) => {
    const set = new Set<number>([-r.int(9, 16)]);
    set.add(-r.int(1, 8));
    set.add(r.int(1, 8));
    while (set.size < 4) set.add(r.nonZero(-8, 14));
    const xs = r.shuffle([...set]);
    const min = Math.min(...xs);
    return {
      q: `Manakah bilangan yang paling kecil di antara ${xs.map((x) => `$${fmt(x)}$`).join(', ')}?`,
      fig: { k: 'numberline', from: -16, to: 16, marks: xs },
      a: `$${fmt(min)}$`,
      x: xs.filter((x) => x !== min).map((x) => `$${fmt(x)}$`),
      ex: [
        'Pada garis bilangan, makin ke kiri nilainya makin kecil.',
        `Urutan dari yang terkecil: ${[...xs].sort((p, q) => p - q).map((x) => `$${fmt(x)}$`).join(', ')}.`,
        `Jadi yang paling kecil adalah $${fmt(min)}$.`,
      ],
    };
  }),
  tf('tanda-kali', 'easy', (r) => {
    const a = r.nonZero(-9, 9);
    const b = r.nonZero(-9, 9);
    const says = r.bool();
    return {
      q: `Hasil dari $${par(a)} × ${par(b)}$ adalah bilangan **${says ? 'positif' : 'negatif'}**.`,
      a: a * b > 0 === says,
      ex: [
        'Tanda sama menghasilkan positif, tanda berbeda menghasilkan negatif.',
        `$${par(a)} × ${par(b)} = ${fmt(a * b)}$, jadi hasilnya ${a * b > 0 ? 'positif' : 'negatif'}.`,
      ],
    };
  }),
  speed('kilat-kurang', 'easy', (r) => {
    const a = r.int(2, 12);
    const b = r.int(a + 1, a + 15);
    return {
      q: `$${a} − ${b} = …$`,
      a: `$${fmt(a - b)}$`,
      x: [`$${fmt(b - a)}$`, `$${fmt(-(a + b))}$`, `$${fmt(a - b - 1)}$`, `$${fmt(a - b + 1)}$`],
      ex: [`${b} lebih besar daripada ${a}, jadi hasilnya negatif.`, `$${b} − ${a} = ${b - a}$, maka $${a} − ${b} = ${fmt(a - b)}$.`],
    };
  }),
  num('kurang-negatif', 'medium', (r) => {
    const a = r.int(-12, 12);
    const b = -r.int(4, 15);
    const c = r.int(3, 14);
    return {
      q: `Hitung $${fmt(a)} − ${par(b)} − ${c}$.`,
      a: a - b - c,
      ex: [
        `Mengurangi bilangan negatif sama dengan menjumlahkan lawannya: $${fmt(a)} − ${par(b)} = ${fmt(a)} + ${fmt(-b)} = ${fmt(a - b)}$.`,
        `Lanjutkan: $${fmt(a - b)} − ${c} = ${fmt(a - b - c)}$.`,
      ],
    };
  }),
  mc('kali-bagi', 'medium', (r) => {
    const c = r.int(2, 6);
    const b = c * r.int(2, 5);
    const a = r.int(3, 9);
    const s1 = r.bool() ? -1 : 1;
    const v = (s1 * a * b) / -c;
    return {
      q: `Hasil dari $${par(s1 * a)} × ${b} : ${par(-c)}$ adalah …`,
      a: `$${fmt(v)}$`,
      x: [`$${fmt(-v)}$`, `$${fmt(v + c)}$`, `$${fmt(-(v + c))}$`, `$${fmt(v - a)}$`],
      ex: [
        'Perkalian dan pembagian dikerjakan dari kiri ke kanan.',
        `$${par(s1 * a)} × ${b} = ${fmt(s1 * a * b)}$.`,
        `$${fmt(s1 * a * b)} : ${par(-c)} = ${fmt(v)}$ (${s1 < 0 ? 'negatif dibagi negatif hasilnya positif' : 'positif dibagi negatif hasilnya negatif'}).`,
      ],
    };
  }),
  story('suhu-freezer', 'medium', (r) => {
    const start = r.int(3, 9);
    const drop = r.int(2, 4);
    const t = r.int(4, 8);
    return {
      q: `Suhu sebuah lemari pembeku mula-mula ${start}°C. Setelah dinyalakan, suhunya turun ${drop}°C setiap menit. Berapa suhunya setelah ${t} menit?`,
      a: start - drop * t,
      unit: '°C',
      ex: [`Total penurunan: $${drop} × ${t} = ${drop * t}$ °C.`, `Suhu akhir: $${start} − ${drop * t} = ${fmt(start - drop * t)}$ °C.`],
    };
  }),
  fill('titik-titik', 'medium', (r) => {
    const a = r.int(-14, -3);
    const x = r.nonZero(-9, 16);
    return {
      q: `Isilah titik-titik: $${fmt(a)} + … = ${fmt(a + x)}$`,
      a: x,
      ex: [
        `Cari bilangan yang kalau ditambah $${fmt(a)}$ menjadi $${fmt(a + x)}$.`,
        `Bilangan itu $${fmt(a + x)} − ${par(a)} = ${fmt(a + x)} + ${-a} = ${fmt(x)}$.`,
      ],
    };
  }),
  match('jodoh-operasi', 'medium', (r) => {
    const a = r.int(2, 6);
    return {
      q: 'Jodohkan setiap operasi dengan hasilnya.',
      pairs: [
        [`$−${a} × 4$`, `$${fmt(-4 * a)}$`],
        [`$−${a} × (−5)$`, `$${fmt(5 * a)}$`],
        [`$−${a} − ${a}$`, `$${fmt(-2 * a)}$`],
        [`$${a} − (−${2 * a})$`, `$${fmt(3 * a)}$`],
      ],
      ex: [
        `$−${a} × 4 = ${fmt(-4 * a)}$ (negatif × positif = negatif).`,
        `$−${a} × (−5) = ${fmt(5 * a)}$ (negatif × negatif = positif).`,
        `$−${a} − ${a} = ${fmt(-2 * a)}$.`,
        `$${a} − (−${2 * a}) = ${a} + ${2 * a} = ${3 * a}$.`,
      ],
    };
  }),
  story('skor-lomba', 'hard', (r) => {
    const total = r.pick([30, 40, 50]);
    const right = r.int(Math.floor(total * 0.5), Math.floor(total * 0.7));
    const wrong = r.int(4, total - right - 3);
    const blank = total - right - wrong;
    const v = 4 * right - 2 * wrong - blank;
    return {
      q: `Dalam lomba matematika, jawaban benar bernilai 4, salah bernilai −2, dan kosong bernilai −1. Dari ${total} soal, Alya menjawab ${right} benar dan ${wrong} salah. Berapa skor Alya?`,
      a: v,
      ex: [
        `Soal kosong: $${total} − ${right} − ${wrong} = ${blank}$.`,
        `Skor: $${right} × 4 + ${wrong} × (−2) + ${blank} × (−1)$.`,
        `$= ${4 * right} − ${2 * wrong} − ${blank} = ${fmt(v)}$.`,
      ],
    };
  }),
  num('operasi-panjang', 'hard', (r) => {
    const a = r.int(2, 9);
    const b = r.int(2, 8);
    const d = r.int(2, 6);
    const c = d * r.int(3, 9);
    const e = r.int(5, 15);
    const v = a * -b + c / -d - -e;
    return {
      q: `Hitung $${a} × (−${b}) + ${c} : (−${d}) − (−${e})$.`,
      a: v,
      ex: [
        'Kerjakan perkalian dan pembagian lebih dulu.',
        `$${a} × (−${b}) = ${fmt(-a * b)}$ dan $${c} : (−${d}) = ${fmt(-c / d)}$.`,
        `$${fmt(-a * b)} + (${fmt(-c / d)}) + ${e} = ${fmt(v)}$.`,
      ],
    };
  }),
  story('burung-ikan', 'hard', (r) => {
    const bird = r.int(8, 25);
    const fish = r.int(6, 18);
    const dive = r.int(2, 5);
    const v = bird + fish + dive;
    return {
      q: `Seekor elang terbang ${bird} m di atas permukaan laut. Tepat di bawahnya, seekor ikan berada ${fish} m di bawah permukaan laut lalu berenang turun ${dive} m lagi. Berapa meter jarak elang dan ikan sekarang?`,
      a: v,
      unit: 'm',
      ex: [
        `Posisi elang $+${bird}$. Posisi ikan $−${fish} − ${dive} = ${fmt(-fish - dive)}$.`,
        `Jarak: $${bird} − (${fmt(-fish - dive)}) = ${bird} + ${fish + dive} = ${v}$ m.`,
      ],
    };
  }),
]);
