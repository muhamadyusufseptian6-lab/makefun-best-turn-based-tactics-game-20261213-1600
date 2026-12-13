// Pure battle rules: no DOM, no canvas. The browser game and the headless
// autopilot both drive these exact functions, so tested rules are played rules.
import { CLASSES, FOES, COMPANY, FOE_NAMES, TERRAIN, COLS, ROWS, TOLL_EVERY, HARMONY_HEAL, DISCORD_HURT } from './config.js';
import { MISSIONS } from './maps.js';
import { clamp, manhattan } from './random.js';

export const statsOf = (u) => (u.side === 'P' ? CLASSES[u.cls] : FOES[u.cls]);
export const key = (x, y) => x + ',' + y;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const terrainAt = (b, x, y) => TERRAIN[b.grid[y][x]] || TERRAIN['.'];
export const unitAt = (b, x, y) => b.units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
export const alive = (b, side) => b.units.filter((u) => u.side === side && u.hp > 0);
export const adjacentAllies = (b, u) =>
  b.units.filter((o) => o !== u && o.hp > 0 && o.side === u.side && manhattan(o, u) === 1);

let nextId = 1;
function makeUnit(side, cls, name, x, y, boss = false) {
  const st = side === 'P' ? CLASSES[cls] : FOES[cls];
  const hp = boss ? st.hp + 14 : st.hp;
  return {
    id: nextId++, side, cls, name, x, y, hp, maxHp: hp, boss,
    acted: false, movedTiles: 0, cd: 0, kills: 0,
    status: { pin: 0, vanish: 0, guard: 0, sunder: 0 },
    flash: 0, lunge: 0, fade: 0,
  };
}

export function createBattle(missionIdx, rng) {
  const m = MISSIONS[missionIdx];
  const units = [];
  m.company.forEach(([x, y], i) => units.push(makeUnit('P', COMPANY[i].cls, COMPANY[i].name, x, y)));
  m.foes.forEach(([cls, x, y, bossName], i) => {
    const u = makeUnit('E', cls, bossName || FOE_NAMES[(missionIdx * 3 + i) % FOE_NAMES.length], x, y, !!bossName);
    u.hp = u.maxHp = u.maxHp + (bossName ? 0 : missionIdx); // the host hardens as the campaign climbs
    units.push(u);
  });
  return {
    missionIdx, mission: m, grid: m.grid, units, rng,
    turn: 1, phase: 'player', over: null, // over: 'win' | 'lose'
    log: [`${m.name} — ${m.objectiveText}.`],
    stats: { damageDealt: 0, damageTaken: 0, heals: 0, tolls: 0 },
  };
}

export const movePoints = (u) => (u.status.pin > 0 ? 0 : statsOf(u).move);

// Dijkstra over terrain costs. Enemies block passage; allies may be passed but not stopped on.
export function moveRange(b, u) {
  const budget = movePoints(u);
  const dist = new Map([[key(u.x, u.y), 0]]);
  const prev = new Map();
  const queue = [[0, u.x, u.y]];
  while (queue.length) {
    queue.sort((a, c) => a[0] - c[0]);
    const [d, x, y] = queue.shift();
    if (d > dist.get(key(x, y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!inBounds(nx, ny)) continue;
      const t = terrainAt(b, nx, ny);
      if (!isFinite(t.cost)) continue;
      const occ = unitAt(b, nx, ny);
      if (occ && occ.side !== u.side) continue;
      const nd = d + t.cost;
      if (nd > budget) continue;
      if (nd < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), nd);
        prev.set(key(nx, ny), key(x, y));
        queue.push([nd, nx, ny]);
      }
    }
  }
  const stops = new Map();
  for (const [k, d] of dist) {
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(b, x, y);
    if (!occ || occ === u) stops.set(k, d);
  }
  return { stops, prev };
}

export function pathTo(range, u, x, y) {
  const path = [];
  let k = key(x, y);
  while (k && k !== key(u.x, u.y)) {
    const [px, py] = k.split(',').map(Number);
    path.unshift({ x: px, y: py });
    k = range.prev.get(k);
  }
  return path;
}

export function rangeOf(b, u, from = u) {
  const st = statsOf(u);
  let [lo, hi] = st.rng;
  if (u.cls === 'ranger' && terrainAt(b, from.x, from.y).high) hi += 1;
  return [lo, hi];
}

export const inRange = (b, u, target, from = u) => {
  const [lo, hi] = rangeOf(b, u, from);
  const d = manhattan(from, target);
  return d >= lo && d <= hi;
};

