import type { AIState, BuildingType, Building, Entity, Fx, Ping, Resource, Shot, Stock, Unit } from './types';

// G holds the whole live game. Every module imports this one object and reads
// or changes its fields, so they all share the same game.
export interface GameState {
  grid: Uint8Array;               // 1 = water
  blk: Uint8Array;                // 1 = blocked (water, resource, building)
  res: (Resource | null)[];       // resource on each tile, if any
  units: Unit[];
  blds: Building[];
  shots: Shot[];
  fx: Fx[];
  pings: Ping[];
  R: Stock[];                     // resources per team
  vis: Uint8Array;                // tiles the player can see right now
  exp: Uint8Array;                // tiles the player has ever explored
  sel: Entity[];                  // current selection
  place: BuildingType | null;     // building being placed, if any
  time: number;
  paused: boolean;
  over: boolean;
  nid: number;                    // next entity id
  ground: HTMLCanvasElement;      // pre-painted ground image
  ai: AIState;
  lastAlert: number;
  housingWarn: number;
  mmDirty: number;
  selDirty: number;
  cam: { x: number; y: number };
  Z: number;                      // zoom
  dpr: number;                    // device pixel ratio
  cw: number; ch: number;         // canvas size in CSS pixels
}

export const G: GameState = {
  grid: new Uint8Array(0), blk: new Uint8Array(0), res: [],
  units: [], blds: [], shots: [], fx: [], pings: [],
  R: [], vis: new Uint8Array(0), exp: new Uint8Array(0),
  sel: [], place: null, time: 0, paused: false, over: false, nid: 1,
  ground: document.createElement('canvas'),
  ai: { t: 0, next: 0, size: 0, wave: 0 },
  lastAlert: -99, housingWarn: 0, mmDirty: 1, selDirty: 1,
  cam: { x: 0, y: 0 }, Z: 1, dpr: 1, cw: 0, ch: 0,
};

// Live state of the mouse, keyboard and touch input.
export const inp = {
  mouse: { x: 0, y: 0, in: false, type: 'mouse' },
  drag: null as null | { x0: number; y0: number; x1: number; y1: number; add: boolean },
  tdrag: null as null | { x: number; y: number; cx: number; cy: number; moved: boolean },
  keys: {} as Record<string, boolean>,
  lastClick: { t: 0, id: 0 },
  spaceHeld: false,
  midPan: false,
  lastPan: null as null | { x: number; y: number },
  mmDown: false,
  amove: false,                   // waiting for the attack-move click
  idleIx: 0,
};
