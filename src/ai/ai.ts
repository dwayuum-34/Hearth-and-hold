import { BD, T, UD } from '../config';
import { cx, cy, free } from '../geometry';
import { astar, findRes, gRect } from '../pathfinding/astar';
import { rnd } from '../rng';
import { G } from '../state';
import { toast } from '../ui/toast';
import type { BuildingType, Building, ResKey, Unit } from '../types';
import { train } from '../entities/buildings';
import { kill } from '../entities/combat';
import { addB } from '../entities/create';
import { afford, capOf, pay, popOf } from '../entities/economy';
import { order } from '../entities/orders';

// The red computer player. It gets a small free income, thinks once a second,
// trains villagers, builds houses and barracks, defends, and attacks in waves.
export function aiUp(dt: number): void {
  const r = G.R[1], ai = G.ai; r.f += .3 * dt; r.w += .25 * dt; r.g += .15 * dt; ai.t -= dt; if (ai.t > 0) return; ai.t = 1;
  const tc = G.blds.find(b => b.team === 1 && b.type === 'tc'); if (!tc) return; const tx = cx(tc), ty = cy(tc);
  const mine = G.units.filter(u => u.team === 1), vil = mine.filter(u => u.kind === 'villager'), army = mine.filter(u => u.kind !== 'villager');
  if (vil.length < 16 && !tc.q.length && afford(1, UD.villager.cost)) train(tc, 'villager');
  // give up on construction that hasn't progressed for 40 seconds
  for (const b of G.blds) if (b.team === 1 && !b.done) { if (b.prog > (b.lp || 0)) { b.lp = b.prog; b.st = 0; } else if ((b.st = (b.st || 0) + 1) > 40) kill(b); }
  const busy = G.blds.some(b => b.team === 1 && !b.done && b.hp > 0);
  if (!busy && capOf(1) - popOf(1) <= 2 && capOf(1) < 70 && afford(1, BD.house.cost)) aiBuild('house', tc, vil);
  const bar = G.blds.filter(b => b.team === 1 && b.type === 'barracks');
  if (!busy && G.time > 90 && bar.length < (G.time > 600 ? 2 : 1) && afford(1, BD.barracks.cost)) aiBuild('barracks', tc, vil);
  bar.forEach(b => { if (b.done && b.q.length < 2 && army.length < ai.size + 2) { const k = rnd() < .6 ? 'sword' : 'archer'; if (afford(1, UD[k].cost)) train(b, k); } });
  // send idle villagers to whichever resource is most under-staffed
  const W: Record<ResKey, number> = { f: .45, w: .35, g: .2 }, cnt: Record<ResKey, number> = { f: 0, w: 0, g: 0 };
  vil.forEach(v => { if (v.ord && v.ord.t === 'gather') cnt[v.ord.r]++; });
  vil.filter(v => !v.ord).forEach(v => {
    const ks = (['f', 'w', 'g'] as ResKey[]).sort((a, b) => cnt[a] / W[a] - cnt[b] / W[b]);
    for (const k of ks) { const n = findRes(k, tc.x + 1, tc.y + 1, 22); if (n) { order(v, { t: 'gather', r: k, x: n[0], y: n[1] }); cnt[k]++; break; } }
  });
  const threat = G.units.find(u => u.team === 0 && Math.hypot(u.x - tx, u.y - ty) < 12 * T);
  if (threat) army.forEach(a => { if (!a.ord || a.ord.t === 'move') order(a, { t: 'attack', target: threat, auto: 1 }); });
  if (G.time >= ai.next && army.length >= ai.size) {
    const tgt = G.blds.find(b => b.team === 0 && b.type === 'tc') || G.blds.find(b => b.team === 0); if (!tgt) return;
    army.slice(0, ai.size + 1).forEach(a => order(a, { t: 'attack', target: tgt })); ai.wave++; ai.next = G.time + 140; ai.size = Math.min(16, ai.size + 2);
    toast('A red army is marching on your town!', 1);
  }
}

// Finds a reachable spot near the town center, pays, and sends two villagers
// (preferring ones not on wood) to build there.
function aiBuild(type: BuildingType, tc: Building, vil: Unit[]): void {
  const d = BD[type];
  for (let k = 0; k < 80; k++) {
    const r = 3 + rnd() * (4 + k / 10), a = rnd() * 6.283, x = Math.round(tc.x + 1 + Math.cos(a) * r - d.w / 2), y = Math.round(tc.y + 1 + Math.sin(a) * r - d.h / 2);
    let ok = true; for (let j = -1; j <= d.h && ok; j++) for (let i = -1; i <= d.w && ok; i++) if (!free(x + i, y + j)) ok = false; if (!ok) continue;
    if (!astar(tc.x + 1, tc.y + 3, gRect({ x, y, w: d.w, h: d.h }, 1), x, y).ok) continue;
    pay(1, d.cost); const b = addB(type, 1, x, y, false);
    const onWood = (p: Unit) => Number(!!(p.ord && p.ord.t === 'gather' && p.ord.r === 'w'));
    const bs = vil.slice().sort((p, q) => onWood(p) - onWood(q)).slice(0, 2); bs.forEach(v => order(v, { t: 'build', b }));
    return;
  }
}
