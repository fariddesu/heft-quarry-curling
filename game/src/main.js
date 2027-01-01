// Main game loop for HEFT: ties quarry rendering, physics, AI skip, input, procedural audio,
// HUD strip and deterministic ?shot= staging into one clean 1280x800 canvas.
import { MATCH_ENDS, PHYSICS, PITS, SHEET, TEAMS, VIEW, WEIGHTS } from './config.js';
import { createRng, seedFrom } from './rng.js';
import { anyMoving, applyHogRule, deliverStone, projectedStopX, setPit, stepStones } from './physics.js';
import { availableWeights, countEnd, createMatch, endComplete, finishEnd, takeFromRack, throwingTeam } from './rules.js';
import { chooseThrow, wantsSweep } from './ai-skip.js';
import { quarryCanvas } from './paint-quarry.js';
import { burstImpact, clearTrails, createSpray, createTrailLayer, drawImpactFx, drawRecoilLines, drawSpray, drawStone, drawSweepers, drawThrower, paintTrails, puffSweep, stepSpray } from './paint-stones.js';
import { drawHudStrip } from './hud-strip.js';
import { drawAimGuide, drawRacks, drawShotMarker } from './scene-ui.js';
import { drawEndPlaque, drawFinal, drawHint, drawTitle } from './overlays.js';
import { createAudio } from './audio.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number(params.get('seed') ?? 2026);

const audio = createAudio();
const rng = createRng(seedFrom('heft', seedParam));

const settings = {
  pitIndex: 0,
  mode: 'ai',
};

const world = {
  match: createMatch({ ends: MATCH_ENDS, hammer: 1, pitIndex: 0, players: [true, false] }),
  phase: 'title',
  thrower: 0,
  activeStone: null,
  aiPlan: null,
  aiTimer: 0,
  endPauseTimer: 0,
  endSummary: null,
  endSummaryNum: 1,
  fastForward: false,
  sweeping: false,
  showHint: true,
  time: 0,
  trail: createTrailLayer(),
  spray: createSpray(),
  aim: {
    team: 0,
    weightId: 'cobble',
    targetX: SHEET.tee,
    targetY: -0.35,
    distance: 10.5,
    spin: 1,
    charging: false,
    power: 0.42,
    chargeDir: 1,
  },
};

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function fitCanvas() {
  const vw = window.innerWidth || VIEW.width;
  const vh = window.innerHeight || VIEW.height;
  const scale = Math.min(vw / VIEW.width, vh / VIEW.height);
  canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
}

function prepareTurn() {
  const team = throwingTeam(world.match);
  world.thrower = team;
  world.activeStone = null;
  world.sweeping = false;
  world.fastForward = false;
  const avail = availableWeights(world.match, team);
  if (world.match.players[team]) {
    const preferred = avail.includes(world.aim.weightId) ? world.aim.weightId : avail[0];
    world.aim.team = team;
    world.aim.weightId = preferred;
    world.aim.charging = false;
    world.aim.power = 0.42;
    world.aim.distance = distanceFromPower(world.aim.power);
    world.phase = 'aim';
    announce(`End ${world.match.end}, ${TEAMS[team].name} throwing ${WEIGHTS[preferred].name}.`);
  } else {
    world.phase = 'ai-think';
    world.aiTimer = 0.55;
    world.aiPlan = null;
    announce(`End ${world.match.end}, ${TEAMS[team].name} skip reading the ice.`);
  }
}

function distanceFromPower(power) {
  return PHYSICS.minDistance + power * (PHYSICS.maxDistance - PHYSICS.minDistance);
}

function startNewMatch() {
  const players = settings.mode === 'duo' ? [true, true] : [true, false];
  setPit(PITS[settings.pitIndex]);
  world.match = createMatch({ ends: MATCH_ENDS, hammer: 1, pitIndex: settings.pitIndex, players });
  clearTrails(world.trail);
  world.spray.bits = [];
  world.spray.impacts = [];
  world.sweeperOptions = undefined;
  world.endSummary = null;
  prepareTurn();
}

