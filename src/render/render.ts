import { BD, HH, HW, ISH, ISW, K, MH, MW, OX, T, TEAM } from '../config';
import { ctx, cv } from '../dom';
import { diaPath, fromIso, I, isoX, isoY, tl } from '../geometry';
import { canPlace } from '../input/commands';
import { canSee } from '../map/fog';
import { G, inp } from '../state';
import type { Building, Resource, Unit } from '../types';
import { bimg } from './buildingArt';
import { toW } from './camera';
import { ART, spr } from './sprites';

// Things to draw this frame, sorted back-to-front by depth (the first number).
type DrawItem = [number, 0, Resource, number, number] | [number, 1, Building] | [number, 2, Unit];

// Draws one frame: ground, fog, resources, buildings, units, arrows,
// effects, the building being placed, and the selection box.
export function render(): void {
  const { cam, Z, dpr, cw, ch, exp, vis } = G;
  const k = dpr * Z; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  const ox = Math.round(cam.x * k) / k, oy = Math.round(cam.y * k) / k; ctx.setTransform(k, 0, 0, k, -ox * k, -oy * k); ctx.imageSmoothingEnabled = false;
  const vw = cw / Z, vh = ch / Z, sx = Math.max(0, Math.floor(ox)), sy = Math.max(0, Math.floor(oy)), sw = Math.min(ISW, Math.ceil(ox + vw) + 1) - sx, sh = Math.min(ISH, Math.ceil(oy + vh) + 1) - sy;
  if (sw > 0 && sh > 0) ctx.drawImage(G.ground, sx, sy, sw, sh, sx, sy, sw, sh);
  // visible tile range
  const cs = [fromIso(ox, oy), fromIso(ox + vw, oy), fromIso(ox, oy + vh + 140), fromIso(ox + vw, oy + vh + 140)], xs = cs.map(c => tl(c.x)), ys = cs.map(c => tl(c.y));
  const x0 = Math.max(0, Math.min(...xs) - 1), x1 = Math.min(MW - 1, Math.max(...xs) + 1), y0 = Math.max(0, Math.min(...ys) - 1), y1 = Math.min(MH - 1, Math.max(...ys) + 1);
  const inV = (x: number, y: number, m = 80) => { const X = (x - y) * HW + OX, Y = (x + y) * HH; return X > ox - m && X < ox + vw + m && Y > oy - 40 && Y < oy + vh + m + 60; };
  // building shadows, then black for unexplored tiles
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); for (const b of G.blds) if (canSee(b)) diaPath(ctx, b.x + .35, b.y - .25, b.w, b.h, 0); ctx.fill();
  ctx.fillStyle = '#000'; ctx.beginPath(); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!exp[I(x, y)] && inV(x, y)) diaPath(ctx, x, y, 1, 1, 1.5); ctx.fill();
  const D: DrawItem[] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const r = G.res[I(x, y)]; if (r && exp[I(x, y)] && inV(x, y)) D.push([x + y + 1, 0, r, x, y]); }
  for (const b of G.blds) if (canSee(b) && inV(b.x + b.w / 2, b.y + b.h / 2, 200)) D.push([b.x + b.y + (b.w + b.h) / 2, 1, b]);
  for (const u of G.units) if (canSee(u) && inV(u.x / T, u.y / T)) D.push([(u.x + u.y) / T, 2, u]);
  D.sort((a, b) => a[0] - b[0]);
  for (const e of D) { if (e[1] === 0) drawRes(e[2], e[3], e[4]); else if (e[1] === 1) drawB(e[2]); else drawU(e[2]); }
  // faint "ghosts" of our units so they show through buildings and trees
  ctx.globalAlpha = .38; for (const e of D) if (e[1] === 2 && e[2].team === 0) drawU(e[2], 1); ctx.globalAlpha = 1;
  ctx.lineWidth = 2; ctx.strokeStyle = '#2a1a10';
  for (const s of G.shots) { const X = isoX(s.x, s.y), Y = isoY(s.x, s.y) - s.h; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X - Math.cos(s.a) * 10, Y - Math.sin(s.a) * 10); ctx.stroke(); }
  for (const f of G.fx) {
    const X = isoX(f.x, f.y), Y = isoY(f.x, f.y);
    if (f.k === 'txt') {
      ctx.globalAlpha = Math.min(1, f.t * 2); ctx.font = '600 13px "Pixelify Sans",sans-serif'; const yy = Y - 36 - (1 - f.t) * 16; ctx.fillStyle = '#1b130d'; ctx.fillText(f.s!, X - 7, yy + 1);
      ctx.fillStyle = f.c === 'f' ? '#ff8a7a' : f.c === 'w' ? '#e0b080' : '#ffd94a'; ctx.fillText(f.s!, X - 8, yy); ctx.globalAlpha = 1;
    }
    else if (f.k === 'mark') { ctx.strokeStyle = f.c!; ctx.lineWidth = 2; ctx.globalAlpha = Math.min(1, f.t * 2); ctx.beginPath(); ctx.ellipse(X, Y, 16 * (1.2 - f.t), 8 * (1.2 - f.t), 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    else {
      const sm = f.k === 'smoke'; ctx.fillStyle = sm ? 'rgba(60,50,40,' + f.t * .6 + ')' : 'rgba(230,220,200,' + f.t + ')'; const r = (sm ? 48 : 12) * (1.4 - f.t / (sm ? 1.2 : .5) * .6);
      ctx.beginPath(); ctx.arc(X, Y - (sm ? 30 : 10), r, 0, 7); ctx.fill();
    }
  }
  // grey for explored but not currently visible tiles
  ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.beginPath(); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (exp[I(x, y)] && !vis[I(x, y)] && inV(x, y)) diaPath(ctx, x, y, 1, 1, 1.5); ctx.fill();
  // rally flags
  for (const s of G.sel) if (s.k === 'b' && s.team === 0 && s.rally) { const X = isoX(s.rally.x, s.rally.y), Y = isoY(s.rally.x, s.rally.y); ctx.fillStyle = K; ctx.fillRect(X - 2, Y - 24, 4, 25); ctx.fillStyle = TEAM[0].c; ctx.fillRect(X - 1, Y - 23, 2, 23); ctx.fillRect(X + 1, Y - 23, 11, 7); }
  // building placement preview
  const mouse = inp.mouse;
  if (G.place && mouse.in) {
    const place = G.place, d = BD[place], w = toW(mouse.x, mouse.y), tx = tl(w.x) - ((d.w - 1) >> 1), ty = tl(w.y) - ((d.h - 1) >> 1), ok = canPlace(place, tx, ty);
    ctx.fillStyle = ok ? 'rgba(120,220,90,.4)' : 'rgba(230,60,50,.5)'; ctx.beginPath(); diaPath(ctx, tx, ty, d.w, d.h, 0); ctx.fill();
    ctx.globalAlpha = .6; const im = bimg(place, 0); ctx.drawImage(im, (tx - ty) * HW + OX - im.ox, (tx + ty) * HH - im.oy); ctx.globalAlpha = 1;
  }
  // drag-selection box (in screen space)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const drag = inp.drag;
  if (drag && (Math.abs(drag.x1 - drag.x0) > 5 || Math.abs(drag.y1 - drag.y0) > 5)) {
    ctx.strokeStyle = '#f3e7cf'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 3]);
    ctx.strokeRect(Math.min(drag.x0, drag.x1), Math.min(drag.y0, drag.y1), Math.abs(drag.x1 - drag.x0), Math.abs(drag.y1 - drag.y0)); ctx.setLineDash([]);
  }
}

