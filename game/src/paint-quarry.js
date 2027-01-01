// The quarry pit, painted once per pit onto an offscreen canvas: stepped sandstone (or slate, or
// marble) ledges with drill-scarred faces and chiselled blocks, a snow walkway with onlookers, the
// granite curb, clear ice over the drowned quarry floor, the house rings under the ice, the lines,
// the crane's shadow and the two stone pallets.
import { HOUSE_RINGS, PITS, RACK, SHEET, TEAMS, VIEW, WEIGHTS, toScreenX, toScreenY } from './config.js';
import { createRng, seedFrom } from './rng.js';

const W = VIEW.width;
const H = VIEW.height;
export const ICE_TOP = Math.round(toScreenY(-SHEET.halfWidth));
export const ICE_BOTTOM = Math.round(toScreenY(SHEET.halfWidth));
const BOARDS_X = Math.round(toScreenX(SHEET.boards));

/** Bands of each terrace, measured outward from the ice edge (pixels). */
const BANDS = { curb: 15, walk: 21, face: 22, ledge: 60 };

function makeCanvas(width = W, height = H) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function shade(hex, amount) {
  const value = parseInt(hex.slice(1), 16);
  const mix = (channel) => {
    const c = (value >> channel) & 255;
    const target = amount < 0 ? 0 : 255;
    return Math.round(c + (target - c) * Math.abs(amount));
  };
  return `rgb(${mix(16)},${mix(8)},${mix(0)})`;
}

/** Fine grain: many tiny dots of light and dark over a rectangle. */
function grain(ctx, rng, x, y, w, h, count, light, dark) {
  for (let i = 0; i < count; i += 1) {
    ctx.fillStyle = rng() < 0.5 ? light : dark;
    const size = rng() < 0.85 ? 1 : 2;
    ctx.fillRect(x + rng() * w, y + rng() * h, size, size);
  }
}

/** One chiselled block seen from above: lit top-left, shadowed bottom-right, hatched and cracked. */
function paintBlock(ctx, rng, pit, x, y, w, h) {
  const tint = rng.range(-0.12, 0.1);
  const gradient = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  gradient.addColorStop(0, shade(pit.rock, Math.max(-1, tint + 0.12)));
  gradient.addColorStop(1, shade(pit.rock, tint - 0.08));
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = 'rgba(0,0,0,0.09)';
  ctx.lineWidth = 1;
  const step = rng.range(4, 7);
  for (let k = -h; k < w; k += step) {
    ctx.beginPath();
    ctx.moveTo(x + k, y + h);
    ctx.lineTo(x + k + h * 0.55, y);
    ctx.stroke();
  }
  ctx.strokeStyle = shade(pit.strata, -0.1);
  ctx.globalAlpha = 0.35;
  for (let s = 0; s < 2; s += 1) {
    const sy = y + rng.range(0.2, 0.85) * h;
    ctx.beginPath();
    ctx.moveTo(x, sy);
    ctx.bezierCurveTo(x + w * 0.3, sy + rng.range(-3, 3), x + w * 0.7, sy + rng.range(-3, 3), x + w, sy + rng.range(-2, 2));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  grain(ctx, rng, x, y, w, h, Math.floor(w * h * 0.06), 'rgba(255,255,255,0.18)', 'rgba(0,0,0,0.14)');
  if (rng() < 0.45) {
    ctx.strokeStyle = 'rgba(30,20,10,0.35)';
    ctx.beginPath();
    let cx = x + rng() * w;
    let cy = y;
    ctx.moveTo(cx, cy);
    while (cy < y + h) {
      cx += rng.range(-5, 5);
      cy += rng.range(3, 8);
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = shade(pit.rockLight, 0);
  ctx.globalAlpha = 0.8;
  ctx.fillRect(x, y, w, 2);
  ctx.fillRect(x, y, 2, h);
  ctx.globalAlpha = 1;
  ctx.fillStyle = shade(pit.rockDark, -0.15);
  ctx.fillRect(x, y + h - 2, w, 2);
  ctx.fillRect(x + w - 2, y, 2, h);
}

/** A vertical quarry face foreshortened from above: banded, with the half-round scars of drill holes. */
function paintFace(ctx, rng, pit, y, h, darkAtBottom) {
  const gradient = ctx.createLinearGradient(0, y, 0, y + h);
  gradient.addColorStop(0, shade(pit.face, darkAtBottom ? 0.06 : -0.35));
  gradient.addColorStop(1, shade(pit.face, darkAtBottom ? -0.35 : 0.06));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, y, W, h);
  let x = rng.range(0, 10);
  while (x < W) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x, y + 1, 3, h - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x + 3, y + 1, 1, h - 2);
    x += rng.range(14, 24);
  }
  grain(ctx, rng, 0, y, W, h, W * h * 0.05, 'rgba(255,255,255,0.12)', 'rgba(0,0,0,0.18)');
}