function launchStone(team, weightId, targetX, targetY, distance, spin) {
  if (!takeFromRack(world.match, team, weightId)) return;
  const stone = deliverStone(team, weightId, targetX, targetY, distance, spin);
  world.match.stones.push(stone);
  world.activeStone = stone;
  world.phase = 'travel';
  world.sweeping = false;
  world.fastForward = false;
  audio.playRelease(weightId);
  announce(`${TEAMS[team].name} delivers a ${WEIGHTS[weightId].name}.`);
}

function settleTurn() {
  applyHogRule(world.match.stones);
  world.match.stones = world.match.stones.filter((s) => !s.out);
  world.match.throwIndex += 1;
  world.activeStone = null;
  world.sweeping = false;
  world.fastForward = false;
  audio.silenceSlide();

  if (endComplete(world.match)) {
    world.endSummaryNum = world.match.end;
    world.endSummary = finishEnd(world.match);
    audio.playEndChime(world.endSummary.points);
    if (world.match.over) {
      world.phase = 'final';
      world.thrower = -1;
      announce(`Final score: ${TEAMS[0].name} ${world.match.scores[0]}, ${TEAMS[1].name} ${world.match.scores[1]}.`);
    } else {
      world.phase = 'end-pause';
      world.endPauseTimer = 2.6;
      world.thrower = -1;
      announce(`End ${world.endSummaryNum} complete. Score ${world.match.scores[0]} to ${world.match.scores[1]}.`);
    }
    return;
  }
  prepareTurn();
}

function stepPhysics(dt) {
  const steps = world.fastForward ? 4 : 1;
  let accum = dt * steps;
  let sweepTick = 0;
  while (accum > 0) {
    const step = Math.min(PHYSICS.dt, accum);
    accum -= step;
    if (world.activeStone && world.activeStone.moving) {
      const humanTurn = world.match.players[world.thrower];
      if (humanTurn) {
        world.activeStone.swept = world.sweeping;
      } else {
        world.activeStone.swept = wantsSweep(world.activeStone, world.aiPlan, projectedStopX(world.activeStone));
      }
      if (world.activeStone.swept) {
        sweepTick += 1;
        if (sweepTick % 4 === 0) puffSweep(world.spray, world.activeStone);
      }
    }
    const events = stepStones(world.match.stones, step);
    paintTrails(world.trail, world.match.stones);
    for (const ev of events) {
      if (ev.type === 'impact') {
        burstImpact(world.spray, ev.x, ev.y, ev.speed, Math.max(ev.a.mass, ev.b.mass));
        audio.playImpact(ev.speed, ev.a.mass, ev.b.mass);
      }
    }
    stepSpray(world.spray, step);
    if (!anyMoving(world.match.stones)) {
      settleTurn();
      return;
    }
  }
  let maxSpeed = 0;
  let massSum = 0;
  let count = 0;
  for (const s of world.match.stones) {
    if (!s.out && s.moving) {
      const sp = Math.hypot(s.vx, s.vy);
      if (sp > maxSpeed) maxSpeed = sp;
      massSum += s.mass;
      count += 1;
    }
  }
  audio.updateSlide(maxSpeed, count ? massSum / count : 1, Boolean(world.activeStone && world.activeStone.swept), world.time);
}

function update(dt) {
  world.time += dt;
  input.stepKeyboard(dt);
  if (world.phase === 'aim' && world.aim.charging) {
    world.aim.power += world.aim.chargeDir * dt * 0.68;
    if (world.aim.power >= 1) { world.aim.power = 1; world.aim.chargeDir = -1; }
    else if (world.aim.power <= 0.08) { world.aim.power = 0.08; world.aim.chargeDir = 1; }
    world.aim.distance = distanceFromPower(world.aim.power);
  } else if (world.phase === 'ai-think') {
    world.aiTimer -= dt;
    if (world.aiTimer <= 0) {
      const team = throwingTeam(world.match);
      world.aiPlan = chooseThrow(world.match, team, rng, 0.72);
      launchStone(team, world.aiPlan.weightId, world.aiPlan.targetX, world.aiPlan.targetY, world.aiPlan.distance, world.aiPlan.spin);
    }
  } else if (world.phase === 'travel') {
    stepPhysics(dt);
  } else if (world.phase === 'end-pause') {
    stepSpray(world.spray, dt);
    world.endPauseTimer -= dt;
    if (world.endPauseTimer <= 0) {
      clearTrails(world.trail);
      world.endSummary = null;
      prepareTurn();
    }
  } else {
    stepSpray(world.spray, dt);
  }
}

