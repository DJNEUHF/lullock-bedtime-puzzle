// The hush: everything the session sounds like, made in code, no audio files.
// Two slow oscillators breathe through a low filter as a soft pad, and a single
// bell note marks a constellation settling. The pad's volume follows the dimming:
// each settled constellation turns it down a step, so the night gets quieter as
// it gets darker. Nothing plays until the player first touches the page, because
// browsers only allow sound after a gesture.

/** Base volume of the pad when the night opens, before any dimming. */
const PAD_VOLUME = 0.05;
/** Volume of one settling chime, at its strike. */
const CHIME_VOLUME = 0.16;

/**
 * Make the hush. Call `unlock()` from a user gesture (click, key, drag) to start
 * the sound; `setLevel(n)` turns it down as constellations settle; `toggle()`
 * mutes and unmutes; `chime()` rings once for a settling constellation.
 */
export function createHush() {
  let context = null;
  let padGain = null;
  let chimeGain = null;
  let muted = false;
  let level = 0;
  let started = false;

  /** How loud the pad is right now, after dimming and muting. */
  function padLevel() {
    if (muted) return 0;
    return PAD_VOLUME * [1.0, 0.78, 0.58, 0.4, 0.26][level];
  }

  /** Build the audio graph, once, on the first gesture. */
  function unlock() {
    if (started) {
      if (context && context.state === 'suspended') void context.resume();
      return;
    }
    started = true;
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return;
    context = new AudioContext();
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.4;
    padGain = context.createGain();
    padGain.gain.value = 0;
    padGain.connect(filter);
    filter.connect(context.destination);
    // Two detuned triangle waves, a fifth apart, swelling slowly in and out.
    const notes = [110.0, 164.81];
    for (const frequency of notes) {
      const voice = context.createOscillator();
      voice.type = 'triangle';
      voice.frequency.value = frequency;
      voice.detune.value = (frequency === 110.0 ? -4 : 5);
      const swell = context.createGain();
      swell.gain.value = 0.5;
      const lfo = context.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = context.createGain();
      lfoGain.gain.value = 0.22;
      lfo.connect(lfoGain);
      lfoGain.connect(swell.gain);
      voice.connect(swell);
      swell.connect(padGain);
      voice.start();
      lfo.start();
    }
    chimeGain = context.createGain();
    chimeGain.gain.value = 0;
    chimeGain.connect(context.destination);
    // Ease the pad in over four slow seconds: no sudden sound, ever.
    padGain.gain.linearRampToValueAtTime(padLevel(), context.currentTime + 4);
  }

  /** One soft bell for a settling constellation: a high sine that fades in 3 s. */
  function chime() {
    if (!context || !chimeGain || muted) return;
    const now = context.currentTime;
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.value = 523.25;
    const second = context.createOscillator();
    second.type = 'sine';
    second.frequency.value = 784.0;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(CHIME_VOLUME, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
    const secondGain = context.createGain();
    secondGain.gain.value = 0.4;
    voice.connect(gain);
    second.connect(secondGain);
    secondGain.connect(gain);
    gain.connect(chimeGain);
    voice.start(now);
    second.start(now);
    voice.stop(now + 3.4);
    second.stop(now + 3.4);
  }

  /** Tell the hush how many constellations have settled (0–4). */
  function setLevel(next) {
    level = Math.max(0, Math.min(4, next));
    if (context && padGain) {
      padGain.gain.linearRampToValueAtTime(padLevel(), context.currentTime + 2.5);
    }
  }

  /** Mute or unmute; returns the new muted state. */
  function toggle() {
    muted = !muted;
    if (context && padGain) {
      padGain.gain.linearRampToValueAtTime(padLevel(), context.currentTime + 0.8);
    }
    return muted;
  }

  return {
    unlock,
    chime,
    setLevel,
    toggle,
    get muted() {
      return muted;
    },
    get started() {
      return started;
    },
  };
}
