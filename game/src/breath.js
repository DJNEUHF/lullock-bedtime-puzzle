// The closing breathing cue: slow breaths in and out, then good night.
// One breath is an inhale and an exhale, paced the way a tired body breathes
// when it is winding down. The cue never rushes: the ring grows as the player
// breathes in and shrinks as they breathe out, and the words say which. After
// the last breath the session is done, and the night is theirs.

import { BREATH } from './config.js';
import { BREATH_CYCLE, BREATH_TOTAL } from './puzzle.js';

/**
 * Make the breathing cue. `elapsed` is the seconds since the cue began.
 * Returns the phase the cue is in, the breath number, and how far through the
 * current inhale or exhale it is (0 to 1), so the renderer can grow the ring.
 */
export function createBreath() {
  let elapsed = 0;

  /** Advance the cue by dt seconds. */
  function step(dt) {
    elapsed += dt;
  }

  /** The cue's state right now. */
  function now() {
    const breath = Math.min(BREATH.count, Math.floor(elapsed / BREATH_CYCLE) + 1);
    const within = elapsed % BREATH_CYCLE;
    const inhaling = within < BREATH.inhale;
    const progress = inhaling ? within / BREATH.inhale : (within - BREATH.inhale) / BREATH.exhale;
    return {
      breath,
      inhaling,
      progress,
      /** 0 to 1 through the whole cue; 1 when the last breath ends. */
      overall: Math.min(1, elapsed / BREATH_TOTAL),
      done: elapsed >= BREATH_TOTAL,
    };
  }

  /** Start the cue over (used when the session begins again). */
  function reset() {
    elapsed = 0;
  }

  return { step, now, reset };
}
