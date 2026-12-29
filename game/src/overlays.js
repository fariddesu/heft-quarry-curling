// Cards laid over the scene, each small enough to leave the house in view: the title tablet (pit,
// opponent, controls), the end plaque after each end, the final tablet, and the controls hint.
import { PITS, TEAMS, VIEW } from './config.js';

function tablet(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x + 6, y + 8, w, h);
  const gradient = ctx.createLinearGradient(x, y, x, y + h);
  gradient.addColorStop(0, '#3C434D');
  gradient.addColorStop(1, '#262B32');
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  ctx.restore();
}

/** Clickable chips on the title card, laid out once so input can hit-test them. */
export function titleLayout() {
  const x = 150;
  const y = 236;
  const chips = [];
  PITS.forEach((pit, index) => chips.push({ kind: 'pit', value: index, x: x + 30 + index * 150, y: y + 150, w: 140, h: 36, label: `${index + 1} · ${pit.name}` }));
  chips.push({ kind: 'mode', value: 'ai', x: x + 30, y: y + 200, w: 215, h: 36, label: 'vs the Cobalt skip' });
  chips.push({ kind: 'mode', value: 'duo', x: x + 255, y: y + 200, w: 215, h: 36, label: '2 players, one mouse' });
  chips.push({ kind: 'start', value: null, x: x + 30, y: y + 250, w: 440, h: 44, label: 'THROW THE FIRST STONE  ·  Enter' });
  return { x, y, w: 500, h: 340, chips };
}

export function drawTitle(ctx, settings) {
  const layout = titleLayout();
  tablet(ctx, layout.x, layout.y, layout.w, layout.h);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#F4F1E8';
  ctx.font = '900 64px Georgia, serif';
  ctx.fillText('HEFT', layout.x + 30, layout.y + 74);
  ctx.font = '700 16px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = '#F2C230';
  ctx.fillText('QUARRY-PIT CURLING · EVERY STONE WEIGHS DIFFERENT', layout.x + 30, layout.y + 102);
  ctx.font = '400 14px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(244,241,232,0.85)';
  ctx.fillText('Your rack: 2 Blocks, 3 Cobbles, 3 Pebbles an end. Blocks clear guards;', layout.x + 30, layout.y + 124);
  ctx.fillText('Pebbles curl soft. Spend the Blocks early and the hammer is a Pebble.', layout.x + 30, layout.y + 142);
  for (const chip of layout.chips) {
    const on = (chip.kind === 'pit' && settings.pitIndex === chip.value) || (chip.kind === 'mode' && settings.mode === chip.value);
    ctx.fillStyle = chip.kind === 'start' ? '#E8432A' : on ? '#F2C230' : 'rgba(255,255,255,0.1)';
    ctx.fillRect(chip.x, chip.y, chip.w, chip.h);
    ctx.fillStyle = chip.kind === 'start' || !on ? '#F4F1E8' : '#22272E';
    ctx.font = `800 ${chip.kind === 'start' ? 16 : 14}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(chip.label, chip.x + chip.w / 2, chip.y + chip.h / 2 + 5);
  }
  ctx.textAlign = 'left';
}

/** After an end: who scored (or a blank), shown under the strip. */
export function drawEndPlaque(ctx, result, end) {
  const w = 420;
  const x = 640 - w / 2;
  const y = VIEW.hud + 14;
  tablet(ctx, x, y, w, 46);
  ctx.textAlign = 'center';
  ctx.font = '800 18px "Trebuchet MS", "Segoe UI", sans-serif';
  if (result.points > 0) {
    ctx.fillStyle = TEAMS[result.team].light;
    ctx.fillText(`END ${end} · ${TEAMS[result.team].short} SCORES ${result.points}`, 640, y + 30);
  } else {
    ctx.fillStyle = '#F4F1E8';
    ctx.fillText(`END ${end} · BLANK, THE HAMMER STAYS`, 640, y + 30);
  }
}

/** The final tablet, compact on the open ice short of the house so the winning stones stay clear. */
export function drawFinal(ctx, match) {
  const x = 96;
  const y = 320;
  const w = 450;
  const h = 186;
  tablet(ctx, x, y, w, h);
  const win = match.scores[0] > match.scores[1] ? 0 : 1;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F2C230';
  ctx.font = '900 20px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('F I N A L', x + w / 2, y + 36);
  ctx.font = '900 31px Georgia, serif';
  ctx.fillStyle = TEAMS[win].light;
  ctx.fillText(`${TEAMS[win].name.toUpperCase()} WINS`, x + w / 2, y + 80);
  ctx.font = '900 46px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = '#F4F1E8';
  ctx.fillText(`${match.scores[0]} – ${match.scores[1]}`, x + w / 2, y + 134);
  ctx.font = '700 14px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(244,241,232,0.75)';
  ctx.fillText('Click or press Enter for a new match', x + w / 2, y + 168);
}

/** The controls hint along the bottom ledge. */
export function drawHint(ctx, phase) {
  const text = phase === 'travel'
    ? 'Hold click or Space: sweep (runs farther, curls less) · F: fast forward'
    : '1 2 3 / wheel: weight · A D / right-click: curl · move: broom · hold click or Space, release: throw · H: hide';
  ctx.font = '700 13px "Trebuchet MS", "Segoe UI", sans-serif';
  const w = ctx.measureText(text).width + 20;
  ctx.fillStyle = 'rgba(20,26,34,0.8)';
  ctx.fillRect(12, VIEW.height - 30, w, 22);
  ctx.fillStyle = '#F4F1E8';
  ctx.textAlign = 'left';
  ctx.fillText(text, 22, VIEW.height - 14);
}
