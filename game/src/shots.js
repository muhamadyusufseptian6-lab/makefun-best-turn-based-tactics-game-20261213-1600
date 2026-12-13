// Screenshot scenes (?shot=cover|start|toll|victory): real game states staged
// through the same startMission/selectUnit paths a player uses, so every
// screenshot is the game's own code rendering a reachable moment.
import { moveRange, alive, key } from './rules.js';
import { COLS, ROWS } from './config.js';

function place(api, u, x, y, hp) {
  u.x = x; u.y = y;
  if (hp !== undefined) u.hp = hp;
  const c = api.tileCenterPx(x, y);
  u.px = c.x; u.py = c.y;
}
const byCls = (b, side, cls) => b.units.find((u) => u.side === side && u.cls === cls);
const foesByCls = (b, cls) => b.units.filter((u) => u.side === 'E' && u.cls === cls);

export function setupShot(G, name, api) {
  if (name === 'start') {
    api.startMission(0);
    G.threatOn = true;
    api.refreshThreat();
    api.banner('I. ASHES AT VESKFORD', 'Rout the hollow host — blue moves, red strikes', true);
    return;
  }
  if (name === 'cover') {
    api.startMission(2);
    const b = G.battle;
    b.turn = 4;
    place(api, byCls(b, 'P', 'warden'), 6, 3, 24);
    const lancer = byCls(b, 'P', 'lancer');
    place(api, lancer, 6, 4, 19);
    lancer.movedTiles = 4;
    place(api, byCls(b, 'P', 'arcanist'), 4, 4, 15);
    place(api, byCls(b, 'P', 'ranger'), 1, 1, 21);
    place(api, byCls(b, 'P', 'mender'), 5, 5, 17);
    const shade = byCls(b, 'P', 'shade');
    place(api, shade, 7, 5, 13);
    shade.status.vanish = 2;
    const husks = foesByCls(b, 'husk');
    place(api, husks[0], 7, 4, 9);
    place(api, husks[1], 8, 6, 16);
    const hexers = foesByCls(b, 'hexer');
    place(api, hexers[0], 9, 4, 12);
    place(api, hexers[1], 10, 1, 18);
    const stingers = foesByCls(b, 'stinger');
    place(api, stingers[0], 8, 2, 11);
    place(api, stingers[1], 9, 7, 16);
    place(api, byCls(b, 'E', 'spitter'), 10, 6, 14);
    b.log = [
      'Sera Vane raises the Bulwark.',
      'Wren Hallow hits Old Toll for 9 from the hill.',
      'Mother Ansel renews Pell Quick (+7 HP).',
      'Tomas Rook charges — Momentum +4. Choose the strike!',
    ];
    G.threatOn = true;
    api.refreshThreat();
    api.selectUnit(lancer);
    // Keep the move/attack washes visible behind the forecast: the whole
    // decision — range, threat, numbers — in one frame.
    const { stops } = moveRange(b, lancer);
    G.moveTiles = new Set(stops.keys());
    G.attackTiles = new Set();
    for (const k of G.moveTiles) {
      const [x, y] = k.split(',').map(Number);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS) G.attackTiles.add(key(nx, ny));
      }
    }
    G.mode = 'forecast';
    G.forecastTarget = husks[0];
    G.targetUnits = [husks[0]];
    G.menu = [
      { label: '⚔ STRIKE!', sub: 'Enter', action: 'strike' },
      { label: '← Back', sub: 'Esc', action: 'backToTargets' },
    ];
    G.menuTitle = 'Confirm the strike';
    G.prompt = null;
    G.banner = null;
    api.floaterAt(husks[0], '-9', '#ff8a7a', 26);
    api.floaterAt(byCls(b, 'P', 'warden'), '+3', '#8fe388', 21);
    G.floaters.forEach((f) => { f.t = 0.25; });
    return;
  }
  if (name === 'toll') {
    api.startMission(4);
    const b = G.battle;
    b.turn = 6;
    place(api, byCls(b, 'P', 'warden'), 5, 4, 21);
    place(api, byCls(b, 'P', 'lancer'), 6, 4, 16);
    place(api, byCls(b, 'P', 'arcanist'), 4, 3, 12);
    place(api, byCls(b, 'P', 'ranger'), 2, 2, 18);
    place(api, byCls(b, 'P', 'mender'), 5, 5, 14);
    place(api, byCls(b, 'P', 'shade'), 7, 5, 9);
    const boss = b.units.find((u) => u.boss);
    place(api, boss, 8, 4, 31);
    b.log = [
      'The Bellwether slams the church door down.',
      'Ilya Ember calls the Ember Nova down.',
      'THE NINTH BELL TOLLS — harmony mends, discord wounds.',
    ];
    G.threatOn = true;
    api.refreshThreat();
    api.selectUnit(byCls(b, 'P', 'arcanist'));
    G.tollFlash = 0.85;
    api.banner('THE NINTH BELL TOLLS', 'Harmony mends 3 · Discord wounds 2', true);
    for (const u of alive(b, 'P')) api.floaterAt(u, '+3', '#8fe388', 20);
    api.floaterAt(boss, '-2', '#ff8a7a', 22);
    G.floaters.forEach((f, i) => { f.t = 0.15 + i * 0.05; });
    return;
  }
  if (name === 'victory') {
    api.startMission(4);
    const b = G.battle;
    b.turn = 8;
    b.over = 'win';
    b.stats = { damageDealt: 148, damageTaken: 61, heals: 34, tolls: 2 };
    byCls(b, 'P', 'lancer').kills = 3;
    byCls(b, 'P', 'shade').kills = 2;
    G.lastGrade = 'S';
    G.mvp = 'Tomas Rook (3 felled)';
    G.screen = 'victory';
    G.banner = null;
    return;
  }
}