function drawRes(r: Resource, x: number, y: number): void {
  const X = (x - y) * HW + OX, Y = (x + y) * HH + HH;
  if (r.t === 'w') ctx.drawImage(ART.TREES[r.v], X - 30, Y - 70, 60, 78); else ctx.drawImage(r.t === 'g' ? ART.GOLD : ART.BERRY, X - 24, Y - 32, 48, 48);
}

function drawB(b: Building): void {
  const im = bimg(b.type, b.team), X = (b.x - b.y) * HW + OX - im.ox, Y = (b.x + b.y) * HH - im.oy, S = G.sel.includes(b);
  if (S) { ctx.strokeStyle = b.team ? '#ff8070' : '#fff'; ctx.lineWidth = 2; ctx.beginPath(); diaPath(ctx, b.x, b.y, b.w, b.h, 0); ctx.closePath(); ctx.stroke(); }
  let top = Y;
  if (b.done) ctx.drawImage(im, X, Y);
  else {
    // under construction: reveal the building from the bottom up, with scaffold posts
    const p = Math.max(.06, b.prog / BD[b.type].time), span = im.oy + (b.w + b.h) * HH, cut = Math.round(span * (1 - p));
    ctx.fillStyle = '#7a5a36'; ctx.beginPath(); diaPath(ctx, b.x + .12, b.y + .12, b.w - .24, b.h - .24, 0); ctx.fill();
    ctx.drawImage(im, 0, cut, im.width, im.height - cut, X, Y + cut, im.width, im.height - cut); top = Y + cut;
    ctx.fillStyle = '#6b4423'; [[b.x + .15, b.y + b.h - .15], [b.x + b.w - .15, b.y + b.h - .15], [b.x + b.w - .15, b.y + .15], [b.x + .15, b.y + .15]].forEach(([i, j], n) => { if (n === 3) return; const q = [(i - j) * HW + OX, (i + j) * HH]; ctx.fillRect(q[0] - 2, q[1] - 34, 4, 34); });
  }
  if (S || b.hp < b.max) hpBar(X + im.width / 2, top - 2, b.w * 26, b.hp / b.max);
}

