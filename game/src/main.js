// The Ninth Bell of Veskar — campaign shell and turn flow.
// Rules live in rules.js, brains in ai.js, pixels in render.js/art.js.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, gradeFor, CLASSES, FOES } from './config.js';
import { MISSIONS } from './maps.js';
import {
  createBattle, beginPhase, moveRange, pathTo, inRange, rangeOf, resolveAttack,
  resolveAbility, abilityTargets, threatTiles, unitAt, alive, checkEnd, key,
} from './rules.js';
import { planUnit } from './ai.js';
import { makeRng } from './random.js';
import { draw, unitCenter } from './render.js';
import { attachInput } from './input.js';
import { sfx, toggleMute } from './audio.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const shotName = params.get('shot');

const G = {
  screen: 'title', missionIdx: 0, battle: null, sel: null, mode: 'idle',
  cursor: { x: 1, y: 4 }, hoverUnit: null, hoverButton: null, mouse: null,
  moveTiles: null, attackTiles: null, abilityTiles: null, targetUnits: null,
  pathPreview: null, menu: null, menuTitle: '', prompt: null, forecastTarget: null,
  threatOn: false, threatTiles: null, floaters: [], fx: [], banner: null,
  busy: false, help: false, buttons: [], tollFlash: 0, gen: 0, lastGrade: '',
  mvp: '', campaign: null, abilityMode: false,
};
const sleep = (ms) => new Promise((r) => setTimeout(r, shotName ? 0 : ms));
const tileCenterPx = (x, y) => ({ x: BOARD_X + x * TILE + TILE / 2, y: BOARD_Y + y * TILE + TILE / 2 });

function freshCampaign() {
  return { turns: 0, kills: 0, fallen: 0, damageDealt: 0, heals: 0, tolls: 0, grades: [] };
}
G.campaign = freshCampaign();

function say(msg) { if (status) status.textContent = msg; }
function banner(text, sub = '', bell = false, ms = 1400) {
  G.banner = { text, sub, bell, until: shotName ? Infinity : performance.now() + ms };
}
function floaterAt(unit, text, color, size = 24) {
  const c = unitCenter(unit);
  G.floaters.push({ x: c.x, y: c.y - 34, text, color, size, t: 0 });
}

function startMission(idx) {
  G.gen++;
  G.missionIdx = idx;
  G.battle = createBattle(idx, makeRng(seed + idx * 977));
  for (const u of G.battle.units) { const c = tileCenterPx(u.x, u.y); u.px = c.x; u.py = c.y; }
  G.screen = 'battle';
  G.sel = null; G.mode = 'idle'; G.menu = null; G.prompt = null;
  G.moveTiles = G.attackTiles = G.abilityTiles = G.targetUnits = null;
  G.forecastTarget = null; G.busy = false; G.floaters = []; G.fx = [];
  refreshThreat();
  banner(G.battle.mission.name, G.battle.mission.objectiveText, true, 1700);
  say(`${G.battle.mission.name}. ${G.battle.mission.intro}`);
  const first = alive(G.battle, 'P')[0];
  if (first) selectUnit(first);
}

function refreshThreat() {
  if (!G.battle) return;
  const set = new Set();
  for (const foe of alive(G.battle, 'E')) for (const k of threatTiles(G.battle, foe)) set.add(k);
  G.threatTiles = set;
}

function attackReachTiles(b, u, stops) {
  const [lo, hi] = rangeOf(b, u);
  const out = new Set();
  for (const k of stops) {
    const [x, y] = k.split(',').map(Number);
    for (let dx = -hi; dx <= hi; dx++) for (let dy = -hi; dy <= hi; dy++) {
      const d = Math.abs(dx) + Math.abs(dy);
      const nx = x + dx, ny = y + dy;
      if (d >= lo && d <= hi && nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS) out.add(key(nx, ny));
    }
  }
  return out;
}

