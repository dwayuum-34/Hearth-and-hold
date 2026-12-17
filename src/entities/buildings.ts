import { BD, T, UD } from '../config';
import { cx, cy, free, I } from '../geometry';
import { G } from '../state';
import { toast } from '../ui/toast';
import type { Building, UnitKind } from '../types';
import { shoot } from './combat';
import { addU } from './create';
import { afford, capOf, pay, popOf } from './economy';
import { nearestEnemy, order } from './orders';

// Places a newly trained unit on the first free tile around the building,
// then sends it to the rally point if there is one.
export function spawn(b: Building, kind: UnitKind) {
  for (let r = 1; r < 6; r++) for (let j = -r; j < b.h + r; j++) for (let i = -r; i < b.w + r; i++) {
    if (i > -r && i < b.w + r - 1 && j > -r && j < b.h + r - 1) continue; const x = b.x + i, y = b.y + j; if (!free(x, y)) continue;
    const u = addU(kind, b.team, x * T + T / 2, y * T + T / 2);
    if (b.rally) { const rq = G.res[I(b.rally.tx, b.rally.ty)]; if (kind === 'villager' && rq) order(u, { t: 'gather', r: rq.t, x: b.rally.tx, y: b.rally.ty }); else order(u, { t: 'move', x: b.rally.tx, y: b.rally.ty }); }
    return u;
  }
}

// One tick for a building: progress its training queue and shoot if it can.
export function upB(b: Building, dt: number): void {
  if (!b.done || b.hp <= 0) return; const d = BD[b.type];
  if (b.q.length) {
    const k = b.q[0]; b.tp = Math.min(UD[k].time, b.tp + dt);
    if (b.tp >= UD[k].time) {
      if (popOf(b.team) < capOf(b.team)) { spawn(b, k); b.q.shift(); b.tp = 0; }
      else if (b.team === 0 && G.time - G.housingWarn > 8) { G.housingWarn = G.time; toast('Need more houses to train units', 1); }
    }
  }
  if (d.atk) { b.cool -= dt; if (b.cool <= 0) { const e = nearestEnemy(b.team, cx(b), cy(b), d.rng! * T, true); if (e) { shoot(b, e, d.atk); b.cool = d.rate!; } } }
}

// Adds a unit to a building's queue (max 5) if the team can pay for it.
export function train(b: Building, k: UnitKind): boolean {
  if (b.q.length >= 5) return false;
  if (!afford(b.team, UD[k].cost)) { if (b.team === 0) toast('Not enough resources', 1); return false; }
  pay(b.team, UD[k].cost); b.q.push(k); return true;
}
