// Stone physics on quarry ice: each stone slows under friction set by its weight, curls by its spin
// (more as it slows), bends less and runs farther while swept, and trades momentum by mass in every
// collision, so a Block ploughs through a Pebble and a Pebble bounces off a Block.
import { HOUSE_RADIUS, PHYSICS, SHEET, WEIGHTS } from './config.js';

let nextId = 1;

/** Deceleration (m/s^2) of an unswept stone of this weight on this pit. */
export function decelOf(weight, pit) {
  return PHYSICS.decel * weight.drag * pit.ice;
}

/** Release speed that stops a straight, unswept stone `distance` metres from the release point. */
export function speedForDistance(weightId, distance, pit) {
  return Math.sqrt(2 * decelOf(WEIGHTS[weightId], pit) * distance);
}

/**
 * A delivered stone: released from the centre line toward the broom at (targetX, targetY), with the
 * weight to travel `distance` metres if nothing swept or stopped it, and spin +1 (curls toward +y)
 * or -1.
 */
export function deliverStone(team, weightId, targetX, targetY, distance, spin) {
  const speed = speedForDistance(weightId, distance, currentPit);
  const dx = targetX - SHEET.release;
  const dy = targetY;
  const length = Math.hypot(dx, dy) || 1;
  const weight = WEIGHTS[weightId];
  return {
    id: nextId++,
    team,
    weight: weightId,
    radius: weight.radius,
    mass: weight.mass,
    x: SHEET.release,
    y: 0,
    vx: (dx / length) * speed,
    vy: (dy / length) * speed,
    spin,
    angle: 0,
    moving: true,
    swept: false,
    delivered: true,
    out: false,
  };
}

/** A stone at rest at (x, y), for scenes and tests. */
export function placeStone(team, weightId, x, y) {
  const weight = WEIGHTS[weightId];
  return { id: nextId++, team, weight: weightId, radius: weight.radius, mass: weight.mass, x, y, vx: 0, vy: 0, spin: 0, angle: 0, moving: false, swept: false, delivered: false, out: false };
}

let currentPit = { ice: 1, curl: 1 };
/** The pit whose ice every following step and delivery uses. */
export function setPit(pit) {
  currentPit = pit;
}
export function getPit() {
  return currentPit;
}

/** Move one stone one step: friction, curl and its rotation. */
function advanceStone(stone, dt) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < PHYSICS.stopSpeed) {
    stone.vx = 0;
    stone.vy = 0;
    stone.moving = false;
    return;
  }
  const weight = WEIGHTS[stone.weight];
  const sweep = stone.swept ? PHYSICS.sweepDrag : 1;
  const next = Math.max(0, speed - decelOf(weight, currentPit) * sweep * dt);
  const dirX = stone.vx / speed;
  const dirY = stone.vy / speed;
  const curl = stone.spin * PHYSICS.curlK * weight.curl * currentPit.curl * (stone.swept ? PHYSICS.sweepCurl : 1) / (PHYSICS.curlSoft + speed);
  let vx = dirX * speed - dirY * curl * dt;
  let vy = dirY * speed + dirX * curl * dt;
  const turned = Math.hypot(vx, vy) || 1;
  vx = (vx / turned) * next;
  vy = (vy / turned) * next;
  stone.vx = vx;
  stone.vy = vy;
  stone.x += vx * dt;
  stone.y += vy * dt;
  stone.angle += stone.spin * (0.6 + speed * 0.35) * dt;
  if (next === 0) stone.moving = false;
}

/** Resolve one pair's overlap and exchange momentum by mass. Returns the impact speed (0 when none). */
function collidePair(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const reach = a.radius + b.radius;
  const distSq = dx * dx + dy * dy;
  if (distSq >= reach * reach || distSq === 0) return 0;
  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  const invA = 1 / a.mass;
  const invB = 1 / b.mass;
  const overlap = reach - dist;
  a.x -= nx * overlap * (invA / (invA + invB));
  a.y -= ny * overlap * (invA / (invA + invB));
  b.x += nx * overlap * (invB / (invA + invB));
  b.y += ny * overlap * (invB / (invA + invB));
  const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (closing <= 0) return 0;
  const impulse = ((1 + PHYSICS.restitution) * closing) / (invA + invB);
  a.vx -= impulse * invA * nx;
  a.vy -= impulse * invA * ny;
  b.vx += impulse * invB * nx;
  b.vy += impulse * invB * ny;
  a.spin *= PHYSICS.spinKeep;
  b.spin *= PHYSICS.spinKeep;
  a.moving = true;
  b.moving = true;
  return closing;
}

/** Take stones that left play off the sheet: over a side line or wholly beyond the back line. */
function markOut(stone) {
  if (stone.out) return false;
  if (Math.abs(stone.y) + stone.radius > SHEET.halfWidth || stone.x - stone.radius > SHEET.back + (stone.moving ? 0.9 : 0)) {
    stone.out = true;
    stone.moving = false;
    stone.vx = 0;
    stone.vy = 0;
    return true;
  }
  return false;
}

/**
 * One physics step for every stone in play. Returns the events of the step: impacts (with the pair,
 * point and speed) and stones that went out, for sound and spray.
 */
export function stepStones(stones, dt = PHYSICS.dt) {
  const events = [];
  for (const stone of stones) if (!stone.out && stone.moving) advanceStone(stone, dt);
  for (let i = 0; i < stones.length; i += 1) {
    const a = stones[i];
    if (a.out) continue;
    for (let j = i + 1; j < stones.length; j += 1) {
      const b = stones[j];
      if (b.out || (!a.moving && !b.moving)) continue;
      const hit = collidePair(a, b);
      if (hit > 0) events.push({ type: 'impact', a, b, speed: hit, x: (a.x * b.radius + b.x * a.radius) / (a.radius + b.radius), y: (a.y * b.radius + b.y * a.radius) / (a.radius + b.radius) });
    }
  }
  for (const stone of stones) {
    if (stone.x - stone.radius > SHEET.boards && !stone.out) stone.x = SHEET.boards + stone.radius;
    if (markOut(stone)) events.push({ type: 'out', stone });
  }
  return events;
}

export function anyMoving(stones) {
  return stones.some((stone) => !stone.out && stone.moving);
}

/** After the delivered stone stops: a stone that never reached the hog line is out of play. */
export function applyHogRule(stones) {
  for (const stone of stones) {
    if (!stone.out && stone.delivered && stone.x + stone.radius < SHEET.hog) stone.out = true;
    stone.delivered = false;
    stone.swept = false;
  }
}

/** Distance from the button to the nearest edge of the stone: what counts for shot stone. */
export function edgeDistance(stone) {
  return Math.max(0, Math.hypot(stone.x - SHEET.tee, stone.y) - stone.radius);
}

export function inHouse(stone) {
  return !stone.out && edgeDistance(stone) <= HOUSE_RADIUS;
}

/** Where an unswept stone moving at `speed` would stop if it went straight on. */
export function projectedStopX(stone) {
  const speed = Math.hypot(stone.vx, stone.vy);
  const decel = decelOf(WEIGHTS[stone.weight], currentPit);
  return stone.x + (stone.vx / (speed || 1)) * (speed * speed) / (2 * decel);
}

/** A deep copy of the stones, for look-ahead simulations. */
export function cloneStones(stones) {
  return stones.map((stone) => ({ ...stone }));
}

/** Run stones until nothing moves (or `limit` seconds pass). */
export function settle(stones, dt = PHYSICS.dt, limit = 30) {
  for (let t = 0; t < limit && anyMoving(stones); t += dt) stepStones(stones, dt);
  applyHogRule(stones);
  return stones;
}
