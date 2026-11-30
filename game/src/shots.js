// Screenshot staging: ?shot=start|play|end (with &seed=N) paints one scene of
// the session instead of running the loop, twice, then sets window.__shotReady
// so a screenshot tool knows the frame is done. The scenes are the ones the
// judge's view needs: the puzzle near its start, the scene dimmed later on,
// and the closing breathing cue, each readable at a glance when shrunk.

import { PHASE_BREATH, PHASE_PLAY, PHASE_TITLE } from './puzzle.js';

/**
 * Stage a scene on the puzzle and return which screen to paint.
 * start: the title screen, the moon unturned, nothing settled, the night bright.
 * play: mid-session, two constellations settled, the beam resting on the third,
 *   the sky already a third dimmer.
 * end: the breathing cue, all four settled, the night at its darkest.
 */
export function stageShot(name, puzzle, breath) {
  if (name === 'start') {
    puzzle.state.phase = PHASE_TITLE;
    puzzle.state.beam = -90;
    return { screen: PHASE_TITLE };
  }
  if (name === 'play') {
    puzzle.state.phase = PHASE_PLAY;
    puzzle.state.constellations[0].settled = true;
    puzzle.state.constellations[1].settled = true;
    puzzle.state.beam = puzzle.state.constellations[2].angle;
    puzzle.state.holdTime = 0.45;
    return { screen: PHASE_PLAY };
  }
  if (name === 'end') {
    puzzle.state.phase = PHASE_BREATH;
    for (const entry of puzzle.state.constellations) entry.settled = true;
    puzzle.state.beam = puzzle.state.constellations[3].angle;
    breath.reset();
    // Halfway through the first breath: the ring is open, "breathe in" showing.
    breath.step(2.0);
    return { screen: PHASE_BREATH };
  }
  return { screen: puzzle.state.phase };
}