// Tiles a unit could strike from anywhere it can move to (the red threat wash).
export function threatTiles(b, u) {
  const { stops } = moveRange(b, u);
  const [lo, hi] = rangeOf(b, u);
  const out = new Set();
  for (const k of stops.keys()) {
    const [x, y] = k.split(',').map(Number);
    for (let dx = -hi; dx <= hi; dx++)
      for (let dy = -hi; dy <= hi; dy++) {
        const d = Math.abs(dx) + Math.abs(dy);
        if (d < lo || d > hi || !inBounds(x + dx, y + dy)) continue;
        out.add(key(x + dx, y + dy));
      }
  }
  return out;
}

function formationBonus(b, u) {
  return Math.min(10, adjacentAllies(b, u).length * 5);
}

function isBackstab(b, att, def) {
  if (att.cls !== 'shade') return false;
  const dx = Math.sign(def.x - att.x), dy = Math.sign(def.y - att.y);
  const behind = unitAt(b, def.x + dx, def.y + dy);
  return !!behind && behind.side === att.side;
}

// One strike's numbers, before dice. opts: {movedTiles, abilityMult, ignoreTerrainDef, bonusDmg}
export function strikeNumbers(b, att, def, opts = {}) {
  const a = statsOf(att), d = statsOf(def);
  const tDef = opts.ignoreTerrainDef ? 0 : terrainAt(b, def.x, def.y).def;
  const tEvade = terrainAt(b, def.x, def.y).evade;
  let atk = a.atk + (opts.bonusDmg || 0);
  if (att.cls === 'lancer') atk += Math.min(4, opts.movedTiles ?? att.movedTiles);
  if (att.cls === 'ranger' && terrainAt(b, att.x, att.y).high) atk += 3;
  if (isBackstab(b, att, def)) atk += 5;
  if (att.status.vanish > 0) atk += 6;
  let defTotal = d.def + tDef + (def.status.guard > 0 ? 4 : 0) - (def.status.sunder > 0 ? 3 : 0);
  const wardenNear = b.units.some((o) => o.hp > 0 && o.cls === 'warden' && o.side === def.side && o !== def && manhattan(o, def) === 1);
  if (wardenNear) defTotal += 2;
  if (a.mag) defTotal = Math.floor(defTotal / 2);
  const dmg = Math.max(1, Math.round((atk - defTotal) * (opts.abilityMult || 1)));
  let hit = 88 + (a.skl - d.spd) * 2 - tEvade + formationBonus(b, att);
  if (att.cls === 'ranger' && terrainAt(b, att.x, att.y).high) hit += 15;
  if (def.status.vanish > 0) hit -= 45;
  const crit = clamp(6 + (a.spd - d.spd) * 2 + (a.skl - 7), 0, 40);
  return { dmg, hit: clamp(Math.round(hit), 5, 98), crit, backstab: isBackstab(b, att, def) };
}

// Full exchange forecast: strike, counter (if defender can reach), follow-up (SPD gap 4+).
export function forecast(b, att, def, opts = {}) {
  const first = strikeNumbers(b, att, def, opts);
  const canCounter = def.hp > first.dmg && inRange(b, def, att) && def.status.pin === 0;
  const counter = canCounter ? strikeNumbers(b, def, att) : null;
  const followUp = statsOf(att).spd - statsOf(def).spd >= 4 ? first : null;
  return { first, counter, followUp };
}

function applyDamage(b, source, target, amount, events, label) {
  target.hp = Math.max(0, target.hp - amount);
  target.flash = 1;
  if (source && source.side === 'P') b.stats.damageDealt += amount;
  if (target.side === 'P') b.stats.damageTaken += amount;
  events.push({ type: 'damage', unit: target, amount, label });
  if (target.hp === 0) {
    if (source) source.kills++;
    events.push({ type: 'death', unit: target });
    b.log.push(`${target.name} falls${source ? ' to ' + source.name : ''}.`);
  }
}

function rollStrike(b, att, def, opts, events, label) {
  const n = strikeNumbers(b, att, def, opts);
  att.lunge = 1;
  if (!b.rng.chance(n.hit)) {
    events.push({ type: 'miss', unit: def, label: 'MISS' });
    b.log.push(`${att.name} misses ${def.name}.`);
    return 0;
  }
  const crit = b.rng.chance(n.crit);
  const dmg = crit ? Math.round(n.dmg * 1.6) : n.dmg;
  applyDamage(b, att, def, dmg, events, crit ? 'CRIT ' + dmg : String(dmg));
  b.log.push(`${att.name} hits ${def.name} for ${dmg}${crit ? ' (critical!)' : ''}.`);
  if (att.status.vanish > 0) att.status.vanish = 0;
  return dmg;
}

