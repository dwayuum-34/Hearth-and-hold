import { BD, RN } from '../config';
import { G } from '../state';
import type { Cost, ResKey } from '../types';

const keys = (c: Cost) => Object.keys(c) as ResKey[];

export const afford = (t: number, c: Cost) => keys(c).every(k => G.R[t][k] >= c[k]!);
export const pay = (t: number, c: Cost) => { for (const k of keys(c)) G.R[t][k] -= c[k]!; };
export const costTxt = (c: Cost) => keys(c).map(k => c[k] + ' ' + RN[k]).join(', ');
export const popOf = (t: number) => G.units.reduce((n, u) => n + (u.team === t ? 1 : 0), 0);
export const capOf = (t: number) => Math.min(100, G.blds.reduce((n, b) => n + (b.team === t && b.done && BD[b.type].pop ? BD[b.type].pop! : 0), 0));
