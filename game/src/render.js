// Rendering: board, overlays, side panel, banners, title and end screens.
// The panel is part of the game: forecast, ability text and the toll countdown
// are always readable before a single hit lands.
import { TITLE, PITCH, COLS, ROWS, TILE, BOARD_X, BOARD_Y, TERRAIN } from './config.js';
import { drawTerrain, drawUnitFigure, drawPortrait, drawBell, statsOfUnit } from './art.js';
import { forecast, tollsIn, alive, key, terrainAt } from './rules.js';

export const W = 1280, H = 720;
const PANEL_X = 800, PANEL_W = 464;
const INK = '#f2e8d5', DIM = '#b8a888', GOLD = '#e8c33c', RED = '#e8574a', BLUE = '#57b6e8', GREEN = '#7fc46b';

const tilePx = (x) => BOARD_X + x * TILE;
const tilePy = (y) => BOARD_Y + y * TILE;
export const unitCenter = (u) => ({
  x: u.px ?? tilePx(u.x) + TILE / 2,
  y: u.py ?? tilePy(u.y) + TILE / 2,
});

function text(ctx, str, x, y, size = 15, color = INK, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function panel(ctx, x, y, w, h, fill = 'rgba(28,21,15,0.92)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(232,195,60,0.35)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.stroke();
}
function hpBar(ctx, x, y, w, hp, maxHp, h = 7) {
  ctx.fillStyle = 'rgba(10,8,5,0.8)';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  const frac = Math.max(0, hp / maxHp);
  ctx.fillStyle = frac > 0.5 ? GREEN : frac > 0.25 ? '#e8a13c' : RED;
  ctx.fillRect(x, y, w * frac, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  for (let i = 1; i < maxHp / 5; i++) {
    ctx.beginPath(); ctx.moveTo(x + (w * i * 5) / maxHp, y); ctx.lineTo(x + (w * i * 5) / maxHp, y + h); ctx.stroke();
  }
}
function button(G, ctx, x, y, w, h, id, label, opts = {}) {
  const hot = G.hoverButton === id;
  ctx.fillStyle = opts.primary ? (hot ? '#c9a24a' : '#a87f1e') : hot ? '#4a3a28' : '#33291c';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = opts.primary ? GOLD : 'rgba(232,195,60,0.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 16, opts.primary ? '#1c1408' : INK, 'center', '700');
  G.buttons.push({ x, y, w, h, id });
}

export function draw(G, ctx, time) {
  G.buttons = [];
  // backdrop: dusk gradient + distant rooftops
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241a20'); g.addColorStop(0.55, '#1c1512'); g.addColorStop(1, '#120d0a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(232,161,60,0.10)';
  ctx.beginPath(); ctx.arc(1150, 90, 130, 0, 7); ctx.fill();
  if (G.screen === 'title') return drawTitle(G, ctx, time);
  drawTopBar(G, ctx, time);
  drawBoard(G, ctx, time);
  drawPanel(G, ctx, time);
  drawBottomStrip(G, ctx);
  drawFloaters(G, ctx);
  if (G.banner && time < G.banner.until) drawBanner(G, ctx, time);
  if (G.screen === 'victory' || G.screen === 'defeat' || G.screen === 'campaignEnd') drawEndScreen(G, ctx, time);
  if (G.help) drawHelp(G, ctx);
}

function drawTopBar(G, ctx, time) {
  const b = G.battle;
  ctx.fillStyle = 'rgba(20,14,10,0.95)';
  ctx.fillRect(0, 0, W, 58);
  ctx.strokeStyle = 'rgba(232,195,60,0.4)';
  ctx.beginPath(); ctx.moveTo(0, 58.5); ctx.lineTo(W, 58.5); ctx.stroke();
  drawBell(ctx, 34, 32, 13);
  text(ctx, TITLE, 58, 22, 19, GOLD, 'left', '800');
  text(ctx, PITCH, 58, 43, 12.5, DIM);
  text(ctx, b.mission.name, 560, 22, 17, INK, 'center', '700');
  text(ctx, 'Objective: ' + b.mission.objectiveText, 560, 43, 13, DIM, 'center');
  // phase pill + turn + toll countdown
  const player = b.phase === 'player';
  ctx.fillStyle = player ? '#1e4a66' : '#66241e';
  ctx.beginPath(); ctx.roundRect(806, 10, 196, 38, 9); ctx.fill();
  ctx.strokeStyle = player ? BLUE : RED; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(806, 10, 196, 38, 9); ctx.stroke();
  text(ctx, `${player ? 'YOUR PHASE' : 'HOST PHASE'} · TURN ${b.turn}`, 904, 30, 16, '#fff', 'center', '800');
  const inN = tollsIn(b);
  const tollSoon = inN === 1;
  ctx.fillStyle = tollSoon ? 'rgba(232,195,60,0.25)' : 'rgba(40,30,20,0.9)';
  ctx.beginPath(); ctx.roundRect(1014, 10, 250, 38, 9); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.stroke();
  drawBell(ctx, 1038, 31, 10, tollSoon && Math.sin(time / 160) > 0 ? '#fff0b0' : GOLD);
  text(ctx, inN === 3 ? 'THE BELL TOLLS THIS TURN' : `BELL TOLLS IN ${inN} TURN${inN > 1 ? 'S' : ''}`,
    1168, 30, 14.5, tollSoon ? '#ffe9a0' : INK, 'center', '800');
}

function drawBoard(G, ctx, time) {
  const b = G.battle;
  // frame
  ctx.fillStyle = '#0f0b08';
  ctx.fillRect(BOARD_X - 6, BOARD_Y - 6, COLS * TILE + 12, ROWS * TILE + 12);
  ctx.strokeStyle = 'rgba(232,195,60,0.5)'; ctx.lineWidth = 2;
  ctx.strokeRect(BOARD_X - 6, BOARD_Y - 6, COLS * TILE + 12, ROWS * TILE + 12);
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++)
      drawTerrain(ctx, b.grid[y][x], x, y, tilePx(x), tilePy(y), time);
  // threat wash (enemy reach) under everything else
  if (G.threatOn && G.threatTiles) {
    ctx.fillStyle = 'rgba(232,60,45,0.20)';
    for (const k of G.threatTiles) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillRect(tilePx(x) + 2, tilePy(y) + 2, TILE - 4, TILE - 4);
    }
  }
  // move range (blue) + attack reach from move range (red rim)
  if (G.moveTiles) {
    for (const k of G.moveTiles) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillStyle = 'rgba(70,150,235,0.38)';
      ctx.fillRect(tilePx(x) + 2, tilePy(y) + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(140,200,255,0.75)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(tilePx(x) + 2.5, tilePy(y) + 2.5, TILE - 5, TILE - 5);
    }
  }
  if (G.attackTiles) {
    for (const k of G.attackTiles) {
      const [x, y] = k.split(',').map(Number);
      if (G.moveTiles && G.moveTiles.has(k)) continue;
      ctx.fillStyle = 'rgba(235,80,60,0.30)';
      ctx.fillRect(tilePx(x) + 2, tilePy(y) + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(255,140,120,0.7)';
      ctx.strokeRect(tilePx(x) + 2.5, tilePy(y) + 2.5, TILE - 5, TILE - 5);
    }
  }
  if (G.abilityTiles) {
    for (const k of G.abilityTiles) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillStyle = 'rgba(190,110,230,0.34)';
      ctx.fillRect(tilePx(x) + 2, tilePy(y) + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(220,170,255,0.85)';
      ctx.strokeRect(tilePx(x) + 2.5, tilePy(y) + 2.5, TILE - 5, TILE - 5);
    }
  }
  // path preview dots
  if (G.pathPreview && G.pathPreview.length) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const p of G.pathPreview) {
      ctx.beginPath(); ctx.arc(tilePx(p.x) + 32, tilePy(p.y) + 32, 4, 0, 7); ctx.fill();
    }
  }
  // target markers
  if (G.targetUnits) {
    for (const u of G.targetUnits) {
      const c = unitCenter(u);
      const pulse = 3 + Math.sin(time / 180) * 2;
      ctx.strokeStyle = u.side === 'E' ? RED : GREEN; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(c.x, c.y - 6, 26 + pulse, 0, 7); ctx.stroke();
      ctx.fillStyle = u.side === 'E' ? RED : GREEN;
      ctx.beginPath();
      ctx.moveTo(c.x - 7, c.y - 52 - pulse); ctx.lineTo(c.x + 7, c.y - 52 - pulse); ctx.lineTo(c.x, c.y - 42 - pulse);
      ctx.closePath(); ctx.fill();
    }
  }
  // units, back row first
  const units = [...b.units].filter((u) => u.hp > 0 || u.fade < 1).sort((a, c) => a.y - c.y);
  for (const u of units) {
    const c = unitCenter(u);
    if (G.sel === u) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(c.x, c.y + 24, 27 + Math.sin(time / 200) * 2.5, 10, 0, 0, 7); ctx.stroke();
    }
    drawUnitFigure(ctx, u, c.x, c.y + 24, 1, time);
    if (u.hp > 0) {
      const st = statsOfUnit(u);
      hpBar(ctx, c.x - 22, c.y + 30, 44, u.hp, u.maxHp, 6);
      // class glyph badge
      ctx.fillStyle = u.side === 'P' ? '#1e4a66' : '#66241e';
      ctx.beginPath(); ctx.arc(c.x - 24, c.y - 22, 9, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
      text(ctx, st.glyph, c.x - 24, c.y - 21, 11, '#fff', 'center', '800');
      // status pips
      const pips = [];
      if (u.status.pin > 0) pips.push(['PIN', '#e8a13c']);
      if (u.status.guard > 0) pips.push(['GRD', BLUE]);
      if (u.status.sunder > 0) pips.push(['SUN', '#c86bd8']);
      if (u.status.vanish > 0) pips.push(['VAN', '#9fd8d0']);
      pips.forEach(([label, color], i) => {
        ctx.fillStyle = 'rgba(10,8,5,0.85)';
        ctx.beginPath(); ctx.roundRect(c.x + 8, c.y - 32 + i * 13, 30, 11, 3); ctx.fill();
        text(ctx, label, c.x + 23, c.y - 26 + i * 13, 8.5, color, 'center', '800');
      });
      if (u.boss) text(ctx, '★ BOSS', c.x, c.y - 40, 11, GOLD, 'center', '800');
      if (G.hoverUnit === u || G.sel === u) {
        ctx.fillStyle = 'rgba(10,8,5,0.85)';
        const label = `${u.name} · ${u.hp}/${u.maxHp}`;
        ctx.font = "700 12px Georgia, serif";
        const w = ctx.measureText(label).width + 14;
        ctx.beginPath(); ctx.roundRect(c.x - w / 2, c.y - 66, w, 18, 5); ctx.fill();
        text(ctx, label, c.x, c.y - 56, 12, INK, 'center', '700');
      }
    }
  }
  // cursor brackets
  if (G.cursor && b.phase === 'player' && !G.busy) {
    const px = tilePx(G.cursor.x), py = tilePy(G.cursor.y);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    for (const [cx, cy, dx, dy] of [[px + 3, py + 3, 1, 1], [px + TILE - 3, py + 3, -1, 1], [px + 3, py + TILE - 3, 1, -1], [px + TILE - 3, py + TILE - 3, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * 13, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * 13);
      ctx.stroke();
    }
  }
  // nova flashes
  for (const fx of G.fx || []) {
    const k = fx.t;
    ctx.fillStyle = `rgba(255,140,50,${0.55 * (1 - k)})`;
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      ctx.fillRect(tilePx(fx.x + dx) + 3, tilePy(fx.y + dy) + 3, TILE - 6, TILE - 6);
    }
    ctx.fillStyle = `rgba(255,220,150,${0.8 * (1 - k)})`;
    ctx.beginPath(); ctx.arc(tilePx(fx.x) + 32, tilePy(fx.y) + 32, 14 + k * 40, 0, 7); ctx.fill();
  }
  if (G.tollFlash > 0) {
    ctx.fillStyle = `rgba(255,225,150,${G.tollFlash * 0.22})`;
    ctx.fillRect(BOARD_X, BOARD_Y, COLS * TILE, ROWS * TILE);
    ctx.strokeStyle = `rgba(232,195,60,${G.tollFlash})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(BOARD_X + COLS * TILE / 2, BOARD_Y + ROWS * TILE / 2, (1 - G.tollFlash) * 520 + 60, 0, 7); ctx.stroke();
  }
}

function drawPanel(G, ctx, time) {
  const b = G.battle;
  panel(ctx, PANEL_X, BOARD_Y, PANEL_W, ROWS * TILE);
  const x = PANEL_X + 18, w = PANEL_W - 36;
  let y = BOARD_Y + 16;
  // force counts
  const company = alive(b, 'P'), host = alive(b, 'E');
  text(ctx, `COMPANY ${company.length}/6`, x, y + 8, 14, BLUE, 'left', '800');
  text(ctx, `HOLLOW HOST ${host.length}`, PANEL_X + PANEL_W - 18, y + 8, 14, RED, 'right', '800');
  y += 30;
  ctx.strokeStyle = 'rgba(232,195,60,0.3)';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  y += 12;

  const focus = G.forecastTarget || G.hoverUnit || G.sel;
  if (G.mode === 'forecast' && G.sel && G.forecastTarget) {
    y = drawForecast(G, ctx, x, y, w, time);
  } else if (focus) {
    y = drawUnitCard(G, ctx, focus, x, y, w, time);
  } else {
    text(ctx, 'Select a unit — blue tiles are its move,', x, y + 12, 15, INK);
    text(ctx, 'red tiles where it can strike.', x, y + 34, 15, INK);
    text(ctx, 'Stand together: when the bell tolls,', x, y + 62, 14, GOLD);
    text(ctx, 'allies mend 3 HP, loners take 2.', x, y + 82, 14, GOLD);
    y += 104;
  }

  // action menu / prompt
  y += 8;
  if (G.menu && G.menu.length) {
    text(ctx, G.menuTitle || 'Choose an action', x, y + 8, 14, GOLD, 'left', '800');
    y += 24;
    G.menu.forEach((item, i) => {
      button(G, ctx, x, y, w, 40, 'menu:' + i, `${i + 1}.  ${item.label}`, { primary: i === 0, size: 16 });
      if (item.sub) text(ctx, item.sub, x + w - 12, y + 21, 12.5, DIM, 'right');
      y += 48;
    });
  } else if (G.prompt) {
    ctx.fillStyle = 'rgba(232,195,60,0.12)';
    ctx.beginPath(); ctx.roundRect(x, y, w, 40, 8); ctx.fill();
    text(ctx, G.prompt, x + w / 2, y + 21, 15.5, '#ffe9a0', 'center', '700');
    y += 50;
  }

  // company roster: who stands, who is ready, who is hurt — always in view
  const logY = BOARD_Y + ROWS * TILE - 96;
  if (y + 30 < logY - 16) {
    text(ctx, 'THE COMPANY', x, y + 10, 11.5, DIM, 'left', '800');
    text(ctx, '★ = ability ready', x + w, y + 10, 11.5, DIM, 'right');
    y += 24;
    for (const u of G.battle.units.filter((u) => u.side === 'P')) {
      if (y + 20 > logY - 14) break;
      const st = statsOfUnit(u);
      ctx.fillStyle = u.hp <= 0 ? 'rgba(232,87,74,0.10)' : u.acted ? 'rgba(255,255,255,0.02)' : 'rgba(87,182,232,0.08)';
      ctx.beginPath(); ctx.roundRect(x, y, w, 21, 5); ctx.fill();
      text(ctx, st.glyph, x + 12, y + 11, 12, u.hp <= 0 ? RED : BLUE, 'center', '800');
      text(ctx, u.name, x + 26, y + 11, 13, u.hp <= 0 ? DIM : INK, 'left', '700');
      text(ctx, u.hp <= 0 ? 'FALLEN' : u.acted ? 'acted' : 'ready', x + 168, y + 11, 11.5, u.hp <= 0 ? RED : DIM);
      if (u.cd === 0 && u.hp > 0) text(ctx, '★', x + 216, y + 11, 13, GOLD, 'center', '800');
      hpBar(ctx, x + 236, y + 7, w - 292, Math.max(0, u.hp), u.maxHp, 7);
      text(ctx, `${Math.max(0, u.hp)}/${u.maxHp}`, x + w - 8, y + 11, 11.5, INK, 'right', '700');
      y += 25;
    }
  }

  // battle log
  ctx.strokeStyle = 'rgba(232,195,60,0.3)';
  ctx.beginPath(); ctx.moveTo(x, logY - 8); ctx.lineTo(x + w, logY - 8); ctx.stroke();
  text(ctx, 'BATTLE LOG', x, logY + 4, 11.5, DIM, 'left', '800');
  b.log.slice(-3).forEach((line, i) => {
    text(ctx, line.length > 58 ? line.slice(0, 57) + '…' : line, x, logY + 24 + i * 19, 13.5,
      i === Math.min(2, b.log.length - 1) ? INK : DIM);
  });

  // buttons row
  const by = BOARD_Y + ROWS * TILE + 14;
  button(G, ctx, PANEL_X, by, 148, 44, 'endTurn', 'END TURN  [E]', { primary: b.phase === 'player' && !G.busy, size: 15 });
  button(G, ctx, PANEL_X + 158, by, 148, 44, 'threat', G.threatOn ? 'THREAT: ON [T]' : 'THREAT  [T]', { size: 15 });
  button(G, ctx, PANEL_X + 316, by, 148, 44, 'help', 'HELP  [H]', { size: 15 });
}

function drawUnitCard(G, ctx, u, x, y, w, time) {
  const st = statsOfUnit(u);
  drawPortrait(ctx, u, x + 44, y + 46, 42, time);
  text(ctx, u.name, x + 100, y + 16, 21, INK, 'left', '800');
  text(ctx, `${st.name}${u.boss ? ' · BOSS' : ''} · ${u.side === 'P' ? 'Company' : 'Hollow Host'}`,
    x + 100, y + 40, 14, u.side === 'P' ? BLUE : RED, 'left', '700');
  hpBar(ctx, x + 100, y + 54, w - 172, u.hp, u.maxHp, 11);
  text(ctx, `${u.hp} / ${u.maxHp} HP`, x + w, y + 60, 13, INK, 'right', '800');
  const t = terrainAt(G.battle, u.x, u.y);
  text(ctx, `On ${t.name}${t.def ? ` (DEF ${t.def > 0 ? '+' : ''}${t.def})` : ''}${t.evade ? ` · evade +${t.evade}` : ''}`,
    x + 100, y + 82, 13, DIM);
  y += 100;
  // stat grid
  const stats = [
    ['ATK', st.atk], ['DEF', st.def], ['SKL', st.skl], ['SPD', st.spd],
    ['MOVE', u.status.pin > 0 ? '0 PIN' : st.move], ['RANGE', st.rng[0] === st.rng[1] ? st.rng[0] : `${st.rng[0]}–${st.rng[1]}`],
  ];
  stats.forEach(([label, v], i) => {
    const sx = x + (i % 3) * (w / 3), sy = y + Math.floor(i / 3) * 34;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(sx, sy, w / 3 - 8, 28, 6); ctx.fill();
    text(ctx, label, sx + 10, sy + 15, 12, DIM, 'left', '800');
    text(ctx, String(v), sx + w / 3 - 18, sy + 15, 16, INK, 'right', '800');
  });
  y += 78;
  if (st.ability !== '—') {
    const ready = u.cd === 0;
    text(ctx, `★ ${st.ability}${ready ? ' — READY' : ` — cooldown ${u.cd}`}`, x, y + 8, 15.5, ready ? GOLD : DIM, 'left', '800');
    wrapText(ctx, st.abilityText, x, y + 28, w, 13.5, DIM);
    y += 52;
  }
  text(ctx, `◆ ${st.passive}: ${st.passiveText}`, x, y + 8, 13.5, '#cbb98a');
  y += 26;
  if (u.kills) { text(ctx, `Foes felled: ${u.kills}`, x, y + 6, 13, DIM); y += 20; }
  return y;
}

function drawForecast(G, ctx, x, y, w, time) {
  const att = G.sel, def = G.forecastTarget;
  const f = forecast(G.battle, att, def, { movedTiles: att.movedTiles });
  text(ctx, 'COMBAT FORECAST', x, y + 8, 14, GOLD, 'left', '800');
  y += 26;
  const side = (u, sx, align) => {
    drawPortrait(ctx, u, sx + (align === 'left' ? 34 : w - 34), y + 36, 32, time);
    const tx = align === 'left' ? sx : sx + w;
    text(ctx, u.name, tx, y + 84, 15, INK, align, '800');
    text(ctx, `${statsOfUnit(u).name} · ${u.hp}/${u.maxHp} HP`, tx, y + 103, 12.5, DIM, align);
  };
  side(att, x, 'left');
  side(def, x, 'right');
  text(ctx, 'VS', x + w / 2, y + 36, 22, GOLD, 'center', '800');
  y += 122;
  const row = (label, a, d, colorA = INK, colorD = INK) => {
    text(ctx, a, x + 30, y + 10, 17, colorA, 'center', '800');
    text(ctx, label, x + w / 2, y + 10, 13, DIM, 'center', '800');
    text(ctx, d, x + w - 30, y + 10, 17, colorD, 'center', '800');
    y += 30;
  };
  row('DAMAGE', String(f.first.dmg) + (f.followUp ? ' ×2' : ''), f.counter ? String(f.counter.dmg) : '—',
    f.first.dmg >= def.hp ? GREEN : INK, f.counter && f.counter.dmg >= att.hp ? RED : INK);
  row('HIT', f.first.hit + '%', f.counter ? f.counter.hit + '%' : '—');
  row('CRIT', f.first.crit + '%', f.counter ? f.counter.crit + '%' : '—');
  if (f.first.dmg >= def.hp) text(ctx, '☠ A killing blow — no counter.', x + w / 2, y + 8, 14.5, GREEN, 'center', '800');
  else if (f.counter && f.counter.dmg >= att.hp) text(ctx, '⚠ The counter could fell ' + att.name + '!', x + w / 2, y + 8, 14.5, RED, 'center', '800');
  else if (f.followUp) text(ctx, 'SPD gap 4+: ' + att.name + ' strikes twice.', x + w / 2, y + 8, 14, GOLD, 'center', '700');
  else if (f.first.backstab) text(ctx, 'Backstab! +5 damage from the far side.', x + w / 2, y + 8, 14, GOLD, 'center', '700');
  y += 26;
  return y;
}

function wrapText(ctx, str, x, y, maxW, size, color) {
  ctx.font = `600 ${size}px Georgia, serif`;
  const words = str.split(' ');
  let line = '', ly = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      text(ctx, line, x, ly, size, color); ly += size + 5; line = '';
    }
    line += word + ' ';
  }
  if (line) text(ctx, line, x, ly, size, color);
  return ly;
}

function drawBottomStrip(G, ctx) {
  const y = BOARD_Y + ROWS * TILE + 14;
  panel(ctx, BOARD_X - 6, y, COLS * TILE + 12, 44, 'rgba(24,18,13,0.92)');
  text(ctx, 'Click / Enter: select · move · strike    Tab: next unit    Esc: back    T: enemy threat    E: end turn    H: help',
    BOARD_X + 14, y + 15, 13.5, DIM);
  text(ctx, 'Blue = move · Red = strike reach · Purple = ability · Stand together before the toll.',
    BOARD_X + 14, y + 33, 13.5, '#cbb98a');
}

function drawFloaters(G, ctx) {
  for (const f of G.floaters) {
    const rise = f.t * 46;
    ctx.globalAlpha = Math.max(0, 1 - f.t * f.t);
    ctx.font = `800 ${f.size || 24}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,6,3,0.9)';
    ctx.strokeText(f.text, f.x, f.y - rise);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - rise);
    ctx.globalAlpha = 1;
  }
}