function selectUnit(u) {
  G.sel = u;
  G.cursor = { x: u.x, y: u.y };
  G.menu = null; G.forecastTarget = null; G.targetUnits = null; G.abilityTiles = null;
  if (u.side === 'P' && !u.acted && G.battle.phase === 'player' && !G.busy) {
    G.mode = 'move';
    const { stops } = moveRange(G.battle, u);
    G.moveTiles = new Set(stops.keys());
    G.attackTiles = attackReachTiles(G.battle, u, G.moveTiles);
    G.prompt = `${u.name}: click a blue tile to move`;
  } else {
    G.mode = 'idle';
    G.moveTiles = G.attackTiles = null;
    G.prompt = u.side === 'E' ? `${u.name} of the hollow host` : `${u.name} has acted — Tab for the next`;
  }
  sfx.select();
}

function clearSelection(prompt = null) {
  G.sel = null; G.mode = 'idle'; G.menu = null;
  G.moveTiles = G.attackTiles = G.abilityTiles = G.targetUnits = null;
  G.forecastTarget = null; G.prompt = prompt;
}

async function animateMove(u, path, gen) {
  for (const step of path) {
    const from = { x: u.px, y: u.py };
    const to = tileCenterPx(step.x, step.y);
    const t0 = performance.now(), dur = shotName ? 0 : 130;
    while (performance.now() - t0 < dur) {
      if (gen !== G.gen) return;
      const k = Math.min(1, (performance.now() - t0) / dur);
      u.px = from.x + (to.x - from.x) * k;
      u.py = from.y + (to.y - from.y) * k;
      await sleep(16);
    }
    u.px = to.x; u.py = to.y;
    u.x = step.x; u.y = step.y;
    sfx.step();
  }
  u.movedTiles = path.length;
}

async function playEvents(events, gen) {
  for (const ev of events) {
    if (gen !== G.gen) return;
    if (ev.type === 'toll') {
      G.tollFlash = 1;
      banner('THE NINTH BELL TOLLS', 'Harmony mends 3 · Discord wounds 2', true, 1500);
      sfx.toll();
      await sleep(750);
    } else if (ev.type === 'nova') {
      G.fx.push({ x: ev.x, y: ev.y, t: 0 });
      sfx.nova();
      await sleep(420);
    } else if (ev.type === 'damage') {
      floaterAt(ev.unit, '-' + ev.amount, ev.label && ev.label.startsWith('CRIT') ? '#ffd24a' : '#ff8a7a',
        ev.label && ev.label.startsWith('CRIT') ? 30 : 24);
      if (ev.label && ev.label.startsWith('CRIT')) sfx.crit(); else sfx.hit();
      await sleep(430);
    } else if (ev.type === 'miss') {
      floaterAt(ev.unit, 'MISS', '#cfd8dc', 20);
      sfx.miss();
      await sleep(360);
    } else if (ev.type === 'heal') {
      floaterAt(ev.unit, ev.label, '#8fe388', 21);
      sfx.heal();
      await sleep(340);
    } else if (ev.type === 'buff') {
      floaterAt(ev.unit, ev.label, '#ffe9a0', 17);
      await sleep(300);
    } else if (ev.type === 'spawn') {
      const c = tileCenterPx(ev.unit.x, ev.unit.y);
      ev.unit.px = c.x; ev.unit.py = c.y;
      floaterAt(ev.unit, 'ARRIVES!', '#ff8a7a', 18);
      await sleep(340);
    } else if (ev.type === 'death') {
      floaterAt(ev.unit, 'FALLEN', '#f2e8d5', 20);
      sfx.death();
      await sleep(520);
    }
  }
  refreshThreat();
}

function openMenu(u) {
  const b = G.battle;
  G.mode = 'menu';
  G.moveTiles = G.attackTiles = null;
  const foesInRange = alive(b, 'E').filter((f) => inRange(b, u, f));
  const targets = abilityTargets(b, u);
  const st = u.side === 'P' ? CLASSES[u.cls] : FOES[u.cls];
  G.menuTitle = `${u.name} — choose an action`;
  G.menu = [];
  if (foesInRange.length) G.menu.push({ label: `⚔ Attack`, sub: `${foesInRange.length} in range`, action: 'attack' });
  if (targets !== null) {
    G.menu.push({ label: `★ ${st.ability}`, sub: 'ready', action: 'ability' });
  }
  G.menu.push({ label: 'Wait', sub: 'end this unit', action: 'wait' });
  G.prompt = null;
}

