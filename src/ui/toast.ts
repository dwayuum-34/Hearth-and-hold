import { $ } from '../dom';

let toastT = 0;

// Shows a short message at the top of the map. bad=1 shows it in red.
export function toast(m: string, bad?: number): void {
  const t = $('toast'); t.textContent = m; t.className = 'on' + (bad ? ' bad' : '');
  clearTimeout(toastT); toastT = window.setTimeout(() => t.className = bad ? 'bad' : '', 2600);
}