function drawBanner(G, ctx, time) {
  const remain = G.banner.until - time;
  const alpha = remain > 1400 ? 1 : Math.min(1, remain / 250, (1400 - remain) / 200 + 0.2);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  const w = 620, x = BOARD_X + (COLS * TILE - w) / 2, y = 300;
  ctx.fillStyle = 'rgba(16,11,8,0.88)';
  ctx.beginPath(); ctx.roundRect(x, y, w, G.banner.sub ? 96 : 72, 12); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  if (G.banner.bell) drawBell(ctx, x + 52, y + (G.banner.sub ? 52 : 40), 22);
  text(ctx, G.banner.text, x + w / 2 + (G.banner.bell ? 24 : 0), y + (G.banner.sub ? 34 : 37), 30, GOLD, 'center', '800');
  if (G.banner.sub) text(ctx, G.banner.sub, x + w / 2 + (G.banner.bell ? 24 : 0), y + 68, 16, INK, 'center');
  ctx.restore();
}

function drawTitle(G, ctx, time) {
  // a painted backdrop battle, dimmed, behind the title card
  if (G.battle) {
    ctx.save(); ctx.globalAlpha = 0.5;
    drawBoard(G, ctx, time);
    ctx.restore();
    ctx.fillStyle = 'rgba(12,8,6,0.55)'; ctx.fillRect(0, 0, W, H);
  }
  drawBell(ctx, W / 2, 138, 52);
  ctx.strokeStyle = 'rgba(232,195,60,0.35)'; ctx.lineWidth = 2;
  for (const r of [86, 118]) {
    ctx.beginPath(); ctx.arc(W / 2, 138, r + Math.sin(time / 600) * 4, 0, 7); ctx.stroke();
  }
  text(ctx, TITLE, W / 2, 238, 54, GOLD, 'center', '800');
  text(ctx, PITCH, W / 2, 278, 21, INK, 'center', '700');
  text(ctx, 'Every third round the bell tolls: allies standing together mend, loners bleed.', W / 2, 312, 17, '#cbb98a', 'center');
  text(ctx, 'Lead six named souls through five battlefields and silence the keeper of the ninth bell.', W / 2, 338, 16, DIM, 'center');
  const missions = ['I. Ashes at Veskford — rout', 'II. The Sunken Causeway — seize the fort',
    'III. Rooftops of Cinder Row — rout', 'IV. The Tolling Deep — fell the Abbot', 'V. The Ninth Bell — silence the Bellwether'];
  missions.forEach((m, i) => text(ctx, m, W / 2, 382 + i * 26, 16, i === 4 ? GOLD : INK, 'center'));
  button(G, ctx, W / 2 - 170, 532, 340, 58, 'start', '▶  BEGIN THE CAMPAIGN', { primary: true, size: 20 });
  text(ctx, 'Mouse + keyboard · Enter starts · H for help · M mute', W / 2, 622, 14, DIM, 'center');
  if (G.help) drawHelp(G, ctx);
}

