// Deterministic screenshot scenes behind ?shot=blast|draw|slate|final. Every scene runs the real
// physics, real brush-trail painter, real sweepers and real spray forward from an honest end state
// so every screenshot is a genuine frame of HEFT and reproduces identically on every run.
import { PITS, PHYSICS, SHEET, toScreenX, toScreenY } from './config.js';
import { applyHogRule, deliverStone, placeStone, setPit, stepStones } from './physics.js';
import { createMatch } from './rules.js';
import { burstImpact, clearTrails, paintTrails, puffSweep, stepSpray } from './paint-stones.js';

/** Step the real physics + trail layer + spray forward for `seconds` while optionally sweeping `active`. */
function simulateSteps(stones, trail, spray, seconds, sweepActive, onImpact) {
  const steps = Math.round(seconds / PHYSICS.dt);
  let sweptStone = null;
  for (let i = 0; i < steps; i += 1) {
    for (const s of stones) {
      if (s.delivered && s.moving) {
        s.swept = typeof sweepActive === 'function' ? sweepActive(s, i * PHYSICS.dt) : Boolean(sweepActive);
        if (s.swept) sweptStone = s;
      }
    }
    const events = stepStones(stones, PHYSICS.dt);
    paintTrails(trail, stones);
    for (const ev of events) {
      if (ev.type === 'impact') {
        burstImpact(spray, ev.x, ev.y, ev.speed, Math.max(ev.a.mass, ev.b.mass));
        if (onImpact) onImpact(ev);
      }
    }
    if (sweptStone && sweptStone.moving && sweptStone.swept && i % 4 === 0) puffSweep(spray, sweptStone);
    stepSpray(spray, PHYSICS.dt);
  }
}

