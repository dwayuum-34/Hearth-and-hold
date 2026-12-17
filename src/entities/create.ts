import { BD, UD } from '../config';
import { I } from '../geometry';
import { G } from '../state';
import type { Building, BuildingType, Unit, UnitKind } from '../types';

// Adds a building and marks its tiles as blocked. done=false means it still
// needs villagers to build it.
export function addB(type: BuildingType, team: number, x: number, y: number, done: boolean): Building {
  const d = BD[type];
  const b: Building = { id: G.nid++, k: 'b', type, team, x, y, w: d.w, h: d.h, hp: done ? d.hp : 1, max: d.hp, done, prog: done ? d.time : 0, q: [], tp: 0, cool: 0, rally: null, seen: team === 0 };
  G.blds.push(b); for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) G.blk[I(x + i, y + j)] = 1; G.mmDirty = 1; return b;
}

export function addU(kind: UnitKind, team: number, x: number, y: number): Unit {
  const u: Unit = { id: G.nid++, k: 'u', kind, team, x, y, hp: UD[kind].hp, max: UD[kind].hp, ord: null, path: [], rp: 0, carry: null, cool: 0, gt: 0, face: 1, mv: false, work: 0, wp: null, sd: 0, st: 0 };
  G.units.push(u); return u;
}