function render() {
  ctx.drawImage(quarryCanvas(world.match.pitIndex), 0, 0);
  ctx.drawImage(world.trail.canvas, 0, 0);

  const selected = world.phase === 'aim' ? { team: world.aim.team, weightId: world.aim.weightId } : null;
  drawRacks(ctx, world.match, selected, world.time);

  const stand = countEnd(world.match.stones);
  if (stand.counted.length > 0 && world.phase !== 'title') {
    drawShotMarker(ctx, stand.counted[0], world.time);
  }

  for (const stone of world.match.stones) {
    if (!stone.out && stone.moving && stone !== world.activeStone) drawRecoilLines(ctx, stone);
  }

  drawImpactFx(ctx, world.spray);

  for (const stone of world.match.stones) {
    if (!stone.out) drawStone(ctx, stone);
  }

  if (world.phase === 'aim') {
    // Draw thrower behind the stone first so the delivery stone, charge arc and curl arrow stay 100% clear.
    drawThrower(ctx, world.aim.team, -0.22, 0.02, world.aim.targetX, world.aim.targetY, 'deliver', world.time, 0.96);
    drawThrower(ctx, world.aim.team, 5.1, -1.18, SHEET.tee, 0, 'ready', world.time, 0.96);
    drawAimGuide(ctx, world.aim, world.time);
  } else if (world.phase === 'travel') {
    // Follow-through thrower watching the shot from the hack.
    drawThrower(ctx, world.thrower >= 0 ? world.thrower : 0, 0.28, 0.02, SHEET.tee, 0, 'watch', world.time, 0.95);
    if (world.activeStone && world.activeStone.moving && world.activeStone.swept) {
      drawSweepers(ctx, world.activeStone, world.time, { ...(world.sweeperOptions ?? {}), obstacles: world.match.stones });
    }
  } else if (world.phase === 'final') {
    // Winning celebration & opponent sportsmanship on open ice clear of house and FINAL tablet.
    const winTeam = world.match.scores[0] >= world.match.scores[1] ? 0 : 1;
    drawThrower(ctx, winTeam, 6.95, 1.48, SHEET.tee, 0, 'celebrate', world.time, 1.05);
    drawThrower(ctx, 1 - winTeam, 12.1, -1.72, SHEET.tee, 0, 'watch', world.time, 0.94);
  }

  drawSpray(ctx, world.spray);

  drawHudStrip(ctx, world.match, world.phase === 'title' ? -1 : world.thrower);

  if (world.phase === 'title') {
    drawTitle(ctx, settings);
  } else if (world.phase === 'end-pause' && world.endSummary) {
    drawEndPlaque(ctx, world.endSummary, world.endSummaryNum);
  } else if (world.phase === 'final') {
    drawFinal(ctx, world.match);
  }

  if (world.showHint && (world.phase === 'aim' || world.phase === 'travel')) {
    drawHint(ctx, world.phase);
  }
}