// Resolve a full attack action. Returns animation events for the renderer.
export function resolveAttack(b, att, def, opts = {}) {
  const events = [];
  rollStrike(b, att, def, opts, events, 'strike');
  if (def.hp > 0 && inRange(b, def, att) && def.status.pin === 0) {
    rollStrike(b, def, att, {}, events, 'counter');
  }
  if (att.hp > 0 && def.hp > 0 && statsOf(att).spd - statsOf(def).spd >= 4) {
    rollStrike(b, att, def, opts, events, 'follow');
  }
  att.acted = true;
  checkEnd(b);
  return events;
}

// Signature abilities. target is a unit (or a tile {x,y} for Ember Nova).
export function resolveAbility(b, u, target) {
  const events = [];
  const cls = u.cls;
  if (cls === 'warden') {
    for (const o of [u, ...adjacentAllies(b, u)]) {
      o.status.guard = 1;
      events.push({ type: 'buff', unit: o, label: 'GUARD' });
    }
    b.log.push(`${u.name} raises the Bulwark.`);
  } else if (cls === 'lancer') {
    const dx = Math.sign(target.x - u.x), dy = Math.sign(target.y - u.y);
    rollStrike(b, u, target, { ignoreTerrainDef: true, abilityMult: 1.15 }, events, 'thrust');
    const behind = unitAt(b, target.x + dx, target.y + dy);
    if (behind && behind.side !== u.side) {
      rollStrike(b, u, behind, { ignoreTerrainDef: true, abilityMult: 1.15 }, events, 'thrust');
    }
    b.log.push(`${u.name} drives the Piercing Thrust through.`);
  } else if (cls === 'arcanist') {
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const o = unitAt(b, target.x + dx, target.y + dy);
      if (o && o.side !== u.side) {
        const resist = Math.floor((statsOf(o).def + terrainAt(b, o.x, o.y).def) / 2);
        applyDamage(b, u, o, Math.max(2, 11 - resist), events, 'NOVA');
      }
    }
    events.push({ type: 'nova', x: target.x, y: target.y });
    b.log.push(`${u.name} calls the Ember Nova down.`);
  } else if (cls === 'ranger') {
    const dealt = rollStrike(b, u, target, { abilityMult: 0.6 }, events, 'pin');
    if (dealt > 0 && target.hp > 0 && !target.boss) {
      target.status.pin = 1;
      events.push({ type: 'buff', unit: target, label: 'PINNED' });
    }
    b.log.push(`${u.name} pins ${target.name} to the earth.`);
  } else if (cls === 'mender') {
    const healed = Math.min(13, target.maxHp - target.hp);
    target.hp += healed;
    target.status.pin = 0; target.status.sunder = 0;
    b.stats.heals += healed;
    events.push({ type: 'heal', unit: target, amount: healed, label: '+' + healed });
    b.log.push(`${u.name} renews ${target.name} (+${healed} HP).`);
  } else if (cls === 'shade') {
    u.status.vanish = 2;
    events.push({ type: 'buff', unit: u, label: 'VANISH' });
    b.log.push(`${u.name} is simply not there anymore.`);
  } else if (cls === 'hexer') {
    target.status.sunder = 2;
    events.push({ type: 'buff', unit: target, label: 'SUNDERED' });
    b.log.push(`${u.name} pronounces ${target.name} backwards.`);
  } else if (cls === 'brute') {
    for (const o of b.units.filter((o) => o.hp > 0 && o.side !== u.side && manhattan(o, u) === 1)) {
      applyDamage(b, u, o, 7, events, 'SLAM');
    }
    events.push({ type: 'nova', x: u.x, y: u.y });
    b.log.push(`${u.name} slams the church door down.`);
  }
  u.cd = 3;
  u.acted = true;
  checkEnd(b);
  return events;
}

// Which targets an ability may pick, as units or tiles. Empty = self/area, fires at once.
export function abilityTargets(b, u) {
  if (u.cd > 0) return null;
  const foes = alive(b, u.side === 'P' ? 'E' : 'P');
  switch (u.cls) {
    case 'warden': case 'shade': case 'brute': return [];
    case 'lancer': return foes.filter((f) => manhattan(u, f) === 1);
    case 'ranger': return foes.filter((f) => inRange(b, u, f));
    case 'hexer': return foes.filter((f) => manhattan(u, f) >= 2 && manhattan(u, f) <= 3);
    case 'mender':
      return alive(b, u.side).filter((a) => manhattan(u, a) <= 2 && (a.hp < a.maxHp || a.status.pin > 0 || a.status.sunder > 0));
    case 'arcanist': {
      const tiles = [];
      for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
        const d = manhattan(u, { x, y });
        if (d >= 2 && d <= 3) tiles.push({ x, y, tile: true });
      }
      return tiles;
    }
    default: return null;
  }
}

