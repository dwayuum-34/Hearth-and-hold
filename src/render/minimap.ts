import { HH, HW, MH, MW, OX, TEAM } from '../config';
import { mm, mx } from '../dom';
import { I, isoX, isoY, tl } from '../geometry';
import { canSee } from '../map/fog';
import { G } from '../state';
import { canv } from './sprites';

const mmC = canv(MW, MH), mmG = mmC.getContext('2d')!, mmD = mmG.createImageData(MW, MH);

// Scale and offset that fit the diamond-shaped map into the minimap canvas.
export const mmXf = () => { const s = Math.min(mm.width / 128, mm.height / 64) * .97; return { s, e: mm.width / 2, f: (mm.height - 64 * s) / 2 }; };

const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// Draws one pixel per tile, then skews it into a diamond, then the camera box and pings.
export function drawMM(): void {
  const d = mmD.data, { exp, vis, grid, res } = G;
  const C = { g: hex('#4f7a33'), wa: hex('#2f6f9f'), w: hex('#22481e'), go: hex('#f0c040'), f: hex('#c8443a') };
  for (let i = 0; i < MW * MH; i++) {
    let c; if (!exp[i]) c = [0, 0, 0]; else { c = grid[i] ? C.wa : C.g; const r = res[i]; if (r) c = r.t === 'w' ? C.w : r.t === 'g' ? C.go : C.f; if (!vis[i]) c = c.map(v => v * .55); }
    d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255;
  }
  for (const b of G.blds) { if (!canSee(b)) continue; const c = hex(TEAM[b.team].c); for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const q = I(b.x + i, b.y + j) * 4; d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2]; } }
  for (const u of G.units) { if (!canSee(u)) continue; const c = hex(TEAM[u.team].l), q = I(tl(u.x), tl(u.y)) * 4; d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2]; }
  mmG.putImageData(mmD, 0, 0);
  mx.setTransform(1, 0, 0, 1, 0, 0); mx.fillStyle = '#1d150e'; mx.fillRect(0, 0, mm.width, mm.height);
  const { s, e, f } = mmXf(); mx.imageSmoothingEnabled = false; mx.setTransform(s, s / 2, -s, s / 2, e, f); mx.drawImage(mmC, 0, 0); mx.setTransform(1, 0, 0, 1, 0, 0);
  const { cam, cw, ch, Z, dpr } = G;
  mx.strokeStyle = '#fff'; mx.lineWidth = Math.max(1, dpr); mx.strokeRect((cam.x - OX) / HW * s + e, cam.y / HH * s / 2 + f, cw / Z / HW * s, ch / Z / HH * s / 2);
  for (const p of G.pings) { const X = (isoX(p.x, p.y) - OX) / HW * s + e, Y = isoY(p.x, p.y) / HH * s / 2 + f; mx.strokeStyle = '#ff5040'; mx.beginPath(); mx.arc(X, Y, (4 - p.t % 1 * 3) * 3 * dpr, 0, 7); mx.stroke(); }
}
