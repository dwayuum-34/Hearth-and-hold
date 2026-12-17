import { MH, MW, T } from '../config';
import { free, I, inb, tl } from '../geometry';
import { G } from '../state';
import type { Unit, ResKey } from '../types';

// A "goal" is a function that says whether a tile counts as arriving.
export type Goal = (x: number, y: number) => boolean;
type HeapItem = [number, number]; // [score, tile index]

// A binary heap (priority queue): always hands back the lowest-score tile first.
function hpush(h: HeapItem[], n: number, f: number) { h.push([f, n]); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } }
function hpop(h: HeapItem[]): number { const top = h[0], last = h.pop()!; if (h.length) { h[0] = last; let i = 0; for (; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length && h[l][0] < h[m][0]) m = l; if (r < h.length && h[r][0] < h[m][0]) m = r; if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m; } } return top[1]; }

const gS = new Float32Array(MW * MH), came = new Int32Array(MW * MH), cls = new Uint8Array(MW * MH);
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// A* search from tile (sx,sy) to the first tile where goal() is true, heading
// toward (hx,hy). Returns waypoints in world coordinates; ok=false means it
// gave up and returns a path to the closest tile it found.
export function astar(sx: number, sy: number, goal: Goal, hx: number, hy: number): { p: [number, number][]; ok: boolean } {
  if (goal(sx, sy)) return { p: [], ok: true };
  const blk = G.blk;
  gS.fill(1e9); came.fill(-1); cls.fill(0);
  const hf = (x: number, y: number) => { const dx = Math.abs(x - hx), dy = Math.abs(y - hy); return Math.max(dx, dy) + .414 * Math.min(dx, dy); };
  const h: HeapItem[] = [], s = I(sx, sy); gS[s] = 0; hpush(h, s, hf(sx, sy)); let best = s, bh = hf(sx, sy), n = 0, end = -1;
  while (h.length && n++ < 6000) {
    const c = hpop(h); if (cls[c]) continue; cls[c] = 1; const x = c % MW, y = (c / MW) | 0;
    if (goal(x, y)) { end = c; break; } const hv = hf(x, y); if (hv < bh) { bh = hv; best = c; }
    for (let d = 0; d < 8; d++) {
      const nx = x + DIRS[d][0], ny = y + DIRS[d][1]; if (!inb(nx, ny)) continue; const ni = I(nx, ny); if (blk[ni] || cls[ni]) continue;
      if (d > 3 && (blk[I(nx, y)] || blk[I(x, ny)])) continue; const ng = gS[c] + (d > 3 ? 1.414 : 1);
      if (ng < gS[ni]) { gS[ni] = ng; came[ni] = c; hpush(h, ni, ng + hf(nx, ny)); }
    }
  }
  const ok = end >= 0; let c = ok ? end : best; const p: [number, number][] = [];
  while (c !== s && c >= 0) { p.push([(c % MW) * T + T / 2, ((c / MW) | 0) * T + T / 2]); c = came[c]; }
  return { p: p.reverse(), ok };
}

export const gTile = (tx: number, ty: number): Goal => (x, y) => x === tx && y === ty;
export const gNear = (rx: number, ry: number): Goal => (x, y) => Math.max(Math.abs(x - rx), Math.abs(y - ry)) <= 1;
export const gRect = (b: { x: number; y: number; w: number; h: number }, r: number): Goal => (x, y) => x >= b.x - r && x < b.x + b.w + r && y >= b.y - r && y < b.y + b.h + r;

// Plans a path for a unit. u.rp is a cooldown so units don't re-plan every frame.
// Returns true if a route to the goal was found, false if not (the unit then
// gets a path to the closest reachable tile), or undefined if still cooling down.
export function goTo(u: Unit, goal: Goal, hx: number, hy: number): boolean | undefined {
  if (u.rp > 0) return undefined;
  const r = astar(tl(u.x), tl(u.y), goal, hx, hy); u.path = r.p; u.rp = r.ok ? .5 : 1.6;
  return r.ok;
}

// Closest free tile to (tx,ty), searching outward in square rings.
export function nearFree(tx: number, ty: number): [number, number] {
  for (let r = 0; r < 12; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; if (free(tx + i, ty + j)) return [tx + i, ty + j]; }
  return [tx, ty];
}

// Closest resource tile of type t within R0 tiles that has a free tile next to
// it, leaving out any tile index listed in skip.
export function findRes(t: ResKey, x: number, y: number, R0: number, skip?: number[]): [number, number] | null {
  for (let r = 0; r <= R0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = x + i, b = y + j; if (!inb(a, b)) continue; const q = G.res[I(a, b)];
    if (q && q.t === t && !skip?.includes(I(a, b)) && DIRS.some(([dx, dy]) => free(a + dx, b + dy))) return [a, b];
  }
  return null;
}
