import { BD, HH, HW, MH, MW, OX, T } from '../config';
import { cx, cy, fromIso, I, inb, isoX, isoY, free, tl } from '../geometry';
import { afford, pay } from '../entities/economy';
import { addB } from '../entities/create';
import { order } from '../entities/orders';
import { canSee } from '../map/fog';
import { nearFree } from '../pathfinding/astar';
import { bimg } from '../render/buildingArt';
import { toS, toW } from '../render/camera';
import { G, inp } from '../state';
import type { BuildingType, Entity, Point, Unit } from '../types';
import { toast } from '../ui/toast';

const isMyVillager = (o: Entity): o is Unit => o.k === 'u' && o.team === 0 && o.kind === 'villager';
const isMyUnit = (o: Entity): o is Unit => o.k === 'u' && o.team === 0;

// What is under screen point p? Units win over buildings.
export function pick(p: Point): Entity | null {
  const qx = G.cam.x + p.x / G.Z, qy = G.cam.y + p.y / G.Z; let best: Entity | null = null, bd = 16;
  for (const u of G.units) { if (!canSee(u)) continue; const d = Math.hypot(isoX(u.x, u.y) - qx, isoY(u.x, u.y) - 12 - qy); if (d < bd) { bd = d; best = u; } }
  if (best) return best;
  const w = fromIso(qx, qy), tx = tl(w.x), ty = tl(w.y); let hb: Entity | null = null, hk = -1;
  for (const b of G.blds) {
    if (!canSee(b)) continue; const k = b.x + b.y + (b.w + b.h) / 2; let ht = tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h;
    if (!ht) { const im = bimg(b.type, b.team), X = (b.x - b.y) * HW + OX - im.ox, Y = (b.x + b.y) * HH - im.oy; ht = qx > X + im.width * .18 && qx < X + im.width * .82 && qy > Y + 10 && qy < Y + im.oy + (b.w + b.h) * HH * .55; }
    if (ht && k > hk) { hk = k; hb = b; }
  }
  return hb;
}

// A building fits if every tile is free and explored.
export function canPlace(type: BuildingType, x: number, y: number): boolean {
  const d = BD[type];
  for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { if (!free(x + i, y + j) || !G.exp[I(x + i, y + j)]) return false; }
  return true;
}

// Places the building being held at screen point p; keep=true (Shift) keeps placing.
export function tryPlace(p: Point, keep?: boolean): void {
  const place = G.place!, d = BD[place], w = toW(p.x, p.y), tx = tl(w.x) - ((d.w - 1) >> 1), ty = tl(w.y) - ((d.h - 1) >> 1);
  if (!canPlace(place, tx, ty)) { toast('Cannot build there', 1); return; }
  if (!afford(0, d.cost)) { toast('Not enough wood', 1); G.place = null; return; }
  pay(0, d.cost); const b = addB(place, 0, tx, ty, false);
  for (const u of G.units) { if (tl(u.x) >= tx && tl(u.x) < tx + d.w && tl(u.y) >= ty && tl(u.y) < ty + d.h) { const [a, c] = nearFree(tl(u.x), tl(u.y)); u.x = a * T + T / 2; u.y = c * T + T / 2; u.path = []; } }
  G.sel.filter(isMyVillager).forEach(u => order(u, { t: 'build', b, from: u.ord && u.ord.t === 'gather' ? { ...u.ord, ret: 0 } : null }));
  G.fx.push({ k: 'mark', x: (tx + d.w / 2) * T, y: (ty + d.h / 2) * T, t: .5, c: '#7ec850' }); if (!keep) G.place = null; G.selDirty = 1;
}

// The right-click command at world point w, on thing h (if any): set rally
// point, attack, help build/repair, gather, or move in a loose square.
export function cmdAt(w: Point, h: Entity | null): void {
  const tx = tl(w.x), ty = tl(w.y), us = G.sel.filter(isMyUnit);
  if (!us.length) { const b = G.sel.find(o => o.k === 'b' && o.team === 0 && BD[o.type].train); if (b && b.k === 'b' && inb(tx, ty)) { b.rally = { x: w.x, y: w.y, tx, ty }; G.fx.push({ k: 'mark', x: w.x, y: w.y, t: .5, c: '#9cc4ff' }); } return; }
  if (h && h.team === 1) { us.forEach(u => order(u, { t: 'attack', target: h })); G.fx.push({ k: 'mark', x: cx(h), y: cy(h), t: .5, c: '#ff6050' }); return; }
  if (h && h.k === 'b' && h.team === 0 && (!h.done || h.hp < h.max)) { us.forEach(u => { if (u.kind === 'villager') order(u, { t: 'build', b: h }); else order(u, { t: 'move', x: h.x + h.w, y: h.y + h.h }); }); return; }
  if (!inb(tx, ty)) return;
  const r = G.exp[I(tx, ty)] ? G.res[I(tx, ty)] : null;
  if (r) { us.forEach(u => { if (u.kind === 'villager') order(u, { t: 'gather', r: r.t, x: tx, y: ty }); else order(u, { t: 'move', x: tx, y: ty }); }); G.fx.push({ k: 'mark', x: tx * T + T / 2, y: ty * T + T / 2, t: .5, c: '#f0c040' }); return; }
  const n = us.length, side = Math.ceil(Math.sqrt(n));
  us.forEach((u, i) => { const ox = (i % side) - ((side - 1) >> 1), oy = Math.floor(i / side) - ((side - 1) >> 1); order(u, { t: 'move', x: Math.max(0, Math.min(MW - 1, tx + ox)), y: Math.max(0, Math.min(MH - 1, ty + oy)) }); });
  G.fx.push({ k: 'mark', x: w.x, y: w.y, t: .5, c: '#7ec850' });
}

export const command = (p: Point) => cmdAt(toW(p.x, p.y), pick(p));

// Left-click selection. Double-click a unit to select all of that type on screen.
export function clickSelect(p: Point, add?: boolean): void {
  const h = pick(p);
  if (!h) { if (!add) G.sel = []; G.selDirty = 1; return; }
  const now = performance.now();
  if (h.k === 'u' && h.team === 0 && now - inp.lastClick.t < 320 && inp.lastClick.id === h.id) {
    G.sel = G.units.filter(u => { if (u.team !== 0 || u.kind !== h.kind) return false; const s = toS(u.x, u.y); return s.x > 0 && s.x < G.cw && s.y > 0 && s.y < G.ch; });
  }
  else if (add && h.team === 0 && G.sel.every(s => s.team === 0)) { G.sel = G.sel.includes(h) ? G.sel.filter(s => s !== h) : G.sel.concat(h); } else G.sel = [h];
  inp.lastClick = { t: now, id: h.id }; G.selDirty = 1;
}

// A touch tap: place, select own things, or command the current selection.
export function tap(p: Point): void {
  if (G.place) { tryPlace(p); return; } const h = pick(p);
  if (h && h.team === 0) { clickSelect(p, false); return; }
  if (G.sel.some(o => o.team === 0) && (G.sel.some(o => o.k === 'u') || G.sel.some(o => o.k === 'b' && BD[o.type].train))) { command(p); return; }
  clickSelect(p, false);
}