function drawU(u: Unit, ghost?: number): void {
  const S = G.sel.includes(u), X = isoX(u.x, u.y), Y = isoY(u.x, u.y);
  if (!ghost) {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(X, Y + 3, 9, 4, 0, 0, 7); ctx.fill();
    if (S) { ctx.strokeStyle = u.team ? '#ff8070' : '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(X, Y + 3, 13, 6.5, 0, 0, 7); ctx.stroke(); }
  }
  const fr = u.mv ? 1 + (Math.floor(G.time * 8 + u.id) % 2) : u.work ? (Math.floor(G.time * 3 + u.id * .37) % 2 ? 3 : 0) : 0, im = spr(u.kind, u.team, fr), bob = u.mv && fr === 1 ? -1 : 0;
  if (u.face < 0) { ctx.save(); ctx.translate(X, 0); ctx.scale(-1, 1); ctx.drawImage(im, -12, Y - 27 + bob); ctx.restore(); } else ctx.drawImage(im, X - 12, Y - 27 + bob);
  if (ghost) return;
  if (u.carry && u.carry.a > 0) { ctx.fillStyle = K; ctx.fillRect(X - 9 * u.face - 3, Y - 13, 6, 6); ctx.fillStyle = u.carry.t === 'f' ? '#d8433a' : u.carry.t === 'w' ? '#9a6430' : '#f0c040'; ctx.fillRect(X - 9 * u.face - 2, Y - 12, 4, 4); }
  if (S || u.hp < u.max) hpBar(X, Y - 33, 22, u.hp / u.max);
}

function hpBar(x: number, y: number, w: number, p: number): void {
  ctx.fillStyle = K; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 5); ctx.fillStyle = '#7a1d14'; ctx.fillRect(x - w / 2, y, w, 3);
  ctx.fillStyle = p > .5 ? '#7ec850' : p > .25 ? '#f0c040' : '#e0533f'; ctx.fillRect(x - w / 2, y, w * Math.max(0, p), 3);
}
