// Dev tool: plays a whole AI-vs-AI match with the real rules and physics and prints each end, the
// weights each side threw and how long the skip took to think. Run: node tools/sim-match.mjs [seed]
import { PITS } from '../game/src/config.js';
import { applyHogRule, deliverStone, setPit, settle } from '../game/src/physics.js';
import { createMatch, endComplete, finishEnd, takeFromRack, throwingTeam } from '../game/src/rules.js';
import { chooseThrow } from '../game/src/ai-skip.js';
import { createRng } from '../game/src/rng.js';

const seed = Number(process.argv[2] ?? 7);
const rng = createRng(seed);
setPit(PITS[0]);
const match = createMatch({ players: [false, false] });
let thinkMax = 0;
while (!match.over) {
  const thrown = [[], []];
  while (!endComplete(match)) {
    const team = throwingTeam(match);
    const started = performance.now();
    const plan = chooseThrow(match, team, rng, 0.75);
    thinkMax = Math.max(thinkMax, performance.now() - started);
    takeFromRack(match, team, plan.weightId);
    thrown[team].push(plan.weightId[0].toUpperCase());
    match.stones.push(deliverStone(team, plan.weightId, plan.targetX, plan.targetY, plan.distance, plan.spin));
    settle(match.stones);
    applyHogRule(match.stones);
    match.stones = match.stones.filter((stone) => !stone.out);
    match.throwIndex += 1;
  }
  const end = match.end;
  const result = finishEnd(match);
  console.log(`end ${end}: team ${result.team} +${result.points}  V:${thrown[0].join('')} C:${thrown[1].join('')}  score ${match.scores.join('-')} hammer->${match.hammer}`);
}
console.log(`max think ${thinkMax.toFixed(0)} ms`);
