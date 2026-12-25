import { fill, match, mc, num, speed, story, tf, topic } from '../../dsl';
import { fmt, rp } from '../../format';

export default topic('operasi-campuran', 7, 'Operasi Hitung Campuran', 'Urutan pengerjaan: kurung, pangkat, kali-bagi, lalu tambah-kurang.', [
  num('tambah-kali', 'easy', (r) => {
    const a = r.int(5, 30);
    const b = r.int(2, 9);
    const c = r.int(3, 9);
    return {
      q: `Hitung $${a} + ${b} × ${c}$.`,
      a: a + b * c,
      ex: ['Perkalian dikerjakan sebelum penjumlahan.', `$${b} × ${c} = ${b * c}$, lalu $${a} + ${b * c} = ${a + b * c}$.`],
    };
  }),
  mc('kurung', 'easy', (r) => {
    const a = r.int(3, 12);
    const b = r.int(2, 9);
    const c = r.int(3, 8);
    const v = (a + b) * c;
    return {
      q: `Hasil dari $(${a} + ${b}) × ${c}$ adalah …`,
      a: `$${v}$`,
      x: [`$${a + b * c}$`, `$${a * c + b}$`, `$${v + c}$`, `$${v - c}$`],
      ex: ['Bagian di dalam kurung selalu dikerjakan lebih dulu.', `$${a} + ${b} = ${a + b}$, lalu $${a + b} × ${c} = ${v}$.`],
    };
  }),
  tf('kurang-kurung', 'easy', (r) => {
    const a = r.int(20, 40);
    const b = r.int(5, 12);
    const c = r.int(2, 6);
    const same = r.bool();
    const right = same ? a - b - c : a - b + c;
    return {
      q: `$${a} − (${b} + ${c})$ sama dengan $${a} − ${b} ${same ? '−' : '+'} ${c}$.`,
      a: same,
      ex: [`$${a} − (${b} + ${c}) = ${a} − ${b + c} = ${a - b - c}$.`, `$${a} − ${b} ${same ? '−' : '+'} ${c} = ${right}$, jadi keduanya ${same ? 'sama' : 'berbeda'}.`, 'Tanda kurang di depan kurung mengubah semua tanda di dalamnya.'],
    };
  }),
  speed('kilat', 'easy', (r) => {
    const a = r.int(4, 9);
    const b = r.int(3, 9);
    const c = r.int(2, 12);
    const v = a * b - c;
    return {
      q: `$${a} × ${b} − ${c} = …$`,
      a: `$${v}$`,
      x: [`$${v + 2}$`, `$${v - 2}$`, `$${a * b + c}$`, `$${v + 10}$`],
      ex: [`$${a} × ${b} = ${a * b}$, lalu dikurangi ${c} menjadi ${v}.`],
    };
  }),
  num('empat-operasi', 'medium', (r) => {
    const a = r.int(4, 12);
    const b = r.int(3, 9);
    const d = r.int(2, 8);
    const c = d * r.int(3, 9);
    const e = r.int(2, 15);
    return {
      q: `Hitung $${a} × ${b} − ${c} : ${d} + ${e}$.`,
      a: a * b - c / d + e,
      ex: ['Kerjakan kali dan bagi dulu, lalu tambah dan kurang dari kiri.', `$${a} × ${b} = ${a * b}$ dan $${c} : ${d} = ${c / d}$.`, `$${a * b} − ${c / d} + ${e} = ${a * b - c / d + e}$.`],
    };
  }),
  story('belanja', 'medium', (r) => {
    const n1 = r.int(2, 5);
    const p1 = r.int(3, 9) * 500 + 1000;
    const n2 = r.int(2, 4);
    const p2 = r.int(2, 6) * 500;
    const total = n1 * p1 + n2 * p2;
    const paid = Math.ceil((total + 500) / 10000) * 10000;
    return {
      q: `Sinta membeli ${n1} buku seharga ${rp(p1)} per buah dan ${n2} pensil seharga ${rp(p2)} per buah. Ia membayar dengan ${rp(paid)}. Berapa kembaliannya?`,
      a: paid - total,
      unit: 'rupiah',
      ex: [`Harga buku: $${n1} × ${fmt(p1)} = ${fmt(n1 * p1)}$.`, `Harga pensil: $${n2} × ${fmt(p2)} = ${fmt(n2 * p2)}$.`, `Kembalian: $${fmt(paid)} − (${fmt(n1 * p1)} + ${fmt(n2 * p2)}) = ${fmt(paid - total)}$ rupiah.`],
    };
  }),
  fill('angka-hilang', 'medium', (r) => {
    const x = r.int(3, 15);
    const a = r.int(3, 8);
    const b = r.int(4, 20);
    return {
      q: `Isilah titik-titik: $… × ${a} + ${b} = ${x * a + b}$`,
      a: x,
      ex: [`Kerjakan mundur. Hilangkan $+ ${b}$: $${x * a + b} − ${b} = ${x * a}$.`, `Lalu bagi dengan ${a}: $${x * a} : ${a} = ${x}$.`],
    };
  }),
  match('jodoh', 'medium', (r) => {
    const a = r.int(4, 7);
    const b = r.int(2, 3);
    const c = r.int(4, 6);
    const items: [string, number][] = [
      [`$${a} + ${b} × ${c}$`, a + b * c],
      [`$(${a} + ${b}) × ${c}$`, (a + b) * c],
      [`$${a} × ${b} − ${c}$`, a * b - c],
      [`$${a} × (${c} − ${b})$`, a * (c - b)],
    ];
    const seen = new Set<number>();
    // Geser konstanta terakhir kalau ada hasil yang kembar.
    const pairs = items.map(([t, v]): [string, string] => {
      let extra = 0;
      while (seen.has(v + extra)) extra++;
      seen.add(v + extra);
      return [extra ? `${t.slice(0, -1)} + ${extra}$` : t, `$${fmt(v + extra)}$`];
    });
    return { q: 'Jodohkan setiap operasi dengan hasilnya.', pairs, ex: ['Kerjakan bagian dalam kurung dulu, lalu kali, baru tambah atau kurang.', ...pairs.map(([l, v]) => `${l.slice(0, -1)} = ${v.slice(1)}.`)] };
  }),
  num('pangkat', 'hard', (r) => {
    const a = r.int(60, 100);
    const b = r.int(2, 4);
    const c = r.int(5, 9);
    const d = c - r.int(2, 4);
    const v = a - b * (c - d) ** 2;
    return {
      q: `Hitung $${a} − ${b} × (${c} − ${d})^2$.`,
      a: v,
      ex: [`Dalam kurung: $${c} − ${d} = ${c - d}$.`, `Pangkat: $${c - d}^2 = ${(c - d) ** 2}$.`, `Kali: $${b} × ${(c - d) ** 2} = ${b * (c - d) ** 2}$.`, `Kurang: $${a} − ${b * (c - d) ** 2} = ${fmt(v)}$.`],
    };
  }),
  story('kelas-gelas', 'hard', (r) => {
    const box = r.int(6, 12);
    const per = r.int(8, 12);
    const broken = r.int(5, 11);
    const people = r.pick([5, 6, 7]);
    const good = box * per - broken;
    const rest = good % people;
    const each = (good - rest) / people;
    return {
      q: `Panitia menerima ${box} dus gelas, tiap dus berisi ${per} gelas. Ternyata ${broken} gelas pecah. Gelas yang utuh dibagi sama rata ke ${people} meja sebanyak mungkin. Berapa gelas yang **tersisa** (tidak kebagian meja)?`,
      a: rest,
      unit: 'gelas',
      ex: [`Gelas utuh: $${box} × ${per} − ${broken} = ${good}$.`, `Dibagi ${people} meja: $${good} : ${people} = ${each}$ sisa ${rest}.`, `Jadi gelas yang tersisa ${rest}.`],
    };
  }),
  mc('letak-kurung', 'hard', (r) => {
    let a = 0, b = 0, c = 0, d = 0;
    let options: [string, number][] = [];
    do {
      a = r.int(6, 15);
      b = r.int(2, 6);
      c = r.int(3, 6);
      d = r.int(1, c - 1);
      options = [
        [`$(${a} + ${b}) × ${c} − ${d}$`, (a + b) * c - d],
        [`$${a} + ${b} × (${c} − ${d})$`, a + b * (c - d)],
        [`$${a} + (${b} × ${c} − ${d})$`, a + b * c - d],
        [`$(${a} + ${b}) × (${c} − ${d})$`, (a + b) * (c - d)],
      ];
    } while (new Set(options.map((o) => o[1])).size < 4);
    const [text, v] = r.pick(options);
    return {
      q: `Manakah yang hasilnya **${fmt(v)}**?`,
      a: text,
      x: options.filter((o) => o[0] !== text).map((o) => o[0]),
      ex: ['Hitung tiap pilihan. Bagian dalam kurung dikerjakan lebih dulu.', ...options.map(([t, w]) => `${t.slice(0, -1)} = ${fmt(w)}$`)],
    };
  }),
]);
