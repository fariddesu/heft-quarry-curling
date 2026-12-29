// The match: ends, racks, throw order, hammer and scoring. The team without the hammer throws first
// and the teams alternate; each throw spends one stone of the thrower's choice from its rack, so the
// last stone of the end (the hammer's) is whatever weight that team saved for it.
import { MATCH_ENDS, RACK, STONES_PER_TEAM } from './config.js';
import { edgeDistance, inHouse } from './physics.js';

export function createMatch({ ends = MATCH_ENDS, hammer = 1, pitIndex = 0, players = [true, false] } = {}) {
  return {
    ends,
    end: 1,
    pitIndex,
    players,
    scores: [0, 0],
    endScores: [],
    hammer,
    throwIndex: 0,
    racks: [RACK.slice(), RACK.slice()],
    stones: [],
    over: false,
    lastEnd: null,
  };
}

/** Which team throws the next stone. */
export function throwingTeam(match) {
  const leadoff = 1 - match.hammer;
  return match.throwIndex % 2 === 0 ? leadoff : match.hammer;
}

export function stonesLeft(match, team) {
  return match.racks[team].length;
}

/** True when the next stone is the last of the end (the hammer stone). */
export function isHammerStone(match) {
  return match.throwIndex === STONES_PER_TEAM * 2 - 1;
}

export function endComplete(match) {
  return match.throwIndex >= STONES_PER_TEAM * 2;
}

/** Weights still in a team's rack, in rack order, without repeats. */
export function availableWeights(match, team) {
  return [...new Set(match.racks[team])];
}

/** Take one stone of `weightId` from the team's rack. Returns false if none is left. */
export function takeFromRack(match, team, weightId) {
  const index = match.racks[team].indexOf(weightId);
  if (index === -1) return false;
  match.racks[team].splice(index, 1);
  return true;
}

/** Who lies shot and how many they count, as the end stands now. */
export function countEnd(stones) {
  const counted = stones.filter(inHouse).sort((a, b) => edgeDistance(a) - edgeDistance(b));
  if (counted.length === 0) return { team: -1, points: 0, counted };
  const team = counted[0].team;
  let points = 0;
  for (const stone of counted) {
    if (stone.team !== team) break;
    points += 1;
  }
  return { team, points, counted };
}

/**
 * Close the end: add its points, pass the hammer (the scoring team gives it up; a blank end keeps it)
 * and set up the next end, or finish the match (an extra end follows a tie).
 */
export function finishEnd(match) {
  const result = countEnd(match.stones);
  if (result.points > 0) {
    match.scores[result.team] += result.points;
    match.hammer = 1 - result.team;
  }
  match.endScores.push({ end: match.end, team: result.team, points: result.points });
  match.lastEnd = result;
  const tied = match.scores[0] === match.scores[1];
  if (match.end >= match.ends && !tied) {
    match.over = true;
    return result;
  }
  match.end += 1;
  match.throwIndex = 0;
  match.racks = [RACK.slice(), RACK.slice()];
  match.stones = [];
  return result;
}

export function winner(match) {
  if (!match.over) return -1;
  return match.scores[0] > match.scores[1] ? 0 : 1;
}
