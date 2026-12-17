import { UD } from '../config';
import { cx, cy, I } from '../geometry';
import { G } from '../state';
import type { Entity } from '../types';
import { end } from '../ui/overlay';
import { toast } from '../ui/toast';
import { order } from './orders';

// Deals damage (minus armor, at least 1). Warns the player when attacked and
// makes idle or gathering soldiers fight back.
export function hit(tg: Entity, dmg: number, src: Entity | null): void {
  if (tg.hp <= 0) return; const arm = tg.k === 'u' ? UD[tg.kind].arm : 0; tg.hp -= Math.max(1, dmg - arm);
  if (tg.team === 0 && src && src.team === 1 && G.time - G.lastAlert > 12) { G.lastAlert = G.time; toast('You are under attack!', 1); G.pings.push({ x: cx(tg), y: cy(tg), t: 4 }); }
  if (tg.k === 'u' && src && src.k === 'u' && tg.kind !== 'villager' && (!tg.ord || tg.ord.t === 'gather')) order(tg, { t: 'attack', target: src, auto: 1 });
  // attack-moving soldiers hit from out of sight (e.g. by archers) turn and fight
  else if (tg.k === 'u' && src && src.k === 'u' && tg.ord && tg.ord.t === 'amove') order(tg, { t: 'attack', target: src, auto: 1, then: tg.ord });
  if (tg.hp <= 0) kill(tg);
}

export function kill(o: Entity): void {
  o.hp = 0;
  if (o.k === 'b') {
    for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) G.blk[I(o.x + i, o.y + j)] = 0; G.mmDirty = 1;
    G.fx.push({ k: 'smoke', x: cx(o), y: cy(o), t: 1.2 });
    if (o.type === 'tc') end(o.team === 1);
  } else G.fx.push({ k: 'puff', x: o.x, y: o.y, t: .5 });
}

// Fires an arrow; it flies in update() and calls hit() when it lands.
export function shoot(from: Entity, tg: Entity, dmg: number): void {
  const h0 = from.k === 'u' ? 14 : 58;
  G.shots.push({ x: cx(from), y: cy(from), h: h0, h0, ht: tg.k === 'u' ? 12 : 30, a: 0, tg, dmg, src: from });
}
