import { BD, RN, UD } from '../config';
import { $ } from '../dom';
import { afford, capOf, costTxt, popOf } from '../entities/economy';
import { train } from '../entities/buildings';
import { order } from '../entities/orders';
import { bimg } from '../render/buildingArt';
import { iconURL, spr } from '../render/sprites';
import { G, inp } from '../state';
import type { BuildingType, Cost, Unit, UnitKind } from '../types';
import { startAttackMove } from '../input/attackMove';
import { renderGroupButtons } from '../input/controlGroups';
import { toast } from './toast';

// A button in the command panel (also triggered by its hotkey).
export interface Cmd { key: string; icon: string | null; label?: string; name: string; cost?: Cost; desc: string; run: () => void }

export let curCmds: Cmd[] = [];
let cmdSig = '';

const uIcon = (k: UnitKind) => iconURL('u' + k, () => spr(k, 0, 0));
const bIcon = (k: BuildingType) => iconURL('b' + k, () => bimg(k, 0));

// Works out which command buttons fit the current selection.
function buildCmds(): Cmd[] {
  const mine = G.sel.filter(o => o.team === 0), cm: Cmd[] = [];
  if (mine.length && mine.every(o => o.k === 'u')) {
    const us = mine as Unit[];
    if (us.some(u => u.kind === 'villager')) ([['house', 'Q'], ['store', 'W'], ['barracks', 'E']] as [BuildingType, string][]).forEach(([t, key]) => cm.push({
      key, icon: bIcon(t), name: 'Build ' + BD[t].name, cost: BD[t].cost, desc: BD[t].desc,
      run: () => { if (!afford(0, BD[t].cost)) { toast('Not enough wood', 1); return; } G.place = t; if (inp.mouse.type !== 'mouse') toast('Tap the map to place it'); },
    }));
    if (us.some(u => u.kind !== 'villager')) cm.push({ key: 'A', icon: null, label: 'Attack move', name: 'Attack move', desc: 'Then click or tap the map: march there and fight every enemy met on the way.', run: startAttackMove });
    cm.push({ key: 'S', icon: null, label: 'Stop', name: 'Stop', desc: 'Cancel current orders.', run: () => us.forEach(u => order(u, null)) });
  }
  else if (mine.length === 1 && mine[0].k === 'b' && mine[0].done && BD[mine[0].type].train) {
    const b = mine[0];
    BD[b.type].train!.forEach((k, i) => cm.push({ key: 'QWE'[i], icon: uIcon(k), name: 'Train ' + UD[k].name, cost: UD[k].cost, desc: UD[k].desc, run: () => { if (train(b, k)) G.selDirty = 1; } }));
  }
  return cm;
}

// Updates the top bar, the command buttons and the selection panel.
export function refreshUI(): void {
  const r = G.R[0]; $('rf').textContent = '' + Math.floor(r.f); $('rw').textContent = '' + Math.floor(r.w); $('rg').textContent = '' + Math.floor(r.g);
  const pp = popOf(0), pc = capOf(0); $('rp').textContent = pp + '/' + pc; $('rp').style.color = pp >= pc ? '#ff9c8a' : '';
  $('clock').textContent = Math.floor(G.time / 60) + ':' + String(Math.floor(G.time % 60)).padStart(2, '0');
  const sig = G.sel.map(o => o.id + (o.k === 'b' && o.done ? 'd' : '')).join(',');
  if (sig !== cmdSig || G.selDirty) {
    cmdSig = sig; curCmds = buildCmds();
    $('cmds').innerHTML = curCmds.map((c, i) => `<button data-i="${i}" aria-label="${c.name} (${c.key})">${c.icon ? `<img src="${c.icon}" alt="">` : `<span style="font-size:15px">${c.label}</span>`}<kbd>${c.key}</kbd></button>`).join('');
    $('info').innerHTML = curCmds.length ? 'Hover a button for details.' : 'Select a villager to build, or your town center to train more villagers.';
  }
  [...$('cmds').children].forEach((el, i) => { const c = curCmds[i]; el.classList.toggle('no', !!(c && c.cost && !afford(0, c.cost))); });
  G.selDirty = 0; renderSel(); renderGroupButtons();
}

