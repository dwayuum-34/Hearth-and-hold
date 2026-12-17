import { BD } from '../config';
import { distTo } from '../geometry';
import { goTo, gTile, nearFree } from '../pathfinding/astar';
import { G } from '../state';
import type { Building, Entity, Order, Unit } from '../types';

// Gives a unit a new order (or null to stop), clearing its old path.
export function order(u: Unit, o: Order | null): void {
  u.ord = o; u.path = []; u.rp = 0; u.gt = 0;
  if (o && (o.t === 'move' || o.t === 'amove')) { const [tx, ty] = nearFree(o.x, o.y); o.x = tx; o.y = ty; goTo(u, gTile(tx, ty), tx, ty); }
}

// Closest enemy unit within range; if none and unitsOnly is false, the
// closest enemy building.
export function nearestEnemy(team: number, x: number, y: number, range: number, unitsOnly?: boolean): Entity | null {
  let best: Entity | null = null, bd = range;
  for (const e of G.units) { if (e.team === team || e.hp <= 0) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; best = e; } }
  if (best || unitsOnly) return best;
  for (const b of G.blds) { if (b.team === team || b.hp <= 0) continue; const d = distTo({ x, y }, b); if (d < bd) { bd = d; best = b; } }
  return best;
}

// Closest finished building of the unit's team that accepts resources.
export function nearestDrop(u: Unit): Building | null {
  let best: Building | null = null, bd = 1e9;
  for (const b of G.blds) if (b.team === u.team && b.done && BD[b.type].drop) { const d = distTo(u, b); if (d < bd) { bd = d; best = b; } }
  return best;
}
