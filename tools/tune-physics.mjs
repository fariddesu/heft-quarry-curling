// Dev tool: prints how far each weight travels and curls for a straight draw, swept and unswept,
// so the physics constants can be tuned. Run: node tools/tune-physics.mjs
import { PITS } from '../game/src/config.js';
import { deliverStone, setPit, stepStones, anyMoving } from '../game/src/physics.js';

for (const pit of PITS) {
  setPit(pit);
  for (const weight of ['block', 'cobble', 'pebble']) {
    for (const swept of [false, true]) {
      const stone = deliverStone(0, weight, 10.5, 0, 10.5, 1);
      stone.swept = swept;
      const stones = [stone];
      let t = 0;
      while (anyMoving(stones) && t < 40) {
        stepStones(stones);
        t += 1 / 120;
      }
      console.log(`${pit.id.padEnd(7)} ${weight.padEnd(7)} swept=${swept ? 'y' : 'n'}  stop x=${stone.x.toFixed(2)} y=${stone.y.toFixed(2)} t=${t.toFixed(1)}s out=${stone.out}`);
    }
  }
}
