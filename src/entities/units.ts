import { ARRIVE, BD, CARRY, GR, STUCK_PROGRESS, STUCK_TIME, T, UD } from '../config';
import { cx, cy, distTo, faceTo, free, I, tl } from '../geometry';
import { findRes, gNear, goTo, gRect } from '../pathfinding/astar';
import { rnd } from '../rng';
import { G } from '../state';
import { toast } from '../ui/toast';
import type { Building, Unit } from '../types';
import { hit, shoot } from './combat';
import { nearestDrop, nearestEnemy, order } from './orders';

// Runs one unit for one tick: follows its order (move, attack, build, gather).
export function upU(u: Unit, dt: number): void {
  const d = UD[u.kind]; u.cool -= dt; u.rp -= dt; u.work = 0; u.mv = false;
  const tx = tl(u.x), ty = tl(u.y); let o = u.ord;
  // target died: go back to what we were attacking before, or stop
  if (o && o.t === 'attack' && o.target.hp <= 0) { if (o.resume && o.resume.hp > 0) { o.target = o.resume; o.resume = null; u.path = []; u.rp = 0; } else if (o.then) { order(u, o.then); o = u.ord; } else { u.ord = o = null; } }
  // idle soldiers attack anything they see
  if (!o && u.kind !== 'villager') { const e = nearestEnemy(u.team, u.x, u.y, d.sight * T); if (e) { order(u, { t: 'attack', target: e, auto: 1 }); o = u.ord; } }
  // soldiers attacking a building switch to enemy units that come close
  if (o && o.t === 'attack' && o.target.k === 'b' && u.kind !== 'villager') { const e = nearestEnemy(u.team, u.x, u.y, 4 * T, true); if (e) { o.resume = o.target; o.target = e; u.path = []; u.rp = 0; } }
  if (!o) return;
  if (o.t === 'move') { if (!u.path.length) { u.ord = null; return; } step(u, dt); return; }
  if (o.t === 'amove') {
    // fight the first enemy we see, then carry on marching (see `then`)
    const e = nearestEnemy(u.team, u.x, u.y, d.sight * T);
    if (e) { order(u, { t: 'attack', target: e, auto: 1, then: o }); return; }
    if (!u.path.length) { u.ord = null; return; } step(u, dt); return;
  }
  if (o.t === 'attack') {
    const tg = o.target, dist = distTo(u, tg), reach = d.rng > 1 ? d.rng * T : (tg.k === 'u' ? 26 : .75 * T);
    if (dist <= reach) {
      u.path = []; faceTo(u, cx(tg), cy(tg)); u.work = 1;
      if (u.cool <= 0) { u.cool = d.rate; if (d.rng > 1) shoot(u, tg, d.atk); else hit(tg, d.atk, u); } return;
    }
    if (o.auto && dist > (d.sight + 3) * T) { if (o.then) order(u, o.then); else u.ord = null; return; }
    if (dist < 1.8 * T && d.rng <= 1 && tg.k === 'u') {
      const a = Math.atan2(tg.y - u.y, tg.x - u.x), s = d.spd * dt, nx = u.x + Math.cos(a) * s, ny = u.y + Math.sin(a) * s;
      if (free(tl(nx), tl(ny))) { u.x = nx; u.y = ny; u.mv = true; faceTo(u, tg.x, tg.y); } return;
    }
    if (!u.path.length || tg.k === 'u') {
      const rr = Math.max(1, d.rng - .5);
      if (tg.k === 'u') goTo(u, (x, y) => Math.hypot(x - tl(tg.x), y - tl(tg.y)) <= rr, tl(tg.x), tl(tg.y));
      else goTo(u, gRect(tg, Math.floor(rr)), tg.x + 1, tg.y + 1);
    }
    if (!u.path.length && tg.k === 'b') { approach(u, tg, dt); return; }
    step(u, dt); return;
  }
  if (o.t === 'build') {
    const b = o.b;
    if (b.hp <= 0 || (b.done && b.hp >= b.max)) {
      u.ord = null;
      if (b.hp > 0 && b.team === u.team && BD[b.type].drop && o.from) order(u, o.from); return;
    }
    if (distTo(u, b) <= .8 * T) {
      u.path = []; u.work = 1; faceTo(u, cx(b), cy(b)); const bt = BD[b.type].time;
      if (!b.done) { b.prog += dt; b.hp = Math.min(b.max, b.hp + b.max / bt * dt); if (b.prog >= bt) { b.done = true; G.mmDirty = 1; if (b.team === 0) toast(BD[b.type].name + ' complete'); } }
      else b.hp = Math.min(b.max, b.hp + 12 * dt);
      return;
    }
    if (!u.path.length) goTo(u, gRect(b, 1), b.x + 1, b.y + 1);
    if (!u.path.length) approach(u, b, dt); else step(u, dt);
    return;
  }
  if (o.t === 'gather') {
    if (u.carry && u.carry.t !== o.r) u.carry = null;
    // full (or told to return): walk to the nearest drop-off and unload
    if (o.ret || (u.carry && u.carry.a >= CARRY)) {
      o.ret = 1; const b = nearestDrop(u); if (!b) { u.ord = null; return; }
      if (distTo(u, b) <= .8 * T) {
        G.R[u.team][u.carry!.t] += u.carry!.a; if (u.team === 0) G.fx.push({ k: 'txt', x: u.x, y: u.y, t: 1, s: '+' + u.carry!.a, c: u.carry!.t });
        u.carry = null; o.ret = 0; u.path = []; u.rp = 0; return;
      }
      if (!u.path.length || o.dropId !== b.id) { if (o.dropId !== b.id) { o.dropId = b.id; u.rp = 0; } goTo(u, gRect(b, 1), b.x + 1, b.y + 1); }
      if (!u.path.length) approach(u, b, dt); else step(u, dt);
      return;
    }
    const r = G.res[I(o.x, o.y)];
    // resource gone: look for another of the same kind nearby
    if (!r || r.t !== o.r) {
      const n = findRes(o.r, o.x, o.y, 12, o.skip); if (!n) { if (u.carry && u.carry.a > 0) o.ret = 1; else u.ord = null; return; }
      o.x = n[0]; o.y = n[1]; u.path = []; u.rp = 0; return;
    }
    if (Math.max(Math.abs(tx - o.x), Math.abs(ty - o.y)) <= 1 && !(tx === o.x && ty === o.y)) {
      u.path = []; u.work = 1; faceTo(u, o.x * T + T / 2, o.y * T + T / 2);
      u.gt += dt * GR[o.r];
      while (u.gt >= 1) {
        u.gt -= 1; if (!u.carry) u.carry = { t: o.r, a: 0 }; u.carry.a++; r.a--;
        if (r.a <= 0) { G.res[I(o.x, o.y)] = null; G.blk[I(o.x, o.y)] = 0; G.mmDirty = 1; break; }
      }
      return;
    }
    if (!u.path.length && goTo(u, gNear(o.x, o.y), o.x, o.y) === false && !u.path.length) {
      // No way to reach this resource, and we're as close as we can get:
      // remember it and pick the nearest other one (give up after 8 tries).
      (o.skip ??= []).push(I(o.x, o.y));
      const n = o.skip.length <= 8 ? findRes(o.r, o.x, o.y, 12, o.skip) : null;
      if (!n) { if (u.carry && u.carry.a > 0) o.ret = 1; else u.ord = null; return; }
      o.x = n[0]; o.y = n[1]; u.rp = 0; return;
    }
    step(u, dt);
  }
}

