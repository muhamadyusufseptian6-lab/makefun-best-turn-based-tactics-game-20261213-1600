// Both brains: the hollow host's turn, and a greedy autopilot that plays the
// company for balance testing. Same scoring shape, opposite loyalties.
import {
  alive, moveRange, pathTo, inRange, forecast, resolveAttack, resolveAbility,
  abilityTargets, terrainAt, adjacentAllies, checkEnd, key,
} from './rules.js';
import { manhattan } from './random.js';

const foesOf = (b, u) => alive(b, u.side === 'P' ? 'E' : 'P');
const friendsOf = (b, u) => alive(b, u.side);

// Expected value of attacking `def` from tile (x,y): damage dealt, kills, minus counter risk.
function attackValue(b, u, def, x, y, movedTiles) {
  const ghost = { ...u, x, y, movedTiles };
  const f = forecast(b, ghost, def, { movedTiles });
  let v = (f.first.dmg * f.first.hit) / 100;
  if (f.followUp) v += (f.followUp.dmg * f.followUp.hit) / 100;
  if (f.first.dmg >= def.hp) v += 14 + def.maxHp * 0.3; // a kill is worth a fortune
  if (f.counter) v -= ((f.counter.dmg * f.counter.hit) / 100) * (f.counter.dmg >= u.hp ? 2.2 : 0.7);
  if (def.boss) v += 4;
  return v;
}

// Danger of standing on (x,y): foes who could reach and hit there next phase.
function dangerAt(b, u, x, y) {
  let danger = 0;
  for (const f of foesOf(b, u)) {
    const reach = (f.status.pin > 0 ? 0 : 4) + 3;
    if (manhattan(f, { x, y }) <= reach + 2) danger += 1.2;
  }
  danger -= terrainAt(b, x, y).def * 0.8;
  return danger;
}

// Plan one unit's whole action: {path, dest, kind:'attack'|'ability'|'wait', target}
export function planUnit(b, u) {
  const { stops, prev } = moveRange(b, u);
  const range = { stops, prev };
  let best = null;
  const consider = (score, plan) => { if (!best || score > best.score) best = { score, ...plan }; };

  for (const k of stops.keys()) {
    const [x, y] = k.split(',').map(Number);
    const path = pathTo(range, u, x, y);
    const movedTiles = path.length;
    const dest = { x, y };
    const safety = -dangerAt(b, u, x, y) * (u.hp < u.maxHp * 0.4 ? 1.6 : 0.55);
    const harmony = adjacentAllies(b, { ...u, x, y }).length > 0 ? 1.5 : 0;

    // Attacks from here.
    for (const def of foesOf(b, u)) {
      if (inRange(b, u, def, dest)) {
        consider(attackValue(b, u, def, x, y, movedTiles) + safety + harmony,
          { path, dest, kind: 'attack', target: def });
      }
    }
    // Heals.
    if (u.cls === 'mender') {
      for (const a of friendsOf(b, u)) {
        const ax = a === u ? x : a.x, ay = a === u ? y : a.y;
        if (Math.abs(x - ax) + Math.abs(y - ay) <= 2 && a.hp < a.maxHp - 3) {
          consider(9 + (a.maxHp - a.hp) * 0.5 + safety, { path, dest, kind: 'ability', target: a });
        }
      }
    }
    // Ember Nova: best cross.
    if (u.cls === 'arcanist' && u.cd === 0) {
      for (let tx = 0; tx < 12; tx++) for (let ty = 0; ty < 9; ty++) {
        const d = Math.abs(x - tx) + Math.abs(y - ty);
        if (d < 2 || d > 3) continue;
        let hits = 0;
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (foesOf(b, u).some((f) => f.x === tx + dx && f.y === ty + dy)) hits++;
        }
        if (hits >= 2) consider(7 * hits + safety, { path, dest, kind: 'ability', target: { x: tx, y: ty, tile: true } });
      }
    }
    // Pinning shot on a dangerous foe.
    if (u.cls === 'ranger' && u.cd === 0) {
      for (const def of foesOf(b, u)) {
        if (inRange(b, u, def, dest) && !def.boss) {
          consider(attackValue(b, u, def, x, y, movedTiles) * 0.6 + 6 + safety,
            { path, dest, kind: 'ability', target: def });
        }
      }
    }
    // Piercing thrust through a line.
    if (u.cls === 'lancer' && u.cd === 0) {
      for (const def of foesOf(b, u)) {
        if (Math.abs(x - def.x) + Math.abs(y - def.y) === 1) {
          const bx = def.x + Math.sign(def.x - x), by = def.y + Math.sign(def.y - y);
          const behind = foesOf(b, u).some((f) => f.x === bx && f.y === by);
          if (behind) consider(attackValue(b, u, def, x, y, movedTiles) + 8 + safety,
            { path, dest, kind: 'ability', target: def });
        }
      }
    }
    // Advance toward the nearest foe / the fort, preferring company and cover.
    const targets = foesOf(b, u);
    let goalDist = 99;
    for (const f of targets) goalDist = Math.min(goalDist, Math.abs(x - f.x) + Math.abs(y - f.y));
    if (u.side === 'P' && b.mission.objective === 'seize') {
      for (let gx = 0; gx < 12; gx++) for (let gy = 0; gy < 9; gy++)
        if (b.grid[gy][gx] === 'T') goalDist = Math.min(goalDist, Math.abs(x - gx) + Math.abs(y - gy) - 2);
    }
    consider(-goalDist * 1.4 + safety + harmony + terrainAt(b, x, y).def,
      { path, dest, kind: 'wait', target: null });
  }

  // Self abilities when they clearly pay.
  if (u.cd === 0 && u.cls === 'warden' && adjacentAllies(b, u).length >= 2) {
    consider(8, { path: [], dest: { x: u.x, y: u.y }, kind: 'ability', target: null });
  }
  if (u.cd === 0 && u.cls === 'shade' && dangerAt(b, u, u.x, u.y) > 3) {
    consider(7.5, { path: [], dest: { x: u.x, y: u.y }, kind: 'ability', target: null });
  }
  if (u.cd === 0 && u.cls === 'brute') {
    const adj = foesOf(b, u).filter((f) => manhattan(f, u) === 1).length;
    if (adj >= 2) consider(9, { path: [], dest: { x: u.x, y: u.y }, kind: 'ability', target: null });
  }
  if (u.cd === 0 && u.cls === 'hexer') {
    const t = abilityTargets(b, u)?.sort((a, c) => c.def - a.def)[0];
    if (t && b.rng.chance(45)) consider(6.5, { path: [], dest: { x: u.x, y: u.y }, kind: 'ability', target: t });
  }
  return best;
}

// Execute a plan instantly (autopilot / simulation). Returns events.
export function executePlan(b, u, plan) {
  u.x = plan.dest.x; u.y = plan.dest.y;
  u.movedTiles = plan.path.length;
  let events = [];
  if (plan.kind === 'attack' && plan.target.hp > 0) {
    events = resolveAttack(b, u, plan.target, { movedTiles: u.movedTiles });
  } else if (plan.kind === 'ability') {
    events = resolveAbility(b, u, plan.target);
  } else {
    u.acted = true;
  }
  checkEnd(b);
  return events;
}

export function runPhaseInstant(b, side) {
  for (const u of alive(b, side)) {
    if (b.over) break;
    if (u.hp <= 0 || u.acted) continue;
    executePlan(b, u, planUnit(b, u));
  }
}