function drawEndScreen(G, ctx, time) {
  ctx.fillStyle = 'rgba(10,7,5,0.72)'; ctx.fillRect(0, 0, W, H);
  const w = 640, x = (W - w) / 2, y = 120, h = 470;
  panel(ctx, x, y, w, h, 'rgba(26,19,13,0.97)');
  const b = G.battle;
  if (G.screen === 'campaignEnd') {
    drawBell(ctx, W / 2, y + 74, 34);
    text(ctx, 'THE NINTH BELL IS SILENT', W / 2, y + 140, 36, GOLD, 'center', '800');
    text(ctx, 'Veskar sleeps. The company that stood together, stands.', W / 2, y + 176, 16, INK, 'center');
    const c = G.campaign;
    const rows = [
      ['Campaign turns', c.turns], ['Foes felled', c.kills], ['Company fallen (all missions)', c.fallen],
      ['Damage dealt', c.damageDealt], ['Healing done', c.heals], ['Bells tolled', c.tolls],
      ['Mission grades', c.grades.join('  ·  ')],
    ];
    rows.forEach(([label, v], i) => {
      text(ctx, label, x + 90, y + 222 + i * 30, 16, DIM);
      text(ctx, String(v), x + w - 90, y + 222 + i * 30, 17, INK, 'right', '800');
    });
    button(G, ctx, W / 2 - 160, y + h - 72, 320, 52, 'restart', '↻  PLAY AGAIN', { primary: true, size: 18 });
    return;
  }
  const win = G.screen === 'victory';
  text(ctx, win ? '★ VICTORY ★' : 'THE COMPANY FALLS', W / 2, y + 62, 40, win ? GOLD : RED, 'center', '800');
  text(ctx, b.mission.name, W / 2, y + 102, 18, INK, 'center', '700');
  if (win) {
    text(ctx, `Grade ${G.lastGrade}`, W / 2, y + 152, 34, GOLD, 'center', '800');
    const fallen = b.units.filter((u) => u.side === 'P' && u.hp <= 0);
    const rows = [
      ['Turns taken', `${b.turn} (par ${b.mission.par})`],
      ['Company fallen', fallen.length ? fallen.map((u) => u.name).join(', ') : 'none — all stand'],
      ['Damage dealt / taken', `${b.stats.damageDealt} / ${b.stats.damageTaken}`],
      ['Healing done', b.stats.heals],
      ['Bells tolled', b.stats.tolls],
      ['MVP', G.mvp || '—'],
    ];
    rows.forEach(([label, v], i) => {
      text(ctx, label, x + 80, y + 196 + i * 30, 16, DIM);
      text(ctx, String(v), x + w - 80, y + 196 + i * 30, 16, INK, 'right', '800');
    });
    text(ctx, 'The fallen rise for the next mission. The bell keeps count.', W / 2, y + h - 96, 14, DIM, 'center');
    button(G, ctx, W / 2 - 160, y + h - 72, 320, 52, 'next',
      G.missionIdx >= 4 ? 'RING THE LAST BELL  ▶' : 'NEXT MISSION  ▶', { primary: true, size: 18 });
  } else {
    text(ctx, 'The bell tolls on without you. Stand closer together;', W / 2, y + 150, 16, INK, 'center');
    text(ctx, 'check the forecast, mind the red threat wash, heal early.', W / 2, y + 176, 16, INK, 'center');
    button(G, ctx, W / 2 - 160, y + 230, 320, 52, 'retry', '↻  RETRY MISSION', { primary: true, size: 18 });
    button(G, ctx, W / 2 - 160, y + 298, 320, 52, 'restart', 'RESTART CAMPAIGN', { size: 16 });
  }
}

