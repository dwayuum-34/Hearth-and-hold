import { $, cv } from '../dom';
import { reset } from '../newGame';
import { G } from '../state';
import { toast } from './toast';

let helpHTML = '';

// Shows the victory/defeat card.
export function end(win: boolean): void {
  if (G.over) return; G.over = true; const ov = $('ov'); ov.hidden = false;
  const m = Math.floor(G.time / 60), s = String(Math.floor(G.time % 60)).padStart(2, '0'), wave = G.ai.wave;
  $('ovc').innerHTML = `<h2>${win ? 'Victory!' : 'Your town has fallen'}</h2><p>${win ? 'The red town center lies in ashes. Your village rules the valley.' : 'The red army burned your town center.'} Game time ${m}:${s}. Red sent ${wave} attack wave${wave === 1 ? '' : 's'}.</p><button class="go" id="bAgain">Play again</button>`;
  $('bAgain').onclick = () => { reset(); ov.hidden = true; G.paused = false; };
}

export function togglePause(): void {
  if (G.over) return; if (!$('ov').hidden && G.time === 0) return;
  G.paused = !G.paused; setPauseLabel(); if (G.paused) toast('Paused');
}

// The Pause button shows a word on wide screens and a symbol on phones.
function setPauseLabel(): void {
  const b = $('bPause');
  b.querySelector('.lg')!.textContent = G.paused ? 'Resume' : 'Pause';
  b.querySelector('.sm')!.textContent = G.paused ? '▶' : 'II';
}

function startGame(): void { $('ov').hidden = true; G.paused = false; setPauseLabel(); cv.focus(); }

// Pause, Help and Start buttons.
export function setupOverlay(): void {
  helpHTML = $('ovc').innerHTML;
  $('bPause').onclick = togglePause;
  $('bHelp').onclick = () => {
    if (G.over) return; G.paused = true; $('ovc').innerHTML = helpHTML; const st = $('bStart');
    st.textContent = G.time > 0 ? 'Back to game' : 'Start game'; st.onclick = startGame; $('ov').hidden = false;
  };
  $('bStart').onclick = startGame;
}
