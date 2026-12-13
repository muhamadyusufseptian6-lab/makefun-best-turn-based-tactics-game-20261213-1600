// All art is drawn in code: terrain tiles, chibi unit figures per class,
// portraits and the great bell. No image files, no network.
import { TERRAIN, CLASSES, FOES, TILE } from './config.js';

export const statsOfUnit = (u) => (u.side === 'P' ? CLASSES[u.cls] : FOES[u.cls]);

// Deterministic per-tile variation so the board looks hand-placed, not tiled.
const hash = (x, y, n) => {
  let h = (x * 374761393 + y * 668265263 + n * 974634211) >>> 0;
  h = (h ^ (h >> 13)) * 1274126177 >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
};

export function drawTerrain(ctx, ch, x, y, px, py, time) {
  const t = TERRAIN[ch] || TERRAIN['.'];
  ctx.fillStyle = (x + y) % 2 ? t.base : t.dark;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = 'rgba(20,14,8,0.18)';
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  const r = (n) => hash(x, y, n);
  if (ch === '.') {
    ctx.fillStyle = 'rgba(60,48,30,0.35)';
    for (let i = 0; i < 3; i++) ctx.fillRect(px + 8 + r(i) * 46, py + 10 + r(i + 9) * 44, 3, 2);
    ctx.strokeStyle = 'rgba(90,80,50,0.6)';
    for (let i = 0; i < 2; i++) {
      const gx = px + 12 + r(i + 20) * 40, gy = py + 44 + r(i + 30) * 12;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 2, gy - 6);
      ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 5, gy - 7); ctx.stroke();
    }
  } else if (ch === 'F') {
    for (const [ox, oy, s] of [[18, 40, 1], [42, 34, 0.8], [30, 50, 0.65]]) {
      ctx.fillStyle = '#4a3520';
      ctx.fillRect(px + ox - 2, py + oy, 4, 10 * s);
      ctx.fillStyle = '#3d5230';
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy - 26 * s);
      ctx.lineTo(px + ox - 12 * s, py + oy + 2);
      ctx.lineTo(px + ox + 12 * s, py + oy + 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#546e3e';
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy - 26 * s);
      ctx.lineTo(px + ox - 7 * s, py + oy - 8 * s);
      ctx.lineTo(px + ox + 7 * s, py + oy - 8 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(232,161,60,0.8)'; // ember fruit
      ctx.beginPath(); ctx.arc(px + ox + 5 * s, py + oy - 12 * s, 2, 0, 7); ctx.fill();
    }
  } else if (ch === 'H') {
    ctx.fillStyle = '#b39a6b';
    ctx.beginPath();
    ctx.moveTo(px + 6, py + 52); ctx.lineTo(px + 32, py + 14); ctx.lineTo(px + 58, py + 52);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9b183';
    ctx.beginPath();
    ctx.moveTo(px + 32, py + 14); ctx.lineTo(px + 58, py + 52); ctx.lineTo(px + 32, py + 52);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#efe6d0';
    ctx.beginPath();
    ctx.moveTo(px + 32, py + 14); ctx.lineTo(px + 24, py + 26); ctx.lineTo(px + 40, py + 26);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a6d3b'; // summit bell-post
    ctx.fillRect(px + 30, py + 8, 4, 8);
    ctx.fillStyle = '#e8c33c';
    ctx.beginPath(); ctx.arc(px + 32, py + 8, 3.5, 0, 7); ctx.fill();
  } else if (ch === 'M') {
    ctx.fillStyle = 'rgba(70,110,105,0.55)';
    ctx.beginPath(); ctx.ellipse(px + 32, py + 36, 24, 13, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(190,220,200,0.5)';
    ctx.beginPath(); ctx.ellipse(px + 26, py + 32, 12, 5, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#5d7a4a';
    for (let i = 0; i < 4; i++) {
      const gx = px + 12 + r(i + 40) * 40;
      ctx.beginPath(); ctx.moveTo(gx, py + 52); ctx.lineTo(gx + (r(i + 50) - 0.5) * 6, py + 34); ctx.stroke();
    }
  } else if (ch === 'W') {
    ctx.fillStyle = '#2a4656';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = 'rgba(150,200,215,0.45)';
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 16 + Math.sin(time / 700 + x + i) * 2;
      ctx.beginPath();
      ctx.moveTo(px + 8 + r(i) * 14, wy);
      ctx.quadraticCurveTo(px + 30, wy - 4, px + 44 + r(i + 5) * 12, wy);
      ctx.stroke();
    }
  } else if (ch === '#') {
    ctx.fillStyle = '#7a7064';
    ctx.fillRect(px + 4, py + 12, 56, 44);
    ctx.fillStyle = '#8d8272';
    ctx.fillRect(px + 4, py + 12, 56, 8);
    ctx.strokeStyle = 'rgba(30,24,18,0.5)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(px + 4, py + 27 + i * 11); ctx.lineTo(px + 60, py + 27 + i * 11); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px + 18 + (i % 2) * 14, py + 12 + i * 11); ctx.lineTo(px + 18 + (i % 2) * 14, py + 23 + i * 11); ctx.stroke();
    }
    ctx.fillStyle = '#5d554b';
    ctx.beginPath(); ctx.moveTo(px + 40, py + 12); ctx.lineTo(px + 60, py + 12); ctx.lineTo(px + 60, py + 30); ctx.closePath(); ctx.fill();
  } else if (ch === 'T' || ch === 'B') {
    ctx.fillStyle = '#8d8272';
    ctx.fillRect(px + 6, py + 6, 52, 52);
    ctx.strokeStyle = 'rgba(30,24,18,0.55)';
    ctx.strokeRect(px + 6.5, py + 6.5, 51, 51);
    ctx.strokeRect(px + 13.5, py + 13.5, 37, 37);
    drawBell(ctx, px + 32, py + 34, ch === 'T' ? 15 : 12, '#e8c33c', '#a87f1e');
    ctx.fillStyle = '#b5503c';
    ctx.beginPath(); ctx.moveTo(px + 32, py + 4); ctx.lineTo(px + 44, py + 8); ctx.lineTo(px + 32, py + 12); ctx.closePath(); ctx.fill();
    ctx.fillRect(px + 31, py + 4, 2, 12);
  }
}

