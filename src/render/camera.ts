import { ISH, ISW } from '../config';
import { cv, mm } from '../dom';
import { fromIso, isoX, isoY } from '../geometry';
import { G } from '../state';

// Matches the canvas pixel size to its on-screen size (sharp on high-DPI screens).
export function resize(): void {
  G.dpr = Math.min(2, window.devicePixelRatio || 1); const r = cv.getBoundingClientRect(); G.cw = r.width; G.ch = r.height;
  cv.width = Math.round(G.cw * G.dpr); cv.height = Math.round(G.ch * G.dpr);
  const m = mm.getBoundingClientRect(); mm.width = Math.round(m.width * G.dpr); mm.height = Math.round(m.height * G.dpr); G.mmDirty = 1; clampCam();
}

// Keeps the camera from scrolling too far off the map.
export function clampCam(): void {
  const vw = G.cw / G.Z, vh = G.ch / G.Z, cam = G.cam;
  cam.x = Math.max(-40, Math.min(ISW - vw + 40, cam.x)); cam.y = Math.max(-90, Math.min(ISH - vh + 40, cam.y));
}

// Centres the camera on a world position.
export function center(x: number, y: number): void {
  G.cam.x = isoX(x, y) - G.cw / G.Z / 2; G.cam.y = isoY(x, y) - G.ch / G.Z / 2; clampCam();
}

// Screen position (CSS pixels in the canvas) -> world position, and back.
export const toW = (x: number, y: number) => fromIso(G.cam.x + x / G.Z, G.cam.y + y / G.Z);
export const toS = (wx: number, wy: number) => ({ x: (isoX(wx, wy) - G.cam.x) * G.Z, y: (isoY(wx, wy) - G.cam.y) * G.Z });
