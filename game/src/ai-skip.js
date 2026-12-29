// The rival skip: for every weight still in its rack it tries a fan of brooms, spins and weights,
// plays each one forward with the real physics, scores the result, and keeps the best. It values a
// Block it has not thrown yet, so it saves heavy stones for the takeouts that need them and for the
// hammer, and then throws with a skip's honest error.
import { HOUSE_RADIUS, SHEET, WEIGHTS } from './config.js';
import { cloneStones, deliverStone, edgeDistance, inHouse, settle } from './physics.js';
import { availableWeights, countEnd, isHammerStone } from './rules.js';

const AIMS = [-1.65, -1.3, -0.95, -0.6, -0.3, 0, 0.3, 0.6, 0.95, 1.3, 1.65];
const DISTANCES = [7.4, 9.4, 10.5, 11.5];
const TAKEOUT = [15.5, 20];
const LOOK_DT = 1 / 60;

/** How good `stones` is for `team`: the count as it stands, then nearness to the button, guards and saved Blocks. */
export function scorePosition(stones, team, { hammerTeam, lastStone, blocksLeft }) {
  const result = countEnd(stones);
  let value = result.team === team ? result.points * 1.2 : result.team === -1 ? 0 : -result.points * 1.2;
  if (lastStone) return value;
  for (const stone of stones) {
    if (stone.out) continue;
    if (inHouse(stone)) {
      const near = (HOUSE_RADIUS - edgeDistance(stone)) / HOUSE_RADIUS;
      value += (stone.team === team ? 0.3 : -0.3) * near;
    } else if (stone.x > SHEET.hog + 0.4 && stone.x < SHEET.tee - HOUSE_RADIUS && Math.abs(stone.y) < 1.1) {
      const guard = stone.team === team ? (team !== hammerTeam ? 0.22 : 0.08) : -0.1;
      value += guard * (WEIGHTS[stone.weight].mass > 1.5 ? 1.4 : 1);
    }
  }
  value += blocksLeft * 0.28;
  return value;
}

/** Every throw worth trying from this position with this weight. */
function candidates(stones, team, weightId) {
  const list = [];
  for (const spin of [-1, 1]) {
    for (const aim of AIMS) for (const distance of DISTANCES) list.push({ weightId, targetX: SHEET.tee, targetY: aim, distance, spin });
    for (const stone of stones) {
      if (stone.out || stone.team === team) continue;
      for (const distance of TAKEOUT) {
        for (const offset of [-0.12, 0, 0.12]) list.push({ weightId, targetX: stone.x, targetY: stone.y + offset, distance, spin });
      }
    }
  }
  return list;
}

/** Choose the rival's next throw. `rng` supplies the execution error; `skill` 0..1 shrinks it. */
export function chooseThrow(match, team, rng, skill = 0.7) {
  const lastStone = isHammerStone(match);
  let best = null;
  for (const weightId of availableWeights(match, team)) {
    const blocksLeft = match.racks[team].filter((id) => id === 'block').length - (weightId === 'block' ? 1 : 0);
    for (const plan of candidates(match.stones, team, weightId)) {
      const stones = cloneStones(match.stones);
      stones.push(deliverStone(team, plan.weightId, plan.targetX, plan.targetY, plan.distance, plan.spin));
      settle(stones, LOOK_DT, 25);
      const value = scorePosition(stones, team, { hammerTeam: match.hammer, lastStone, blocksLeft });
      if (best === null || value > best.value) best = { ...plan, value };
    }
  }
  const error = 1.15 - skill;
  return {
    ...best,
    targetY: best.targetY + rng.normal() * 0.08 * error,
    distance: Math.max(4.5, best.distance + rng.normal() * 0.55 * error),
    plannedDistance: best.distance,
  };
}

/** While the rival's own stone runs: sweep when it is going to come up short of the plan. */
export function wantsSweep(stone, plan, projectedStop) {
  if (!plan || stone.x < 1 || stone.x > SHEET.tee + 0.6) return false;
  const aimedStop = SHEET.release + Math.min(plan.plannedDistance, SHEET.back - 0.3);
  return projectedStop < aimedStop - 0.2;
}
