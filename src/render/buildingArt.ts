import { BD, HH, HW, K, TEAM } from '../config';
import type { BuildingType } from '../types';
import { canv } from './sprites';

// A building image plus the offset (ox, oy) of its top tile corner inside it.
export type BImg = HTMLCanvasElement & { ox: number; oy: number };
type P2 = number[];
type Rect = (x: number, y: number, w: number, h: number, col: string) => void;

// Draws a building in isometric 3D using boxes, wall faces and roofs.
function isoB(type: BuildingType, team: number): BImg {
  const d = BD[type], w = d.w, h = d.h, tc = TEAM[team].c, td = TEAM[team].d, top = { tc: 72, house: 44, barracks: 62, store: 34 }[type];
  const c = canv((w + h) * HW + 8, (w + h) * HH + top + 6) as BImg, g = c.getContext('2d')!, ox = h * HW + 4, oy = top; c.ox = ox; c.oy = oy;
  const P = (i: number, j: number, z = 0): P2 => [(i - j) * HW + ox, (i + j) * HH + oy - z]; g.lineJoin = 'round';
  const poly = (pts: P2[], fill: string, lw = 2) => { g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = fill; g.fill(); if (lw) { g.strokeStyle = K; g.lineWidth = lw; g.stroke(); } };
  const box = (i0: number, j0: number, i1: number, j1: number, z0: number, z1: number, cl: string, cr: string, ct?: string) => { poly([P(i0, j1, z0), P(i1, j1, z0), P(i1, j1, z1), P(i0, j1, z1)], cl); poly([P(i1, j1, z0), P(i1, j0, z0), P(i1, j0, z1), P(i1, j1, z1)], cr); if (ct) poly([P(i0, j0, z1), P(i1, j0, z1), P(i1, j1, z1), P(i0, j1, z1)], ct); };
  const face = (a: P2, b: P2, z0: number, fn: (R: Rect, L: number) => void) => { const A = P(a[0], a[1], z0), B = P(b[0], b[1], z0), L = Math.hypot(b[0] - a[0], b[1] - a[1]) * 32; g.save(); g.setTransform((B[0] - A[0]) / L, (B[1] - A[1]) / L, 0, -1, A[0], A[1]); fn((x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); }, L); g.restore(); };
  const lerp = (m: P2, n: P2, f: number): P2 => [m[0] + (n[0] - m[0]) * f, m[1] + (n[1] - m[1]) * f];
  const roof = (i0: number, j0: number, i1: number, j1: number, z: number, rh: number, c1: string, c2: string, stripe: string | null) => {
    const A = P((i0 + i1) / 2, (j0 + j1) / 2, z + rh), N = P(i0, j0, z), E = P(i1, j0, z), S = P(i1, j1, z), W = P(i0, j1, z);
    poly([W, N, A], c2); poly([N, E, A], c2); poly([W, S, A], c1); poly([S, E, A], c2);
    g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1.5; for (let t = .25; t < 1; t += .25) ([[W, S], [S, E]] as P2[][]).forEach(([p, q]) => { const a = lerp(p, A, t), b = lerp(q, A, t); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); });
    if (stripe) { g.lineWidth = 4; g.strokeStyle = stripe; g.beginPath(); g.moveTo(W[0] + 2, W[1] - 3); g.lineTo(S[0], S[1] - 3); g.lineTo(E[0] - 2, E[1] - 3); g.stroke(); }
    poly([W, S, A], 'rgba(0,0,0,0)'); poly([S, E, A], 'rgba(0,0,0,0)'); return A;
  };
  if (type === 'tc') {
    box(.08, .08, 2.92, 2.92, 0, 10, '#a8a296', '#857f76', '#bab4a8');
    box(.45, .45, 2.55, 2.55, 10, 44, '#c48c4e', '#9a6a38');
    face([.45, 2.55], [2.55, 2.55], 10, (R, L) => { [0, L / 2 - 2, L - 4].forEach(x => R(x, 0, 4, 34, '#6b4423')); R(0, 17, L, 3, '#6b4423'); R(L * .22, 0, 14, 22, '#3a2414'); R(L * .7, 20, 9, 9, '#2a1a10'); });
    face([2.55, 2.55], [2.55, .45], 10, (R, L) => { [0, L / 2 - 2, L - 4].forEach(x => R(x, 0, 4, 34, '#55361b')); R(0, 17, L, 3, '#55361b'); R(L * .18, 22, 9, 9, '#2a1a10'); R(L * .68, 22, 9, 9, '#2a1a10'); });
    const A = roof(.22, .22, 2.78, 2.78, 44, 40, tc, td, null);
    g.fillStyle = '#3a2414'; g.fillRect(A[0] - 1, A[1] - 20, 2, 20); g.fillStyle = tc; g.fillRect(A[0] + 1, A[1] - 20, 13, 8); g.fillStyle = K; g.fillRect(A[0] + 1, A[1] - 12, 13, 1);
  }
  if (type === 'house') {
    box(.28, .28, 1.72, 1.72, 0, 24, '#d8b078', '#b38c56');
    face([.28, 1.72], [1.72, 1.72], 0, (R, L) => { R(0, 0, 3, 24, '#7a4a22'); R(L - 3, 0, 3, 24, '#7a4a22'); R(L * .4, 0, 11, 17, '#4a2c16'); });
    face([1.72, 1.72], [1.72, .28], 0, (R, L) => { R(0, 0, 3, 24, '#5e3a1a'); R(L - 3, 0, 3, 24, '#5e3a1a'); R(L * .42, 9, 9, 8, '#2a1a10'); R(L * .42 - 1, 8, 11, 2, tc); });
    roof(.1, .1, 1.9, 1.9, 24, 30, '#d0a644', '#a07a28', tc);
  }
  if (type === 'barracks') {
    const cr = (i0: number, j0: number) => box(i0, j0, i0 + .32, j0 + .32, 44, 53, '#9fa1a6', '#7e8085', '#b4b6ba');
    box(.12, .12, 2.88, 2.88, 0, 44, '#9fa1a6', '#7e8085', '#b4b6ba');
    for (let t = .12; t < 2.6; t += .62) { cr(t, .12); cr(.12, t); }
    face([.12, 2.88], [2.88, 2.88], 0, (R, L) => {
      for (let y = 9; y < 44; y += 9) R(0, y, L, 1.5, '#86888d'); R(L * .42, 0, 18, 26, '#2a1a10'); R(L * .42 + 3, 26, 12, 3, '#2a1a10');
      [L * .12, L * .76].forEach(x => { R(x, 12, 11, 24, tc); R(x, 8, 4, 4, tc); R(x + 7, 8, 4, 4, tc); R(x + 4, 22, 3, 3, '#f0c040'); });
    });
    face([2.88, 2.88], [2.88, .12], 0, (R, L) => { for (let y = 9; y < 44; y += 9) R(0, y, L, 1.5, '#6c6e73'); R(L * .2, 12, 11, 24, td); R(L * .2 + 4, 22, 3, 3, '#f0c040'); [.55, .75].forEach(f => R(L * f, 20, 3, 12, '#2a1a10')); });
    for (let t = .12; t < 2.6; t += .62) { cr(t, 2.56); cr(2.56, t); }
  }
  if (type === 'store') {
    box(.22, .22, 1.5, 1.5, 0, 20, '#9a6a38', '#7a5228');
    face([.22, 1.5], [1.5, 1.5], 0, (R, L) => { for (let x = 0; x < L; x += 8) R(x, 0, 1.5, 20, '#6b4423'); R(L * .35, 0, 12, 15, '#3a2414'); });
    face([1.5, 1.5], [1.5, .22], 0, (R, L) => { for (let x = 0; x < L; x += 8) R(x, 0, 1.5, 20, '#55361b'); });
    roof(.1, .1, 1.62, 1.62, 20, 20, '#74492a', '#58361c', tc);
    box(.55, 1.6, .85, 1.88, 0, 9, '#e2cfa6', '#bba57c', '#efdfbd'); box(1.1, 1.6, 1.38, 1.88, 0, 9, '#f0c040', '#c89a20', '#ffd96a');
    box(1.58, 1.02, 1.88, 1.32, 0, 11, '#c48c46', '#9a6a34', '#d6a05c'); box(1.58, 1.45, 1.88, 1.75, 0, 11, '#c48c46', '#9a6a34', '#d6a05c');
  }
  return c;
}

const BIMG: Record<string, BImg> = {};
export const bimg = (k: BuildingType, t: number) => BIMG[k + t] || (BIMG[k + t] = isoB(k, t));
