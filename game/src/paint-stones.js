// Everything that moves on the ice: the quarry stones (granite with a team-coloured cap and chisel
// notches for their weight), the sweepers and the white brush trail their brooms scrub ahead of a
// stone, the running path every stone leaves, and the ice spray of each impact.
import { PHYSICS, TEAMS, VIEW, WEIGHTS, toScreenX, toScreenY } from './config.js';
import { createRng } from './rng.js';

const sprites = new Map();

/** Granite body, running band, team cap and weight notches, drawn once per team and weight. */
function stoneSprite(team, weightId) {
  const key = `${team}:${weightId}`;
  if (sprites.has(key)) return sprites.get(key);
  const weight = WEIGHTS[weightId];
  const r = weight.radius * VIEW.scale;
  const size = Math.ceil(r * 2 + 4);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  const rng = createRng(team * 31 + weight.notches * 7 + 3);
  const body = ctx.createRadialGradient(c - r * 0.35, c - r * 0.4, r * 0.1, c, c, r);
  body.addColorStop(0, '#C9C8C2');
  body.addColorStop(0.65, '#8E8D88');
  body.addColorStop(1, '#55544F');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let k = 0; k < r * r * 0.9; k += 1) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * r;
    ctx.fillStyle = rng() < 0.5 ? 'rgba(30,30,32,0.45)' : 'rgba(255,255,255,0.4)';
    ctx.fillRect(c + Math.cos(a) * d, c + Math.sin(a) * d, rng() < 0.8 ? 1 : 2, 1);
  }
  ctx.restore();
  ctx.strokeStyle = weight.notches === 3 ? '#181C22' : weight.notches === 1 ? '#F2F7F6' : 'rgba(25,25,28,0.68)';
  ctx.lineWidth = weight.notches === 3 ? Math.max(4.0, r * 0.16) : weight.notches === 1 ? Math.max(1.8, r * 0.14) : Math.max(1.8, r * 0.1);
  ctx.beginPath();
  ctx.arc(c, c, r * 0.91, 0, Math.PI * 2);
  ctx.stroke();
  if (weight.notches === 3) {
    // Forged brass quarry rivets on Heavy Blocks so weight class pops even at 320px thumbnail.
    ctx.fillStyle = '#F4C542';
    for (let rv = 0; rv < 8; rv += 1) {
      const ra = (rv / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(c + Math.cos(ra) * r * 0.91, c + Math.sin(ra) * r * 0.91, Math.max(1.8, r * 0.065), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const capR = r * 0.7;
  const colours = TEAMS[team];
  const cap = ctx.createRadialGradient(c - capR * 0.3, c - capR * 0.35, capR * 0.1, c, c, capR);
  cap.addColorStop(0, colours.light);
  cap.addColorStop(0.55, colours.color);
  cap.addColorStop(1, colours.dark);
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.arc(c, c, capR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = Math.max(1, r * 0.05);
  ctx.beginPath();
  ctx.arc(c, c, capR, Math.PI * 0.95, Math.PI * 1.75);
  ctx.stroke();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(1.2, r * 0.07);
  for (let n = 0; n < weight.notches; n += 1) {
    const a = Math.PI * 0.18 + n * 0.32;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r * 0.74, c + Math.sin(a) * r * 0.74);
    ctx.lineTo(c + Math.cos(a) * r * 0.93, c + Math.sin(a) * r * 0.93);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(c - r * 0.42, c - r * 0.48, r * 0.22, r * 0.12, -0.7, 0, Math.PI * 2);
  ctx.fill();
  const sprite = { canvas, r, size };
  sprites.set(key, sprite);
  return sprite;
}

/** Draw one stone at canvas position (px, py): its shadow, its body, its handle turned to its angle. */
export function drawStoneAt(ctx, team, weightId, px, py, angle = 0, alpha = 1) {
  const sprite = stoneSprite(team, weightId);
  const r = sprite.r;
  const weight = WEIGHTS[weightId];
  const shadowAlpha = weight.notches === 3 ? 0.44 : weight.notches === 1 ? 0.24 : 0.34;
  const shadowShift = weight.notches === 3 ? 0.16 : 0.1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = `rgba(8,24,30,${shadowAlpha})`;
  ctx.beginPath();
  ctx.ellipse(px + r * shadowShift, py + r * (shadowShift + 0.08), r * 1.05, r * 0.99, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(sprite.canvas, px - sprite.size / 2, py - sprite.size / 2);
  ctx.translate(px, py);
  ctx.rotate(angle);
  const capR = r * 0.7;
  const barW = capR * 1.25;
  const barH = Math.max(2.5, capR * 0.3);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(-barW / 2 + 1, -barH / 2 + 2, barW, barH);
  ctx.fillStyle = TEAMS[team].dark;
  ctx.fillRect(-barW / 2, -barH / 2, barW, barH);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(-barW / 2, -barH / 2, barW, Math.max(1, barH * 0.3));
  ctx.restore();
}

export function drawStone(ctx, stone, alpha = 1) {
  drawStoneAt(ctx, stone.team, stone.weight, toScreenX(stone.x), toScreenY(stone.y), stone.angle, alpha);
}

/** A ring of light around a stone (the shot stone, the selected rack slot). */
export function drawHalo(ctx, px, py, r, colour, width = 3) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.shadowColor = colour;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(px, py, r + 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** The trail layer: a canvas that keeps every path and brush mark of the end. */
export function createTrailLayer() {
  const canvas = document.createElement('canvas');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  return { canvas, ctx: canvas.getContext('2d'), last: new Map(), tick: 0 };
}

export function clearTrails(layer) {
  layer.ctx.clearRect(0, 0, layer.canvas.width, layer.canvas.height);
  layer.last.clear();
}

/**
 * Add this step's marks for every moving stone: a faint running path, and for a swept stone the
 * brushed band its sweepers scrub ahead of it, bright white over the ice.
 */
export function paintTrails(layer, stones) {
  const ctx = layer.ctx;
  layer.tick += 1;
  for (const stone of stones) {
    if (stone.out) {
      layer.last.delete(stone.id);
      continue;
    }
    const px = toScreenX(stone.x);
    const py = toScreenY(stone.y);
    const previous = layer.last.get(stone.id);
    layer.last.set(stone.id, { px, py });
    if (!stone.moving || !previous) continue;
    const r = stone.radius * VIEW.scale;
    ctx.strokeStyle = 'rgba(18,58,68,0.14)';
    ctx.lineWidth = Math.max(1.5, r * 0.34);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(previous.px, previous.py);
    ctx.lineTo(px, py);
    ctx.stroke();
    if (!stone.swept) continue;
    const speed = Math.hypot(stone.vx, stone.vy) || 1;
    const dx = stone.vx / speed;
    const dy = stone.vy / speed;
    const nx = -dy;
    const ny = dx;
    const ahead = r + 0.18 * VIEW.scale;
    const bx = px + dx * ahead;
    const by = py + dy * ahead;
    const half = Math.max(r * 0.92, 0.21 * VIEW.scale);
    // Frosted white brushed-ice ribbon strictly centered on the running line.
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = half * 1.95;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(previous.px + dx * ahead, previous.py + dy * ahead);
    ctx.lineTo(bx, by);
    ctx.stroke();
    // Subtle glazed edge sheen so the swept corridor pops cleanly on rich quarry ice.
    ctx.strokeStyle = 'rgba(30,104,122,0.24)';
    ctx.lineWidth = 2.2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(previous.px + dx * ahead + nx * half * side, previous.py + dy * ahead + ny * half * side);
      ctx.lineTo(bx + nx * half * side, by + ny * half * side);
      ctx.stroke();
    }
    // Centered criss-cross broom bristle scrub marks strictly inside the swept channel.
    if (layer.tick % 2 === 0) {
      const phase = Math.sin(layer.tick * 0.42);
      const span = half * 0.78;
      const sx0 = bx + nx * (phase * span * 0.35 - span * 0.55) - dx * 2;
      const sy0 = by + ny * (phase * span * 0.35 - span * 0.55) - dy * 2;
      const sx1 = bx + nx * (phase * span * 0.35 + span * 0.55) + dx * 2;
      const sy1 = by + ny * (phase * span * 0.35 + span * 0.55) + dy * 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.68)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx0, sy0);
      ctx.lineTo(sx1, sy1);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(110,175,192,0.38)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx0 - dx * 3, sy0 - dy * 3);
      ctx.lineTo(sx1 - dx * 3, sy1 - dy * 3);
      ctx.stroke();
    }
  }
}

/**
 * Paint one painterly curling athlete seen from a slightly angled top-down quarry view:
 * cast shadow, striding boots, shaded team jacket with cream chevron, scarf, knit toque with pom-pom,
 * outstretched gloved arms gripping a varnished wooden broom and ice spray off the bristle pad.
 */
function drawAthlete(ctx, { teamId, bodyX, bodyY, aimX, aimY, padX, padY, pose = 'sweep', side = 1, time = 0, scale = 1 }) {
  const team = TEAMS[teamId];
  const angle = Math.atan2(aimY - bodyY, aimX - bodyX);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const nx = -sin;
  const ny = cos;
  const scrub = pose === 'sweep' ? Math.sin(time * 22 + side) * 4 : 0;
  const reach = pose === 'deliver' ? 30 : pose === 'sweep' ? 34 : 18;
  const bx = bodyX;
  const by = bodyY;
  const px = padX ?? (bx + cos * (reach + 20) + nx * scrub);
  const py = padY ?? (by + sin * (reach + 20) + ny * scrub);
  const s = scale;

  ctx.save();
  // Cast sunlight shadow angled toward bottom-right across the ice.
  ctx.fillStyle = 'rgba(8,26,34,0.3)';
  ctx.beginPath();
  ctx.ellipse(bx + 7 * s, by + 10 * s, 26 * s, 16 * s, angle, 0, Math.PI * 2);
  ctx.fill();
  if (pose === 'sweep' || pose === 'ready') {
    ctx.strokeStyle = 'rgba(8,26,34,0.22)';
    ctx.lineWidth = 4 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx + 5 * s, by + 7 * s);
    ctx.lineTo(px + 5 * s, py + 7 * s);
    ctx.stroke();
  }

  // Dynamic legs & curling boots behind torso.
  const drawBoot = (ox, oy, rot, len, wid, soleHex) => {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(rot);
    ctx.fillStyle = '#1D2229';
    ctx.strokeStyle = '#0E1116';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.roundRect(-len * 0.5, -wid * 0.5, len, wid, wid * 0.45);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = soleHex;
    ctx.fillRect(len * 0.12, -wid * 0.34, len * 0.25, wid * 0.68);
    ctx.restore();
  };

  if (pose === 'deliver') {
    // Classic extended curling lunge leg stretched back straight from the hack!
    const hipX = bx - cos * 14 * s;
    const hipY = by - sin * 14 * s;
    const kneeX = bx - cos * 36 * s + nx * 6 * s;
    const kneeY = by - sin * 36 * s + ny * 6 * s;
    const footX = bx - cos * 56 * s + nx * 9 * s;
    const footY = by - sin * 56 * s + ny * 9 * s;
    ctx.strokeStyle = '#0F1318';
    ctx.lineWidth = 13 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();
    ctx.strokeStyle = '#2B323C';
    ctx.lineWidth = 9 * s;
    ctx.stroke();
    drawBoot(footX, footY, angle + 0.15, 16 * s, 9 * s, '#94A0AA');
    // Tucked lead slider knee under chest.
    drawBoot(bx + cos * 10 * s - nx * 9 * s, by + sin * 10 * s - ny * 9 * s, angle, 15 * s, 9 * s, '#E2E8F0');
  } else if (pose === 'sweep') {
    // Aggressive wide driving stride leaning hard toward the broom head.
    const trailFootX = bx - cos * 26 * s + nx * side * 12 * s;
    const trailFootY = by - sin * 26 * s + ny * side * 12 * s;
    const leadFootX = bx + cos * 12 * s - nx * side * 10 * s;
    const leadFootY = by + sin * 12 * s - ny * side * 10 * s;
    ctx.strokeStyle = '#11151B';
    ctx.lineWidth = 12 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx - cos * 6 * s + nx * side * 6 * s, by - sin * 6 * s + ny * side * 6 * s);
    ctx.lineTo(trailFootX, trailFootY);
    ctx.stroke();
    ctx.strokeStyle = '#2B323D';
    ctx.lineWidth = 8.5 * s;
    ctx.stroke();
    drawBoot(trailFootX, trailFootY, angle + side * 0.25, 16 * s, 9.5 * s, '#8A949E');
    drawBoot(leadFootX, leadFootY, angle - side * 0.1, 15 * s, 9 * s, '#E6EDF2');
  } else {
    // Balanced stance for ready / watch / celebrate.
    drawBoot(bx - cos * 7 * s + nx * 10 * s, by - sin * 7 * s + ny * 10 * s, angle + 0.18, 15 * s, 9 * s, '#94A0AA');
    drawBoot(bx + cos * 5 * s - nx * 10 * s, by + sin * 5 * s - ny * 10 * s, angle - 0.12, 15 * s, 9 * s, '#E2E8F0');
  }

  // Broom shaft + wide bristle pad (drawn before torso hands so gloved fists wrap over it).
  if (pose === 'sweep' || pose === 'ready') {
    const shaftStartX = bx - nx * side * 7 * s - cos * 6 * s;
    const shaftStartY = by - ny * side * 7 * s - sin * 6 * s;
    // Bristle scrub spray directly beneath broom head when actively sweeping.
    if (pose === 'sweep') {
      const bAngle = Math.atan2(py - shaftStartY, px - shaftStartX);
      const bnx = -Math.sin(bAngle);
      const bny = Math.cos(bAngle);
      for (let k = -3; k <= 3; k += 1) {
        const len = (9 + ((k * k * 3) % 7)) * s;
        ctx.strokeStyle = k % 2 === 0 ? 'rgba(255,255,255,0.92)' : 'rgba(130,206,222,0.78)';
        ctx.lineWidth = (2.1 - Math.abs(k) * 0.18) * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px + bnx * k * 4 * s, py + bny * k * 4 * s);
        ctx.lineTo(px + bnx * (k * 4 + (k < 0 ? -1 : 1) * len * 0.7) * s + Math.cos(bAngle) * 5 * s, py + bny * (k * 4 + (k < 0 ? -1 : 1) * len * 0.7) * s + Math.sin(bAngle) * 5 * s);
        ctx.stroke();
      }
    }
    // Wide rectangular quarry broom pad tilted onto the ice.
    const padRot = Math.atan2(py - by, px - bx) + Math.PI / 2;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(padRot);
    ctx.fillStyle = '#191C22';
    ctx.fillRect(-19 * s, -6 * s, 38 * s, 12 * s);
    ctx.fillStyle = '#E8BE5A';
    ctx.fillRect(-17 * s, -4 * s, 34 * s, 5 * s);
    ctx.fillStyle = '#F7F1E2';
    ctx.fillRect(-17 * s, 2 * s, 34 * s, 2.5 * s);
    ctx.restore();

    // Varnished ash broom handle + brass ferrule.
    ctx.strokeStyle = '#362111';
    ctx.lineWidth = 5.6 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shaftStartX, shaftStartY);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.strokeStyle = '#B87A40';
    ctx.lineWidth = 3.2 * s;
    ctx.stroke();
  } else if (pose === 'deliver') {
    // Stabilizer brush held horizontal across the trailing left side for authentic curling balance.
    const stX = bx - nx * 24 * s + cos * 12 * s;
    const stY = by - ny * 24 * s + sin * 12 * s;
    const stEndX = bx - nx * 20 * s - cos * 38 * s;
    const stEndY = by - ny * 20 * s - sin * 38 * s;
    ctx.strokeStyle = '#362111';
    ctx.lineWidth = 4.6 * s;
    ctx.beginPath();
    ctx.moveTo(stX, stY);
    ctx.lineTo(stEndX, stEndY);
    ctx.stroke();
    ctx.strokeStyle = '#B87A40';
    ctx.lineWidth = 2.6 * s;
    ctx.stroke();
    ctx.save();
    ctx.translate(stEndX, stEndY);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = '#1D2026';
    ctx.fillRect(-13 * s, -4.5 * s, 26 * s, 9 * s);
    ctx.fillStyle = '#E8BE5A';
    ctx.fillRect(-11 * s, -2.5 * s, 22 * s, 4 * s);
    ctx.restore();
  } else if (pose === 'celebrate') {
    // Raised broom aloft angled diagonally in triumph!
    const raiseX = bx + cos * 18 * s - nx * 36 * s;
    const raiseY = by + sin * 18 * s - ny * 36 * s;
    ctx.strokeStyle = '#362111';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(bx + nx * 8 * s, by + ny * 8 * s);
    ctx.lineTo(raiseX, raiseY);
    ctx.stroke();
    ctx.strokeStyle = '#B87A40';
    ctx.lineWidth = 3 * s;
    ctx.stroke();
    ctx.save();
    ctx.translate(raiseX, raiseY);
    ctx.rotate(angle - 0.55);
    ctx.fillStyle = '#191C22';
    ctx.fillRect(-16 * s, -5.5 * s, 32 * s, 11 * s);
    ctx.fillStyle = '#E8BE5A';
    ctx.fillRect(-14 * s, -3 * s, 28 * s, 5 * s);
    ctx.restore();
  } else if (pose === 'watch') {
    // Resting broom angled at side while watching the throw down the ice.
    const restX = bx + cos * 10 * s + nx * 24 * s;
    const restY = by + sin * 10 * s + ny * 24 * s;
    ctx.strokeStyle = '#362111';
    ctx.lineWidth = 4.6 * s;
    ctx.beginPath();
    ctx.moveTo(bx + nx * 12 * s, by + ny * 12 * s);
    ctx.lineTo(restX, restY);
    ctx.stroke();
    ctx.strokeStyle = '#B87A40';
    ctx.lineWidth = 2.6 * s;
    ctx.stroke();
    ctx.save();
    ctx.translate(restX, restY);
    ctx.rotate(angle + 0.35);
    ctx.fillStyle = '#1D2026';
    ctx.fillRect(-12 * s, -4 * s, 24 * s, 8 * s);
    ctx.fillStyle = '#E8BE5A';
    ctx.fillRect(-10 * s, -2 * s, 20 * s, 3.5 * s);
    ctx.restore();
  }

  // Outstretched arms + dark insulated gloves gripping the shaft or stone.
  const drawArm = (shX, shY, handX, handY) => {
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#161A20';
    ctx.lineWidth = 11 * s;
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.lineTo(handX, handY);
    ctx.stroke();
    ctx.strokeStyle = team.jacket;
    ctx.lineWidth = 7.4 * s;
    ctx.stroke();
    ctx.fillStyle = '#1D2229';
    ctx.beginPath();
    ctx.arc(handX, handY, 4.6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1 * s;
    ctx.stroke();
  };

  const shLX = bx - nx * 18 * s + cos * 3 * s;
  const shLY = by - ny * 18 * s + sin * 3 * s;
  const shRX = bx + nx * 18 * s + cos * 3 * s;
  const shRY = by + ny * 18 * s + sin * 3 * s;

  if (pose === 'sweep' || pose === 'ready') {
    const tLow = 0.56;
    const tHi = 0.24;
    const shaftStartX = bx - nx * side * 7 * s - cos * 6 * s;
    const shaftStartY = by - ny * side * 7 * s - sin * 6 * s;
    const lowX = shaftStartX + (px - shaftStartX) * tLow;
    const lowY = shaftStartY + (py - shaftStartY) * tLow;
    const hiX = shaftStartX + (px - shaftStartX) * tHi;
    const hiY = shaftStartY + (py - shaftStartY) * tHi;
    drawArm(shLX, shLY, side > 0 ? lowX : hiX, side > 0 ? lowY : hiY);
    drawArm(shRX, shRY, side > 0 ? hiX : lowX, side > 0 ? hiY : lowY);
  } else if (pose === 'deliver') {
    drawArm(shLX, shLY, bx - nx * 22 * s + cos * 4 * s, by - ny * 22 * s + sin * 4 * s);
    drawArm(shRX, shRY, bx + cos * 28 * s, by + sin * 28 * s);
  } else if (pose === 'celebrate') {
    drawArm(shLX, shLY, bx - nx * 22 * s + cos * 16 * s, by - ny * 22 * s + sin * 16 * s);
    drawArm(shRX, shRY, bx + nx * 16 * s + cos * 18 * s, by + ny * 16 * s + sin * 18 * s);
  } else {
    drawArm(shLX, shLY, bx - nx * 14 * s + cos * 16 * s, by - ny * 14 * s + sin * 16 * s);
    drawArm(shRX, shRY, bx + nx * 15 * s + cos * 13 * s, by + ny * 15 * s + sin * 13 * s);
  }

  // Fluttering quarry scarf trailing behind collar for instant sense of motion.
  const scarfColor = teamId === 0 ? '#F4C542' : '#96E2EA';
  const sway = Math.sin(time * 16 + side) * 4 * s;
  ctx.strokeStyle = '#191C22';
  ctx.lineWidth = 7.5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bx - cos * 4 * s, by - sin * 4 * s);
  ctx.quadraticCurveTo(bx - cos * 18 * s + nx * sway, by - sin * 18 * s + ny * sway, bx - cos * 28 * s - nx * side * 8 * s, by - sin * 28 * s - ny * side * 8 * s);
  ctx.stroke();
  ctx.strokeStyle = scarfColor;
  ctx.lineWidth = 4.6 * s;
  ctx.stroke();

  // Layered shaded curling jacket torso with crisp dark outline + bold cream chevron stripe.
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(angle);
  const torsoLen = (pose === 'sweep' || pose === 'deliver' ? 21 : 16) * s;
  const torsoWid = 24 * s;
  const coatGrad = ctx.createLinearGradient(-torsoLen, -torsoWid, torsoLen, torsoWid);
  coatGrad.addColorStop(0, team.dark);
  coatGrad.addColorStop(0.45, team.jacket);
  coatGrad.addColorStop(1, team.light);
  ctx.fillStyle = coatGrad;
  ctx.strokeStyle = '#15191F';
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.ellipse(0, 0, torsoLen, torsoWid, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Bold ivory team shoulder chevron for unmistakable curling jacket readability at 320px.
  ctx.fillStyle = '#F6F2E8';
  ctx.beginPath();
  ctx.moveTo(2 * s, -torsoWid + 3 * s);
  ctx.lineTo(8 * s, -torsoWid + 5 * s);
  ctx.lineTo(-2 * s, 0);
  ctx.lineTo(8 * s, torsoWid - 5 * s);
  ctx.lineTo(2 * s, torsoWid - 3 * s);
  ctx.lineTo(-9 * s, 0);
  ctx.closePath();
  ctx.fill();
  // Head & chunky knit toque turned sharply forward looking at the broom/stone.
  const hx = (pose === 'sweep' || pose === 'deliver' ? 11 : 4) * s;
  ctx.fillStyle = '#E6BE98';
  ctx.strokeStyle = '#181B21';
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.arc(hx + 4 * s, 0, 8.8 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = team.color;
  ctx.strokeStyle = '#161A20';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.arc(hx, 0, 9.6 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Ribbed white toque band + bright pom-pom.
  ctx.strokeStyle = '#F7F3E9';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.arc(hx, 0, 8.4 * s, -Math.PI * 0.62, Math.PI * 0.62);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(hx - 4 * s, 0, 3.6 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

/**
 * The two big leaning sweepers scrubbing right in front of a moving stone.
 * `options.overrides` lets shot staging nudge flank offsets slightly clear of nearby stones/curbs.
 */
export function drawSweepers(ctx, stone, time, options = {}) {
  if (Array.isArray(options.poses) && options.poses.length > 0) {
    for (const pose of options.poses) {
      drawAthlete(ctx, {
        teamId: stone.team,
        bodyX: pose.bodyX,
        bodyY: pose.bodyY,
        aimX: pose.padX,
        aimY: pose.padY,
        padX: pose.padX,
        padY: pose.padY,
        pose: 'sweep',
        side: pose.side ?? 1,
        time,
        scale: pose.scale ?? options.scale ?? 1.05,
      });
    }
    return;
  }
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const dx = stone.vx / speed;
  const dy = stone.vy / speed;
  const nx = -dy;
  const ny = dx;
  const px = toScreenX(stone.x);
  const py = toScreenY(stone.y);
  const r = stone.radius * VIEW.scale;
  const scale = options.scale ?? 1.05;
  const iceTop = toScreenY(-2.375) + 38;
  const iceBottom = toScreenY(2.375) - 38;
  const obstacles = options.obstacles ?? [];
  for (const side of [-1, 1]) {
    const padForward = r + 14;
    const padSide = side * (options.padSide ?? 14);
    const padX = px + dx * padForward + nx * padSide;
    const padY = py + dy * padForward + ny * padSide;
    const back = options.bodyBack ?? 10;
    const flank = side * (options.flank ?? (r + 56));
    let bodyX = px - dx * back + nx * flank;
    let bodyY = py - dy * back + ny * flank;
    bodyY = Math.max(iceTop, Math.min(iceBottom, bodyY));
    // Nudge live-play sweepers clear of stationary stones so silhouettes never swallow rocks.
    for (const other of obstacles) {
      if (other.out || other === stone) continue;
      const ox = toScreenX(other.x);
      const oy = toScreenY(other.y);
      const minDist = other.radius * VIEW.scale + 42;
      const ddx = bodyX - ox;
      const ddy = bodyY - oy;
      const dist = Math.hypot(ddx, ddy);
      if (dist > 0.01 && dist < minDist) {
        bodyX = ox + (ddx / dist) * minDist;
        bodyY = Math.max(iceTop, Math.min(iceBottom, oy + (ddy / dist) * minDist));
      }
    }
    drawAthlete(ctx, {
      teamId: stone.team,
      bodyX,
      bodyY,
      aimX: padX,
      aimY: padY,
      padX,
      padY,
      pose: 'sweep',
      side,
      time,
      scale,
    });
  }
}

/** Draw a single curling athlete in delivery, ready, watch, or celebrate pose. */
export function drawThrower(ctx, teamId, worldX, worldY, aimWorldX, aimWorldY, pose = 'deliver', time = 0, scale = 1.0) {
  drawAthlete(ctx, {
    teamId,
    bodyX: toScreenX(worldX),
    bodyY: toScreenY(worldY),
    aimX: toScreenX(aimWorldX),
    aimY: toScreenY(aimWorldY),
    pose,
    side: 1,
    time,
    scale,
  });
}

/** Draw bold kinetic recoil speed-lines and motion afterimage behind a hard-struck guard stone. */
export function drawRecoilLines(ctx, stone, intensity = 1) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < 0.8 || stone.out) return;
  const dx = stone.vx / speed;
  const dy = stone.vy / speed;
  const nx = -dy;
  const ny = dx;
  const px = toScreenX(stone.x);
  const py = toScreenY(stone.y);
  const r = stone.radius * VIEW.scale;
  const strength = Math.min(1.3, intensity);
  ctx.save();
  // Translucent recoil afterimage trailing cleanly behind the blasted stone.
  ctx.globalAlpha = 0.28 * Math.min(1, intensity);
  drawStoneAt(ctx, stone.team, stone.weight, px - dx * 24, py - dy * 24, stone.angle - 0.18, 0.38);
  ctx.lineCap = 'round';
  const offsets = [-r * 1.15, -r * 0.62, -r * 0.12, r * 0.38, r * 0.88, r * 1.28];
  offsets.forEach((off, idx) => {
    const len = (idx === 2 || idx === 3 ? 58 : idx === 1 || idx === 4 ? 46 : 34) * Math.min(1.25, speed / 3.4) * strength;
    const sx = px - dx * (r + 3) + nx * off;
    const sy = py - dy * (r + 3) + ny * off;
    // Dark teal shadow under-stroke so white recoil lines pop off bright ice AND copper ring alike.
    ctx.strokeStyle = 'rgba(14,48,58,0.48)';
    ctx.lineWidth = idx === 2 ? 7.2 : 5.0;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - dx * len, sy - dy * len);
    ctx.stroke();
    ctx.strokeStyle = idx === 2 || idx === 3 ? '#FFFFFF' : '#CCF4FA';
    ctx.lineWidth = idx === 2 ? 4.4 : 2.9;
    ctx.stroke();
  });
  // Crisp curved bow shock wrapping around the leading edge of the flying guard.
  const arcR = r + 7;
  const heading = Math.atan2(dy, dx);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(px, py, arcR, heading - 0.95, heading + 0.95);
  ctx.stroke();
  ctx.restore();
}

/** Ice spray: short-lived chips, frost puffs and high-energy impact shockwaves. */
export function createSpray() {
  return { bits: [], impacts: [], rng: createRng(99) };
}

export function burstImpact(spray, x, y, speed, mass, nx = 1, ny = 0) {
  const rng = spray.rng;
  const heavy = mass > 1.5;
  const count = Math.min(110, Math.round((heavy ? 24 : 12) + speed * (heavy ? 18 : 11) * Math.sqrt(mass)));
  for (let k = 0; k < count; k += 1) {
    const a = rng() * Math.PI * 2;
    const v = rng.range(0.55, heavy ? 3.2 : 2.2) * (0.65 + speed * 0.45);
    spray.bits.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: rng.range(0.38, heavy ? 0.95 : 0.78),
      age: 0,
      size: rng.range(1.6, heavy ? 4.4 : 3.2),
      kind: rng() < 0.65 ? 0 : 1,
    });
  }
  if (speed > 0.65) {
    spray.impacts.push({ x, y, speed, mass, nx, ny, life: 0.42, age: 0 });
  }
}

