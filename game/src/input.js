// Keyboard and mouse input for HEFT: aims the broom, selects stone weights from the pallet or with
// 1/2/3/wheel, flips curl with A/D or right-click, charges and releases throws with click or Space,
// and holds click or Space to sweep a stone while it slides.
import { SHEET, VIEW, WEIGHT_ORDER, toWorldX, toWorldY } from './config.js';
import { rackSlots } from './paint-quarry.js';
import { titleLayout } from './overlays.js';

/** Convert client pointer coordinates to fixed 1280x800 canvas coordinates. */
function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / (rect.width || 1)) * VIEW.width,
    y: ((event.clientY - rect.top) / (rect.height || 1)) * VIEW.height,
  };
}

function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}

export function attachInput(canvas, actions) {
  const keys = new Set();
  let pointerDown = false;

  function onPointerMove(event) {
    const pt = canvasPoint(canvas, event);
    if (pt.y <= VIEW.hud) return;
    const wx = clamp(toWorldX(pt.x), SHEET.hog - 0.8, SHEET.boards - 0.15);
    const wy = clamp(toWorldY(pt.y), -SHEET.halfWidth + 0.12, SHEET.halfWidth - 0.12);
    actions.aimAt(wx, wy);
  }

  function onPointerDown(event) {
    actions.unlockAudio();
    if (event.button === 2) {
      actions.flipCurl();
      return;
    }
    if (event.button !== 0) return;
    const pt = canvasPoint(canvas, event);
    const screen = actions.getPhase();
    if (screen === 'title') {
      const layout = titleLayout();
      for (const chip of layout.chips) {
        if (pt.x >= chip.x && pt.x <= chip.x + chip.w && pt.y >= chip.y && pt.y <= chip.y + chip.h) {
          actions.clickTitleChip(chip);
          return;
        }
      }
      return;
    }
    if (screen === 'final') {
      actions.restart();
      return;
    }
    if (screen === 'end-pause') {
      actions.advanceEnd();
      return;
    }
    if (screen === 'aim') {
      const team = actions.getThrowingTeam();
      if (team === 0 || team === 1) {
        for (const slot of rackSlots(team)) {
          if (Math.hypot(pt.x - slot.x, pt.y - slot.y) <= slot.r + 10) {
            actions.selectWeight(slot.weightId);
            return;
          }
        }
      }
      if (pt.y > VIEW.hud) {
        onPointerMove(event);
        pointerDown = true;
        actions.startCharge();
      }
      return;
    }
    if (screen === 'travel') {
      pointerDown = true;
      actions.setSweeping(true);
    }
  }

  function onPointerUp(event) {
    if (event.button !== 0 || !pointerDown) return;
    pointerDown = false;
    const screen = actions.getPhase();
    if (screen === 'aim') actions.releaseThrow();
    else if (screen === 'travel') actions.setSweeping(false);
  }

  function onWheel(event) {
    if (actions.getPhase() !== 'aim') return;
    event.preventDefault();
    actions.cycleWeight(event.deltaY > 0 ? 1 : -1);
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  function onKeyDown(event) {
    actions.unlockAudio();
    const code = event.code;
    const phase = actions.getPhase();
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) event.preventDefault();
    if (code === 'KeyM') { actions.toggleMute(); return; }
    if (code === 'KeyH') { actions.toggleHint(); return; }
    if (code === 'KeyR' && phase !== 'title') { actions.restart(); return; }
    if (code === 'KeyF' && phase === 'travel') { actions.toggleFast(); return; }

    if (phase === 'title') {
      if (code === 'Digit1') actions.setPitIndex(0);
      else if (code === 'Digit2') actions.setPitIndex(1);
      else if (code === 'Digit3') actions.setPitIndex(2);
      else if (code === 'Enter' || code === 'Space') actions.startMatch();
      return;
    }
    if (phase === 'final') {
      if (code === 'Enter' || code === 'Space') actions.restart();
      return;
    }
    if (phase === 'end-pause') {
      if (code === 'Enter' || code === 'Space') actions.advanceEnd();
      return;
    }
    if (phase === 'aim') {
      if (code === 'Digit1') actions.selectWeight(WEIGHT_ORDER[0]);
      else if (code === 'Digit2') actions.selectWeight(WEIGHT_ORDER[1]);
      else if (code === 'Digit3') actions.selectWeight(WEIGHT_ORDER[2]);
      else if (code === 'KeyQ') actions.cycleWeight(-1);
      else if (code === 'KeyE') actions.cycleWeight(1);
      else if (code === 'KeyA' || code === 'ArrowLeft') actions.setCurl(-1);
      else if (code === 'KeyD' || code === 'ArrowRight') actions.setCurl(1);
      else if ((code === 'Space' || code === 'Enter') && !keys.has(code)) actions.startCharge();
    } else if (phase === 'travel') {
      if (code === 'Space') actions.setSweeping(true);
    }
    keys.add(code);
  }

  function onKeyUp(event) {
    const code = event.code;
    keys.delete(code);
    const phase = actions.getPhase();
    if (phase === 'aim' && (code === 'Space' || code === 'Enter')) actions.releaseThrow();
    else if (phase === 'travel' && code === 'Space') actions.setSweeping(false);
  }

  function stepKeyboard(dt) {
    if (actions.getPhase() !== 'aim') return;
    let dy = 0;
    let dx = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
    if (keys.has('BracketLeft')) dx -= 1;
    if (keys.has('BracketRight')) dx += 1;
    if (dx !== 0 || dy !== 0) actions.nudgeAim(dx * 2.8 * dt, dy * 1.9 * dt);
  }

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', onContextMenu);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    stepKeyboard,
    destroy() {
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    },
  };
}
