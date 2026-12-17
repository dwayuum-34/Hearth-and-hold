import type { BuildingDef, BuildingType, ResKey, UnitDef, UnitKind } from './types';

// T: size of one tile in world units. MW x MH: map size in tiles.
// CARRY: how much a villager carries before walking back to drop it off.
export const T = 32, MW = 64, MH = 64, CARRY = 10;

// Isometric projection: each tile is drawn as a diamond HW*2 wide and HH*2 tall.
export const HW = 32, HH = 16, OX = MH * HW, ISW = (MW + MH) * HW, ISH = (MW + MH) * HH;

export const K = '#1b130d'; // outline colour used by all the pixel art

export const TEAM = [
  { c: '#3a7bd5', d: '#204f93', l: '#9cc4ff' },
  { c: '#d64534', d: '#8f2a20', l: '#ff9c8a' },
];

export const UD: Record<UnitKind, UnitDef> = {
  villager: { name: 'Villager', hp: 25, atk: 3, arm: 0, rng: 1, rate: 1.3, spd: 60, sight: 5, cost: { f: 50 }, time: 10, desc: 'Gathers resources and builds.' },
  sword: { name: 'Swordsman', hp: 60, atk: 7, arm: 1, rng: 1, rate: 1.2, spd: 56, sight: 6, cost: { f: 60, g: 20 }, time: 14, desc: 'Tough melee soldier.' },
  archer: { name: 'Archer', hp: 35, atk: 5, arm: 0, rng: 5, rate: 1.6, spd: 62, sight: 7, cost: { w: 25, g: 45 }, time: 16, desc: 'Shoots from 5 tiles away.' },
};

export const BD: Record<BuildingType, BuildingDef> = {
  tc: { name: 'Town Center', w: 3, h: 3, hp: 700, sight: 8, pop: 5, drop: 1, train: ['villager'], atk: 4, rng: 6, rate: 2, cost: { w: 300 }, time: 60, desc: 'Trains villagers, stores resources, shoots arrows.' },
  house: { name: 'House', w: 2, h: 2, hp: 200, sight: 3, pop: 5, cost: { w: 30 }, time: 14, desc: '+5 population.' },
  store: { name: 'Storehouse', w: 2, h: 2, hp: 250, sight: 4, drop: 1, cost: { w: 60 }, time: 16, desc: 'Drop-off point for food, wood and gold.' },
  barracks: { name: 'Barracks', w: 3, h: 3, hp: 450, sight: 5, train: ['sword', 'archer'], cost: { w: 150 }, time: 28, desc: 'Trains swordsmen and archers.' },
};

export const RN: Record<ResKey, string> = { f: 'food', w: 'wood', g: 'gold' };
export const GR: Record<ResKey, number> = { f: .9, w: .75, g: .6 }; // gather rate per second

// Walking: a unit counts as having passed a waypoint on the way once it is
// within ARRIVE world units of it. (The last waypoint must be reached exactly,
// because gathering and building check distances closely.) If a unit gets no
// closer (by at least STUCK_PROGRESS) for STUCK_TIME seconds, for example
// because other units keep pushing it back, it gives up on that waypoint;
// for the last one, it hops onto it if it is within half a tile.
export const ARRIVE = 4, STUCK_TIME = 1, STUCK_PROGRESS = .5;

export const BASES: [number, number][] = [[9, 9], [54, 54]];
