import { match, mc, num, speed, story, tf, topic } from '../../dsl';
import { expr, fmt, lin } from '../../format';

export default topic('kekongruenan', 9, 'Kekongruenan', 'Bangun dengan bentuk dan ukuran sama, serta syarat segitiga kongruen.', [
  num('sisi-sama', 'easy', (r) => {
    const [a, b, c] = [r.int(5, 9), r.int(6, 11), r.int(7, 12)];
    const [side, v] = r.pick([['PQ', a], ['QR', b], ['PR', c]] as [string, number][]);
    const pair = { PQ: 'AB', QR: 'BC', PR: 'AC' }[side];
    return { q: `Segitiga ABC kongruen dengan segitiga PQR. Diketahui AB = ${a} cm, BC = ${b} cm, dan AC = ${c} cm. Berapa panjang ${side}?`, a: v, unit: 'cm', ex: ['Urutan huruf menunjukkan titik yang bersesuaian: A–P, B–Q, C–R.', `${side} bersesuaian dengan ${pair}, jadi panjangnya ${v} cm.`] };
  }),
  tf('konsep', 'easy', (r) => {
    const [text, v, why] = r.pick([
      ['Dua bangun yang kongruen pasti sebangun.', true, 'Kongruen berarti bentuk dan ukurannya sama, jadi pasti sebangun dengan perbandingan 1 : 1.'],
      ['Dua bangun yang sebangun pasti kongruen.', false, 'Sebangun hanya menjamin bentuknya sama, ukurannya bisa berbeda.'],
      ['Dua persegi dengan luas yang sama pasti kongruen.', true, 'Luas sama berarti sisinya sama, jadi kongruen.'],
      ['Dua persegi panjang dengan luas yang sama pasti kongruen.', false, 'Contohnya 2 × 6 dan 3 × 4: luasnya sama-sama 12 tetapi bentuknya berbeda.'],
      ['Dua segitiga dengan ketiga sudut yang sama besar pasti kongruen.', false, 'Ketiga sudut sama hanya menjamin sebangun, ukurannya bisa berbeda.'],
    ] as [string, boolean, string][]);
    return { q: text, a: v, ex: [why] };
  }),
  mc('syarat', 'easy', (r) => {
    const [desc, name] = r.pick([
      ['ketiga pasang sisinya sama panjang', 'sisi–sisi–sisi'],
      ['dua pasang sisinya sama panjang dan sudut yang diapitnya sama besar', 'sisi–sudut–sisi'],
      ['dua pasang sudutnya sama besar dan sisi yang diapitnya sama panjang', 'sudut–sisi–sudut'],
    ] as [string, string][]);
    return { q: `Dua segitiga kongruen karena ${desc}. Syarat itu disebut …`, a: name, x: ['sisi–sisi–sisi', 'sisi–sudut–sisi', 'sudut–sisi–sudut', 'sudut–sudut–sudut'].filter((n) => n !== name), ex: ['Nama syarat mengikuti urutan bagian yang sama.', `Jadi syaratnya ${name}.`] };
  }),
  speed('kilat-sudut', 'easy', (r) => {
    const a = r.int(30, 80);
    return { q: `Segitiga ABC kongruen dengan DEF dan sudut B = ${a}°. Besar sudut E adalah …`, a: `${a}°`, x: [`${180 - a}°`, `${90 - a > 0 ? 90 - a : 95}°`, `${a + 10}°`, `${2 * a}°`], ex: ['B bersesuaian dengan E, jadi besarnya sama.'] };
  }),
  num('sudut-ketiga', 'medium', (r) => {
    const a = r.int(40, 75);
    const b = r.int(35, 70);
    return { q: `Segitiga ABC kongruen dengan segitiga KLM. Besar sudut A = ${a}° dan sudut L = ${b}°. Berapa besar sudut C?`, a: 180 - a - b, unit: '°', ex: [`Sudut B bersesuaian dengan sudut L, jadi sudut B = ${b}°.`, `Sudut C $= 180° − ${a}° − ${b}° = ${180 - a - b}°$.`] };
  }),
  num('aljabar', 'medium', (r) => {
    const x = r.int(3, 9);
    const a = r.int(2, 4);
    const b = r.int(1, 9);
    const v = a * x + b;
    return { q: `Segitiga ABC kongruen dengan segitiga DEF. Panjang AB = $(${lin(a, b)})$ cm dan DE = ${v} cm. Berapa nilai $x$?`, a: x, ex: ['AB bersesuaian dengan DE, jadi panjangnya sama.', `$${lin(a, b)} = ${v}$, maka $${lin(a, 0)} = ${v - b}$ dan $x = ${x}$.`] };
  }),
  mc('pasti-kongruen', 'medium', (r) => {
    const [a, b] = [r.int(4, 7), r.int(8, 11)];
    const ang = r.int(4, 8) * 10;
    const right = `Dua segitiga yang sama-sama punya sisi ${a} cm dan ${b} cm yang mengapit sudut ${ang}°`;
    return { q: 'Pasangan segitiga manakah yang **pasti** kongruen?', a: right, x: [`Dua segitiga yang sudutnya sama-sama ${ang}°, 60°, dan ${120 - ang}°`, `Dua segitiga siku-siku yang sama-sama punya sisi ${a} cm`, `Dua segitiga yang kelilingnya sama-sama ${a + b + 9} cm`], ex: ['Dua sisi dan sudut yang diapitnya sama: memenuhi syarat sisi–sudut–sisi.', 'Sudut yang sama saja, satu sisi yang sama saja, atau keliling yang sama belum menjamin kongruen.'] };
  }),
  match('syarat-arti', 'medium', () => ({
    q: 'Jodohkan pasangan data dengan kesimpulannya.',
    pairs: [
      ['Tiga sisi sama panjang', 'kongruen (sisi–sisi–sisi)'],
      ['Dua sisi dan sudut apit sama', 'kongruen (sisi–sudut–sisi)'],
      ['Dua sudut dan sisi apit sama', 'kongruen (sudut–sisi–sudut)'],
      ['Tiga sudut sama besar', 'pasti sebangun, belum tentu kongruen'],
    ],
    ex: [],
  })),
  num('sama-kaki', 'hard', (r) => {
    const top = r.int(2, 6) * 10;
    const base = (180 - top) / 2;
    return { q: `Segitiga ABC sama kaki dengan AB = AC. Garis AD membagi sudut A menjadi dua sama besar sehingga segitiga ABD kongruen dengan ACD. Jika sudut B = ${base}°, berapa besar sudut BAD?`, a: top / 2, unit: '°', ex: ['Karena ABD dan ACD kongruen, sudut ADB = sudut ADC = 90°.', `Pada segitiga ABD: $180° − 90° − ${base}° = ${top / 2}°$.`] };
  }),
  num('jajar-genjang', 'hard', (r) => {
    const x = r.int(3, 8);
    const [a, c] = r.pick([[3, 1], [4, 2], [5, 2], [4, 1], [5, 3]] as [number, number][]);
    const b = r.int(1, 6);
    const d = (a - c) * x - b;
    const len = a * x - b;
    return { q: `Pada jajar genjang KLMN, segitiga KLM kongruen dengan MNK. Panjang KL = $(${lin(a, -b)})$ cm dan MN = $(${lin(c, d)})$ cm. Berapa panjang KL?`, a: len, unit: 'cm', ex: ['KL bersesuaian dengan MN, jadi panjangnya sama.', `$${lin(a, -b)} = ${lin(c, d)}$, maka $${expr([a - c, 'x'])} = ${fmt(d + b)}$ dan $x = ${x}$.`, `KL $= ${a} × ${x} − ${b} = ${len}$ cm.`] };
  }),
  story('dua-variabel', 'hard', (r) => {
    const x = r.int(4, 9);
    const y = r.int(2, 6);
    return { q: `Dua keping puzzle berbentuk segitiga kongruen. Sisi keping pertama $(x + y)$ cm dan ${2 * x + 3} cm, sisi keping kedua yang bersesuaian ${x + y} cm dan $(2x + 3)$ cm. Berapa nilai $y$?`, a: y, ex: [`Dari $2x + 3 = ${2 * x + 3}$ diperoleh $x = ${x}$.`, `Dari $x + y = ${x + y}$ diperoleh $y = ${x + y} − ${x} = ${y}$.`] };
  }),
]);
