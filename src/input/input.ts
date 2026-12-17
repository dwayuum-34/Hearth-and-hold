import { HH, HW, OX } from '../config';
import { cv, mm } from '../dom';
import { cx, cy, fromIso } from '../geometry';
import { clampCam, center, toS } from '../render/camera';
import { mmXf } from '../render/minimap';
import { G, inp } from '../state';
import type { Point } from '../types';
import { curCmds } from '../ui/hud';
import { togglePause } from '../ui/overlay';
import { toast } from '../ui/toast';
import { attackMoveAt, attackMoveTo, cancelAttackMove } from './attackMove';
import { clickSelect, cmdAt, command, tap, tryPlace } from './commands';
import { assignGroup, selectGroup } from './controlGroups';

const pos = (e: MouseEvent): Point => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
const panBy = (p: Point) => { if (inp.lastPan) { G.cam.x -= (p.x - inp.lastPan.x) / G.Z; G.cam.y -= (p.y - inp.lastPan.y) / G.Z; clampCam(); } inp.lastPan = p; };

// Minimap pixel -> isometric map position.
function mmIso(e: MouseEvent) {
  const r = mm.getBoundingClientRect(), k = mm.width / r.width, { s, e: E, f } = mmXf(); const mxp = (e.clientX - r.left) * k, myp = (e.clientY - r.top) * k;
  return { X: (mxp - E) / s * HW + OX, Y: (myp - f) / (s / 2) * HH };
}
function mmMove(ev: MouseEvent) { const q = mmIso(ev); G.cam.x = q.X - G.cw / G.Z / 2; G.cam.y = q.Y - G.ch / G.Z / 2; clampCam(); }