/** A row of ledge blocks filling [y, y+h). */
function paintLedge(ctx, rng, pit, y, h) {
  const rows = 2;
  const rowH = h / rows;
  for (let r = 0; r < rows; r += 1) {
    let x = -rng.range(0, 60);
    while (x < W) {
      const w = rng.range(70, 150);
      paintBlock(ctx, rng, pit, Math.round(x), Math.round(y + r * rowH), Math.round(w) - 2, Math.round(rowH) - 2);
      x += w;
    }
  }
}

/** Packed snow with footprints and gravel. */
function paintWalk(ctx, rng, pit, y, h) {
  ctx.fillStyle = pit.snow;
  ctx.fillRect(0, y, W, h);
  grain(ctx, rng, 0, y, W, h, W * h * 0.08, 'rgba(255,255,255,0.7)', 'rgba(90,100,110,0.12)');
  for (let i = 0; i < 70; i += 1) {
    const fx = rng() * W;
    const fy = y + rng.range(3, h - 3);
    ctx.fillStyle = 'rgba(110,120,135,0.14)';
    ctx.beginPath();
    ctx.ellipse(fx, fy, 3, 1.6, 0, 0, Math.PI * 2);
    ctx.ellipse(fx + 6, fy + rng.range(-2, 2), 3, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 90; i += 1) {
    ctx.fillStyle = rng() < 0.5 ? shade(pit.rockDark, 0) : shade(pit.rock, 0.1);
    ctx.fillRect(rng() * W, y + rng() * h, 2, 2);
  }
}

/** The granite curb that frames the ice. */
function paintCurb(ctx, rng, y, h) {
  let x = -rng.range(0, 40);
  while (x < W) {
    const w = rng.range(60, 110);
    const grey = Math.round(rng.range(92, 128));
    ctx.fillStyle = `rgb(${grey},${grey + 3},${grey + 8})`;
    ctx.fillRect(x, y, w - 2, h);
    grain(ctx, rng, x, y, w - 2, h, w * h * 0.25, 'rgba(255,255,255,0.22)', 'rgba(0,0,0,0.25)');
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x, y, w - 2, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x, y + h - 2, w - 2, 2);
    x += w;
  }
}