function status(u: Unit): string {
  if (u.carry && u.carry.a) return 'Carrying ' + u.carry.a + ' ' + RN[u.carry.t];
  const o = u.ord; if (!o) return 'Idle';
  switch (o.t) {
    case 'gather': return 'Gathering ' + RN[o.r];
    case 'build': return 'Building';
    case 'attack': return 'Attacking';
    case 'move': return 'Moving';
    case 'amove': return 'Attack-moving';
  }
}

// The panel on the left: details of one selected thing, or a count of many.
function renderSel(): void {
  const el = $('sel'), sel = G.sel; if (!sel.length) { el.innerHTML = '<span class="muted">Nothing selected.</span>'; return; }
  if (sel.length === 1) {
    const o = sel[0], own = o.team === 0 ? '' : ' <span class="muted">(enemy)</span>';
    if (o.k === 'u') {
      const d = UD[o.kind];
      el.innerHTML = `<h3>${d.name}${own}</h3><div class="bar"><i style="width:${o.hp / o.max * 100}%"></i></div>${Math.ceil(o.hp)}/${o.max} hp · attack ${d.atk} · armor ${d.arm}${d.rng > 1 ? ' · range ' + d.rng : ''}<br><span class="muted">${status(o)}</span>`;
    }
    else {
      const d = BD[o.type];
      el.innerHTML = `<h3>${d.name}${own}</h3><div class="bar"><i style="width:${o.hp / o.max * 100}%"></i></div>${Math.ceil(o.hp)}/${o.max} hp${o.done ? '' : ' · <span class="muted">under construction ' + Math.floor(o.prog / d.time * 100) + '%</span>'}${o.team === 0 && o.done && d.train ? '<br><span class="muted">Right-click the map to set a rally point.</span>' : ''}${o.team === 0 && o.q.length ? '<div class="qrow">' + o.q.map((k, i) => `<button data-q="${i}" title="Cancel ${UD[k].name}"><img src="${uIcon(k)}" alt="${UD[k].name}">${i === 0 ? `<span class="pg" style="width:${o.tp / UD[k].time * 100}%"></span>` : ''}</button>`).join('') + '</div>' : ''}`;
    }
    return;
  }
  const cnt: Record<string, number> = {}; sel.forEach(o => { const n = o.k === 'u' ? UD[o.kind].name : BD[o.type].name; cnt[n] = (cnt[n] || 0) + 1; });
  el.innerHTML = `<h3>${sel.length} selected</h3><div class="grp">${Object.entries(cnt).map(([n, c]) => `<span>${c} × ${n}</span>`).join('')}</div>`;
}

// Button clicks, hover help, and cancelling queued units.
export function setupHud(): void {
  $('cmds').addEventListener('click', e => { const b = (e.target as HTMLElement).closest('button'); if (!b) return; const c = curCmds[+b.dataset.i!]; if (c) c.run(); });
  const showInfo = (e: Event) => {
    const b = (e.target as HTMLElement).closest('button'); if (!b) return; const c = curCmds[+b.dataset.i!]; if (!c) return;
    $('info').innerHTML = `<b>${c.name}</b>${c.cost ? ' — ' + costTxt(c.cost) : ''}<br>${c.desc}`;
  };
  $('cmds').addEventListener('pointerover', showInfo); $('cmds').addEventListener('focusin', showInfo);
  $('sel').addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-q]'); if (!b) return; const o = G.sel[0]; if (!o || o.k !== 'b') return; const i = +b.dataset.q!, k = o.q[i];
    if (k === undefined) return; o.q.splice(i, 1); if (i === 0) o.tp = 0; for (const r in UD[k].cost) G.R[0][r as keyof Cost] += UD[k].cost[r as keyof Cost]!; renderSel();
  });
}