// Hooks up mouse, touch, wheel and keyboard. Called once at start-up.
export function setupInput(): void {
  const touches = new Map<number, Point>();
  const mouse = inp.mouse;
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); const p = pos(e); mouse.type = e.pointerType; mouse.x = p.x; mouse.y = p.y; mouse.in = true;
    if (G.paused || G.over) return;
    if (e.pointerType === 'touch') { touches.set(e.pointerId, p); inp.tdrag = touches.size === 1 ? { x: p.x, y: p.y, cx: G.cam.x, cy: G.cam.y, moved: false } : null; return; }
    if (e.button === 1) { e.preventDefault(); inp.midPan = true; inp.lastPan = p; cv.style.cursor = 'grabbing'; return; }
    if (inp.spaceHeld) return;
    if (e.button === 2) { if (inp.amove) { cancelAttackMove(); return; } if (G.place) { G.place = null; return; } command(p); return; }
    if (e.button === 0 && inp.amove) { attackMoveAt(p); return; }
    if (e.button === 0) { if (G.place) { tryPlace(p, e.shiftKey); return; } inp.drag = { x0: p.x, y0: p.y, x1: p.x, y1: p.y, add: e.shiftKey }; }
  });
  cv.addEventListener('pointermove', e => {
    const p = pos(e); mouse.x = p.x; mouse.y = p.y; mouse.in = true; mouse.type = e.pointerType;
    if ((inp.spaceHeld || inp.midPan) && e.pointerType === 'mouse') { panBy(p); return; }
    const td = inp.tdrag;
    if (e.pointerType === 'touch' && td) { const dx = p.x - td.x, dy = p.y - td.y; if (Math.hypot(dx, dy) > 10) td.moved = true; if (td.moved) { G.cam.x = td.cx - dx / G.Z; G.cam.y = td.cy - dy / G.Z; clampCam(); } return; }
    if (inp.drag) { inp.drag.x1 = p.x; inp.drag.y1 = p.y; }
  });
  cv.addEventListener('pointerup', e => {
    const p = pos(e);
    if (e.button === 1) { inp.midPan = false; cv.style.cursor = inp.spaceHeld ? 'grab' : ''; return; }
    if (e.pointerType === 'touch') { touches.delete(e.pointerId); if (inp.tdrag && !inp.tdrag.moved && !G.paused && !G.over) { if (inp.amove) attackMoveAt(p); else tap(p); } inp.tdrag = null; return; }
    if (!inp.drag) return; const d = inp.drag; inp.drag = null;
    if (Math.abs(d.x1 - d.x0) < 6 && Math.abs(d.y1 - d.y0) < 6) { clickSelect(p, d.add); return; }
    // box select: our units whose (raised) screen position is inside the box
    const a = Math.min(d.x0, d.x1), b = Math.max(d.x0, d.x1), c = Math.min(d.y0, d.y1), f = Math.max(d.y0, d.y1);
    const got = G.units.filter(u => { if (u.team !== 0) return false; const s = toS(u.x, u.y); s.y -= 12 * G.Z; return s.x >= a - 6 && s.x <= b + 6 && s.y >= c - 10 && s.y <= f + 10; });
    if (got.length) G.sel = d.add ? [...new Set(G.sel.filter(s => s.team === 0).concat(got))] : got; else if (!d.add) G.sel = []; G.selDirty = 1;
  });
  cv.addEventListener('pointerleave', () => { if (mouse.type === 'mouse' && !inp.drag) mouse.in = false; });
  cv.addEventListener('wheel', e => {
    e.preventDefault(); const p = pos(e), qx = G.cam.x + p.x / G.Z, qy = G.cam.y + p.y / G.Z;
    G.Z = Math.max(.6, Math.min(2, G.Z * (e.deltaY < 0 ? 1.12 : 1 / 1.12))); G.cam.x = qx - p.x / G.Z; G.cam.y = qy - p.y / G.Z; clampCam();
  }, { passive: false });

  mm.addEventListener('pointerdown', e => {
    if (e.button === 2) { const q = mmIso(e); if (inp.amove) cancelAttackMove(); else cmdAt(fromIso(q.X, q.Y), null); return; }
    if (e.button === 0 && inp.amove) { const q = mmIso(e); attackMoveTo(fromIso(q.X, q.Y)); return; } inp.mmDown = true; mm.setPointerCapture(e.pointerId); mmMove(e); });
  mm.addEventListener('pointermove', e => { if (inp.mmDown) mmMove(e); });
  mm.addEventListener('pointerup', () => inp.mmDown = false);
  mm.addEventListener('contextmenu', e => e.preventDefault());

  window.addEventListener('keydown', e => {
    const k = e.key; inp.keys[k] = true;
    if (k === 'p' || k === 'P') { togglePause(); return; } if (G.over || G.paused) return;
    if (k === ' ') { e.preventDefault(); if (!inp.spaceHeld) { inp.spaceHeld = true; inp.drag = null; inp.lastPan = { x: mouse.x, y: mouse.y }; cv.style.cursor = 'grab'; } return; }
    if (k === 'Escape') { if (inp.amove) { cancelAttackMove(); return; } G.place = null; G.sel = []; G.selDirty = 1; return; }
    // control groups: Ctrl/Shift + 1-9 saves, 1-9 selects (e.code ignores Shift turning 1 into !)
    const dg = /^Digit([1-9])$/.exec(e.code);
    if (dg && !e.altKey) { e.preventDefault(); const n = +dg[1]; if (e.ctrlKey || e.metaKey || e.shiftKey) assignGroup(n); else selectGroup(n); return; }
    const c = curCmds.find(c => c.key.toLowerCase() === k.toLowerCase()); if (c && !e.ctrlKey && !e.metaKey) { e.preventDefault(); c.run(); return; }
    if (k === 'h' || k === 'H') { const tc = G.blds.find(b => b.team === 0 && b.type === 'tc'); if (tc) { G.sel = [tc]; G.selDirty = 1; center(cx(tc), cy(tc)); } }
    if (k === '.') { const idle = G.units.filter(u => u.team === 0 && u.kind === 'villager' && !u.ord); if (idle.length) { const u = idle[(inp.idleIx++) % idle.length]; G.sel = [u]; G.selDirty = 1; center(u.x, u.y); } else toast('No idle villagers'); }
    if ((k === 'c' || k === 'C') && G.sel.length) { center(cx(G.sel[0]), cy(G.sel[0])); }
    if (k.startsWith('Arrow')) e.preventDefault();
  });
  window.addEventListener('keyup', e => { inp.keys[e.key] = false; if (e.key === ' ') { inp.spaceHeld = false; inp.lastPan = null; cv.style.cursor = inp.amove ? 'crosshair' : ''; } });
  window.addEventListener('blur', () => { inp.keys = {}; inp.spaceHeld = false; inp.midPan = false; cv.style.cursor = ''; });
}
