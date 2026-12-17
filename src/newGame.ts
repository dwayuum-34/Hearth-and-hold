import { BASES, MH, MW, T } from './config';
import { cx, cy } from './geometry';
import { addB, addU } from './entities/create';
import { fog } from './map/fog';
import { gen } from './map/generate';
import { paintGround } from './map/ground';
import { center } from './render/camera';
import { ART, berryImg, goldImg, treeImg } from './render/sprites';
import { setSeed } from './rng';
import { G } from './state';
import { cancelAttackMove } from './input/attackMove';
import { clearGroups } from './input/controlGroups';
import { refreshUI } from './ui/hud';

// Starts a fresh game: new random seed, new map, a town center and three
// villagers for each side.
export function reset(): void {
  setSeed((Date.now() % 2147483646) + 1);
  G.units = []; G.blds = []; G.shots = []; G.fx = []; G.pings = []; G.sel = []; G.place = null; G.time = 0; G.over = false; G.nid = 1; G.lastAlert = -99;
  clearGroups(); cancelAttackMove();
  G.R = [{ f: 200, w: 200, g: 100 }, { f: 200, w: 200, g: 100 }];
  G.vis = new Uint8Array(MW * MH); G.exp = new Uint8Array(MW * MH); G.ai = { t: 3, next: 270, size: 3, wave: 0 };
  gen(); ART.TREES = [treeImg(0), treeImg(1), treeImg(2)]; ART.GOLD = goldImg(); ART.BERRY = berryImg(); paintGround();
  BASES.forEach(([bx, by], t) => {
    addB('tc', t, bx - 1, by - 1, true); const s = t ? -1 : 1;
    [[2, -1], [2, 1], [-1, 2]].forEach(([i, j]) => addU('villager', t, (bx + i * s) * T + T / 2, (by + j * s) * T + T / 2));
  });
  fog(); const tc = G.blds[0]; center(cx(tc), cy(tc)); G.selDirty = 1; refreshUI();
}