export function puffSweep(spray, stone) {
  const rng = spray.rng;
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  for (let k = 0; k < 2; k += 1) {
    const side = rng() < 0.5 ? -1 : 1;
    spray.bits.push({
      x: stone.x + (stone.vx / speed) * (stone.radius + 0.25),
      y: stone.y + (stone.vy / speed) * (stone.radius + 0.25) + side * rng.range(0.05, 0.3),
      vx: rng.range(-0.3, 0.3) - stone.vx * 0.1,
      vy: side * rng.range(0.2, 0.6),
      life: rng.range(0.3, 0.6),
      age: 0,
      size: rng.range(2.2, 5.4),
      kind: 2,
    });
  }
}

export function stepSpray(spray, dt = PHYSICS.dt) {
  for (const bit of spray.bits) {
    bit.age += dt;
    bit.x += bit.vx * dt;
    bit.y += bit.vy * dt;
    bit.vx *= 0.96;
    bit.vy *= 0.96;
  }
  for (const imp of spray.impacts) imp.age += dt;
  spray.bits = spray.bits.filter((bit) => bit.age < bit.life);
  spray.impacts = spray.impacts.filter((imp) => imp.age < imp.life);
}

/** Draw sharp radial starburst fractures and shockwave ring at recent hard collision points. */
export function drawImpactFx(ctx, spray) {
  for (const imp of spray.impacts) {
    const t = imp.age / imp.life;
    const fade = Math.max(0, 1 - t);
    const px = toScreenX(imp.x);
    const py = toScreenY(imp.y);
    const heavy = imp.mass > 1.5;
    const rad = (24 + t * (heavy ? 58 : 36)) * Math.min(1.25, 0.72 + imp.speed * 0.18);
    ctx.save();
    // Crisp frosted shock plume halo behind shards.
    const plume = ctx.createRadialGradient(px, py, 2, px, py, rad * 0.98);
    plume.addColorStop(0, `rgba(255,255,255,${0.86 * fade})`);
    plume.addColorStop(0.5, `rgba(170,232,244,${0.44 * fade})`);
    plume.addColorStop(1, 'rgba(170,232,244,0)');
    ctx.fillStyle = plume;
    ctx.beginPath();
    ctx.arc(px, py, rad * 0.98, 0, Math.PI * 2);
    ctx.fill();

    // Expanding broken shockwave ring with dark edge contrast for 320px thumbnail punch.
    ctx.strokeStyle = `rgba(14,48,58,${0.42 * fade})`;
    ctx.lineWidth = (heavy ? 6.6 : 4.2) * fade + 1.2;
    ctx.beginPath();
    ctx.arc(px, py, rad * 0.76, -Math.PI * 0.85, Math.PI * 0.85);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.95 * fade})`;
    ctx.lineWidth = (heavy ? 4.2 : 2.8) * fade + 0.8;
    ctx.stroke();

    // Sharp radial kinetic crack/starburst spikes.
    const spikes = heavy ? 12 : 7;
    ctx.lineCap = 'round';
    for (let k = 0; k < spikes; k += 1) {
      const a = (k / spikes) * Math.PI * 2 + 0.25;
      const r0 = rad * (k % 2 === 0 ? 0.18 : 0.3);
      const r1 = rad * (k % 2 === 0 ? 1.38 : 0.95);
      ctx.strokeStyle = `rgba(14,50,62,${0.62 * fade})`;
      ctx.lineWidth = 4.2 * fade + 1.3;
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(a) * r0, py + Math.sin(a) * r0);
      ctx.lineTo(px + Math.cos(a) * r1, py + Math.sin(a) * r1);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${0.98 * fade})`;
      ctx.lineWidth = 2.4 * fade + 0.9;
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawSpray(ctx, spray) {
  for (const bit of spray.bits) {
    const fade = 1 - bit.age / bit.life;
    const px = toScreenX(bit.x);
    const py = toScreenY(bit.y);
    if (bit.kind === 2) {
      ctx.fillStyle = `rgba(255,255,255,${0.46 * fade})`;
      ctx.beginPath();
      ctx.arc(px, py, bit.size * (1.45 - fade * 0.4), 0, Math.PI * 2);
      ctx.fill();
    } else {
      const ang = Math.atan2(bit.vy, bit.vx);
      const len = bit.size * 3.1;
      ctx.strokeStyle = bit.kind === 0 ? `rgba(255,255,255,${0.96 * fade})` : `rgba(110,204,224,${0.9 * fade})`;
      ctx.lineWidth = Math.max(1.5, bit.size * 0.65);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px - Math.cos(ang) * len * 0.5, py - Math.sin(ang) * len * 0.5);
      ctx.lineTo(px + Math.cos(ang) * len * 0.5, py + Math.sin(ang) * len * 0.5);
      ctx.stroke();
    }
  }
}