async function afterUnitAction(gen) {
  clearSelection();
  if (checkEnd(G.battle)) return endBattle(gen);
  const next = alive(G.battle, 'P').find((u) => !u.acted);
  if (next) selectUnit(next);
  else G.prompt = 'All have acted — END TURN [E]';
}

async function doAttack(att, def) {
  const gen = G.gen;
  G.busy = true; G.menu = null; G.targetUnits = null; G.forecastTarget = null; G.mode = 'anim';
  const events = resolveAttack(G.battle, att, def, { movedTiles: att.movedTiles });
  await playEvents(events, gen);
  G.busy = false;
  if (gen === G.gen) afterUnitAction(gen);
}

async function doAbility(u, target) {
  const gen = G.gen;
  G.busy = true; G.menu = null; G.targetUnits = null; G.abilityTiles = null; G.mode = 'anim';
  const events = resolveAbility(G.battle, u, target);
  await playEvents(events, gen);
  G.busy = false;
  if (gen === G.gen) afterUnitAction(gen);
}

function endBattle(gen) {
  const b = G.battle;
  clearSelection();
  if (b.over === 'win') {
    const fallen = b.units.filter((u) => u.side === 'P' && u.hp <= 0).length;
    G.lastGrade = gradeFor(b.turn, fallen, b.mission.par);
    const mvp = [...b.units].filter((u) => u.side === 'P').sort((a, c) => c.kills - a.kills)[0];
    G.mvp = mvp && mvp.kills ? `${mvp.name} (${mvp.kills} felled)` : 'the whole company';
    G.campaign.turns += b.turn;
    G.campaign.kills += b.units.filter((u) => u.side === 'P').reduce((s, u) => s + u.kills, 0);
    G.campaign.fallen += fallen;
    G.campaign.damageDealt += b.stats.damageDealt;
    G.campaign.heals += b.stats.heals;
    G.campaign.tolls += b.stats.tolls;
    G.campaign.grades.push(G.lastGrade);
    G.screen = 'victory';
    sfx.victory();
    say(`Victory in ${b.mission.name}, grade ${G.lastGrade}.`);
  } else {
    G.screen = 'defeat';
    sfx.defeat();
    say('The company falls. Retry the mission.');
  }
}

async function endTurn() {
  const b = G.battle, gen = G.gen;
  if (G.busy || b.phase !== 'player' || b.over) return;
  G.busy = true;
  clearSelection();
  banner('HOST PHASE', 'The hollow host moves…', false, 1000);
  await sleep(650);
  let events = beginPhase(b, 'E');
  await playEvents(events, gen);
  for (const foe of alive(b, 'E')) {
    if (gen !== G.gen || b.over) break;
    if (foe.hp <= 0 || foe.acted) continue;
    G.sel = foe;
    const plan = planUnit(b, foe);
    await animateMove(foe, plan.path, gen);
    if (plan.kind === 'attack' && plan.target.hp > 0) {
      await playEvents(resolveAttack(b, foe, plan.target, { movedTiles: foe.movedTiles }), gen);
    } else if (plan.kind === 'ability') {
      await playEvents(resolveAbility(b, foe, plan.target), gen);
    } else foe.acted = true;
    refreshThreat();
    await sleep(180);
  }
  G.sel = null;
  if (checkEnd(b)) { G.busy = false; return endBattle(gen); }
  b.turn++;
  banner(`TURN ${b.turn} — YOUR PHASE`, b.turn % 3 === 0 ? 'The bell is about to toll…' : '', b.turn % 3 === 0, 1100);
  events = beginPhase(b, 'P');
  await playEvents(events, gen);
  G.busy = false;
  if (checkEnd(b)) return endBattle(gen);
  const first = alive(b, 'P').find((u) => !u.acted);
  if (first) selectUnit(first);
}

