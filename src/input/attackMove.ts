import { MH, MW } from '../config';
import { cv } from '../dom';
import { tl } from '../geometry';
import { order } from '../entities/orders';
import { toW } from '../render/camera';
import { G, inp } from '../state';
import type { Point, Unit } from '../types';
import { toast } from '../ui/toast';

// Attack-move: press A (or the A button), then click or tap where to go.
// Soldiers march there and fight every enemy they meet on the way.

export function startAttackMove(): void {
  inp.amove = true; G.place = null; cv.style.cursor = 'crosshair';
  toast(inp.mouse.type === 'mouse' ? 'Attack-move: click where to go' : 'Attack-move: tap where to go');
}

export function cancelAttackMove(): void { inp.amove = false; cv.style.cursor = ''; }

// Gives the attack-move order toward world point w (spread in a small square).
export function attackMoveTo(w: Point): void {
  cancelAttackMove();
  const us = G.sel.filter((o): o is Unit => o.k === 'u' && o.team === 0);
  if (!us.length) return;
  const tx = tl(w.x), ty = tl(w.y), n = us.length, side = Math.ceil(Math.sqrt(n));
  us.forEach((u, i) => {
    const ox = (i % side) - ((side - 1) >> 1), oy = Math.floor(i / side) - ((side - 1) >> 1);
    const x = Math.max(0, Math.min(MW - 1, tx + ox)), y = Math.max(0, Math.min(MH - 1, ty + oy));
    order(u, u.kind === 'villager' ? { t: 'move', x, y } : { t: 'amove', x, y });
  });
  G.fx.push({ k: 'mark', x: w.x, y: w.y, t: .5, c: '#ff6050' });
}

export const attackMoveAt = (p: Point) => attackMoveTo(toW(p.x, p.y));
