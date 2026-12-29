// The one HUD strip: a slate lintel across the top with the two scores and the end chalked large,
// the team names, who is throwing, and a mason's hammer beside the team that holds the hammer.
import { STONES_PER_TEAM, TEAMS, VIEW } from './config.js';
import { createRng } from './rng.js';

let slate = null;

/** The lintel's slate texture, made once. */
function slateCanvas() {
  if (slate) return slate;
  slate = document.createElement('canvas');
  slate.width = VIEW.width;
  slate.height = VIEW.hud + 8;
  const ctx = slate.getContext('2d');
  const rng = createRng(404);
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.hud);
  gradient.addColorStop(0, '#3A414B');
  gradient.addColorStop(1, '#22272E');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.hud);
  for (let k = 0; k < 9000; k += 1) {
    ctx.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.18)';
    ctx.fillRect(rng() * VIEW.width, rng() * VIEW.hud, rng() < 0.8 ? 1 : 2, 1);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  for (let k = 0; k < 14; k += 1) {
    const y = rng() * VIEW.hud;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(400, y + rng.range(-4, 4), 900, y + rng.range(-4, 4), VIEW.width, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, 0, VIEW.width, 1);
  ctx.fillStyle = '#15181D';
  ctx.fillRect(0, VIEW.hud - 3, VIEW.width, 3);
  const shadow = ctx.createLinearGradient(0, VIEW.hud, 0, VIEW.hud + 8);
  shadow.addColorStop(0, 'rgba(0,0,0,0.45)');
  shadow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shadow;
  ctx.fillRect(0, VIEW.hud, VIEW.width, 8);
  return slate;
}

/** A stonemason's hammer: the icon for who holds the hammer (last stone) this end. */
export function drawHammerIcon(ctx, x, y, size = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.rotate(-0.55);
  ctx.fillStyle = '#9C6B3E';
  ctx.fillRect(-2.5, -4, 5, 26);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0.5, -4, 2, 26);
  ctx.fillStyle = '#F2C230';
  ctx.fillRect(-13, -12, 26, 11);
  ctx.fillStyle = '#FFE38A';
  ctx.fillRect(-13, -12, 26, 3);
  ctx.fillStyle = '#B88A12';
  ctx.fillRect(-13, -3, 26, 2);
  ctx.restore();
}

function teamIcon(ctx, x, y, team) {
  ctx.fillStyle = '#8E8D88';
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = TEAMS[team].color;
  ctx.beginPath();
  ctx.arc(x, y, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = TEAMS[team].dark;
  ctx.fillRect(x - 8, y - 2, 16, 4);
}

/**
 * Draw the strip. `state` gives the match and the team now throwing (or -1 between throws).
 */
export function drawHudStrip(ctx, match, thrower) {
  ctx.drawImage(slateCanvas(), 0, 0);
  const chalk = '#F4F1E8';
  ctx.textBaseline = 'alphabetic';
  for (const team of [0, 1]) {
    const left = team === 0;
    const colours = TEAMS[team];
    ctx.fillStyle = colours.color;
    ctx.fillRect(left ? 0 : VIEW.width - 8, 0, 8, VIEW.hud - 3);
    const iconX = left ? 40 : VIEW.width - 40;
    teamIcon(ctx, iconX, 32, team);
    ctx.font = '800 18px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.textAlign = left ? 'left' : 'right';
    ctx.fillStyle = chalk;
    const nameX = left ? 66 : VIEW.width - 66;
    ctx.fillText(colours.name.toUpperCase(), nameX, 28);
    const left8 = match.racks[team].length;
    ctx.font = '700 12px "Trebuchet MS", "Segoe UI", sans-serif';
    const throwing = thrower === team;
    ctx.fillStyle = throwing ? colours.light : 'rgba(244,241,232,0.6)';
    ctx.fillText(`${throwing ? 'THROWING · ' : ''}${left8} OF ${STONES_PER_TEAM} STONES LEFT`, nameX, 48);
    const scoreX = left ? 545 : VIEW.width - 545;
    ctx.font = '900 52px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.textAlign = left ? 'right' : 'left';
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillText(String(match.scores[team]), scoreX + 2, 55);
    ctx.fillStyle = chalk;
    ctx.fillText(String(match.scores[team]), scoreX, 53);
    const width = ctx.measureText(String(match.scores[team])).width;
    ctx.fillStyle = colours.color;
    ctx.fillRect(left ? scoreX - width : scoreX, 57, width, 3);
    if (match.hammer === team) drawHammerIcon(ctx, left ? scoreX - width - 34 : scoreX + width + 34, 33, 1.05);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(244,241,232,0.7)';
  ctx.font = '800 12px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('E N D', 640, 17);
  ctx.font = '900 42px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = chalk;
  ctx.fillText(String(match.end), 640, 56);
  ctx.font = '700 12px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(244,241,232,0.6)';
  ctx.textAlign = 'left';
  ctx.fillText(match.end > match.ends ? 'EXTRA' : `OF ${match.ends}`, 666, 55);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.moveTo(588, 10);
  ctx.lineTo(588, 54);
  ctx.moveTo(692, 10);
  ctx.lineTo(692, 54);
  ctx.stroke();
}