function drawHelp(G, ctx) {
  ctx.fillStyle = 'rgba(10,7,5,0.82)'; ctx.fillRect(0, 0, W, H);
  const w = 880, x = (W - w) / 2, y = 70, h = 580;
  panel(ctx, x, y, w, h, 'rgba(26,19,13,0.98)');
  drawBell(ctx, x + 54, y + 48, 20);
  text(ctx, 'HOW TO PLAY — THE NINTH BELL OF VESKAR', x + 92, y + 48, 24, GOLD, 'left', '800');
  const lines = [
    ['Your phase', 'Click a company unit (or Tab to cycle). Blue tiles: where it can move.'],
    ['', 'Red tiles: where it can strike from that move. Click a tile to move,'],
    ['', 'then Attack, use its ★ ability, or Wait. Hover a foe to read the'],
    ['', 'forecast — damage, hit, crit, counter — before you commit.'],
    ['The toll', 'Every 3rd round the bell tolls at your phase start: units beside an'],
    ['', 'ally mend 3 HP (harmony); units alone take 2 (discord). Both sides!'],
    ['Terrain', 'Cinderwood +2 DEF/evade · Bell Hill: rangers +range/damage ·'],
    ['', 'Marsh slows and exposes · Bell Fort +3 DEF and mends · walls/water block.'],
    ['Depth', 'SPD gap 4+ strikes twice. Shade backstabs (+5) with an ally opposite.'],
    ['', 'Lancer gains damage per tile charged. Warden shields neighbours.'],
    ['', 'Abilities cool down 3 rounds. Press T to see the whole enemy threat.'],
    ['Keys', 'Arrows/WASD cursor · Enter confirm · 1–3 menu · Tab next unit ·'],
    ['', 'E end turn · T threat · Esc back · R retry mission · M mute · H close help.'],
  ];
  lines.forEach(([label, line], i) => {
    if (label) text(ctx, label, x + 44, y + 104 + i * 30, 16, GOLD, 'left', '800');
    text(ctx, line, x + 190, y + 104 + i * 30, 16, INK);
  });
  button(G, ctx, W / 2 - 110, y + h - 66, 220, 46, 'closeHelp', 'CLOSE  [H]', { primary: true });
}
