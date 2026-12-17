import { BASES, MH, MW } from '../config';
import { free, I, inb } from '../geometry';
import { rnd } from '../rng';
import { G } from '../state';
import type { ResKey } from '../types';

// Builds a new random map: lakes, forests, and each base's starting
// wood line, gold and berries, plus extra gold and berries in the middle.
export function gen(): void {
  G.grid = new Uint8Array(MW * MH); G.blk = new Uint8Array(MW * MH); G.res = new Array(MW * MH).fill(null);
  const { grid, blk, res } = G;
  const near = (x: number, y: number, r: number) => BASES.some(([bx, by]) => Math.hypot(x - bx, y - by) < r);
  const setR = (x: number, y: number, t: ResKey, a: number) => { if (!inb(x, y) || grid[I(x, y)] || res[I(x, y)]) return; res[I(x, y)] = { t, a, v: (rnd() * 3) | 0 }; blk[I(x, y)] = 1; };
  // lakes
  for (let n = 0, k = 0; n < 6 && k < 200; k++) {
    const x = 6 + rnd() * 52, y = 6 + rnd() * 52; if (near(x, y, 15)) continue; n++;
    const r = 2 + rnd() * 3.5;
    for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
      const tx = Math.round(x + i), ty = Math.round(y + j);
      if (inb(tx, ty) && Math.hypot(i, j * 1.2) < r * (.8 + rnd() * .35) && !near(tx, ty, 8)) { grid[I(tx, ty)] = 1; blk[I(tx, ty)] = 1; }
    }
  }
  // forests
  for (let n = 0; n < 34; n++) {
    const x = rnd() * MW, y = rnd() * MH, r = 1.8 + rnd() * 3.6;
    for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) {
      const tx = Math.round(x + i), ty = Math.round(y + j);
      if (Math.hypot(i, j) < r && rnd() < .85 && !near(tx, ty, 7)) setR(tx, ty, 'w', 100);
    }
  }
  // trees along the map edge
  for (let e = 0; e < MW; e++) { [[e, 0], [e, MH - 1], [0, e], [MW - 1, e]].forEach(([x, y]) => { if (rnd() < .7 && !near(x, y, 7)) setR(x, y, 'w', 100); }); }
  // starting resources for each base (mirrored for the second base)
  BASES.forEach(([bx, by], k) => {
    const s = k ? -1 : 1;
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (Math.hypot(i, j) < 3.2 && rnd() < .9) setR(bx + 8 * s + i, by - 1 * s + j, 'w', 100);
    for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) if (rnd() < .8) setR(bx + 1 * s + i, by + 8 * s + j, 'w', 100);
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([i, j]) => setR(bx - 6 * s + i * s, by + 4 * s + j * s, 'g', 400));
    [[0, 0], [1, 0], [2, 1], [0, 2], [1, 2]].forEach(([i, j]) => setR(bx + 3 * s + i * s, by - 5 * s + j * s, 'f', 150));
    [[0, 0], [1, 1], [2, 0]].forEach(([i, j]) => setR(bx - 5 * s + i * s, by - 4 * s + j * s, 'f', 150));
  });
  // extra gold mines
  for (let n = 0, k = 0; n < 6 && k < 300; k++) {
    const x = 4 + (rnd() * 55) | 0, y = 4 + (rnd() * 55) | 0; if (near(x, y, 12)) continue;
    if ([[0, 0], [1, 0], [0, 1], [1, 1]].some(([i, j]) => !free(x + i, y + j))) continue; n++;
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([i, j]) => setR(x + i, y + j, 'g', 400));
  }
  // extra berry bushes
  for (let n = 0, k = 0; n < 4 && k < 300; k++) {
    const x = 4 + (rnd() * 55) | 0, y = 4 + (rnd() * 55) | 0; if (near(x, y, 12)) continue; n++;
    for (let i = 0; i < 4; i++) setR(x + (i % 2), y + (i >> 1) + ((i % 2) ? 1 : 0), 'f', 150);
  }
}