/** Snow dusting along natural stone joints (crisp edges, no lens-blur blotches). */
function paintSnowPatches(ctx, rng, pit, y, h, count) {
  for (let i = 0; i < count; i += 1) {
    const x = rng() * W;
    const sy = y + rng() * h;
    const rx = rng.range(5, 14);
    const ry = rng.range(1.6, 3.6);
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath();
    ctx.ellipse(x, sy, rx, ry, rng.range(-0.2, 0.2), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A top-down pine, its crown a star of needles. */
function paintPine(ctx, rng, x, y, r) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.arc(x + r * 0.25, y + r * 0.3, r, 0, Math.PI * 2);
  ctx.fill();
  for (let layer = 0; layer < 3; layer += 1) {
    const lr = r * (1 - layer * 0.28);
    ctx.fillStyle = ['#1F4A35', '#2C6146', '#3D7A57'][layer];
    ctx.beginPath();
    const spikes = 11;
    for (let k = 0; k <= spikes * 2; k += 1) {
      const a = (k / (spikes * 2)) * Math.PI * 2 + layer * 0.3;
      const rr = k % 2 === 0 ? lr : lr * 0.62;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  for (let k = 0; k < 6; k += 1) ctx.fillRect(x + rng.range(-r, r) * 0.6, y + rng.range(-r, r) * 0.6, 2, 2);
}

/** One onlooker seen from above: shoulders, a hat, sometimes a team scarf. */
function paintOnlooker(ctx, rng, x, y, facingDown) {
  const coats = ['#4B5563', '#6B4F3A', '#2F3E46', '#7C6A55', '#3B4A3F', '#5A4660'];
  const scarf = rng() < 0.45 ? TEAMS[rng() < 0.5 ? 0 : 1].color : null;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 3, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rng.pick(coats);
  ctx.beginPath();
  ctx.ellipse(x, y, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (scarf) {
    ctx.fillStyle = scarf;
    ctx.fillRect(x - 6, y + (facingDown ? 1 : -3), 12, 3);
  }
  ctx.fillStyle = rng() < 0.5 ? '#E9C9A8' : '#B98A62';
  ctx.beginPath();
  ctx.arc(x, y, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rng.pick(['#C0392B', '#1F3A93', '#2D2D2D', '#D4A017', '#F2F2F2']);
  ctx.beginPath();
  ctx.arc(x, y + (facingDown ? -1 : 1), 3.6, 0, Math.PI * 2);
  ctx.fill();
}

/** Where each rack slot sits on its pallet (canvas pixels), in RACK order. */
export function rackSlots(team) {
  const y = team === 0 ? ICE_TOP - BANDS.curb - BANDS.walk - BANDS.face - BANDS.ledge / 2 : ICE_BOTTOM + BANDS.curb + BANDS.walk + BANDS.face + BANDS.ledge / 2;
  const slots = [];
  let x = 66;
  for (const weightId of RACK) {
    const r = WEIGHTS[weightId].radius * VIEW.scale;
    x += r;
    slots.push({ x, y, r, weightId });
    x += r + 8;
  }
  return slots;
}

/** The wooden pallet a team's stones wait on, with a cloth in the team colour. */
function paintPallet(ctx, rng, team) {
  const slots = rackSlots(team);
  const left = slots[0].x - slots[0].r - 20;
  const right = slots[slots.length - 1].x + slots[slots.length - 1].r + 14;
  const top = slots[0].y - 36;
  const height = 72;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(left + 5, top + 6, right - left, height);
  for (let p = 0; p < 3; p += 1) {
    const py = top + p * (height / 3);
    const plank = ctx.createLinearGradient(0, py, 0, py + height / 3);
    plank.addColorStop(0, '#B07C4A');
    plank.addColorStop(1, '#84552E');
    ctx.fillStyle = plank;
    ctx.fillRect(left, py + 1, right - left, height / 3 - 2);
    ctx.strokeStyle = 'rgba(60,35,15,0.35)';
    for (let g = 0; g < 5; g += 1) {
      const gy = py + rng.range(3, height / 3 - 3);
      ctx.beginPath();
      ctx.moveTo(left, gy);
      ctx.bezierCurveTo(left + 90, gy + rng.range(-2, 2), right - 90, gy + rng.range(-2, 2), right, gy);
      ctx.stroke();
    }
    ctx.fillStyle = '#3A2A1C';
    ctx.fillRect(left + 6, py + 9, 3, 3);
    ctx.fillRect(right - 9, py + 9, 3, 3);
  }
  ctx.fillStyle = TEAMS[team].color;
  ctx.fillRect(left - 2, top - 2, 12, height + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(left + 2, top - 2, 3, height + 4);
  for (const slot of slots) {
    const notches = WEIGHTS[slot.weightId].notches;
    ctx.fillStyle = 'rgba(26,16,7,0.62)';
    ctx.beginPath();
    ctx.arc(slot.x, slot.y, slot.r + 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = notches === 3 ? 'rgba(232,190,104,0.85)' : notches === 2 ? 'rgba(244,236,214,0.75)' : 'rgba(255,250,238,0.82)';
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = notches === 3 ? 2.1 : 1.6;
    ctx.beginPath();
    ctx.arc(slot.x, slot.y, slot.r + 1.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Subtle carved weight-pip inside empty recesses so spent Blocks still tell their story.
    ctx.fillStyle = notches === 3 ? 'rgba(232,190,104,0.38)' : 'rgba(244,236,214,0.3)';
    for (let n = 0; n < notches; n += 1) {
      const ox = (n - (notches - 1) / 2) * (slot.r > 20 ? 9 : 6);
      ctx.beginPath();
      ctx.arc(slot.x + ox, slot.y, slot.r > 20 ? 2.6 : 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Single compact 3-word diegetic stencil right beneath the top pallet, aligned to each weight group.
  const groups = [
    { start: 0, end: 1, label: 'HEAVY', pips: 3 },
    { start: 2, end: 4, label: 'MID', pips: 2 },
    { start: 5, end: 7, label: 'LIGHT', pips: 1 },
  ];
  const stripY = top + height - 2;
  if (team === 0) {
    ctx.fillStyle = 'rgba(20,24,30,0.92)';
    ctx.fillRect(left - 2, stripY, right - left + 4, 17);
    ctx.fillStyle = 'rgba(207,143,84,0.85)';
    ctx.fillRect(left - 2, stripY, right - left + 4, 1.5);
    ctx.font = '800 12px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F6F1E6';
    for (const group of groups) {
      const gx = (slots[group.start].x + slots[group.end].x) / 2;
      ctx.fillText(group.label, gx, stripY + 9.5);
    }
    ctx.fillStyle = 'rgba(244,239,227,0.45)';
    ctx.fillRect((slots[1].x + slots[1].r + slots[2].x - slots[2].r) / 2, stripY + 4, 1.2, 10);
    ctx.fillRect((slots[4].x + slots[4].r + slots[5].x - slots[5].r) / 2, stripY + 4, 1.2, 10);
    ctx.textBaseline = 'alphabetic';
  } else {
    // Bottom pallet echoes weight tiers visually with quiet brass pips (no extra words).
    const botY = top - 11;
    ctx.fillStyle = 'rgba(20,24,30,0.78)';
    ctx.fillRect(left - 2, botY, right - left + 4, 10);
    for (const group of groups) {
      const gx = (slots[group.start].x + slots[group.end].x) / 2;
      ctx.fillStyle = '#F0C86B';
      for (let n = 0; n < group.pips; n += 1) {
        const ox = (n - (group.pips - 1) / 2) * 6;
        ctx.beginPath();
        ctx.arc(gx + ox, botY + 5, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

/** The crane mast on the top ledge and the long lattice shadow its jib throws over the ice. */
function paintCrane(ctx) {
  const mx = 640;
  const my = ICE_TOP - BANDS.curb - BANDS.walk - BANDS.face - BANDS.ledge / 2;
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = '#0B2530';
  ctx.beginPath();
  ctx.moveTo(mx - 30, ICE_TOP);
  ctx.lineTo(mx - 4, ICE_TOP);
  ctx.lineTo(mx - 150, ICE_BOTTOM);
  ctx.lineTo(mx - 178, ICE_BOTTOM);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = '#0B2530';
  ctx.lineWidth = 2;
  for (let k = 0; k < 14; k += 1) {
    const t0 = k / 14;
    const t1 = (k + 1) / 14;
    const ax = mx - 30 + (mx - 178 - (mx - 30)) * t0;
    const bx = mx - 4 + (mx - 150 - (mx - 4)) * t1;
    ctx.beginPath();
    ctx.moveTo(ax, ICE_TOP + (ICE_BOTTOM - ICE_TOP) * t0);
    ctx.lineTo(bx, ICE_TOP + (ICE_BOTTOM - ICE_TOP) * t1);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(mx - 20, my - 18, 46, 44);
  ctx.fillStyle = '#E0A11B';
  ctx.fillRect(mx - 24, my - 24, 44, 44);
  ctx.strokeStyle = '#5A3E06';
  ctx.lineWidth = 2;
  ctx.strokeRect(mx - 24, my - 24, 44, 44);
  ctx.beginPath();
  ctx.moveTo(mx - 24, my - 24);
  ctx.lineTo(mx + 20, my + 20);
  ctx.moveTo(mx + 20, my - 24);
  ctx.lineTo(mx - 24, my + 20);
  ctx.stroke();
  ctx.fillStyle = '#3B3F45';
  ctx.fillRect(mx + 22, my - 36, 70, 22);
  ctx.fillStyle = '#E0A11B';
  ctx.fillRect(mx + 2, my - 30, 140, 8);
  ctx.strokeStyle = '#5A3E06';
  ctx.lineWidth = 1;
  for (let k = mx + 2; k < mx + 142; k += 10) {
    ctx.beginPath();
    ctx.moveTo(k, my - 30);
    ctx.lineTo(k + 10, my - 22);
    ctx.stroke();
  }
}

/** Cut blocks stacked for hauling, a rope coil and a hand sledge on the bottom ledge. */
function paintYard(ctx, rng, pit) {
  const y = ICE_BOTTOM + BANDS.curb + BANDS.walk + BANDS.face + 6;
  let x = 1010;
  for (let k = 0; k < 4; k += 1) {
    const w = rng.range(46, 70);
    const h = rng.range(34, 46);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(x + 6, y + 7, w, h);
    ctx.fillStyle = shade(pit.rockDark, -0.1);
    ctx.fillRect(x + w - 6, y + 4, 8, h);
    paintBlock(ctx, rng, pit, x, y, w - 6, h);
    x += w + 10;
  }
  const cx = 955;
  const cy = y + 26;
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 7; a += 0.25) ctx.lineTo(cx + 2 + Math.cos(a) * (3 + a * 0.72), cy + 2 + Math.sin(a) * (3 + a * 0.72));
  ctx.stroke();
  ctx.strokeStyle = '#C9A46B';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 7; a += 0.25) ctx.lineTo(cx + Math.cos(a) * (3 + a * 0.72), cy + Math.sin(a) * (3 + a * 0.72));
  ctx.stroke();
  ctx.fillStyle = '#7A5230';
  ctx.fillRect(560, y + 12, 90, 24);
  ctx.fillStyle = '#5B3B20';
  ctx.fillRect(556, y + 10, 98, 4);
  ctx.fillRect(556, y + 34, 98, 4);
  ctx.fillStyle = '#9EA6AE';
  ctx.fillRect(575, y + 18, 34, 5);
  ctx.fillRect(615, y + 24, 26, 4);
}

/** Draw one branching geological ice crack: dark teal depth hairline + bright refraction edge. */
function paintCrack(ctx, rng, startX, startY, dirX, dirY, steps, segLen, width) {
  let x = startX;
  let y = startY;
  const pts = [[x, y]];
  for (let s = 0; s < steps; s += 1) {
    x += dirX * rng.range(segLen * 0.55, segLen * 1.15) + rng.range(-12, 12);
    y += dirY * rng.range(segLen * 0.55, segLen * 1.15) + rng.range(-10, 10);
    pts.push([x, y]);
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(18,58,66,0.44)';
  ctx.lineWidth = width;
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = Math.max(0.8, width * 0.55);
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px + 1.1, py + 0.9) : ctx.lineTo(px + 1.1, py + 0.9)));
  ctx.stroke();
  if (steps >= 4) {
    const mid = pts[Math.floor(pts.length * 0.5)];
    ctx.strokeStyle = 'rgba(24,68,76,0.32)';
    ctx.lineWidth = Math.max(0.7, width * 0.55);
    ctx.beginPath();
    ctx.moveTo(mid[0], mid[1]);
    ctx.lineTo(mid[0] + rng.range(-26, 26), mid[1] + rng.range(-24, 24));
    ctx.stroke();
  }
}

/** The ice: clear, textured mineral ice over submerged stepped quarry stone, fractures and cliff shadow. */
function paintIce(ctx, rng, pit) {
  const top = ICE_TOP;
  const height = ICE_BOTTOM - ICE_TOP;
  // Slightly deeper mineral tone on the left delivery end so the sheet never reads pale or empty.
  const base = ctx.createLinearGradient(0, top, BOARDS_X, top);
  base.addColorStop(0, shade(pit.ice1, -0.06));
  base.addColorStop(0.32, pit.ice0);
  base.addColorStop(0.68, pit.ice0);
  base.addColorStop(1, pit.ice1);
  ctx.fillStyle = base;
  ctx.fillRect(0, top, BOARDS_X, height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, top, BOARDS_X, height);
  ctx.clip();

  // Submerged stepped ashlar quarry floor cut cleanly across 100% of the sheet (stronger depth on left).
  const rows = 5;
  const rowH = height / rows;
  for (let row = 0; row < rows; row += 1) {
    let x = -rng.range(0, 70);
    const ry = top + row * rowH;
    while (x < BOARDS_X) {
      const w = rng.range(88, 168);
      const leftBoost = x < 480 ? 0.14 : 0.0;
      const tone = rng.range(0.09, 0.24) + leftBoost;
      ctx.fillStyle = pit.iceDeep;
      ctx.globalAlpha = tone;
      ctx.fillRect(x + 2, ry + 2, w - 5, rowH - 5);
      // Darker mortar seam + top-left bevel glint under the water.
      ctx.globalAlpha = 0.14 + leftBoost * 0.5;
      ctx.strokeStyle = '#0F363B';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, ry + 1, w - 3, rowH - 3);
      ctx.globalAlpha = 0.18;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 2, ry + rowH - 4);
      ctx.lineTo(x + 2, ry + 2);
      ctx.lineTo(x + w - 4, ry + 2);
      ctx.stroke();
      // Subtle chiselled strata lines inside submerged quarry slabs on the left/mid sheet.
      if (x < 680) {
        ctx.globalAlpha = 0.09;
        ctx.strokeStyle = '#0E3338';
        const sy = ry + rng.range(0.28, 0.72) * rowH;
        ctx.beginPath();
        ctx.moveTo(x + 6, sy);
        ctx.lineTo(x + w - 8, sy + rng.range(-5, 5));
        ctx.stroke();
      }
      x += w;
    }
  }
  ctx.globalAlpha = 1;

  // Deep cold flooded-pit gradient along the left quarry headwall so the delivery zone feels carved and grounded.
  const leftDepth = ctx.createLinearGradient(0, top, 460, top);
  leftDepth.addColorStop(0, 'rgba(14,52,58,0.28)');
  leftDepth.addColorStop(0.45, 'rgba(18,64,70,0.12)');
  leftDepth.addColorStop(1, 'rgba(18,64,70,0)');
  ctx.fillStyle = leftDepth;
  ctx.fillRect(0, top, 460, height);

  // Diagonal cliff-wall shadows and winter sun shafts crossing the left half of the sheet.
  ctx.save();
  ctx.fillStyle = 'rgba(10,38,46,0.18)';
  ctx.beginPath();
  ctx.moveTo(0, top);
  ctx.lineTo(245, top);
  ctx.lineTo(95, top + height);
  ctx.lineTo(0, top + height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(10,38,46,0.11)';
  ctx.beginPath();
  ctx.moveTo(310, top);
  ctx.lineTo(415, top);
  ctx.lineTo(265, top + height);
  ctx.lineTo(160, top + height);
  ctx.closePath();
  ctx.fill();
  // Crisp soft-edged pine-bough silhouette shadow dipping from the top-left rim onto the ice.
  ctx.fillStyle = 'rgba(8,34,42,0.14)';
  for (const [bx, by, br] of [[42, top + 6, 36], [108, top - 2, 48], [182, top + 8, 30], [285, top + 2, 34], [52, top + height - 4, 28]]) {
    ctx.beginPath();
    ctx.ellipse(bx, by, br * 1.35, br * 0.65, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Subtle sunlit sheen bands across the frozen surface (kept crisp, no muddy blur).
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = '#FFFFFF';
  for (const [sx, sw] of [[250, 56], [420, 38], [670, 52], [930, 44]]) {
    ctx.beginPath();
    ctx.moveTo(sx, top);
    ctx.lineTo(sx + sw, top);
    ctx.lineTo(sx + sw - 150, top + height);
    ctx.lineTo(sx - 150, top + height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Authentic curved granite glide-scratches from prior ends across the left and mid sheet.
  for (let k = 0; k < 18; k += 1) {
    const startX = rng.range(16, 460);
    const startY = top + rng.range(24, height - 24);
    const span = rng.range(120, 320);
    const bend = rng.range(-38, 38);
    ctx.strokeStyle = k % 3 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(26,74,82,0.1)';
    ctx.lineWidth = rng.range(1.2, 3.2);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(startX + span * 0.55, startY + bend * 0.35, startX + span, startY + bend);
    ctx.stroke();
  }

  // Deep geological ice fractures explicitly anchoring the left delivery zone + mid/right sheet.
  const fixedCracks = [
    [14, top + 46, 1, 0.45, 7, 26, 2.0],
    [22, top + height - 38, 1, -0.5, 6, 28, 1.9],
    [168, top + 8, 0.55, 1, 6, 22, 1.6],
    [245, top + height - 10, 0.7, -0.85, 6, 24, 1.7],
    [340, top + 14, -0.35, 1, 5, 22, 1.5],
    [102, top + height * 0.48, 0.85, 0.35, 5, 22, 1.3],
    [388, top + height - 16, 0.5, -0.9, 5, 20, 1.4],
    [520, top + 20, 0.4, 0.9, 5, 22, 1.4],
    [710, top + height - 12, 0.65, -0.75, 5, 22, 1.3],
  ];
  for (const [cx, cy, dx, dy, st, len, w] of fixedCracks) paintCrack(ctx, rng, cx, cy, dx, dy, st, len, w);
  for (let k = 0; k < 28; k += 1) {
    paintCrack(ctx, rng, rng.range(10, BOARDS_X - 40), top + rng.range(16, height - 16), rng.range(-0.9, 0.9), rng.range(-0.8, 0.8), rng.int(3, 5), rng.range(12, 20), rng.range(0.9, 1.25));
  }

  // Pebbled frost drifts clinging tightly to the curb edges and corners (leaving the hack wall crisp).
  for (let k = 0; k < 24; k += 1) {
    const corner = k < 6;
    const fx = corner ? rng.range(2, 34) : rng.range(24, BOARDS_X - 18);
    const fy = corner
      ? (k < 3 ? top + rng.range(1, 10) : top + height - rng.range(1, 10))
      : (k % 2 === 0 ? top + rng.range(0, 7) : top + height - rng.range(0, 7));
    ctx.fillStyle = 'rgba(242,249,248,0.44)';
    ctx.beginPath();
    ctx.ellipse(fx, fy, rng.range(10, 28), rng.range(2.2, 5.2), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine pebbled ice grain across the entire sheet (denser texture on the left).
  grain(ctx, rng, 0, top, BOARDS_X, height, 22000, 'rgba(255,255,255,0.48)', 'rgba(18,58,66,0.12)');
  grain(ctx, rng, 0, top, 440, height, 7500, 'rgba(255,255,255,0.34)', 'rgba(14,48,56,0.15)');

  // Left-side quarry delivery apron: submerged stone threshold + worn hack scuffs.
  ctx.fillStyle = 'rgba(20,42,48,0.28)';
  ctx.fillRect(0, top, 12, height);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(12, top, 2, height);
  for (let s = 0; s < 5; s += 1) {
    ctx.strokeStyle = 'rgba(255,255,255,0.26)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(toScreenX(SHEET.hack), toScreenY(0), 26 + s * 14, -0.75, 0.75);
    ctx.stroke();
  }

  // Curb drop-shadows anchoring the ice inside the cut granite basin.
  const edge = ctx.createLinearGradient(0, top, 0, top + 30);
  edge.addColorStop(0, 'rgba(8,28,36,0.4)');
  edge.addColorStop(1, 'rgba(8,28,36,0)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, top, BOARDS_X, 30);
  const edgeLow = ctx.createLinearGradient(0, top + height - 22, 0, top + height);
  edgeLow.addColorStop(0, 'rgba(8,28,36,0)');
  edgeLow.addColorStop(1, 'rgba(8,28,36,0.28)');
  ctx.fillStyle = edgeLow;
  ctx.fillRect(0, top + height - 22, BOARDS_X, 22);
  ctx.restore();
}

/** The rings, inlaid in quarry copper/stone and deep ice teal under clear ice. */
function paintHouse(ctx, rng, pit) {
  const cx = toScreenX(SHEET.tee);
  const cy = toScreenY(0);
  const radii = HOUSE_RINGS.map((r) => r * VIEW.scale);
  const colours = [pit.ringOuter, pit.ringMid, pit.ringInner, '#F7FCFB'];
  radii.forEach((pxR, index) => {
    const grad = ctx.createRadialGradient(cx - pxR * 0.16, cy - pxR * 0.18, pxR * 0.08, cx, cy, pxR);
    grad.addColorStop(0, shade(colours[index], index % 2 === 0 ? 0.14 : 0.04));
    grad.addColorStop(0.75, colours[index]);
    grad.addColorStop(1, shade(colours[index], index % 2 === 0 ? -0.18 : -0.05));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, pxR, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radii[0], 0, Math.PI * 2);
  ctx.clip();
  // Subtle mineral stone texture & ice pebble over the inlaid target rings.
  grain(ctx, rng, cx - 172, cy - 172, 344, 344, 7200, 'rgba(255,255,255,0.34)', 'rgba(8,24,28,0.1)');
  // Thin sheen streak passing over the submerged target rings.
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.beginPath();
  ctx.moveTo(cx - 110, cy - 180);
  ctx.lineTo(cx - 48, cy - 180);
  ctx.lineTo(cx + 84, cy + 180);
  ctx.lineTo(cx + 22, cy + 180);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Inlaid copper/brass trim seams separating each stone ring cleanly at thumbnail scale.
  radii.forEach((pxR, index) => {
    ctx.strokeStyle = index === 0 ? '#3E2314' : index === 2 ? pit.ringTrim : 'rgba(18,32,38,0.55)';
    ctx.lineWidth = index === 0 ? 3.0 : index === 2 ? 2.6 : 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, pxR, 0, Math.PI * 2);
    ctx.stroke();
    if (index === 0 || index === 2) {
      ctx.strokeStyle = index === 0 ? pit.ringTrim : 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, pxR - 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  // Crisp copper button pinhole dot.
  ctx.strokeStyle = pit.ringOuter;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
  ctx.stroke();
}

/** Centre, hog, tee and back lines, the hack, and the pit's name cut faintly into the ice. */
function paintLines(ctx, pit) {
  const top = ICE_TOP;
  const bottom = ICE_BOTTOM;
  ctx.fillStyle = 'rgba(20,44,50,0.48)';
  ctx.fillRect(0, toScreenY(0) - 1, BOARDS_X, 2);
  // Inlaid copper/slate hog line matching the quarry house palette.
  const hogX = toScreenX(SHEET.hog);
  ctx.fillStyle = pit.hogLine;
  ctx.fillRect(hogX - 3.5, top, 7, bottom - top);
  ctx.fillStyle = pit.ringTrim;
  ctx.fillRect(hogX - 1, top, 1.5, bottom - top);
  ctx.fillStyle = 'rgba(20,44,50,0.58)';
  ctx.fillRect(toScreenX(SHEET.tee) - 1, top, 2, bottom - top);
  ctx.fillRect(toScreenX(SHEET.back) - 1.5, top, 3, bottom - top);
  // Hewn granite hack plates with iron grip bars on the left delivery end.
  const hx = toScreenX(SHEET.hack);
  ctx.fillStyle = '#2B3138';
  ctx.fillRect(hx - 10, toScreenY(-0.24), 18, 44);
  ctx.fillStyle = '#15181C';
  ctx.fillRect(hx - 5, toScreenY(-0.17), 10, 12);
  ctx.fillRect(hx - 5, toScreenY(0.17) - 12, 10, 12);
  ctx.fillStyle = pit.ringTrim;
  ctx.fillRect(hx - 10, toScreenY(-0.24), 2, 44);
  ctx.save();
  ctx.translate(toScreenX(6.4), toScreenY(1.62));
  ctx.font = '700 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(18,58,64,0.18)';
  ctx.fillText(pit.name.toUpperCase(), 0, 0);
  ctx.restore();
}

/** Paint the whole static scene for a pit (cached per pit). */
const cache = new Map();
export function quarryCanvas(pitIndex) {
  if (cache.has(pitIndex)) return cache.get(pitIndex);
  const pit = PITS[pitIndex];
  const rng = createRng(seedFrom(pit.id, 2026));
  const canvas = makeCanvas();
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = pit.rockDark;
  ctx.fillRect(0, 0, W, H);
  // Top terrace, from the frame's top down to the ice.
  let y = ICE_TOP - BANDS.curb - BANDS.walk - BANDS.face - BANDS.ledge;
  paintFace(ctx, rng, pit, VIEW.hud, y - VIEW.hud, false);
  paintLedge(ctx, rng, pit, y, BANDS.ledge);
  paintSnowPatches(ctx, rng, pit, y, BANDS.ledge, 26);
  y += BANDS.ledge;
  paintFace(ctx, rng, pit, y, BANDS.face, true);
  y += BANDS.face;
  paintWalk(ctx, rng, pit, y, BANDS.walk);
  y += BANDS.walk;
  paintCurb(ctx, rng, y, BANDS.curb);
  // Bottom terrace, from the ice down to the frame's bottom.
  y = ICE_BOTTOM;
  paintCurb(ctx, rng, y, BANDS.curb);
  y += BANDS.curb;
  paintWalk(ctx, rng, pit, y, BANDS.walk);
  y += BANDS.walk;
  paintFace(ctx, rng, pit, y, BANDS.face, false);
  y += BANDS.face;
  paintLedge(ctx, rng, pit, y, BANDS.ledge);
  paintSnowPatches(ctx, rng, pit, y, BANDS.ledge, 26);
  y += BANDS.ledge;
  paintFace(ctx, rng, pit, y, H - y, true);
  // The back boards: a tall granite block wall at the right end of the ice.
  ctx.fillStyle = '#6E737A';
  ctx.fillRect(BOARDS_X, ICE_TOP - 4, W - BOARDS_X, ICE_BOTTOM - ICE_TOP + 8);
  grain(ctx, rng, BOARDS_X, ICE_TOP, W - BOARDS_X, ICE_BOTTOM - ICE_TOP, 900, 'rgba(255,255,255,0.25)', 'rgba(0,0,0,0.3)');
  paintIce(ctx, rng, pit);
  paintHouse(ctx, rng, pit);
  paintLines(ctx, pit);
  paintCrane(ctx);
  paintPallet(ctx, rng, 0);
  paintPallet(ctx, rng, 1);
  paintYard(ctx, rng, pit);
  for (const [px, py, pr] of [[470, VIEW.hud + 10, 22], [520, VIEW.hud + 4, 15], [1205, VIEW.hud + 12, 24], [1250, VIEW.hud + 30, 16], [455, H - 14, 20], [880, H - 10, 17]]) paintPine(ctx, rng, px, py, pr);
  const walkTop = ICE_TOP - BANDS.curb - BANDS.walk / 2;
  const walkBottom = ICE_BOTTOM + BANDS.curb + BANDS.walk / 2;
  for (let k = 0; k < 15; k += 1) paintOnlooker(ctx, rng, 470 + k * 52 + rng.range(-12, 12), walkTop + rng.range(-3, 3), true);
  for (let k = 0; k < 13; k += 1) paintOnlooker(ctx, rng, 700 + k * 44 + rng.range(-10, 10), walkBottom + rng.range(-3, 3), false);
  cache.set(pitIndex, canvas);
  return canvas;
}