const actions = {
  hover(t) {
    if (!G.battle) return;
    G.cursor = t;
    G.hoverUnit = unitAt(G.battle, t.x, t.y);
    if (G.mode === 'move' && G.sel && G.moveTiles && G.moveTiles.has(key(t.x, t.y))) {
      const { prev } = moveRange(G.battle, G.sel);
      G.pathPreview = pathTo({ prev }, G.sel, t.x, t.y);
    } else G.pathPreview = null;
    if (G.mode === 'target' && G.hoverUnit && G.targetUnits && G.targetUnits.includes(G.hoverUnit)) {
      G.forecastTarget = G.hoverUnit;
    }
  },
  async clickTile(t) {
    if (G.screen !== 'battle' || G.busy || G.help) return;
    const b = G.battle;
    if (b.phase !== 'player' || b.over) return;
    const clicked = unitAt(b, t.x, t.y);
    if (G.mode === 'forecast') {
      if (clicked === G.forecastTarget) return doAttack(G.sel, clicked);
      G.mode = 'target'; G.forecastTarget = null; G.prompt = 'Choose a target — click again to strike';
      return;
    }
    if (G.mode === 'target') {
      if (clicked && G.targetUnits.includes(clicked)) {
        G.forecastTarget = clicked; G.mode = 'forecast';
        G.menu = [
          { label: '⚔ STRIKE!', sub: 'Enter', action: 'strike' },
          { label: '← Back', sub: 'Esc', action: 'backToTargets' },
        ];
        G.menuTitle = 'Confirm the strike';
        G.prompt = null;
        sfx.select();
      }
      return;
    }
    if (G.mode === 'ability') {
      if (G.abilityTiles && G.abilityTiles.has(key(t.x, t.y))) {
        const target = G.abilityTargetUnits
          ? G.abilityTargetUnits.find((u) => u.x === t.x && u.y === t.y)
          : { x: t.x, y: t.y, tile: true };
        if (target) return doAbility(G.sel, target);
      }
      return;
    }
    if (G.mode === 'menu') return;
    if (clicked && clicked.side === 'P' && !clicked.acted) return selectUnit(clicked);
    if (G.mode === 'move' && G.sel && G.moveTiles && G.moveTiles.has(key(t.x, t.y))) {
      const u = G.sel, gen = G.gen;
      const { prev } = moveRange(b, u);
      const path = pathTo({ prev }, u, t.x, t.y);
      G.busy = true; G.moveTiles = G.attackTiles = null; G.pathPreview = null; G.prompt = null;
      await animateMove(u, path, gen);
      G.busy = false;
      if (gen !== G.gen) return;
      if (checkEnd(b)) return endBattle(gen);
      openMenu(u);
      return;
    }
    if (clicked) selectUnit(clicked);
  },
  button(id) {
    if (id === 'start') { G.campaign = freshCampaign(); return startMission(0); }
    if (id === 'next') {
      if (G.missionIdx >= MISSIONS.length - 1) { G.screen = 'campaignEnd'; return; }
      return startMission(G.missionIdx + 1);
    }
    if (id === 'retry') return startMission(G.missionIdx);
    if (id === 'restart') { G.campaign = freshCampaign(); return startMission(0); }
    if (id === 'help') { G.help = true; return; }
    if (id === 'closeHelp') { G.help = false; return; }
    if (G.screen !== 'battle' || G.help) return;
    if (id === 'endTurn') return endTurn();
    if (id === 'threat') { G.threatOn = !G.threatOn; refreshThreat(); sfx.select(); return; }
    if (id.startsWith('menu:')) {
      const item = G.menu[Number(id.slice(5))];
      if (!item || G.busy) return;
      const u = G.sel, b = G.battle;
      if (item.action === 'wait') { u.acted = true; return afterUnitAction(G.gen); }
      if (item.action === 'strike') return doAttack(u, G.forecastTarget);
      if (item.action === 'backToTargets') {
        G.mode = 'target'; G.forecastTarget = null; G.menu = null;
        G.prompt = 'Choose a target — click a marked foe';
        return;
      }
      if (item.action === 'attack') {
        G.mode = 'target'; G.menu = null;
        G.targetUnits = alive(b, 'E').filter((f) => inRange(b, u, f));
        G.prompt = 'Choose a target — hover reads the forecast';
        sfx.select();
        return;
      }
      if (item.action === 'ability') {
        const targets = abilityTargets(b, u);
        if (!targets || targets.length === 0) return doAbility(u, null);
        G.mode = 'ability'; G.menu = null;
        if (targets[0].tile) {
          G.abilityTargetUnits = null;
          G.abilityTiles = new Set(targets.map((t) => key(t.x, t.y)));
          G.prompt = 'Choose the nova\u2019s heart (purple)';
        } else {
          G.abilityTargetUnits = targets;
          G.targetUnits = targets;
          G.abilityTiles = new Set(targets.map((t) => key(t.x, t.y)));
          G.prompt = 'Choose the ability target';
        }
        sfx.select();
      }
    }
  },
  key(k) {
    if (k === 'h') { G.help = !G.help; return; }
    if (k === 'm') { say(toggleMute() ? 'Sound off' : 'Sound on'); return; }
    if (G.help) { if (k === 'escape') G.help = false; return; }
    if (G.screen === 'title') { if (k === 'enter' || k === ' ') actions.button('start'); return; }
    if (G.screen === 'victory') { if (k === 'enter' || k === 'n') actions.button('next'); return; }
    if (G.screen === 'defeat') { if (k === 'enter' || k === 'r') actions.button('retry'); return; }
    if (G.screen === 'campaignEnd') { if (k === 'enter') actions.button('restart'); return; }
    if (G.busy) return;
    const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
    if (dirs[k]) {
      G.cursor = {
        x: Math.max(0, Math.min(COLS - 1, G.cursor.x + dirs[k][0])),
        y: Math.max(0, Math.min(ROWS - 1, G.cursor.y + dirs[k][1])),
      };
      actions.hover(G.cursor);
      return;
    }
    if (k === 'enter' || k === ' ') {
      if (G.mode === 'forecast') return doAttack(G.sel, G.forecastTarget);
      return actions.clickTile(G.cursor);
    }
    if (k === 'tab') {
      const ready = alive(G.battle, 'P').filter((u) => !u.acted);
      if (!ready.length) return;
      const i = ready.indexOf(G.sel);
      selectUnit(ready[(i + 1) % ready.length]);
      return;
    }
    if (k === 'e') return endTurn();
    if (k === 't') return actions.button('threat');
    if (k === 'r') return startMission(G.missionIdx);
    if (['1', '2', '3'].includes(k) && G.menu) return actions.button('menu:' + (Number(k) - 1));
    if (k === 'escape') {
      if (G.mode === 'forecast') { G.mode = 'target'; G.forecastTarget = null; G.menu = null; G.prompt = 'Choose a target'; }
      else if (G.mode === 'target' || G.mode === 'ability') {
        G.targetUnits = null; G.abilityTiles = null;
        if (G.sel) openMenu(G.sel);
      } else if (G.mode === 'menu' && G.sel) selectUnit(G.sel);
      else clearSelection('Select a unit — Tab cycles the ready');
    }
  },
};

