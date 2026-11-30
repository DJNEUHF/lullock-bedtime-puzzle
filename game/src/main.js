// Boot and the one loop: input is read every frame, the puzzle advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The session moves between four screens: title, play, the
// breathing cue, and good night. There is no score, no timer and no fail state:
// the only thing that ever ends a session is the last slow breath.
//
// ?seed=N fixes the night's stars. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { MOON, STEP, VISITS_KEY } from './config.js';
import { createHush } from './audio.js';
import { ACTION_CONFIRM, ACTION_MUTE, createInput } from './input.js';
import { PHASE_BREATH, PHASE_NIGHT, PHASE_PLAY, PHASE_TITLE, createPuzzle } from './puzzle.js';
import { createBreath } from './breath.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const puzzle = createPuzzle(seed);
const breath = createBreath();
const hush = createHush();
const input = createInput(canvas, { x: MOON.x, y: MOON.y });
const renderer = createRenderer(canvas);

function readVisits() {
  try {
    return Number.parseInt(window.localStorage.getItem(VISITS_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveVisits(value) {
  try {
    window.localStorage.setItem(VISITS_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the count then lasts this visit only.
  }
}

function runShot(name) {
  stageShot(name, puzzle, breath);
  let painted = 0;
  function paint() {
    renderer.draw({ puzzle, breath, muted: false, visits: 1 }, 12);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let visits = readVisits() + 1;
  saveVisits(visits);
  let screen = PHASE_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let startTime = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function beginSession() {
    hush.unlock();
    puzzle.begin();
    screen = PHASE_PLAY;
    announce('Playing. Turn the moon slowly. Four constellations to settle.');
  }

  function driftOff() {
    puzzle.driftOff();
    screen = PHASE_NIGHT;
    announce('Good night. The night is yours now.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = hush.toggle();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      hush.unlock();
      if (screen === PHASE_TITLE) beginSession();
      else if (screen === PHASE_BREATH) driftOff();
      else if (screen === PHASE_NIGHT) {
        puzzle.again();
        breath.reset();
        screen = PHASE_PLAY;
        announce('Playing again. Turn the moon slowly.');
      }
    }
  }

  function step() {
    if (screen === PHASE_TITLE) return;
    if (screen === PHASE_PLAY) {
      const turn = {
        key: input.keyDirection(),
        dragAngle: input.dragging ? input.pointerAngle : null,
        clickAngle: input.takeClickAngle(),
      };
      const event = puzzle.step(STEP, turn);
      if (event && event.type === 'settled') {
        hush.chime();
        hush.setLevel(puzzle.settledCount());
        announce(`${event.constellation.name} settled. ${puzzle.settledCount()} of 4. The night deepens.`);
        if (puzzle.state.phase === PHASE_BREATH) {
          screen = PHASE_BREATH;
          announce('All four settled. Breathe with the moon.');
        }
      }
      return;
    }
    if (screen === PHASE_BREATH) {
      breath.step(STEP);
      if (breath.now().done) driftOff();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === PHASE_TITLE || screen === PHASE_PLAY || screen === PHASE_BREATH) {
      while (accumulator >= STEP && (screen === PHASE_TITLE || screen === PHASE_PLAY || screen === PHASE_BREATH)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw({ puzzle, breath, muted: hush.muted, visits }, (now - startTime) / 1000);
  }

  // Leaving the tab pauses nothing — there is nothing to lose — but the hush
  // is suspended by the browser itself until the player comes back.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) last = performance.now();
  });

  announce('Lullock. Turn the moon, and the night will dim with you. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
