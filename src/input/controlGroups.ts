import { $ } from '../dom';
import { cx, cy } from '../geometry';
import { center } from '../render/camera';
import { G } from '../state';
import type { Entity, Point } from '../types';
import { toast } from '../ui/toast';

// Control groups: save a selection under a number (1-9) and get it back later.
// groups[n] is the list of things in group n. Index 0 is unused.
const groups: Entity[][] = Array.from({ length: 10 }, () => []);
let lastNum = 0, lastTime = 0;
const DOUBLE_TAP_MS = 350;

// Forget all groups (used when a new game starts).
export function clearGroups(): void { for (const g of groups) g.length = 0; }

// The living members of group n (dead ones are dropped).
export function groupMembers(n: number): Entity[] {
  groups[n] = groups[n].filter(o => o.hp > 0);
  return groups[n];
}

// Ctrl+number or Shift+number: save your own selected units/buildings as group n.
export function assignGroup(n: number): void {
  const mine = G.sel.filter(o => o.team === 0);
  if (!mine.length) { toast('Select your units first'); return; }
  groups[n] = mine.slice();
  toast(`Group ${n}: ${mine.length} selected`);
  G.selDirty = 1;
}

// Number key (or group button): select group n. Twice quickly: jump the camera there.
export function selectGroup(n: number): void {
  const members = groupMembers(n);
  if (!members.length) return;
  const now = performance.now();
  if (lastNum === n && now - lastTime < DOUBLE_TAP_MS) {
    const c = groupCenter(members);
    center(c.x, c.y);
  }
  G.sel = members.slice(); G.selDirty = 1;
  lastNum = n; lastTime = now;
}

// EXERCISE: return the middle point of the group, so a double-tap centers
// the camera on the whole group instead of on one member.
//
// Hint 1: "the middle" is the average position: add up every member's x and
//         divide by how many members there are; do the same for y.
// Hint 2: cx(o) and cy(o) give the center of a unit OR a building, so use
//         them instead of o.x / o.y.
// Hint 3: you need two running totals that start at 0, a `for (const o of
//         members)` loop that adds to them, and `members.length`.
//
// For now it just uses the first member, so the game still works.
export function groupCenter(members: Entity[]): Point {
  return { x: cx(members[0]), y: cy(members[0]) };
}

// The small 1-9 buttons for groups that exist (for touch and mouse).
let sig = '';
export function renderGroupButtons(): void {
  const parts: string[] = [];
  for (let n = 1; n <= 9; n++) { const c = groupMembers(n).length; if (c) parts.push(`${n}:${c}`); }
  const s = parts.join(',');
  if (s === sig) return; sig = s;
  $('grps').innerHTML = parts.map(p => { const [n, c] = p.split(':'); return `<button data-g="${n}" aria-label="Control group ${n}, ${c} members">${n}<small>${c}</small></button>`; }).join('');
}

export function setupGroupButtons(): void {
  $('grps').addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-g]');
    if (b) selectGroup(+b.dataset.g!);
  });
}
