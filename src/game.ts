import { isoX, isoY, cx, cy } from './geometry';
import { aiUp } from './ai/ai';
import { upB } from './entities/buildings';
import { hit } from './entities/combat';
import { separate, upU } from './entities/units';
import { fog } from './map/fog';
import { G } from './state';

let fogT = 0;

// One simulation tick of dt seconds: units, buildings, arrows, effects, AI,
// removing the dead, and refreshing fog of war 5 times a second.
export function update(dt: number): void {
  G.time += dt;
  for (const u of G.units) if (u.hp > 0) upU(u, dt);
  separate();
  for (const b of G.blds) upB(b, dt);
  for (const s of G.shots) {
    const tx = cx(s.tg), ty = cy(s.tg), dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy), v = 260 * dt; if (!s.d0) s.d0 = Math.max(1, d);
    if (d <= v || s.tg.hp <= 0) { s.done = 1; if (s.tg.hp > 0) hit(s.tg, s.dmg, s.src); }
    else {
      const px = isoX(s.x, s.y), py = isoY(s.x, s.y) - s.h; s.x += dx / d * v; s.y += dy / d * v; const f = Math.max(0, (d - v) / s.d0);
      s.h = s.ht + (s.h0 - s.ht) * f + Math.sin(Math.PI * (1 - f)) * Math.min(40, s.d0 / 6); s.a = Math.atan2(isoY(s.x, s.y) - s.h - py, isoX(s.x, s.y) - px);
    }
  }
  G.shots = G.shots.filter(s => !s.done);
  for (const f of G.fx) f.t -= dt; G.fx = G.fx.filter(f => f.t > 0);
  for (const p of G.pings) p.t -= dt; G.pings = G.pings.filter(p => p.t > 0);
  aiUp(dt);
  if (G.units.some(u => u.hp <= 0)) { G.units = G.units.filter(u => u.hp > 0); G.sel = G.sel.filter(o => o.hp > 0); G.selDirty = 1; }
  if (G.blds.some(b => b.hp <= 0)) { G.blds = G.blds.filter(b => b.hp > 0); G.sel = G.sel.filter(o => o.hp > 0); G.selDirty = 1; }
  fogT -= dt; if (fogT <= 0) { fogT = .2; fog(); }
}