// Moves a unit along its path (a list of waypoints) at its speed.
export function step(u: Unit, dt: number): void {
  if (!u.path.length) return;
  const wp = u.path[0], [px, py] = wp, dx = px - u.x, dy = py - u.y, dd = Math.hypot(dx, dy), s = UD[u.kind].spd * dt;
  // Watch our progress toward this waypoint (start fresh when it's a new one).
  if (u.wp !== wp) { u.wp = wp; u.sd = dd; u.st = 0; }
  else if (dd < u.sd - STUCK_PROGRESS) { u.sd = dd; u.st = 0; }
  else u.st += dt;
  const last = u.path.length === 1, stuck = u.st >= STUCK_TIME;
  if (dd <= s || (last && stuck && dd <= T / 2)) { u.x = px; u.y = py; u.path.shift(); } // reach it (or hop the last bit)
  else if ((!last && dd <= ARRIVE) || stuck) u.path.shift();             // close enough, or stuck: give up on it
  else { u.x += dx / dd * s; u.y += dy / dd * s; }                      // walk toward it
  if (Math.abs(dx - dy) > 1) u.face = dx - dy < 0 ? -1 : 1; u.mv = true;
}

// The last few pixels to a building: when a unit's path has run out (it is on
// a tile next to the building) but it is still not close enough, walk straight
// toward the nearest point of the building. nudge() keeps it off blocked tiles.
function approach(u: Unit, b: Building, dt: number): void {
  const nx = Math.max(b.x * T, Math.min((b.x + b.w) * T, u.x)), ny = Math.max(b.y * T, Math.min((b.y + b.h) * T, u.y));
  const dx = nx - u.x, dy = ny - u.y, d = Math.hypot(dx, dy); if (d < 1) return;
  const s = UD[u.kind].spd * dt; nudge(u, dx / d * s, dy / d * s); faceTo(u, nx, ny); u.mv = true;
}

// Pushes overlapping units apart a little each tick.
export function separate(): void {
  const units = G.units, n = units.length;
  for (let i = 0; i < n; i++) {
    const a = units[i];
    for (let j = i + 1; j < n; j++) {
      const b = units[j]; let dx = b.x - a.x, dy = b.y - a.y; const d2 = dx * dx + dy * dy;
      if (d2 >= 169) continue; if (d2 < .01) { dx = rnd() - .5; dy = rnd() - .5; }
      const d = Math.max(.1, Math.sqrt(d2)), p = (13 - d) * .25, nx = dx / d * p, ny = dy / d * p;
      const wa = a.work ? .2 : 1, wb = b.work ? .2 : 1; nudge(a, -nx * wa, -ny * wa); nudge(b, nx * wb, ny * wb);
    }
  }
}

function nudge(u: Unit, dx: number, dy: number): void {
  const nx = u.x + dx, ny = u.y + dy;
  if (free(tl(nx), tl(u.y))) u.x = nx;
  if (free(tl(u.x), tl(ny))) u.y = ny;
}
