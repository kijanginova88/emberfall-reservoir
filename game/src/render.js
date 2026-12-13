// All drawing: sky and water by time of day, the dock and angler, the
// line and its tension, HUD, and the ledger panel (log / shop / quests).

import { SPOTS, GEAR, QUESTS, GOAL_SHELLS, DAY_SECONDS, phaseAt } from './config.js';
import { drawFish } from './fish-art.js';
import { clamp, lerp } from './random.js';

export const W = 1280, H = 720;
export const WATER_Y = 302;
export const PANEL_X = 950;
const CREAM = '#fdf3dd', INK = '#17303e', GOLD = '#f2b64f';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size = 16, color = CREAM, align = 'left', weight = 600, font = 'system-ui, sans-serif') {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillText(s, x, y);
}

export function rodTip(G) {
  const bend = G.state === 'fighting' ? G.fishOn.tension / 100 * 46
    : G.state === 'charging' ? G.power / 100 * 30 : 6;
  const sway = Math.sin(G.t * 1.4) * 3;
  return { x: 356 - bend * 0.7, y: 196 + bend + sway, bend };
}

function drawSky(ctx, G) {
  const phase = phaseAt(G.elapsed);
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, phase.sky[0]); g.addColorStop(0.62, phase.sky[1]); g.addColorStop(1, phase.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y);

  // Stars fade in at night.
  if (phase.name === 'Night' || phase.name === 'Dusk') {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173) % W, sy = (i * 97) % 190;
      ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(G.t * 0.7 + i));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun arcs across the day; the moon takes the night shift.
  const dayT = clamp(G.elapsed / DAY_SECONDS, 0, 1);
  const sunX = lerp(150, 900, dayT), sunY = 250 - Math.sin(dayT * Math.PI) * 175;
  if (phase.name !== 'Night') {
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
    glow.addColorStop(0, 'rgba(255,214,140,0.85)'); glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow; ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
    ctx.fillStyle = '#ffe3a3';
    ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#eef2ff';
    ctx.beginPath(); ctx.arc(820, 84, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = phase.sky[0];
    ctx.beginPath(); ctx.arc(808, 76, 20, 0, Math.PI * 2); ctx.fill();
  }

  // Clouds drift; birds cross at dawn and dusk.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 290 + G.t * (6 + i * 2)) % (W + 260)) - 130, cy = 52 + i * 34;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, r * 1.5, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (phase.name === 'Dawn' || phase.name === 'Dusk') {
    ctx.strokeStyle = 'rgba(30,40,60,0.75)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 210 + G.t * 26) % (W + 120)) - 60, by = 84 + (i % 3) * 30 + Math.sin(G.t * 2 + i) * 5;
      const flap = Math.sin(G.t * 9 + i * 2) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap); ctx.stroke();
    }
  }

  // Two mountain ridges and a pine shore.
  const ridge = (base, amp, color, seed) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, WATER_Y);
    for (let x = 0; x <= W; x += 40) {
      ctx.lineTo(x, base - Math.abs(Math.sin(x * 0.006 + seed)) * amp - Math.sin(x * 0.017 + seed * 2) * amp * 0.3);
    }
    ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  };
  ridge(292, 120, phase.name === 'Night' ? '#1a2a44' : '#5d7d99', 1.3);
  ridge(300, 74, phase.name === 'Night' ? '#122036' : '#3d6355', 4.1);
  ctx.fillStyle = phase.name === 'Night' ? '#0d1c2c' : '#2c5040';
  for (let i = 0; i < 46; i++) {
    const tx = i * 29 + (i % 5) * 4, th = 20 + (i * 37) % 26;
    ctx.beginPath();
    ctx.moveTo(tx, WATER_Y); ctx.lineTo(tx + 8, WATER_Y - th); ctx.lineTo(tx + 16, WATER_Y);
    ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, G) {
  const phase = phaseAt(G.elapsed);
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, phase.water[0]); g.addColorStop(1, phase.water[1]);
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sun glitter path and moving surface lines.
  ctx.strokeStyle = 'rgba(255,230,170,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = WATER_Y + 8 + i * 7;
    const x = 520 + Math.sin(i * 2.7 + G.t * 1.6) * (30 + i * 4);
    ctx.globalAlpha = 0.1 + 0.25 * Math.abs(Math.sin(G.t * 2 + i));
    ctx.beginPath(); ctx.moveTo(x - 26 - i * 2, y); ctx.lineTo(x + 26 + i * 2, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  for (let i = 0; i < 34; i++) {
    const y = WATER_Y + 14 + (i * 53) % 380;
    const x = ((i * 211 + G.t * (10 + (i % 5) * 4)) % (PANEL_X + 80)) - 40;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 34 + (i % 4) * 12, y); ctx.stroke();
  }

  // Underwater light rays and the reservoir floor.
  ctx.fillStyle = 'rgba(190,235,255,0.06)';
  for (let i = 0; i < 5; i++) {
    const x = 420 + i * 120 + Math.sin(G.t * 0.4 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 46, WATER_Y); ctx.lineTo(x + 130, H); ctx.lineTo(x + 30, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(10,26,38,0.55)';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 60) ctx.lineTo(x, H - 26 - Math.abs(Math.sin(x * 0.01 + 2)) * 30);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  // Rocks and weed on the floor.
  for (let i = 0; i < 16; i++) {
    const x = 330 + i * 40 + (i % 3) * 9, y = H - 34 - (i * 29) % 22;
    ctx.fillStyle = 'rgba(90,110,120,0.7)';
    ctx.beginPath(); ctx.ellipse(x, y, 20 + (i % 4) * 6, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,160,120,0.65)'; ctx.lineWidth = 3;
    for (let s = -1; s <= 1; s++) {
      ctx.beginPath(); ctx.moveTo(x + s * 8, y);
      ctx.quadraticCurveTo(x + s * 12 + Math.sin(G.t * 1.8 + i + s) * 7, y - 30, x + s * 10 + Math.sin(G.t * 1.8 + i) * 12, y - 52);
      ctx.stroke();
    }
  }

  // Depth buoys mark where a cast lands: shallow, mid, deep.
  const buoys = [[520, 'SHALLOW'], [700, 'MID'], [875, 'DEEP']];
  for (const [bx, label] of buoys) {
    const bob = Math.sin(G.t * 2 + bx) * 3;
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.moveTo(bx - 11, WATER_Y + bob); ctx.lineTo(bx + 11, WATER_Y + bob); ctx.lineTo(bx, WATER_Y - 20 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(bx - 7, WATER_Y - 9 + bob, 14, 4);
    text(ctx, label, bx, WATER_Y + 20, 10, 'rgba(255,255,255,0.65)', 'center', 700);
  }
}

function drawReeds(ctx, G) {
  const sway = Math.sin(G.t * 1.6) * 5;
  for (const baseX of [316, 336, 922, 940]) {
    for (let i = 0; i < 7; i++) {
      const x = baseX + i * 5 - 14, hgt = 74 + (i * 31) % 46;
      ctx.strokeStyle = i % 2 ? '#3e7d52' : '#57996a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, WATER_Y + 42);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y + 42 - hgt * 0.6, x + sway, WATER_Y + 42 - hgt);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = '#7a4a2b';
        ctx.beginPath(); ctx.ellipse(x + sway, WATER_Y + 36 - hgt, 4.5, 13, sway * 0.02, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

function drawDockAndAngler(ctx, G) {
  // Dock planks and posts.
  ctx.fillStyle = '#6e4a2f';
  for (let i = 0; i < 7; i++) ctx.fillRect(38 + i * 42, WATER_Y - 6, 38, 12);
  ctx.fillStyle = '#54371f';
  ctx.fillRect(60, WATER_Y + 4, 14, 92); ctx.fillRect(268, WATER_Y + 4, 14, 92);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  for (const px of [67, 275]) {
    ctx.beginPath(); ctx.ellipse(px, WATER_Y + 12 + Math.sin(G.t * 2 + px) * 2, 26, 6, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // Creel basket beside the angler, fuller as the catch grows.
  ctx.fillStyle = '#a8763e';
  ctx.beginPath(); ctx.moveTo(96, WATER_Y - 6); ctx.lineTo(104, WATER_Y - 40); ctx.lineTo(152, WATER_Y - 40); ctx.lineTo(160, WATER_Y - 6); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7d5527'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(100 + i * 2, WATER_Y - 16 - i * 9); ctx.lineTo(156 - i * 2, WATER_Y - 16 - i * 9); ctx.stroke(); }
  if (G.creel.length > 0) {
    const top = G.creel[G.creel.length - 1];
    drawFish(ctx, top.sp, 128, WATER_Y - 46, 52, 1, G.t, { tilt: -0.5 });
  }
  text(ctx, `creel ${G.creel.length}`, 128, WATER_Y + 24, 12, 'rgba(255,255,255,0.8)', 'center', 700);

  // The angler: boots, coat, hat, and an arm that works the rod.
  const ax = 226, ay = WATER_Y - 6;
  const lean = G.state === 'fighting' ? -G.fishOn.tension / 100 * 0.16
    : G.state === 'charging' ? -G.power / 100 * 0.12 : Math.sin(G.t * 1.4) * 0.02;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(lean);
  ctx.strokeStyle = '#2e4053'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -52); ctx.lineTo(-12, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -52); ctx.lineTo(16, 0); ctx.stroke();
  ctx.fillStyle = '#1d2b38';
  ctx.fillRect(-22, -6, 20, 7); ctx.fillRect(8, -6, 22, 7);
  const coat = ctx.createLinearGradient(0, -118, 0, -48);
  coat.addColorStop(0, '#c65d3a'); coat.addColorStop(1, '#9c4226');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-17, -48); ctx.quadraticCurveTo(-20, -104, -8, -118);
  ctx.lineTo(14, -118); ctx.quadraticCurveTo(22, -96, 18, -48); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-17, -66, 36, 7);
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(3, -132, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#35586e';
  ctx.beginPath(); ctx.ellipse(3, -143, 25, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3, -144, 14, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-11, -146, 28, 4);
  // Arms reach to the rod grip; the reel hand spins while reeling.
  ctx.strokeStyle = '#b34e2e'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(10, -108); ctx.lineTo(52, -88); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -100); ctx.lineTo(38, -74); ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(54, -88, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Rod: a tapered curve from grip to a tip that bends under load.
  const tip = rodTip(G);
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 34, ay - 70);
  ctx.quadraticCurveTo(ax + 96, ay - 138 - tip.bend * 0.3, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(ax + 70, ay - 112);
  ctx.quadraticCurveTo(ax + 130, ay - 150 - tip.bend * 0.4, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#22303c';
  ctx.beginPath(); ctx.arc(ax + 46, ay - 62, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9d4dc'; ctx.lineWidth = 2.5;
  const spin = G.reeling ? G.t * 22 : 0.6;
  ctx.beginPath(); ctx.moveTo(ax + 46, ay - 62);
  ctx.lineTo(ax + 46 + Math.cos(spin) * 14, ay - 62 + Math.sin(spin) * 14); ctx.stroke();
  return tip;
}

function drawLineAndBobber(ctx, G, tip) {
  const inWater = ['waiting', 'bite'].includes(G.state);
  const fighting = G.state === 'fighting';
  if (!inWater && !fighting && G.state !== 'casting') return;
  const target = fighting ? { x: G.fishOn.x, y: G.fishOn.y } : G.bobber;
  const tension = fighting ? G.fishOn.tension : 18;
  const sag = fighting ? (1 - tension / 100) * 70 : 46;
  ctx.strokeStyle = fighting && tension > 82 ? '#ff5a4e'
    : fighting && tension > 62 ? '#ffb26b' : 'rgba(250,250,240,0.92)';
  ctx.lineWidth = fighting ? 2.4 : 1.8;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.min(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();

  if (inWater || G.state === 'casting') {
    const dip = G.state === 'bite' ? 9 : G.nibble ? 4 : Math.sin(G.t * 3.2) * 2.5;
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(G.bobber.x, G.bobber.y + dip, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fdf3dd';
    ctx.beginPath(); ctx.arc(G.bobber.x, G.bobber.y + dip, 8, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = '#17303e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(G.bobber.x, G.bobber.y + dip - 8); ctx.lineTo(G.bobber.x, G.bobber.y + dip - 18); ctx.stroke();
    ctx.fillStyle = '#f2b64f';
    ctx.beginPath(); ctx.arc(G.bobber.x, G.bobber.y + dip - 20, 3.5, 0, Math.PI * 2); ctx.fill();
    if (G.state === 'bite') {
      const pulse = 1 + Math.sin(G.t * 14) * 0.15;
      ctx.fillStyle = '#ffdf5e';
      ctx.beginPath(); ctx.arc(G.bobber.x + 26, G.bobber.y - 52, 19 * pulse, 0, Math.PI * 2); ctx.fill();
      text(ctx, '!', G.bobber.x + 26, G.bobber.y - 51, 28, INK, 'center', 900);
    } else if (G.nibble) {
      text(ctx, '· · ·', G.bobber.x + 22, G.bobber.y - 34, 20, CREAM, 'center', 900);
    }
  }
}

function drawShadowsAndParticles(ctx, G) {
  for (const s of G.shadows) {
    drawFish(ctx, s.sp, s.x, s.y, s.size, s.dir, G.t, { shadow: true, phase: s.phase });
  }
  for (const r of G.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - r.age / r.life)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, 8 + r.age * 46, 3 + r.age * 13, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const p of G.particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = clamp(1 - p.age / p.life, 0, 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function button(ctx, G, id, x, y, w, h, label, opts = {}) {
  G.buttons.push({ id, x, y, w, h });
  ctx.fillStyle = opts.active ? GOLD : opts.disabled ? 'rgba(90,110,120,0.55)' : 'rgba(23,48,62,0.82)';
  rr(ctx, x, y, w, h, 9); ctx.fill();
  if (opts.active) { ctx.strokeStyle = '#fff2cf'; ctx.lineWidth = 2; ctx.stroke(); }
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 14, opts.active ? INK : opts.disabled ? '#b9c6cc' : CREAM, 'center', 700);
}

function drawHud(ctx, G) {
  // Top-left: title, phase clock, goal progress.
  ctx.fillStyle = 'rgba(13,32,44,0.72)';
  rr(ctx, 16, 14, 330, 86, 14); ctx.fill();
  text(ctx, 'EMBERFALL RESERVOIR', 32, 38, 19, CREAM, 'left', 800, 'Georgia, serif');
  const phase = phaseAt(G.elapsed);
  const left = Math.max(0, DAY_SECONDS - G.elapsed);
  const clock = `${String(Math.floor(left / 60))}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
  text(ctx, `${phase.name} · ${clock} of light left`, 32, 62, 14, '#cfe3ea');
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, 32, 76, 298, 9, 5); ctx.fill();
  ctx.fillStyle = GOLD; rr(ctx, 32, 76, 298 * clamp(G.dayWorth() / GOAL_SHELLS, 0, 1), 9, 5); ctx.fill();
  text(ctx, `day's worth ${G.dayWorth()} / ${GOAL_SHELLS} shells`, 32, 94, 12, '#ffe1a8');

  // Cove chips: where you fish changes what you meet.
  SPOTS.forEach((spot, i) => {
    button(ctx, G, `spot:${i}`, 366 + i * 178, 16, 168, 40, `${i + 1} · ${spot.name}`,
      { active: G.spot === i, size: 14 });
  });
  text(ctx, SPOTS[G.spot].note, 366, 72, 13, 'rgba(253,243,221,0.92)');
  if (G.bait > 0) text(ctx, `scent bait ready ×${G.bait}`, 366, 94, 13, '#a8f0c8');

  // Bottom prompt bar: always says what to do next.
  ctx.fillStyle = 'rgba(13,32,44,0.78)';
  rr(ctx, 16, H - 58, PANEL_X - 32, 44, 12); ctx.fill();
  text(ctx, G.prompt, 34, H - 36, 17, CREAM, 'left', 700);
  text(ctx, G.muted ? 'M sound off' : 'M sound · P pause', PANEL_X - 34, H - 36, 12, '#b9c6cc', 'right');
}

function drawFightMeter(ctx, G) {
  if (G.state !== 'fighting') return;
  const f = G.fishOn;
  const x = 250, y = H - 128, w = 440;
  ctx.fillStyle = 'rgba(13,32,44,0.85)';
  rr(ctx, x - 18, y - 44, w + 36, 62, 14); ctx.fill();
  text(ctx, `${f.sp.name} · ${f.kg.toFixed(1)} kg`, x, y - 28, 15, CREAM, 'left', 800);
  text(ctx, f.surgeState === 'surge' ? 'SURGE — EASE OFF!' : f.surgeState === 'warn' ? 'it is gathering…' : 'hold to reel, feather the tension',
    x + w, y - 28, 14, f.surgeState === 'surge' ? '#ff8a7a' : '#cfe3ea', 'right', 800);
  // Tension bar with the sweet zone marked.
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, x, y - 12, w, 16, 8); ctx.fill();
  ctx.fillStyle = 'rgba(110,220,150,0.55)'; rr(ctx, x + w * 0.35, y - 12, w * 0.4, 16, 8); ctx.fill();
  ctx.fillStyle = f.tension > 82 ? '#ff5a4e' : f.tension > 62 ? '#ffb26b' : '#7fd4e0';
  rr(ctx, x, y - 12, w * clamp(f.tension / 100, 0, 1), 16, 8); ctx.fill();
  text(ctx, 'LINE TENSION', x, y + 10, 10, '#b9c6cc', 'left', 700);
  // Stamina and distance.
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, x + 150, y + 4, 130, 9, 5); ctx.fill();
  ctx.fillStyle = '#e86aa8'; rr(ctx, x + 150, y + 4, 130 * clamp(f.stamina / f.maxStamina, 0, 1), 9, 5); ctx.fill();
  text(ctx, 'fish stamina', x + 150, y - 2, 0, CREAM);
  text(ctx, `${Math.max(0, f.dist).toFixed(0)} m out`, x + w, y + 10, 12, '#ffe1a8', 'right', 700);
}

function drawPower(ctx, G) {
  if (G.state !== 'charging' && G.state !== 'idle') return;
  const x = 250, y = H - 112, w = 440;
  ctx.fillStyle = 'rgba(13,32,44,0.8)';
  rr(ctx, x - 18, y - 34, w + 36, 52, 14); ctx.fill();
  text(ctx, G.state === 'charging' ? 'CAST POWER — release to throw' : 'hold SPACE or mouse to charge your cast',
    x, y - 18, 14, CREAM, 'left', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, x, y - 2, w, 14, 7); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd4e0'); grad.addColorStop(0.6, '#f2b64f'); grad.addColorStop(1, '#ff5a4e');
  ctx.fillStyle = grad; rr(ctx, x, y - 2, w * clamp(G.power / 100, 0, 1), 14, 7); ctx.fill();
  // Depth ticks on the power bar.
  for (const [frac, label] of [[0.28, 'shallow'], [0.58, 'mid'], [0.9, 'deep']]) {
    text(ctx, label, x + w * frac, y + 14, 10, '#b9c6cc', 'center', 700);
  }
}

function drawPanel(ctx, G) {
  const x = PANEL_X, w = W - PANEL_X - 14;
  ctx.fillStyle = 'rgba(16,38,52,0.92)';
  rr(ctx, x, 14, w, H - 28, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(242,182,79,0.5)'; ctx.lineWidth = 2; ctx.stroke();

  const tabs = [['log', 'Catch Log'], ['shop', 'Dock Shop'], ['quests', 'Quests']];
  tabs.forEach(([id, label], i) => {
    button(ctx, G, `tab:${id}`, x + 14 + i * ((w - 28) / 3), 28, (w - 36) / 3, 36, label,
      { active: G.tab === id, size: 13 });
  });

  // The day's worth is always on show: shells in hand plus the creel.
  text(ctx, "THE DAY'S WORTH", x + 20, 88, 12, '#9fc3d4', 'left', 800);
  text(ctx, `${G.dayWorth()} shells`, x + 20, 116, 30, GOLD, 'left', 900, 'Georgia, serif');
  text(ctx, `${G.shells} in hand · creel ${G.creel.length} fish worth ${G.creelValue()}`, x + 20, 142, 13, '#cfe3ea');
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, x + 20, 156, w - 40, 10, 5); ctx.fill();
  ctx.fillStyle = GOLD; rr(ctx, x + 20, 156, (w - 40) * clamp(G.dayWorth() / GOAL_SHELLS, 0, 1), 10, 5); ctx.fill();
  text(ctx, `goal ${GOAL_SHELLS} shells before the light goes`, x + 20, 180, 12, '#b9c6cc');

  if (G.tab === 'log') drawLog(ctx, G, x, w);
  else if (G.tab === 'shop') drawShop(ctx, G, x, w);
  else drawQuests(ctx, G, x, w);
}

function drawLog(ctx, G, x, w) {
  text(ctx, `Species logged ${G.speciesSeen.size} / 12`, x + 20, 214, 15, CREAM, 'left', 800);
  if (G.log.length === 0) {
    text(ctx, 'No fish yet. The reservoir is', x + 20, 252, 14, '#cfe3ea');
    text(ctx, 'patient, but the light is not.', x + 20, 274, 14, '#cfe3ea');
  }
  G.log.slice(-7).reverse().forEach((entry, i) => {
    const y = 248 + i * 58;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    rr(ctx, x + 14, y - 24, w - 28, 50, 10); ctx.fill();
    drawFish(ctx, entry.sp, x + 66, y, 56, 1, G.t, { phase: i });
    text(ctx, entry.sp.name, x + 104, y - 9, 14, CREAM, 'left', 800);
    text(ctx, `${entry.kg.toFixed(2)} kg · ${entry.sp.rarity}${entry.perfect ? ' · perfect hook' : ''}`,
      x + 104, y + 11, 12, '#b9c6cc');
    text(ctx, `${entry.value} sh`, x + w - 24, y, 15, GOLD, 'right', 800);
  });
}

function drawShop(ctx, G, x, w) {
  text(ctx, 'Sell the creel, buy an edge.', x + 20, 214, 15, CREAM, 'left', 800);
  button(ctx, G, 'sell', x + 14, 232, w - 28, 44,
    G.creel.length ? `Sell ${G.creel.length} fish for ${G.creelValue()} shells` : 'Creel is empty',
    { disabled: G.creel.length === 0, active: G.creel.length > 0, size: 15 });
  GEAR.forEach((gear, i) => {
    const y = 326 + i * 82;
    const owned = gear.id !== 'bait' && G.gear.has(gear.id);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    rr(ctx, x + 14, y - 34, w - 28, 76, 12); ctx.fill();
    text(ctx, gear.name, x + 28, y - 16, 16, CREAM, 'left', 800);
    text(ctx, gear.note, x + 28, y + 6, 12, '#b9c6cc');
    if (gear.id === 'bait' && G.bait > 0) text(ctx, `in the tin: ×${G.bait}`, x + 28, y + 24, 12, '#a8f0c8');
    button(ctx, G, `buy:${gear.id}`, x + w - 118, y - 20, 92, 40,
      owned ? 'OWNED' : `${gear.price} sh`,
      { disabled: owned || G.shells < gear.price, size: 14 });
  });
  text(ctx, 'Gear works the moment you buy it.', x + 20, 326 + GEAR.length * 82 - 18, 12, '#b9c6cc');
}

function drawQuests(ctx, G, x, w) {
  text(ctx, 'The harbour board asks:', x + 20, 214, 15, CREAM, 'left', 800);
  QUESTS.forEach((q, i) => {
    const y = 258 + i * 92;
    const done = G.questsDone.has(q.id);
    const prog = G.questProgress(q.id);
    ctx.fillStyle = done ? 'rgba(110,220,150,0.16)' : 'rgba(255,255,255,0.07)';
    rr(ctx, x + 14, y - 38, w - 28, 82, 12); ctx.fill();
    text(ctx, `${done ? '✓ ' : ''}${q.name}`, x + 28, y - 18, 16, done ? '#a8f0c8' : CREAM, 'left', 800);
    text(ctx, q.note, x + 28, y + 4, 13, '#cfe3ea');
    text(ctx, done ? `+${q.reward} shells paid` : `${prog} · reward ${q.reward} shells`,
      x + 28, y + 26, 12, GOLD);
  });
  text(ctx, 'Quests pay out the moment they land.', x + 20, 258 + QUESTS.length * 92 - 4, 12, '#b9c6cc');
}

function drawCaughtCard(ctx, G) {
  if (G.state !== 'caught' || !G.caughtCard) return;
  const c = G.caughtCard;
  const x = 240, y = 150, w = 460, h = 300;
  ctx.fillStyle = 'rgba(13,32,44,0.92)';
  rr(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = c.sp.rarity === 'legendary' ? '#e8c8ff' : c.sp.rarity === 'rare' ? GOLD : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3; ctx.stroke();
  text(ctx, c.perfect ? 'PERFECT HOOK — CAUGHT!' : 'CAUGHT!', x + w / 2, y + 38, 24, GOLD, 'center', 900, 'Georgia, serif');
  drawFish(ctx, c.sp, x + w / 2, y + 122, c.sp.shape === 'deep' || c.sp.shape === 'round' ? 178 : 238, 1, G.t);
  text(ctx, c.sp.name, x + w / 2, y + 196, 28, CREAM, 'center', 900, 'Georgia, serif');
  text(ctx, c.sp.epithet, x + w / 2, y + 224, 15, '#cfe3ea', 'center', 500);
  text(ctx, `${c.kg.toFixed(2)} kg · ${c.sp.rarity} · worth ${c.value} shells`, x + w / 2, y + 252, 17, '#ffe1a8', 'center', 800);
  text(ctx, `creel now holds ${G.creel.length} fish · day's worth ${G.dayWorth()} shells`,
    x + w / 2, y + 278, 13, '#b9c6cc', 'center');
}

function drawOverlays(ctx, G) {
  if (G.state === 'title') {
    ctx.fillStyle = 'rgba(8,20,32,0.45)'; ctx.fillRect(0, 0, PANEL_X, H);
    text(ctx, 'EMBERFALL', 470, 168, 64, CREAM, 'center', 900, 'Georgia, serif');
    text(ctx, 'R E S E R V O I R', 470, 218, 30, GOLD, 'center', 800, 'Georgia, serif');
    text(ctx, 'One day of light. Three coves. Twelve species.', 470, 262, 19, '#eaf4f8', 'center', 600);
    text(ctx, `Fill the creel and make the day worth ${GOAL_SHELLS} shells before night.`, 470, 292, 17, '#cfe3ea', 'center');
    const lines = [
      'HOLD Space / mouse — charge the cast, release to throw',
      'Far casts reach deep water and heavier fish',
      'Wait for the ! then tap to hook — early taps scare it off',
      'HOLD to reel, but ease off when the fish surges',
      '1 · 2 · 3 change cove    B shop    L log    Q quests',
    ];
    lines.forEach((line, i) => text(ctx, line, 470, 348 + i * 30, 16, CREAM, 'center', 600));
    button(ctx, G, 'start', 350, 520, 240, 56, 'CAST OFF  →', { active: true, size: 20 });
  }
  if (G.state === 'end') {
    ctx.fillStyle = 'rgba(8,20,32,0.62)'; ctx.fillRect(0, 0, PANEL_X, H);
    text(ctx, G.won ? 'A DAY WELL FISHED' : 'THE LIGHT GOES', 470, 170, 46, CREAM, 'center', 900, 'Georgia, serif');
    text(ctx, G.won ? 'The harbour board will talk about this creel.'
      : 'The reservoir keeps its secrets tonight.', 470, 216, 18, '#cfe3ea', 'center');
    const rows = [
      ['Fish caught', `${G.log.length}`],
      ['Species logged', `${G.speciesSeen.size} / 12`],
      ['Heaviest fish', G.heaviest ? `${G.heaviest.sp.name}, ${G.heaviest.kg.toFixed(2)} kg` : '—'],
      ['Quests done', `${G.questsDone.size} / ${QUESTS.length}`],
      ["The day's worth", `${G.dayWorth()} shells`],
    ];
    rows.forEach(([k, v], i) => {
      text(ctx, k, 330, 282 + i * 38, 17, '#cfe3ea', 'left', 600);
      text(ctx, v, 620, 282 + i * 38, 17, GOLD, 'right', 800);
    });
    button(ctx, G, 'restart', 350, 510, 240, 56, 'FISH ANOTHER DAY', { active: true, size: 17 });
  }
  if (G.paused && G.state !== 'title' && G.state !== 'end') {
    ctx.fillStyle = 'rgba(8,20,32,0.55)'; ctx.fillRect(0, 0, PANEL_X, H);
    text(ctx, 'PAUSED', 470, 330, 44, CREAM, 'center', 900, 'Georgia, serif');
    text(ctx, 'Press P to keep fishing', 470, 376, 17, '#cfe3ea', 'center');
  }
  if (G.message && G.messageT > 0) {
    ctx.globalAlpha = clamp(G.messageT, 0, 1);
    ctx.fillStyle = 'rgba(13,32,44,0.88)';
    const w = Math.max(280, G.message.length * 10.5);
    rr(ctx, 470 - w / 2, 108, w, 46, 23); ctx.fill();
    text(ctx, G.message, 470, 132, 18, '#ffe1a8', 'center', 800);
    ctx.globalAlpha = 1;
  }
}

export function draw(ctx, G) {
  G.buttons = [];
  drawSky(ctx, G);
  drawWater(ctx, G);
  drawShadowsAndParticles(ctx, G);
  drawReeds(ctx, G);
  const tip = drawDockAndAngler(ctx, G);
  if (G.state === 'fighting' && G.fishOn) {
    const f = G.fishOn;
    drawFish(ctx, f.sp, f.x, f.y, f.size, -1, G.t, { tilt: f.tilt });
    if (f.y < WATER_Y + 6) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(f.x, WATER_Y + 4, f.size * 0.42, 9, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  drawLineAndBobber(ctx, G, tip);
  drawHud(ctx, G);
  drawPower(ctx, G);
  drawFightMeter(ctx, G);
  drawPanel(ctx, G);
  drawCaughtCard(ctx, G);
  drawOverlays(ctx, G);
}