export function drawBell(ctx, cx, cy, s, light = '#e8c33c', dark = '#a87f1e') {
  ctx.fillStyle = dark;
  ctx.fillRect(cx - s * 0.14, cy - s * 1.25, s * 0.28, s * 0.35);
  const g = ctx.createLinearGradient(cx - s, cy, cx + s, cy);
  g.addColorStop(0, dark); g.addColorStop(0.45, light); g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.32, cy - s * 0.95);
  ctx.quadraticCurveTo(cx - s * 0.85, cy - s * 0.2, cx - s * 0.95, cy + s * 0.55);
  ctx.lineTo(cx + s * 0.95, cy + s * 0.55);
  ctx.quadraticCurveTo(cx + s * 0.85, cy - s * 0.2, cx + s * 0.32, cy - s * 0.95);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(cx - s * 1.05, cy + s * 0.55, s * 2.1, s * 0.22);
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(cx, cy + s * 0.95, s * 0.24, 0, 7); ctx.fill();
}

// One chibi figure, ~46px tall standing on (cx, groundY). flip: -1 faces left.
export function drawUnitFigure(ctx, u, cx, groundY, scale = 1, time = 0) {
  const st = statsOfUnit(u);
  const s = scale * (u.boss ? 1.28 : 1);
  const flip = u.side === 'P' ? 1 : -1;
  const bob = Math.sin(time / 420 + u.id * 1.7) * 1.2 * s;
  const lunge = (u.lunge || 0) * 10 * flip * s;
  const x = cx + lunge, y = groundY + bob;
  ctx.save();
  ctx.globalAlpha = u.fade ? Math.max(0, 1 - u.fade) : 1;
  if (u.acted && u.side === 'P') ctx.globalAlpha *= 0.62;
  // shadow + team ring
  ctx.fillStyle = 'rgba(15,10,5,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, groundY + 3 * s, 17 * s, 5 * s, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = u.side === 'P' ? '#57b6e8' : '#e8574a';
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath(); ctx.ellipse(cx, groundY + 3 * s, 18 * s, 6 * s, 0, 0, 7); ctx.stroke();
  // cloak body
  ctx.fillStyle = st.cloak;
  ctx.beginPath();
  ctx.moveTo(x - 13 * s, y);
  ctx.quadraticCurveTo(x - 14 * s, y - 24 * s, x - 7 * s, y - 30 * s);
  ctx.lineTo(x + 7 * s, y - 30 * s);
  ctx.quadraticCurveTo(x + 14 * s, y - 24 * s, x + 13 * s, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = st.trim;
  ctx.fillRect(x - 13 * s, y - 4 * s, 26 * s, 3.4 * s);
  ctx.fillRect(x - 2 * s, y - 30 * s, 4 * s, 26 * s);
  // head
  ctx.fillStyle = st.skin;
  ctx.beginPath(); ctx.arc(x, y - 37 * s, 9.5 * s, 0, 7); ctx.fill();
  // eyes
  ctx.fillStyle = '#1c1410';
  ctx.beginPath(); ctx.arc(x + flip * 3.4 * s, y - 37 * s, 1.5 * s, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(x + flip * 7.6 * s, y - 37 * s, 1.5 * s, 0, 7); ctx.fill();
  if (u.side === 'E') { // hollow glow eyes
    ctx.fillStyle = 'rgba(255,190,60,0.9)';
    ctx.beginPath(); ctx.arc(x + flip * 3.4 * s, y - 37 * s, 2.2 * s, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + flip * 7.6 * s, y - 37 * s, 2.2 * s, 0, 7); ctx.fill();
  }
  drawClassGear(ctx, u, st, x, y, s, flip, time);
  if (u.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, u.flash);
    ctx.fillStyle = '#fff2e0';
    ctx.beginPath(); ctx.ellipse(x, y - 24 * s, 16 * s, 25 * s, 0, 0, 7); ctx.fill();
  }
  if (u.status && u.status.vanish > 0) {
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#9fd8d0'; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.ellipse(x, y - 24 * s, 17 * s, 26 * s, 0, 0, 7); ctx.stroke();
  }
  ctx.restore();
}

function drawClassGear(ctx, u, st, x, y, s, flip, time) {
  const hx = x, hy = y - 37 * s;
  ctx.lineCap = 'round';
  switch (u.cls) {
    case 'warden': {
      ctx.fillStyle = '#c8ccd4'; // helm + plume
      ctx.beginPath(); ctx.arc(hx, hy - 1 * s, 10 * s, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#b5503c';
      ctx.beginPath(); ctx.ellipse(hx - flip * 2 * s, hy - 12 * s, 8 * s, 3.4 * s, -0.3 * flip, 0, 7); ctx.fill();
      ctx.fillStyle = '#8d94a4'; // shield
      ctx.beginPath();
      ctx.moveTo(x + flip * 10 * s, y - 30 * s); ctx.lineTo(x + flip * 21 * s, y - 30 * s);
      ctx.lineTo(x + flip * 21 * s, y - 12 * s); ctx.lineTo(x + flip * 15.5 * s, y - 5 * s);
      ctx.lineTo(x + flip * 10 * s, y - 12 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = st.trim;
      ctx.beginPath(); ctx.arc(x + flip * 15.5 * s, y - 19 * s, 3.4 * s, 0, 7); ctx.fill();
      ctx.strokeStyle = '#dfe4ec'; ctx.lineWidth = 3 * s; // sword
      ctx.beginPath(); ctx.moveTo(x - flip * 12 * s, y - 22 * s); ctx.lineTo(x - flip * 20 * s, y - 38 * s); ctx.stroke();
      break;
    }
    case 'lancer': {
      ctx.fillStyle = st.hair;
      ctx.beginPath(); ctx.arc(hx, hy - 2 * s, 9.5 * s, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 3.2 * s; // spear
      ctx.beginPath(); ctx.moveTo(x + flip * 14 * s, y - 2 * s); ctx.lineTo(x + flip * 22 * s, y - 52 * s); ctx.stroke();
      ctx.fillStyle = '#dfe4ec';
      ctx.beginPath();
      ctx.moveTo(x + flip * 22 * s, y - 58 * s); ctx.lineTo(x + flip * 18.5 * s, y - 48 * s); ctx.lineTo(x + flip * 25.5 * s, y - 48 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b5503c'; // pennant
      ctx.beginPath();
      ctx.moveTo(x + flip * 21 * s, y - 50 * s); ctx.lineTo(x + flip * 10 * s, y - 46 * s); ctx.lineTo(x + flip * 21 * s, y - 42 * s);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'arcanist': case 'hexer': {
      ctx.fillStyle = st.cloak; // tall hat / horned hood
      ctx.beginPath();
      ctx.moveTo(hx - 11 * s, hy - 5 * s); ctx.lineTo(hx + flip * 3 * s, hy - 30 * s); ctx.lineTo(hx + 11 * s, hy - 5 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = st.trim;
      ctx.fillRect(hx - 12 * s, hy - 7 * s, 24 * s, 3.6 * s);
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 3 * s; // staff
      ctx.beginPath(); ctx.moveTo(x + flip * 15 * s, y); ctx.lineTo(x + flip * 17 * s, y - 44 * s); ctx.stroke();
      const glow = 0.65 + Math.sin(time / 300 + u.id) * 0.35;
      ctx.fillStyle = u.cls === 'arcanist' ? `rgba(255,150,50,${glow})` : `rgba(200,107,216,${glow})`;
      ctx.beginPath(); ctx.arc(x + flip * 17 * s, y - 47 * s, 5 * s, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff3d8';
      ctx.beginPath(); ctx.arc(x + flip * 17 * s, y - 47 * s, 2 * s, 0, 7); ctx.fill();
      break;
    }
    case 'ranger': {
      ctx.fillStyle = st.cloak; // hood
      ctx.beginPath(); ctx.arc(hx, hy - 1 * s, 11 * s, Math.PI * 0.85, Math.PI * 2.15); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx - 11 * s, hy); ctx.lineTo(hx - 13 * s, hy + 12 * s); ctx.lineTo(hx - 5 * s, hy + 8 * s);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 3 * s; // bow
      ctx.beginPath();
      ctx.arc(x + flip * 13 * s, y - 26 * s, 15 * s, -1.25 * flip + (flip < 0 ? Math.PI : 0), 1.25 * flip + (flip < 0 ? Math.PI : 0), flip < 0);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(240,235,220,0.8)'; ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(x + flip * 17.5 * s, y - 40 * s); ctx.lineTo(x + flip * 17.5 * s, y - 12 * s); ctx.stroke();
      break;
    }
    case 'mender': {
      ctx.fillStyle = '#f2ecd8'; // white hood
      ctx.beginPath(); ctx.arc(hx, hy - 1 * s, 11 * s, Math.PI * 0.8, Math.PI * 2.2); ctx.fill();
      ctx.fillRect(hx - 11 * s, hy - 2 * s, 5 * s, 14 * s);
      ctx.fillRect(hx + 6 * s, hy - 2 * s, 5 * s, 14 * s);
      ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 3 * s; // cross staff
      ctx.beginPath(); ctx.moveTo(x + flip * 15 * s, y); ctx.lineTo(x + flip * 15 * s, y - 46 * s); ctx.stroke();
      ctx.strokeStyle = '#b5503c'; ctx.lineWidth = 3.6 * s;
      ctx.beginPath();
      ctx.moveTo(x + flip * 15 * s, y - 46 * s); ctx.lineTo(x + flip * 15 * s, y - 34 * s);
      ctx.moveTo(x + flip * 10 * s, y - 42 * s); ctx.lineTo(x + flip * 20 * s, y - 42 * s);
      ctx.stroke();
      break;
    }
    case 'shade': {
      ctx.fillStyle = '#22262c'; // deep hood + mask
      ctx.beginPath(); ctx.arc(hx, hy - 1 * s, 11.5 * s, Math.PI * 0.8, Math.PI * 2.2); ctx.fill();
      ctx.fillStyle = '#39404a';
      ctx.fillRect(hx - 7 * s, hy + 1 * s, 14 * s, 6 * s);
      ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 2.6 * s; // twin daggers
      ctx.beginPath(); ctx.moveTo(x + flip * 12 * s, y - 18 * s); ctx.lineTo(x + flip * 20 * s, y - 26 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - flip * 12 * s, y - 16 * s); ctx.lineTo(x - flip * 19 * s, y - 9 * s); ctx.stroke();
      break;
    }
    case 'husk': {
      ctx.fillStyle = '#8d8574'; // cracked mask
      ctx.beginPath(); ctx.arc(hx, hy, 9.5 * s, 0, 7); ctx.fill();
      ctx.strokeStyle = '#4a4438'; ctx.lineWidth = 1.4 * s;
      ctx.beginPath(); ctx.moveTo(hx - 3 * s, hy - 8 * s); ctx.lineTo(hx + 1 * s, hy - 1 * s); ctx.lineTo(hx - 2 * s, hy + 6 * s); ctx.stroke();
      ctx.fillStyle = '#2c2820';
      ctx.beginPath(); ctx.ellipse(hx + flip * 4 * s, hy + 5 * s, 3 * s, 4.4 * s, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#6b6250'; ctx.lineWidth = 3.4 * s; // rusty blade
      ctx.beginPath(); ctx.moveTo(x + flip * 12 * s, y - 20 * s); ctx.lineTo(x + flip * 21 * s, y - 34 * s); ctx.stroke();
      break;
    }
    case 'stinger': {
      ctx.fillStyle = st.hair; // spiked crest
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(hx + i * 6 * s - 3 * s, hy - 7 * s);
        ctx.lineTo(hx + i * 7 * s, hy - 17 * s);
        ctx.lineTo(hx + i * 6 * s + 3 * s, hy - 7 * s);
        ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = '#e8c33c'; ctx.lineWidth = 3 * s; // claw blades
      for (const dir of [1, -1]) {
        ctx.beginPath();
        ctx.moveTo(x + dir * flip * 12 * s, y - 20 * s);
        ctx.quadraticCurveTo(x + dir * flip * 22 * s, y - 24 * s, x + dir * flip * 23 * s, y - 34 * s);
        ctx.stroke();
      }
      break;
    }
    case 'spitter': {
      ctx.fillStyle = '#7a9a5e'; // bloated cheeks
      ctx.beginPath(); ctx.ellipse(hx + flip * 4 * s, hy + 4 * s, 8 * s, 6.5 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#b5d66b';
      ctx.beginPath(); ctx.arc(hx + flip * 10 * s, hy + 5 * s, 2.6 * s, 0, 7); ctx.fill();
      ctx.fillStyle = st.cloak;
      ctx.beginPath(); ctx.arc(hx, hy - 3 * s, 10 * s, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
      break;
    }
    case 'brute': {
      ctx.fillStyle = '#4a3428'; // horned helm
      ctx.beginPath(); ctx.arc(hx, hy - 1 * s, 10.5 * s, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#d8cbb0'; ctx.lineWidth = 3.4 * s;
      for (const dir of [1, -1]) {
        ctx.beginPath();
        ctx.moveTo(hx + dir * 9 * s, hy - 6 * s);
        ctx.quadraticCurveTo(hx + dir * 17 * s, hy - 10 * s, hx + dir * 16 * s, hy - 19 * s);
        ctx.stroke();
      }
      ctx.fillStyle = '#6e5136'; // church-door shield
      ctx.fillRect(x + flip * 11 * s - (flip < 0 ? 13 * s : 0), y - 34 * s, 13 * s, 32 * s);
      ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 1.6 * s;
      ctx.strokeRect(x + flip * 11 * s - (flip < 0 ? 13 * s : 0), y - 34 * s, 13 * s, 32 * s);
      drawBell(ctx, x + flip * 17.5 * s, y - 18 * s, 4.4 * s, '#c9a24a', '#7a5c1e');
      break;
    }
  }
}

// Big bust for the side panel: same figure, scaled, on a roundel.
export function drawPortrait(ctx, u, cx, cy, r, time) {
  const st = statsOfUnit(u);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  const g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  g.addColorStop(0, u.side === 'P' ? '#2e4258' : '#4a2e2e');
  g.addColorStop(1, '#1c1712');
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  drawBell(ctx, cx + r * 0.55, cy - r * 0.45, r * 0.3, 'rgba(232,195,60,0.5)', 'rgba(140,105,30,0.5)');
  const ghost = { ...u, acted: false, flash: 0, lunge: 0, fade: 0, status: {} };
  drawUnitFigure(ctx, ghost, cx, cy + r * 0.95, r / 34, time);
  ctx.restore();
  ctx.strokeStyle = st.trim; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
}