export function checkEnd(b) {
  if (b.over) return b.over;
  const foes = alive(b, 'E'), company = alive(b, 'P');
  if (company.length === 0) b.over = 'lose';
  else if (b.mission.objective === 'boss' && !foes.some((f) => f.boss)) b.over = 'win';
  else if (b.mission.objective === 'rout' && foes.length === 0) b.over = 'win';
  else if (b.mission.objective === 'seize') {
    const onFort = company.some((u) => b.grid[u.y][u.x] === 'T');
    if (onFort && b.phase === 'player' && b.seizeArmed) b.over = 'win';
    else if (foes.length === 0) b.over = 'win';
  }
  return b.over;
}

// Start-of-phase upkeep: cooldowns, status ticks, fort/mender healing, the toll.
export function beginPhase(b, side) {
  const events = [];
  if (side === 'E' && b.mission.reinforcements) {
    for (const wave of b.mission.reinforcements) {
      if (wave.turn !== b.turn || wave.done) continue;
      wave.done = true;
      for (const [cls, x, y] of wave.foes) {
        let spot = { x, y };
        if (unitAt(b, x, y)) {
          spot = [[x - 1, y], [x, y - 1], [x, y + 1], [x - 1, y - 1], [x - 1, y + 1]]
            .filter(([sx, sy]) => inBounds(sx, sy) && !unitAt(b, sx, sy) && isFinite(terrainAt(b, sx, sy).cost))
            .map(([sx, sy]) => ({ x: sx, y: sy }))[0];
        }
        if (!spot) continue;
        const u = makeUnit('E', cls, FOE_NAMES[(b.units.length * 5) % FOE_NAMES.length], spot.x, spot.y);
        u.hp = u.maxHp = u.maxHp + b.missionIdx;
        b.units.push(u);
        events.push({ type: 'spawn', unit: u, label: 'ARRIVES' });
      }
      b.log.push('More of the hollow host pour in!');
    }
  }
  b.phase = side === 'P' ? 'player' : 'enemy';
  for (const u of alive(b, side)) {
    u.acted = false; u.movedTiles = 0;
    if (u.cd > 0) u.cd--;
    if (u.status.guard > 0) u.status.guard--;
    if (u.status.sunder > 0) u.status.sunder--;
    const t = terrainAt(b, u.x, u.y);
    if (t.heal && u.hp < u.maxHp) {
      const h = Math.min(t.heal, u.maxHp - u.hp);
      u.hp += h;
      events.push({ type: 'heal', unit: u, amount: h, label: '+' + h });
    }
  }
  if (side === 'P') {
    const mender = alive(b, 'P').find((u) => u.cls === 'mender');
    if (mender) for (const o of adjacentAllies(b, mender)) {
      if (o.hp < o.maxHp) {
        const h = Math.min(2, o.maxHp - o.hp);
        o.hp += h;
        events.push({ type: 'heal', unit: o, amount: h, label: '+' + h });
      }
    }
    b.seizeArmed = true;
    if (b.turn % TOLL_EVERY === 0) events.push(...tollTheBell(b));
  }
  // Pin roots the victim for its next own phase, then lifts.
  for (const u of alive(b, side)) {
    if (u.status.pin === 0.5) u.status.pin = 0;
    else if (u.status.pin === 1) u.status.pin = 0.5;
  }
  // Vanish fades across the opposing phase, so the +6 strike survives to its owner's turn.
  for (const u of alive(b, side === 'P' ? 'E' : 'P')) if (u.status.vanish > 0) u.status.vanish--;
  checkEnd(b);
  return events;
}

export function tollTheBell(b) {
  const events = [{ type: 'toll' }];
  b.stats.tolls++;
  b.log.push('THE NINTH BELL TOLLS — harmony mends, discord wounds.');
  for (const u of b.units.filter((u) => u.hp > 0)) {
    if (adjacentAllies(b, u).length > 0) {
      if (u.hp < u.maxHp) {
        const h = Math.min(HARMONY_HEAL, u.maxHp - u.hp);
        u.hp += h;
        events.push({ type: 'heal', unit: u, amount: h, label: '+' + h });
      }
    } else {
      applyDamage(b, null, u, DISCORD_HURT, events, '♪-' + DISCORD_HURT);
    }
  }
  checkEnd(b);
  return events;
}

export const tollsIn = (b) => TOLL_EVERY - (b.turn % TOLL_EVERY);
