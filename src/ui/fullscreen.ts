import { $ } from '../dom';
import { toast } from './toast';

// Browsers keep Ctrl+1-9 for switching tabs. In fullscreen, Chrome and Edge
// let a page "lock" those keys (the Keyboard Lock API) so the game gets them.
type KeyboardLock = { lock?: (codes?: string[]) => Promise<void>; unlock?: () => void };
const keyboard = (navigator as unknown as { keyboard?: KeyboardLock }).keyboard;
const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => 'Digit' + d);

async function toggleFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) { keyboard?.unlock?.(); await document.exitFullscreen(); return; }
    await document.documentElement.requestFullscreen();
    if (keyboard?.lock) await keyboard.lock(DIGITS);
  } catch {
    toast('Fullscreen is not available here', 1);
  }
}

export function setupFullscreen(): void {
  const b = $('bFull');
  if (!document.fullscreenEnabled) { b.hidden = true; return; }
  b.onclick = () => { void toggleFullscreen(); };
  document.addEventListener('fullscreenchange', () => {
    const on = !!document.fullscreenElement;
    b.querySelector('.lg')!.textContent = on ? 'Exit fullscreen' : 'Fullscreen';
    b.querySelector('.sm')!.textContent = on ? 'Exit' : 'Full';
  });
}
