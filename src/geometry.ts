import { HH, HW, MH, MW, OX, T } from './config';
import { G } from './state';
import type { Entity, Point, Unit } from './types';

// World coordinates are in units of 1/T of a tile. These helpers convert
// between world positions, tile numbers and isometric screen positions.
export const tl = (v: number) => Math.floor(v / T);
export const inb = (x: number, y: number) => x >= 0 && y >= 0 && x < MW && y < MH;
export const I = (x: number, y: number) => y * MW + x;
export const free = (x: number, y: number) => inb(x, y) && !G.blk[I(x, y)];

export const isoX = (x: number, y: number) => (x - y) / T * HW + OX;
export const isoY = (x: number, y: number) => (x + y) / T * HH;
export const fromIso = (X: number, Y: number): Point => {
  const a = (X - OX) / HW, b = Y / HH;
  return { x: (a + b) / 2 * T, y: (b - a) / 2 * T };
};

// Adds a diamond (an isometric rectangle of tiles) to the current canvas path.
export const diaPath = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, e: number) => {
  const p = (i: number, j: number) => [(i - j) * HW + OX, (i + j) * HH];
  const a = p(x, y), b = p(x + w, y), c = p(x + w, y + h), d = p(x, y + h);
  g.moveTo(a[0], a[1] - e); g.lineTo(b[0] + e * 2, b[1]); g.lineTo(c[0], c[1] + e); g.lineTo(d[0] - e * 2, d[1]); g.closePath();
};

export function faceTo(u: Unit, x: number, y: number): void {
  const d = isoX(x, y) - isoX(u.x, u.y);
  if (Math.abs(d) > 1) u.face = d < 0 ? -1 : 1;
}

// Centre of a unit or building in world coordinates.
export const cx = (o: Entity) => o.k === 'u' ? o.x : (o.x + o.w / 2) * T;
export const cy = (o: Entity) => o.k === 'u' ? o.y : (o.y + o.h / 2) * T;

// Distance from a point to a unit, or to the nearest edge of a building.
export function distTo(a: Point, o: Entity): number {
  if (o.k === 'u') return Math.hypot(o.x - a.x, o.y - a.y);
  const dx = Math.max(o.x * T - a.x, 0, a.x - (o.x + o.w) * T), dy = Math.max(o.y * T - a.y, 0, a.y - (o.y + o.h) * T);
  return Math.hypot(dx, dy);
}