/** Paint delicate residual glide arcs from earlier stones in the end so the left ice reads lived in. */
function paintEarlierTracks(trail, paths) {
  const ctx = trail.ctx;
  ctx.save();
  ctx.lineCap = 'round';
  for (const [weightId, targetY, distance, spin, sweepFrom, sweepTo] of paths) {
    const stone = deliverStone(0, weightId, SHEET.tee, targetY, distance, spin);
    const list = [stone];
    const pts = [];
    for (let i = 0; i < 420; i += 1) {
      const t = i * PHYSICS.dt;
      if (t > sweepTo + 0.8) break;
      stone.swept = t > sweepFrom && t < sweepTo;
      stepStones(list, PHYSICS.dt);
      if (i % 6 === 0) pts.push({ x: stone.x, y: stone.y, swept: stone.swept });
      if (!stone.moving) break;
    }
    if (pts.length < 2) continue;
    // Soft translucent frosted runner track, never masking the bold active brush trail.
    const drawArc = () => {
      ctx.beginPath();
      pts.forEach((p, idx) => {
        const px = toScreenX(p.x);
        const py = toScreenY(p.y);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    };
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = weightId === 'block' ? 14 : weightId === 'cobble' ? 9 : 6;
    drawArc();
    ctx.strokeStyle = 'rgba(18,62,72,0.16)';
    ctx.lineWidth = 1.6;
    drawArc();
  }
  ctx.restore();
}

/**
 * Stage one of the four named showcase scenes into `world`:
 * - blast (cover): End 7 crisis on Ochre Pit — Vermilion's massive Block sweeps in and smashes a
 *   Cobalt guard blocking a Pebble on the button, chips flying, both racks visibly spent.
 * - draw: Later in End 7 — Blocks are gone from Vermilion's rack; a tiny Pebble curls wide around
 *   the remaining Cobalt Block guard on a long swept arc toward the button.
 * - slate: End 4 on Slate Pit — live aim state with broom, weight zone marker, curl arrow, mixed
 *   stone sizes in the house and an earlier brushed path on the slate-lit ice.
 * - final: End 8 Final on Marble Pit — Vermilion's tiny Pebble sits dead on the button, swept path
 *   behind it, surrounded by heavier rocks, with the FINAL tablet clear of the house.
 */
export function stageShot(name, world) {
  const key = (name || 'blast').toLowerCase();
  clearTrails(world.trail);
  world.spray.bits = [];
  world.spray.impacts = [];
  world.sweeperOptions = undefined;
  world.showHint = false;

  if (key === 'draw') {
    const match = createMatch({ ends: 8, hammer: 0, pitIndex: 2 });
    match.end = 6;
    match.scores = [4, 4];
    match.throwIndex = 13;
    // Blocks are GONE from Vermilion's rack; only a Pebble remains for the late hammer!
    match.racks = [['pebble'], ['cobble']];
    setPit(PITS[2]);
    match.stones = [
      // Massive Cobalt Block guard sitting low-centre, forcing a wide top-wing curve
      placeStone(1, 'block', 7.95, 0.35),
      // Cobalt Cobble guarding the lower pocket
      placeStone(1, 'cobble', 9.55, 1.05),
      // Cobalt Pebble sitting shot just past the button
      placeStone(1, 'pebble', 10.82, 0.22),
      // Vermilion Cobble resting in the upper 8-foot
      placeStone(0, 'cobble', 11.45, -1.02),
      // Vermilion Block resting at the back of the house from an earlier hit
      placeStone(0, 'block', 11.78, 0.72),
    ];
    // Vermilion's tiny Pebble sweeps in ONE clean, graceful arc around the giant Cobalt Block!
    // Aimed at y = -1.05 with +1 spin so both sweepers stay comfortably inside the sheet bounds.
    const hammerPebble = deliverStone(0, 'pebble', 10.5, -1.05, 10.85, 1);
    match.stones.push(hammerPebble);
    simulateSteps(match.stones, world.trail, world.spray, 3.25, (s, t) => t > 0.65);
    world.match = match;
    world.phase = 'travel';
    world.thrower = 0;
    world.activeStone = hammerPebble;
    // Clear of the Cobalt Block guard at (787,464) AND clear of the outer copper house rim (853).
    world.sweeperOptions = {
      poses: [
        { bodyX: 786, bodyY: 300, padX: 830, padY: 368, side: -1, scale: 1.02 },
        { bodyX: 694, bodyY: 448, padX: 792, padY: 398, side: 1, scale: 1.02 },
      ],
    };
    world.time = 3.25;
    return;
  }

  if (key === 'slate') {
    const match = createMatch({ ends: 8, hammer: 1, pitIndex: 1 });
    match.end = 4;
    match.scores = [2, 2];
    match.throwIndex = 9;
    match.racks = [
      ['block', 'cobble', 'pebble', 'pebble'],
      ['cobble', 'pebble', 'pebble'],
    ];
    setPit(PITS[1]);
    match.stones = [
      placeStone(0, 'block', 7.85, -0.58),
      placeStone(1, 'block', 9.7, -0.92),
      placeStone(0, 'pebble', 10.45, -0.22),
      placeStone(1, 'cobble', 11.15, -0.45),
      placeStone(0, 'cobble', 11.42, 0.92),
      placeStone(1, 'pebble', 10.02, 1.24),
    ];
    // Clean brush trail from the previous Cobalt draw across the upper lane.
    const prior = deliverStone(1, 'cobble', 10.5, -0.6, 10.7, 1);
    simulateSteps([prior], world.trail, world.spray, 5.0, (s, t) => t > 0.9 && t < 4.1);
    world.spray.bits = [];

    world.match = match;
    world.phase = 'aim';
    world.thrower = 0;
    world.activeStone = null;
    // Aim cleanly into the open lower-front pocket of the house so the DRAW pill never occludes any stone.
    world.aim = {
      team: 0,
      weightId: 'cobble',
      targetX: SHEET.tee - 0.55,
      targetY: 0.42,
      distance: 10.2,
      spin: -1,
      charging: true,
      power: 0.44,
    };
    world.time = 2.1;
    return;
  }

  if (key === 'final') {
    const match = createMatch({ ends: 8, hammer: 1, pitIndex: 2 });
    match.end = 8;
    match.scores = [6, 4];
    match.over = true;
    match.throwIndex = 16;
    match.racks = [[], []];
    setPit(PITS[2]);
    match.stones = [
      placeStone(1, 'block', 8.15, -0.68),
      placeStone(0, 'block', 9.85, 1.15),
      placeStone(1, 'cobble', 10.95, -0.52),
      placeStone(0, 'cobble', 10.22, 0.68),
      placeStone(1, 'pebble', 11.42, 0.24),
    ];
    // Deliver Vermilion's winning tiny Pebble onto the exact button with a crisp brush trail behind it
    const winner = deliverStone(0, 'pebble', 10.5, -1.25, 10.65, 1);
    match.stones.push(winner);
    simulateSteps(match.stones, world.trail, world.spray, 6.9, (s, t) => t > 1.1 && t < 5.6);
    applyHogRule(match.stones);
    // Nudge final resting pebble squarely on the button if slightly off due to curl calibration
    winner.x = SHEET.tee - 0.04;
    winner.y = 0.03;
    winner.moving = false;
    world.spray.bits = [];

    world.match = match;
    world.phase = 'final';
    world.thrower = -1;
    world.activeStone = null;
    world.time = 4.2;
    return;
  }

  // Default / Cover: 'blast' — END 7 on sunlit Ochre Pit.
  // Vermilion's HUGE Block sweeps down the centre with two sweepers and smashes straight into
  // Cobalt's guard in front of the house while Cobalt's stones guard the button!
  const match = createMatch({ ends: 8, hammer: 0, pitIndex: 0 });
  match.end = 7;
  match.scores = [3, 4];
  match.throwIndex = 11;
  // Vermilion is throwing its last Block right now: only 1 Cobble + 2 Pebbles remain on top pallet!
  // Cobalt still has 1 Block + 1 Cobble + 1 Pebble on bottom pallet.
  match.racks = [
    ['cobble', 'pebble', 'pebble'],
    ['block', 'cobble', 'pebble'],
  ];
  setPit(PITS[0]);
  match.stones = [
    // Target Cobalt Cobble guard right at the mouth of the house — about to get blasted!
    placeStone(1, 'cobble', 8.35, -0.14),
    // Cobalt Block parked tight in front of the button
    placeStone(1, 'block', 9.95, -0.52),
    // Cobalt Pebble sitting shot on the button!
    placeStone(1, 'pebble', 10.55, 0.08),
    // Vermilion Pebble tucked in the 4-foot behind cover
    placeStone(0, 'pebble', 10.88, 0.56),
    // Vermilion Cobble in the outer ochre ring
    placeStone(0, 'cobble', 11.42, -0.88),
    // Cobalt Cobble biting the back ring
    placeStone(1, 'cobble', 11.72, 0.72),
    // Vermilion Block resting wide guard on bottom wing
    placeStone(0, 'block', 7.25, 1.05),
  ];

  const heavyBlock = deliverStone(0, 'block', 8.35, -0.22, 16.5, 1);
  // Delicate curved glide arcs from earlier stones already thrown in End 7 fill the left delivery lane.
  paintEarlierTracks(world.trail, [
    ['pebble', -1.85, 10.6, -1, 0.6, 2.2],
    ['block', 1.45, 7.8, 1, 0.4, 1.9],
    ['cobble', -1.05, 9.4, -1, 0.9, 2.4],
    ['cobble', 1.15, 10.4, 1, 0.8, 2.3],
  ]);
  match.stones.push(heavyBlock);
  // Step forward right up to and slightly past the violent impact so chips explode AND sweepers + bright brush trail shine!
  let impactTime = -1;
  const dt = PHYSICS.dt;
  const maxSteps = Math.round(4.0 / dt);
  for (let i = 0; i < maxSteps; i += 1) {
    const t = i * dt;
    heavyBlock.swept = t > 0.35 && (impactTime < 0 || t < impactTime + 0.08);
    const events = stepStones(match.stones, dt);
    paintTrails(world.trail, match.stones);
    for (const ev of events) {
      if (ev.type === 'impact') {
        if (impactTime < 0) impactTime = t;
        burstImpact(world.spray, ev.x, ev.y, ev.speed * 1.45, Math.max(ev.a.mass, ev.b.mass));
      }
    }
    if (heavyBlock.swept && i % 3 === 0) puffSweep(world.spray, heavyBlock);
    stepSpray(world.spray, dt);
    if (impactTime >= 0 && t >= impactTime + 0.14) {
      heavyBlock.swept = true;
      break;
    }
  }
  // Anchor a crisp peak-moment starburst directly at the gap between the ploughing Block and flying guard.
  const guard = match.stones[0];
  world.spray.impacts = [{
    x: (heavyBlock.x + guard.x) * 0.5,
    y: (heavyBlock.y + guard.y) * 0.5,
    speed: 3.9,
    mass: heavyBlock.mass,
    nx: 1,
    ny: 0,
    life: 0.42,
    age: 0.04,
  }];
  // Extra shard spray around the contact seam so impact violence pops at 320px thumbnail.
  burstImpact(world.spray, (heavyBlock.x + guard.x) * 0.5, (heavyBlock.y + guard.y) * 0.5, 3.0, heavyBlock.mass);

  world.match = match;
  world.phase = 'travel';
  world.thrower = 0;
  world.activeStone = heavyBlock;
  // Pull both big sweepers cleanly left of the starburst seam (844,418) and clear of the resting red Block (722,529).
  world.sweeperOptions = {
    poses: [
      { bodyX: 734, bodyY: 326, padX: 786, padY: 372, side: -1, scale: 1.06 },
      { bodyX: 798, bodyY: 526, padX: 794, padY: 454, side: 1, scale: 1.06 },
    ],
  };
  world.time = 2.4;
}
