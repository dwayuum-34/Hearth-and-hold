import { K, TEAM } from '../config';
import { rnd } from '../rng';
import type { UnitKind } from '../types';

// Makes a blank off-screen canvas we can draw a sprite into once and reuse.
export function canv(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}

type Px = [number, number, number, number, string, boolean];

// Draws one frame of a person. fr: 0 standing, 1-2 walking, 3 working.
function person(kind: UnitKind, team: number, fr: number): HTMLCanvasElement {
  const c = canv(24, 32), g = c.getContext('2d')!, tc = TEAM[team].c, td = TEAM[team].d, skin = '#e8b88e';
  const S: Px[] = []; const P = (x: number, y: number, w: number, h: number, col: string, o?: number) => S.push([x, y, w, h, col, o !== 0]);
  const la = fr === 1 ? 1 : 0, ra = fr === 2 ? 1 : 0;
  P(4, 12, 2, 4 - la, '#4a3524'); P(6, 12, 2, 4 - ra, '#4a3524');
  P(3, 7, 6, 5, tc); P(3, 11, 6, 1, '#5a3a1e', 0);
  P(4, 2, 4, 5, skin); P(7, 4, 1, 1, K, 0);
  if (kind === 'villager') { P(4, 1, 4, 2, '#6a4020'); P(4, 3, 1, 2, '#6a4020', 0); }
  if (kind === 'sword') { P(3, 0, 6, 3, '#aab0b8'); P(6, 3, 1, 2, '#8a9098', 0); }
  if (kind === 'archer') { P(3, 1, 6, 2, '#3f6a2a'); P(3, 3, 1, 3, '#3f6a2a', 0); P(3, 7, 6, 2, '#3f6a2a', 0); }
  const up = fr === 3;
  if (up) { P(8, 4, 2, 3, td); P(9, 3, 1, 1, skin, 0); } else { P(8, 7, 2, 3, td); P(9, 10, 1, 1, skin, 0); }
  if (kind === 'villager') {
    if (up) { P(9, 0, 1, 4, '#7a4a22'); P(10, 0, 2, 2, '#b8bec6'); } else { P(10, 6, 1, 6, '#7a4a22'); P(10, 6, 2, 2, '#b8bec6'); }
  }
  if (kind === 'sword') {
    if (up) { P(10, 0, 1, 6, '#e4e8ee'); P(9, 6, 3, 1, '#c89a3a', 0); } else { P(10, 3, 1, 7, '#e4e8ee'); P(9, 10, 3, 1, '#c89a3a', 0); }
    P(1, 7, 3, 5, td); P(2, 9, 1, 1, '#f0c040', 0);
  }
  if (kind === 'archer') {
    P(10, 3, 1, 1, '#8a5a2b'); P(11, 4, 1, 7, '#8a5a2b'); P(10, 11, 1, 1, '#8a5a2b'); P(10, 4, 1, 7, '#ddd6c8', 0);
    if (up) P(8, 8, 3, 1, td, 0);
  }
  g.fillStyle = K; for (const s of S) if (s[5]) { g.fillRect(s[0] * 2 - 2, s[1] * 2, s[2] * 2 + 4, s[3] * 2); g.fillRect(s[0] * 2, s[1] * 2 - 2, s[2] * 2, s[3] * 2 + 4); }
  for (const s of S) { g.fillStyle = s[4]; g.fillRect(s[0] * 2, s[1] * 2, s[2] * 2, s[3] * 2); }
  return c;
}

const SPR: Record<string, HTMLCanvasElement> = {};
export const spr = (k: UnitKind, t: number, f: number) => SPR[k + t + f] || (SPR[k + t + f] = person(k, t, f));

export function treeImg(v: number): HTMLCanvasElement {
  const c = canv(40, 52), g = c.getContext('2d')!;
  g.fillStyle = K; g.fillRect(15, 34, 10, 18); g.fillStyle = '#5b3a1e'; g.fillRect(17, 34, 6, 17);
  const cols = ['#2a5426', '#3b7231', '#57943f', '#74ad4f'];
  if (v === 2) {
    for (let i = 0; i < 4; i++) { const w = 34 - i * 8, y = 30 - i * 8; g.fillStyle = K; g.fillRect(20 - w / 2 - 2, y - 2, w + 4, 12); g.fillStyle = cols[i % 2 ? 1 : 0]; g.fillRect(20 - w / 2, y, w, 8); g.fillStyle = cols[2]; g.fillRect(20 - w / 2 + 2, y, w / 3, 2); }
    return c;
  }
  const r = v ? 15 : 17;
  for (let pass = 0; pass < 2; pass++) for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
    const dx = x * 4 + 2 - 20, dy = y * 4 + 2 - 19, d = Math.hypot(dx, dy * 1.1);
    if (pass === 0 && d < r + 3) { g.fillStyle = K; g.fillRect(x * 4 - 1, y * 4 - 1, 6, 6); }
    if (pass === 1 && d < r) { const n = rnd(); g.fillStyle = dy < -6 && n < .7 ? cols[3] : dy < 2 ? (n < .6 ? cols[2] : cols[1]) : (n < .6 ? cols[1] : cols[0]); g.fillRect(x * 4, y * 4, 4, 4); }
  }
  return c;
}

export function goldImg(): HTMLCanvasElement {
  const c = canv(32, 32), g = c.getContext('2d')!;
  const rocks: [number, number, number, number][] = [[3, 12, 14, 14], [14, 8, 15, 18], [8, 4, 12, 10]];
  for (const r of rocks) { g.fillStyle = K; g.fillRect(r[0] - 2, r[1] - 2, r[2] + 4, r[3] + 4); }
  for (const r of rocks) { g.fillStyle = '#7d7a74'; g.fillRect(...r); g.fillStyle = '#9d9a92'; g.fillRect(r[0], r[1], r[2], 3); }
  g.fillStyle = '#f0c040'; [[6, 16], [18, 12], [22, 20], [11, 7], [9, 22], [25, 14]].forEach(p => g.fillRect(p[0], p[1], 4, 4));
  g.fillStyle = '#fff3a6'; [[6, 16], [18, 12], [11, 7]].forEach(p => g.fillRect(p[0], p[1], 2, 2));
  return c;
}

export function berryImg(): HTMLCanvasElement {
  const c = canv(32, 32), g = c.getContext('2d')!;
  g.fillStyle = K; g.fillRect(2, 8, 28, 22); g.fillStyle = '#2f6a2c'; g.fillRect(4, 10, 24, 18); g.fillStyle = '#4c8f3a'; g.fillRect(6, 10, 18, 6);
  g.fillStyle = '#d23c3c'; [[7, 15], [14, 19], [21, 14], [11, 23], [22, 22], [17, 12]].forEach(p => g.fillRect(p[0], p[1], 3, 3));
  return c;
}

// Images for resources, created on each new game (they use the seeded RNG).
export const ART = {
  TREES: [] as HTMLCanvasElement[],
  GOLD: null as unknown as HTMLCanvasElement,
  BERRY: null as unknown as HTMLCanvasElement,
};

// Turns a drawn canvas into an image URL for the HTML buttons, cached by key.
const URL_CACHE: Record<string, string> = {};
export const iconURL = (key: string, mk: () => HTMLCanvasElement) => URL_CACHE[key] || (URL_CACHE[key] = mk().toDataURL());
