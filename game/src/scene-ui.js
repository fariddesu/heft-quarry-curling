// The play aids drawn into the scene itself: each team's stones waiting on its pallet (thrown ones
// gone, so you see what weights are left), the skip's broom, the aim line, the weight marker with
// the zone it reaches, and the curl arrow on the stone about to be thrown.
import { HOUSE_RADIUS, RACK, SHEET, TEAMS, VIEW, WEIGHTS, toScreenX, toScreenY } from './config.js';
import { rackSlots } from './paint-quarry.js';
import { drawHalo, drawStoneAt } from './paint-stones.js';

/** Which rack slots still hold a stone: for each weight, the last N slots of that weight. */
function filledSlots(remaining) {
  const counts = {};
  for (const id of remaining) counts[id] = (counts[id] ?? 0) + 1;
  const seen = {};
  const totals = {};
  for (const id of RACK) totals[id] = (totals[id] ?? 0) + 1;
  return RACK.map((id) => {
    seen[id] = (seen[id] ?? 0) + 1;
    return seen[id] > totals[id] - (counts[id] ?? 0);
  });
}

/** Draw both racks; `selected` = { team, weightId } highlights the stone about to be thrown. */
export function drawRacks(ctx, match, selected, time) {
  for (const team of [0, 1]) {
    const slots = rackSlots(team);
    const filled = filledSlots(match.racks[team]);
    let marked = false;
    slots.forEach((slot, index) => {
      if (!filled[index]) return;
      // Subtle warm highlight rim behind remaining pallet stones so small Pebbles pop at 320px.
      ctx.save();
      ctx.fillStyle = 'rgba(255,244,214,0.22)';
      ctx.beginPath();
      ctx.arc(slot.x, slot.y, slot.r + 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawStoneAt(ctx, team, slot.weightId, slot.x, slot.y, team === 0 ? 0.25 : -0.25);
      if (!marked && selected && selected.team === team && selected.weightId === slot.weightId) {
        marked = true;
        drawHalo(ctx, slot.x, slot.y, slot.r, `rgba(255,236,150,${0.65 + 0.35 * Math.sin(time * 6)})`);
      }
    });
  }
}

/** Zone a straight stone stopping at x reaches. */
export function zoneOf(stopX) {
  if (stopX < SHEET.hog) return 'SHORT';
  if (stopX < SHEET.tee - HOUSE_RADIUS) return 'GUARD';
  if (stopX <= SHEET.back) return 'DRAW';
  return 'TAKEOUT';
}

function drawBroom(ctx, px, py, colour) {
  ctx.save();
  ctx.translate(px, py);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(3, 4, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2A2C30';
  ctx.fillRect(-16, -6, 32, 12);
  ctx.fillStyle = colour;
  ctx.fillRect(-14, -4, 28, 8);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Curl arrow: which way the stone will bend (spin +1 bends toward the bottom of the screen). */
function drawCurlArrow(ctx, px, py, r, spin) {
  ctx.save();
  ctx.strokeStyle = '#FFFFFF';
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  const start = spin > 0 ? -Math.PI * 0.85 : Math.PI * 0.85;
  const end = spin > 0 ? -Math.PI * 0.1 : Math.PI * 0.1;
  ctx.beginPath();
  ctx.arc(px, py, r + 12, start, end, spin < 0);
  ctx.stroke();
  const tipX = px + Math.cos(end) * (r + 12);
  const tipY = py + Math.sin(end) * (r + 12);
  ctx.beginPath();
  ctx.moveTo(tipX + 6, tipY + spin * 1);
  ctx.lineTo(tipX - 4, tipY - spin * 7);
  ctx.lineTo(tipX - 5, tipY + spin * 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * The aim guide for a human throw: stone in the hack, curl arrow, aim line to the broom, and the
 * weight marker at the distance the current weight would carry it, labelled with its zone.
 */
export function drawAimGuide(ctx, aim, time) {
  const team = TEAMS[aim.team];
  const weight = WEIGHTS[aim.weightId];
  const sx = toScreenX(SHEET.release);
  const sy = toScreenY(0);
  const tx = toScreenX(aim.targetX);
  const ty = toScreenY(aim.targetY);
  const dirX = aim.targetX - SHEET.release;
  const dirY = aim.targetY;
  const length = Math.hypot(dirX, dirY) || 1;
  const stopX = SHEET.release + (dirX / length) * aim.distance;
  const stopY = (dirY / length) * aim.distance;
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -time * 30;
  ctx.strokeStyle = 'rgba(20,30,40,0.5)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  drawBroom(ctx, tx, ty, team.color);
  const mx = toScreenX(Math.min(stopX, SHEET.boards));
  const my = toScreenY(stopY);
  const r = weight.radius * VIEW.scale;
  ctx.save();
  ctx.strokeStyle = team.light;
  ctx.lineWidth = 3;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(mx, my, r + 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  const zone = zoneOf(stopX);
  ctx.font = '800 14px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  const label = stopX > SHEET.boards ? `${zone} →` : zone;
  const labelX = mx - 24;
  const labelY = my - r - 15;
  const w = ctx.measureText(label).width + 14;
  ctx.fillStyle = 'rgba(20,26,34,0.82)';
  ctx.fillRect(labelX - w / 2, labelY - 15, w, 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(label, labelX, labelY);
  drawStoneAt(ctx, aim.team, aim.weightId, sx, sy, 0);
  drawCurlArrow(ctx, sx, sy, r, aim.spin);
  if (aim.charging) {
    ctx.save();
    ctx.strokeStyle = '#FFE38A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(sx, sy, r + 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * aim.power);
    ctx.stroke();
    ctx.restore();
  }
  ctx.font = '800 13px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(20,26,34,0.84)';
  const tag = `${weight.name.toUpperCase()} · ${aim.spin > 0 ? 'CURL ↓' : 'CURL ↑'}`;
  const tagW = ctx.measureText(tag).width + 14;
  const tagX = sx + r + 24;
  const tagY = sy - r - 38;
  ctx.fillRect(tagX, tagY, tagW, 21);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(tag, tagX + 7, tagY + 15);
}

/** A soft ring around the stone that lies shot right now. */
export function drawShotMarker(ctx, stone, time) {
  if (!stone) return;
  drawHalo(ctx, toScreenX(stone.x), toScreenY(stone.y), stone.radius * VIEW.scale, `rgba(255,255,255,${0.55 + 0.3 * Math.sin(time * 4)})`, 2);
}
