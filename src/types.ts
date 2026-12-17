// Types describe the *shape* of our data. TypeScript checks every use against
// them, so a typo like `unit.hpp` is caught before the game ever runs.

export type ResKey = 'f' | 'w' | 'g';
export type Cost = Partial<Record<ResKey, number>>;
export type Stock = Record<ResKey, number>;
export type UnitKind = 'villager' | 'sword' | 'archer';
export type BuildingType = 'tc' | 'house' | 'store' | 'barracks';

export interface UnitDef {
  name: string; hp: number; atk: number; arm: number; rng: number; rate: number;
  spd: number; sight: number; cost: Cost; time: number; desc: string;
}

export interface BuildingDef {
  name: string; w: number; h: number; hp: number; sight: number;
  pop?: number; drop?: number; train?: UnitKind[];
  atk?: number; rng?: number; rate?: number;
  cost: Cost; time: number; desc: string;
}

export interface Resource { t: ResKey; a: number; v: number }

export interface MoveOrder { t: 'move'; x: number; y: number }
export interface AttackOrder { t: 'attack'; target: Entity; auto?: number; resume?: Entity | null; then?: AMoveOrder }
// Attack-move: march to a tile, fighting any enemy met on the way.
export interface AMoveOrder { t: 'amove'; x: number; y: number }
export interface GatherOrder {
  t: 'gather'; r: ResKey; x: number; y: number; ret?: number; dropId?: number;
  skip?: number[]; // resource tiles this unit found no way to reach
}
export interface BuildOrder { t: 'build'; b: Building; from?: GatherOrder | null }
export type Order = MoveOrder | AttackOrder | GatherOrder | BuildOrder | AMoveOrder;

export interface Unit {
  id: number; k: 'u'; kind: UnitKind; team: number;
  x: number; y: number; hp: number; max: number;
  ord: Order | null; path: [number, number][]; rp: number;
  carry: { t: ResKey; a: number } | null;
  cool: number; gt: number; face: number; mv: boolean; work: number;
  // Watching progress toward the next waypoint, so a blocked unit can't freeze:
  wp: [number, number] | null; // the waypoint being watched
  sd: number;                  // closest the unit has got to it so far
  st: number;                  // seconds without getting closer
}

export interface Building {
  id: number; k: 'b'; type: BuildingType; team: number;
  x: number; y: number; w: number; h: number; hp: number; max: number;
  done: boolean; prog: number; q: UnitKind[]; tp: number; cool: number;
  rally: { x: number; y: number; tx: number; ty: number } | null;
  seen: boolean;
  lp?: number; st?: number; // used by the AI to spot stalled construction
}

export type Entity = Unit | Building;

export interface Shot {
  x: number; y: number; h: number; h0: number; ht: number; a: number;
  tg: Entity; dmg: number; src: Entity; d0?: number; done?: number;
}

export interface Fx { k: 'smoke' | 'puff' | 'txt' | 'mark'; x: number; y: number; t: number; s?: string; c?: string }
export interface Ping { x: number; y: number; t: number }
export interface AIState { t: number; next: number; size: number; wave: number }
export interface Point { x: number; y: number }
