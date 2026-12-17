import { BASES, HH, HW, ISH, ISW, MH, MW, OX } from '../config';
import { diaPath, I } from '../geometry';
import { canv } from '../render/sprites';
import { rnd } from '../rng';
import { G } from '../state';

// Paints the whole ground (grass, water, sand edges, dirt around bases) into
// one big image once per game, so each frame only has to copy it.
export function paintGround(): void {
  const ground = G.ground = canv(ISW, ISH), g = ground.getContext('2d')!, grid = G.grid;
  const P = (x: number, y: number) => [(x - y) * HW + OX, (x + y) * HH];
  const dot = (x: number, y: number, w: number, h: number, col: string) => { const u = .12 + rnd() * .76, v = .12 + rnd() * .76, q = P(x + u, y + v); g.fillStyle = col; g.fillRect(Math.round(q[0]), Math.round(q[1]), w, h); };
  const quad = (pts: number[][], col: string) => { g.fillStyle = col; g.beginPath(); pts.forEach((p, i) => { const q = P(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.fill(); };
  const GC = ['#598837', '#5c8c3a', '#5f903c', '#63953f'];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const n = Math.sin(x * .35) + Math.cos(y * .29) + Math.sin((x + y) * .13); g.beginPath(); diaPath(g, x, y, 1, 1, .8);
    g.fillStyle = grid[I(x, y)] ? '#2e6a98' : GC[Math.max(0, Math.min(3, Math.floor((n + 3) / 1.6 + rnd() * .7)))]; g.fill();
  }
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (grid[I(x, y)]) { for (let k = 0; k < 2; k++) dot(x, y, 8, 2, '#4f8fbf'); continue; }
    for (let k = 0; k < 9; k++) dot(x, y, 2, 2, rnd() < .5 ? '#4c7a30' : '#72a449');
    if (rnd() < .05) dot(x, y, 2, 2, rnd() < .5 ? '#f4e27a' : '#f2f0e6');
    if (BASES.some(([bx, by]) => Math.hypot(x + .5 - bx - .5, y + .5 - by - .5) < 4.2)) for (let k = 0; k < 16; k++) dot(x, y, 6, 3, rnd() < .5 ? '#8f7046' : '#a3845a');
    const sd = '#d4bf7e', e = .2;
    if (y > 0 && grid[I(x, y - 1)]) quad([[x, y], [x + 1, y], [x + 1, y + e], [x, y + e]], sd);
    if (y < MH - 1 && grid[I(x, y + 1)]) quad([[x, y + 1], [x + 1, y + 1], [x + 1, y + 1 - e], [x, y + 1 - e]], sd);
    if (x > 0 && grid[I(x - 1, y)]) quad([[x, y], [x, y + 1], [x + e, y + 1], [x + e, y]], sd);
    if (x < MW - 1 && grid[I(x + 1, y)]) quad([[x + 1, y], [x + 1, y + 1], [x + 1 - e, y + 1], [x + 1 - e, y]], sd);
  }
}
