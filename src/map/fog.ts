import { BD, UD } from '../config';
import { I, inb, tl } from '../geometry';
import { G } from '../state';
import type { Entity } from '../types';

// Fog of war: works out which tiles the blue player can see right now (vis)
// and which they have ever seen (exp).
export function fog(): void {
  const { vis, exp } = G; vis.fill(0);
  const mark = (x: number, y: number, r: number) => { const r2 = r * r; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (i * i + j * j > r2) continue; const a = x + i, b = y + j; if (inb(a, b)) { vis[I(a, b)] = 1; exp[I(a, b)] = 1; } } };
  for (const u of G.units) if (u.team === 0) mark(tl(u.x), tl(u.y), UD[u.kind].sight);
  for (const b of G.blds) if (b.team === 0) mark(b.x + (b.w >> 1), b.y + (b.h >> 1), BD[b.type].sight);
  for (const b of G.blds) if (b.team === 1 && !b.seen) { for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) if (vis[I(b.x + i, b.y + j)]) b.seen = true; }
  G.mmDirty = 1;
}

// Can the blue player see this unit or building?
export const canSee = (o: Entity) => o.team === 0 || (o.k === 'u' ? !!G.vis[I(tl(o.x), tl(o.y))] : o.seen);
