// Entry point: Vite loads this file from index.html. It wires everything up
// and runs the game loop.
import { order } from './entities/orders';
import { update } from './game';
import { command } from './input/commands';
import { setupGroupButtons } from './input/controlGroups';
import { setupInput } from './input/input';
import { reset } from './newGame';
import { clampCam, resize, toS } from './render/camera';
import { T } from './config';
import { addU } from './entities/create';
import type { UnitKind } from './types';
import { drawMM } from './render/minimap';
import { render } from './render/render';
import { G, inp } from './state';
import { refreshUI, setupHud } from './ui/hud';
import { setupFullscreen } from './ui/fullscreen';
import { setupOverlay } from './ui/overlay';

let uiT = 0;
let last = performance.now();

// Runs every screen refresh (about 60 times a second): simulate, scroll the
// camera, then draw the world, the panels and the minimap.
function loop(now: number): void {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!G.paused && !G.over) {
    update(dt);
    const { keys, mouse } = inp, cam = G.cam;
    const sp = 600 * dt / G.Z; if (keys.ArrowLeft) cam.x -= sp; if (keys.ArrowRight) cam.x += sp; if (keys.ArrowUp) cam.y -= sp; if (keys.ArrowDown) cam.y += sp;
    // edge scrolling with the mouse
    if (mouse.in && mouse.type === 'mouse' && !inp.drag && !inp.spaceHeld && !inp.midPan && document.hasFocus()) {
      const m = 10; if (mouse.x < m) cam.x -= sp; if (mouse.x > G.cw - m) cam.x += sp; if (mouse.y < m) cam.y -= sp; if (mouse.y > G.ch - m) cam.y += sp;
    }
    clampCam();
  }
  render(); uiT -= dt; if (uiT <= 0 || G.selDirty) { uiT = .2; refreshUI(); }
  drawMM(); G.mmDirty = 0;
  requestAnimationFrame(loop);
}

setupInput();
setupHud();
setupOverlay();
setupGroupButtons();
setupFullscreen();
window.addEventListener('resize', resize);
G.paused = true; resize(); reset(); resize(); requestAnimationFrame(loop);

// Debug hook used by automated tests (and handy in the browser console).
(window as unknown as { __g: unknown }).__g = {
  get units() { return G.units; }, get blds() { return G.blds; }, get R() { return G.R; }, get time() { return G.time; },
  update, order, command, setPaused: (v: boolean) => G.paused = v,
  // extra helpers for automated play-tests
  get sel() { return G.sel; }, get cam() { return { ...G.cam }; },
  toScreen: (x: number, y: number) => toS(x, y),
  addUnit: (kind: UnitKind, team: number, tx: number, ty: number) => addU(kind, team, tx * T + T / 2, ty * T + T / 2),
};
