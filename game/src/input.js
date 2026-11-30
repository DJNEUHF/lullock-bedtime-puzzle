// Input: how the player turns the moon, with mouse and keyboard.
// Drag in a circle around the moon to turn it; hold Left / Right to nudge it
// slowly; click anywhere else and the moon drifts gently toward that direction.
// Space (or Enter) confirms: begin, or move on from the breathing cue. M toggles
// the hush. Everything is read once a frame and handed to the puzzle as actions,
// so the game never depends on how fast events arrive.

export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;

const KEY_LEFT = 'ArrowLeft';
const KEY_RIGHT = 'ArrowRight';

/**
 * Make the input reader for a canvas. `moon` gives the moon's centre in canvas
 * pixels (for drag angles); the reader reports the pointer's angle around it.
 */
export function createInput(canvas, moon) {
  let keys = new Set();
  let actions = 0;
  let dragging = false;
  let dragAngle = 0;
  let clickAngle = null;
  let pointerAngle = null;

  function angleOf(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width - moon.x;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height - moon.y;
    return Math.atan2(y, x);
  }

  function onKeyDown(event) {
    if (event.key === ' ' || event.key === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.key === 'm' || event.key === 'M') {
      actions |= ACTION_MUTE;
    } else if (event.key === KEY_LEFT || event.key === KEY_RIGHT) {
      keys.add(event.key);
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    keys.delete(event.key);
  }

  function onPointerDown(event) {
    canvas.setPointerCapture(event.pointerId);
    const angle = angleOf(event);
    const distance = Math.hypot(
      ((event.clientX - canvas.getBoundingClientRect().left) / canvas.getBoundingClientRect().width) * canvas.width - moon.x,
      ((event.clientY - canvas.getBoundingClientRect().top) / canvas.getBoundingClientRect().height) * canvas.height - moon.y,
    );
    if (distance < 170) {
      // A drag that starts on the moon turns it directly.
      dragging = true;
      dragAngle = angle;
    } else {
      // A click elsewhere asks the moon to drift gently that way.
      clickAngle = angle;
    }
    pointerAngle = angle;
  }

  function onPointerMove(event) {
    if (!dragging) return;
    pointerAngle = angleOf(event);
  }

  function onPointerUp() {
    dragging = false;
    dragAngle = 0;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  return {
    /** -1, 0 or +1: which way the held keys turn the moon. */
    keyDirection() {
      const left = keys.has(KEY_LEFT) ? -1 : 0;
      const right = keys.has(KEY_RIGHT) ? 1 : 0;
      return left + right;
    },
    /** True while the player drags the moon around. */
    get dragging() {
      return dragging;
    },
    /** The pointer's current angle around the moon, while dragging. */
    get pointerAngle() {
      return pointerAngle;
    },
    /** The angle of the last click away from the moon, or null. */
    takeClickAngle() {
      const angle = clickAngle;
      clickAngle = null;
      return angle;
    },
    /** Actions since the last frame; reading them clears them. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
