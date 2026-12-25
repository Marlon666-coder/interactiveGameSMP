/** npm run test:e2e [demo|online] : membangun aplikasi lalu memainkannya di Chrome. */
import { mkdirSync } from 'node:fs';
import { demo } from './demo';
import { online } from './online';

mkdirSync('tests/.tmp', { recursive: true });
const only = process.argv[2];
const shots = process.env.E2E_SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
let total = 0;
if (!only || only === 'demo') total += await demo(shots);
if (!only || only === 'online') total += await online(shots);
console.log(`\n${total} langkah lolos.`);
process.exit(0);
