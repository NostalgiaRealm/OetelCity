// Worker: draws the near and middle shapes of the trains (20 to 100 ms each) beside the game, so that a train that comes in never makes a picture wait.
import { teken } from './tekening.js';
onmessage = ({ data: [k, ...a] }) => { const v = teken(...a), l = [v.b, v.g].filter(Boolean).flatMap((q) => [q.p, q.n, q.c, q.r, q.i].map((x) => x.buffer)); postMessage([k, v], l); };
