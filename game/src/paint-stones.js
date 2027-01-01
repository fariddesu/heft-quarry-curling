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

/** The two sweepers working in front of a swept stone, brooms scrubbing side to side. */
export function drawSweepers(ctx, stone, time) {
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const dx = stone.vx / speed;
  const dy = stone.vy / speed;
  const px = toScreenX(stone.x);
  const py = toScreenY(stone.y);
  const r = stone.radius * VIEW.scale;
  const team = TEAMS[stone.team];
  for (const side of [-1, 1]) {
    const scrub = Math.sin(time * 22 + side) * 0.16 * VIEW.scale;
    const padX = px + dx * (r + 0.24 * VIEW.scale) - dy * scrub;
    const padY = py + dy * (r + 0.24 * VIEW.scale) + dx * scrub;
    const bodyX = px + dx * (r + 0.36 * VIEW.scale) - dy * side * 0.78 * VIEW.scale;
    const bodyY = py + dy * (r + 0.36 * VIEW.scale) + dx * side * 0.78 * VIEW.scale;
    ctx.strokeStyle = '#5B3A1E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bodyX, bodyY);
    ctx.lineTo(padX, padY);
    ctx.stroke();
    ctx.save();
    ctx.translate(padX, padY);
    ctx.rotate(Math.atan2(dy, dx) + Math.PI / 2);
    ctx.fillStyle = '#2A2C30';
    ctx.fillRect(-13, -4, 26, 8);
    ctx.fillStyle = '#D8B25A';
    ctx.fillRect(-12, -2, 24, 3);
    ctx.restore();
    ctx.save();
    ctx.translate(bodyX, bodyY);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(3, 4, 11, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.jacket;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(-2, -15, 4, 30);
    ctx.fillStyle = '#E3BC96';
    ctx.beginPath();
    ctx.arc(2, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.light;
    ctx.beginPath();
    ctx.arc(0, 0, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-1, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Ice spray: short-lived chips and frost puffs. */
export function createSpray() {
  return { bits: [], rng: createRng(99) };
}

export function burstImpact(spray, x, y, speed, mass) {
  const rng = spray.rng;
  const count = Math.min(70, Math.round(10 + speed * 10 * Math.sqrt(mass)));
  for (let k = 0; k < count; k += 1) {
    const a = rng() * Math.PI * 2;
    const v = rng.range(0.4, 2.2) * (0.6 + speed * 0.4);
    spray.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rng.range(0.35, 0.8), age: 0, size: rng.range(1.2, 3.4) * (mass > 1.5 ? 1.4 : 1), kind: rng() < 0.7 ? 0 : 1 });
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
      size: rng.range(2, 5),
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
  spray.bits = spray.bits.filter((bit) => bit.age < bit.life);
}

export function drawSpray(ctx, spray) {
  for (const bit of spray.bits) {
    const fade = 1 - bit.age / bit.life;
    const px = toScreenX(bit.x);
    const py = toScreenY(bit.y);
    if (bit.kind === 2) {
      ctx.fillStyle = `rgba(255,255,255,${0.36 * fade})`;
      ctx.beginPath();
      ctx.arc(px, py, bit.size * (1.4 - fade * 0.4), 0, Math.PI * 2);
      ctx.fill();
    } else {
      const ang = Math.atan2(bit.vy, bit.vx);
      const len = bit.size * 2.3;
      ctx.strokeStyle = bit.kind === 0 ? `rgba(255,255,255,${0.92 * fade})` : `rgba(115,185,205,${0.85 * fade})`;
      ctx.lineWidth = Math.max(1.2, bit.size * 0.55);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px - Math.cos(ang) * len * 0.5, py - Math.sin(ang) * len * 0.5);
      ctx.lineTo(px + Math.cos(ang) * len * 0.5, py + Math.sin(ang) * len * 0.5);
      ctx.stroke();
    }
  }
}