function resize() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  canvas.width = 1280; canvas.height = 720;
  canvas.style.width = 1280 * scale + 'px';
  canvas.style.height = 720 * scale + 'px';
  canvas.style.left = (innerWidth - 1280 * scale) / 2 + 'px';
  canvas.style.top = (innerHeight - 720 * scale) / 2 + 'px';
  canvas.style.position = 'fixed';
}
addEventListener('resize', resize);
resize();
attachInput(canvas, G, actions);

// Title backdrop: mission V staged behind the card.
G.battle = createBattle(4, makeRng(seed));
for (const u of G.battle.units) { const c = tileCenterPx(u.x, u.y); u.px = c.x; u.py = c.y; }
G.sel = alive(G.battle, 'P')[1];

if (shotName) setupShot(G, shotName, { startMission, selectUnit, tileCenterPx, banner, floaterAt, refreshThreat });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName) {
    for (const f of G.floaters) f.t += dt / 1.15;
    G.floaters = G.floaters.filter((f) => f.t < 1);
    for (const fx of G.fx) fx.t += dt / 0.7;
    G.fx = G.fx.filter((fx) => fx.t < 1);
    if (G.tollFlash > 0) G.tollFlash = Math.max(0, G.tollFlash - dt / 0.9);
  }
  if (G.battle) for (const u of G.battle.units) {
    if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 2.4);
    if (u.lunge > 0) u.lunge = Math.max(0, u.lunge - dt * 3.2);
    if (u.hp <= 0 && u.fade < 1) u.fade = Math.min(1, u.fade + dt * 1.4);
  }
  draw(G, ctx, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