const input = attachInput(canvas, {
  unlockAudio: () => audio.ensure(),
  getPhase: () => world.phase,
  getThrowingTeam: () => world.thrower,
  setPitIndex: (idx) => {
    settings.pitIndex = idx;
    world.match.pitIndex = idx;
    setPit(PITS[idx]);
    audio.playTick(440 + idx * 70);
  },
  clickTitleChip: (chip) => {
    if (chip.kind === 'pit') {
      settings.pitIndex = chip.value;
      world.match.pitIndex = chip.value;
      setPit(PITS[chip.value]);
      audio.playTick(460 + chip.value * 60);
    } else if (chip.kind === 'mode') {
      settings.mode = chip.value;
      audio.playTick(540);
    } else if (chip.kind === 'start') {
      audio.playTick(660);
      startNewMatch();
    }
  },
  startMatch: () => startNewMatch(),
  restart: () => {
    if (world.phase === 'final') {
      world.phase = 'title';
      clearTrails(world.trail);
      world.match = createMatch({ ends: MATCH_ENDS, hammer: 1, pitIndex: settings.pitIndex });
    } else {
      startNewMatch();
    }
  },
  advanceEnd: () => {
    if (world.phase === 'end-pause') {
      clearTrails(world.trail);
      world.endSummary = null;
      prepareTurn();
    }
  },
  selectWeight: (weightId) => {
    if (world.phase !== 'aim') return;
    const avail = availableWeights(world.match, world.aim.team);
    if (avail.includes(weightId)) {
      world.aim.weightId = weightId;
      audio.playTick(weightId === 'block' ? 320 : weightId === 'pebble' ? 680 : 480);
    }
  },
  cycleWeight: (dir) => {
    if (world.phase !== 'aim') return;
    const avail = availableWeights(world.match, world.aim.team);
    if (avail.length <= 1) return;
    const idx = Math.max(0, avail.indexOf(world.aim.weightId));
    const next = avail[(idx + dir + avail.length) % avail.length];
    world.aim.weightId = next;
    audio.playTick(next === 'block' ? 320 : next === 'pebble' ? 680 : 480);
  },
  flipCurl: () => {
    if (world.phase !== 'aim') return;
    world.aim.spin *= -1;
    audio.playTick(world.aim.spin > 0 ? 520 : 600);
  },
  setCurl: (spin) => {
    if (world.phase !== 'aim') return;
    if (world.aim.spin !== spin) {
      world.aim.spin = spin;
      audio.playTick(spin > 0 ? 520 : 600);
    }
  },
  aimAt: (wx, wy) => {
    if (world.phase !== 'aim') return;
    world.aim.targetX = wx;
    world.aim.targetY = wy;
  },
  nudgeAim: (dx, dy) => {
    if (world.phase !== 'aim') return;
    world.aim.targetX = Math.max(SHEET.hog - 0.8, Math.min(SHEET.boards - 0.15, world.aim.targetX + dx));
    world.aim.targetY = Math.max(-SHEET.halfWidth + 0.12, Math.min(SHEET.halfWidth - 0.12, world.aim.targetY + dy));
  },
  startCharge: () => {
    if (world.phase !== 'aim' || world.aim.charging) return;
    world.aim.charging = true;
    world.aim.power = 0.18;
    world.aim.chargeDir = 1;
    world.aim.distance = distanceFromPower(world.aim.power);
  },
  releaseThrow: () => {
    if (world.phase !== 'aim' || !world.aim.charging) return;
    world.aim.charging = false;
    launchStone(world.aim.team, world.aim.weightId, world.aim.targetX, world.aim.targetY, world.aim.distance, world.aim.spin);
  },
  setSweeping: (on) => {
    world.sweeping = Boolean(on);
  },
  toggleFast: () => {
    world.fastForward = !world.fastForward;
  },
  toggleHint: () => {
    world.showHint = !world.showHint;
  },
  toggleMute: () => {
    audio.toggleMute();
  },
});

fitCanvas();
window.addEventListener('resize', fitCanvas);

// Expose read-only state for automated playtests.
window.__HEFT_STATE__ = () => ({
  phase: world.phase,
  end: world.match.end,
  scores: world.match.scores.slice(),
  hammer: world.match.hammer,
  stones: world.match.stones.length,
  racks: world.match.racks.map((r) => r.slice()),
  aim: { ...world.aim },
});

if (shotParam) {
  stageShot(shotParam, world);
  render();
  window.__HEFT_READY__ = true;
} else {
  // Title backdrop: populate a calm quarry sheet with a few stones so the title screen is alive.
  setPit(PITS[0]);
  stageShot('blast', world);
  world.phase = 'title';
  world.thrower = -1;
  world.showHint = true;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  render();
  window.__HEFT_READY__ = true;
  requestAnimationFrame(frame);
}
