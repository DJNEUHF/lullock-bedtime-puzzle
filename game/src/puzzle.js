// The puzzle: one slow turning moon, four constellations to settle, and a night
// that dims as they do. There is no score, no timer and no fail state. The moon
// turns only as fast as the player turns it (and drifts a breath slower when
// untouched), and a constellation settles when the moonbeam holds on it for a
// quiet moment. Each settling dims the sky one step and quiets the hush one step.
// When all four have settled, the session closes on the breathing cue.

import { BREATH, CONSTELLATIONS, DIM, HUSH, MOON, SETTLE_HOLD, SETTLE_WINDOW, TURN } from './config.js';
import { createRandom, range } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATH = 'breath';
export const PHASE_NIGHT = 'night';

/** Smallest signed difference between two angles, in degrees, in (-180, 180]. */
export function angleDifference(from, to) {
  let d = (to - from) % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

/**
 * Make the puzzle. `seed` fixes the sky: the background stars and each
 * constellation's stars are placed from it, so the same seed paints the same night.
 */
export function createPuzzle(seed) {
  const random = createRandom(seed);

  // The background stars: 150 faint points scattered over the field, kept out of
  // the moon's own disc so the moon always reads clearly.
  const skyStars = [];
  for (let i = 0; i < 150; i++) {
    const x = range(random, 24, 1256);
    const y = range(random, 24, 696);
    const dx = x - MOON.x;
    const dy = y - MOON.y;
    if (Math.hypot(dx, dy) < MOON.radius + 26) continue;
    skyStars.push({ x, y, size: range(random, 0.7, 2.1), twinkle: range(random, 0, Math.PI * 2) });
  }

  // Each constellation's stars sit on the ring around the moon, clustered near its
  // named angle, so the beam finds them by turning.
  const constellations = CONSTELLATIONS.map((entry) => {
    const stars = [];
    for (let i = 0; i < entry.stars; i++) {
      const angle = (entry.angle + range(random, -16, 16)) * (Math.PI / 180);
      const radius = MOON.ringRadius + range(random, -26, 26);
      stars.push({
        x: MOON.x + Math.cos(angle) * radius,
        y: MOON.y + Math.sin(angle) * radius,
        size: range(random, 2.2, 3.6),
      });
    }
    return { ...entry, stars, settled: false };
  });

  const state = {
    phase: PHASE_TITLE,
    /** The moonbeam's angle, in degrees, measured from east, turning clockwise. */
    beam: -90,
    /** Degrees per second the beam is turning right now. */
    speed: 0,
    /** The angle the beam is drifting toward after a click, or null. */
    driftTarget: null,
    constellations,
    skyStars,
    /** Seconds the beam has held inside the nearest unsettled window. */
    holdTime: 0,
    /** Seconds since the session began (play time only). */
    elapsed: 0,
    /** Seconds since the last settling, for the soft pulse that follows it. */
    sinceSettle: 99,
  };

  /** How many constellations have settled. */
  function settledCount() {
    return state.constellations.filter((c) => c.settled).length;
  }

  /** The sky's light factor right now, 1.0 down to 0.46. */
  function dim() {
    return DIM[settledCount()];
  }

  /** The hush's volume factor right now, 1.0 down to 0.26. */
  function hush() {
    return HUSH[settledCount()];
  }

  /** The nearest constellation that has not settled yet, or null. */
  function nearestUnsettled() {
    let best = null;
    let bestDistance = Infinity;
    for (const entry of state.constellations) {
      if (entry.settled) continue;
      const distance = Math.abs(angleDifference(state.beam, entry.angle));
      if (distance < bestDistance) {
        bestDistance = distance;
        best = entry;
      }
    }
    return best;
  }

  /**
   * Advance the puzzle one fixed step. `turn` is what the player asks for this
   * step: { key: -1|0|1, dragAngle: number|null, clickAngle: number|null }.
   * Returns 'settled' with the constellation when one settles this step, or null.
   */
  function step(dt, turn) {
    if (state.phase !== PHASE_PLAY) return null;
    state.elapsed += dt;
    state.sinceSettle += dt;

    // Work out the target speed: keys nudge it, a drag follows the pointer, a
    // click drifts it gently, and untouched it wanders on its own, very slowly.
    let target = 0;
    if (turn.key !== 0) {
      target = turn.key * TURN.keySpeed;
      state.driftTarget = null;
    } else if (turn.dragAngle !== null) {
      const diff = angleDifference(state.beam, (turn.dragAngle * 180) / Math.PI);
      target = Math.max(-TURN.maxSpeed, Math.min(TURN.maxSpeed, diff * 4));
    } else if (turn.clickAngle !== null) {
      state.driftTarget = (turn.clickAngle * 180) / Math.PI;
    }
    if (state.driftTarget !== null) {
      const diff = angleDifference(state.beam, state.driftTarget);
      if (Math.abs(diff) < 1.5) state.driftTarget = null;
      else target = Math.max(-TURN.keySpeed, Math.min(TURN.keySpeed, diff * 1.5));
    }
    if (target === 0 && turn.key === 0 && turn.dragAngle === null && state.driftTarget === null) {
      target = TURN.drift;
    }
    // The moon lingers near a constellation it has not settled yet: capped slow,
    // the beam always spends longer on it than the hold needs, so a steady turn
    // settles it instead of sweeping past.
    const near = nearestUnsettled();
    if (near && Math.abs(angleDifference(state.beam, near.angle)) <= TURN.lingerWithin) {
      target = Math.max(-TURN.lingerSpeed, Math.min(TURN.lingerSpeed, target));
    }
    // Ease toward the target speed: the moon never jumps, it gathers itself.
    const rate = 1 - Math.exp(-TURN.ease * dt);
    state.speed += (target - state.speed) * rate;
    state.beam = (state.beam + state.speed * dt + 360) % 360;

    // Hold the beam on a constellation and it settles: a quiet moment, then a chime.
    const nearest = nearestUnsettled();
    if (nearest && Math.abs(angleDifference(state.beam, nearest.angle)) <= SETTLE_WINDOW) {
      state.holdTime += dt;
      if (state.holdTime >= SETTLE_HOLD) {
        nearest.settled = true;
        state.holdTime = 0;
        state.sinceSettle = 0;
        if (settledCount() === state.constellations.length) {
          state.phase = PHASE_BREATH;
        }
        return { type: 'settled', constellation: nearest };
      }
    } else {
      state.holdTime = 0;
    }
    return null;
  }

  /** Begin the session from the title screen. */
  function begin() {
    state.phase = PHASE_PLAY;
  }

  /** Move on from the breathing cue to the good-night screen. */
  function driftOff() {
    state.phase = PHASE_NIGHT;
  }

  /** Begin again, from the good-night screen: a fresh night, same sky. */
  function again() {
    for (const entry of state.constellations) entry.settled = false;
    state.beam = -90;
    state.speed = 0;
    state.driftTarget = null;
    state.holdTime = 0;
    state.elapsed = 0;
    state.sinceSettle = 99;
    state.phase = PHASE_PLAY;
  }

  return {
    state,
    step,
    begin,
    driftOff,
    again,
    settledCount,
    dim,
    hush,
    nearestUnsettled,
  };
}

/** The breathing cue's own numbers, shared with the renderer. */
export const BREATH_CYCLE = BREATH.inhale + BREATH.exhale;
export const BREATH_TOTAL = BREATH_CYCLE * BREATH.count;
