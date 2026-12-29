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
    ctx.fillStyle = 'rgba(32,19,8,0.52)';
    ctx.beginPath();
    ctx.arc(slot.x, slot.y, slot.r + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,248,225,0.72)';
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(slot.x, slot.y, slot.r + 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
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

/** The ice: pale and clear over the dark, drowned quarry floor, pebbled and veined. */
function paintIce(ctx, rng, pit) {
  const top = ICE_TOP;
  const height = ICE_BOTTOM - ICE_TOP;
  const base = ctx.createLinearGradient(0, top, 0, top + height);
  base.addColorStop(0, pit.ice1);
  base.addColorStop(0.5, pit.ice0);
  base.addColorStop(1, pit.ice1);
  ctx.fillStyle = base;
  ctx.fillRect(0, top, BOARDS_X, height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, top, BOARDS_X, height);
  ctx.clip();
  ctx.filter = 'blur(7px)';
  for (let row = 0; row < 4; row += 1) {
    let x = -rng.range(0, 120);
    const ry = top + row * (height / 4) + rng.range(-10, 10);
    while (x < W) {
      const w = rng.range(130, 260);
      ctx.fillStyle = pit.iceDeep;
      ctx.globalAlpha = rng.range(0.1, 0.2);
      ctx.fillRect(x, ry, w - 14, height / 4 - 12);
      x += w;
    }
  }
  ctx.filter = 'blur(2px)';
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 26;
  for (let k = 0; k < 5; k += 1) {
    const x0 = rng.range(0, W);
    ctx.beginPath();
    ctx.moveTo(x0, top);
    ctx.lineTo(x0 - 160, top + height);
    ctx.stroke();
  }
  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1;
  for (let k = 0; k < 46; k += 1) {
    ctx.strokeStyle = rng() < 0.6 ? 'rgba(255,255,255,0.5)' : 'rgba(40,90,95,0.18)';
    let vx = rng() * W;
    let vy = top + rng() * height;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    const segments = rng.int(3, 7);
    for (let s = 0; s < segments; s += 1) {
      vx += rng.range(-22, 22);
      vy += rng.range(-14, 14);
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }
  grain(ctx, rng, 0, top, BOARDS_X, height, 16000, 'rgba(255,255,255,0.55)', 'rgba(30,70,80,0.08)');
  const edge = ctx.createLinearGradient(0, top, 0, top + 24);
  edge.addColorStop(0, 'rgba(10,30,40,0.32)');
  edge.addColorStop(1, 'rgba(10,30,40,0)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, top, BOARDS_X, 24);
  const edgeLow = ctx.createLinearGradient(0, top + height - 18, 0, top + height);
  edgeLow.addColorStop(0, 'rgba(10,30,40,0)');
  edgeLow.addColorStop(1, 'rgba(10,30,40,0.22)');
  ctx.fillStyle = edgeLow;
  ctx.fillRect(0, top + height - 18, BOARDS_X, 18);
  ctx.restore();
}

/** The rings, painted under the ice: crisp edges, a little frost over them. */
function paintHouse(ctx, rng, pit) {
  const cx = toScreenX(SHEET.tee);
  const cy = toScreenY(0);
  const colours = [pit.ringOuter, '#F7FBFA', pit.ringInner, '#F7FBFA'];
  HOUSE_RINGS.forEach((radius, index) => {
    ctx.fillStyle = colours[index];
    ctx.beginPath();
    ctx.arc(cx, cy, radius * VIEW.scale, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, HOUSE_RINGS[0] * VIEW.scale, 0, Math.PI * 2);
  ctx.clip();
  grain(ctx, rng, cx - 170, cy - 170, 340, 340, 5000, 'rgba(255,255,255,0.4)', 'rgba(0,0,0,0.07)');
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,25,35,0.45)';
  ctx.lineWidth = 1.5;
  for (const radius of HOUSE_RINGS) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius * VIEW.scale, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Centre, hog, tee and back lines, the hack, and the pit's name cut faintly into the ice. */
function paintLines(ctx, pit) {
  const top = ICE_TOP;
  const bottom = ICE_BOTTOM;
  ctx.fillStyle = 'rgba(40,50,70,0.45)';
  ctx.fillRect(0, toScreenY(0) - 1, BOARDS_X, 2);
  ctx.fillStyle = pit.ringInner;
  ctx.fillRect(toScreenX(SHEET.hog) - 3, top, 6, bottom - top);
  ctx.fillStyle = 'rgba(40,50,70,0.55)';
  ctx.fillRect(toScreenX(SHEET.tee) - 1, top, 2, bottom - top);
  ctx.fillRect(toScreenX(SHEET.back) - 1.5, top, 3, bottom - top);
  ctx.fillStyle = '#1D1F24';
  const hx = toScreenX(SHEET.hack);
  ctx.fillRect(hx - 5, toScreenY(-0.16), 10, 12);
  ctx.fillRect(hx - 5, toScreenY(0.16) - 12, 10, 12);
  ctx.save();
  ctx.translate(toScreenX(6.4), toScreenY(1.55));
  ctx.font = '700 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(30,70,80,0.13)';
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
