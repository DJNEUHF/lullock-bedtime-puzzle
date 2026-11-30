// Lullock — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. The whole palette stays
// low-contrast and warm: the night dims, but the words never go dark.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The moon the player turns, at the centre of the field. */
export const MOON = {
  x: 640,
  y: 350,
  radius: 118,
  ringRadius: 252,
};

/** How the piece turns: slow, always. Degrees per second at full drag or held key. */
export const TURN = {
  /** Fastest the moon ever turns, degrees per second. */
  maxSpeed: 36,
  /** Degrees per second while a key is held. */
  keySpeed: 20,
  /** How quickly the moon eases toward its target speed (per second). */
  ease: 3.2,
  /** The moon's own idle drift when untouched, degrees per second. */
  drift: 1.4,
  /** Near an unsettled constellation the moon lingers: its speed is capped here,
   *  so the beam always spends long enough on a constellation to settle it. */
  lingerSpeed: 10,
  lingerWithin: 30,
};

/** The four constellations to settle, in the order the night finds them. */
export const CONSTELLATIONS = [
  { name: 'The Kettle', angle: 38, stars: 4 },
  { name: 'The Lantern', angle: 128, stars: 5 },
  { name: 'The Cradle', angle: 218, stars: 4 },
  { name: 'The Door', angle: 308, stars: 3 },
];

/** How close the moonbeam must point (degrees) for a constellation to settle. */
export const SETTLE_WINDOW = 11;
/** Seconds the beam must hold inside the window before the constellation settles. */
export const SETTLE_HOLD = 0.9;

/** One dim step per settled constellation: the sky's light factor at each count. */
export const DIM = [1.0, 0.86, 0.72, 0.58, 0.46];
/** The hush's volume at each count, as a fraction of its opening volume. */
export const HUSH = [1.0, 0.78, 0.58, 0.4, 0.26];

/** The closing breathing cue: seconds in, seconds out, and how many breaths. */
export const BREATH = { inhale: 4, exhale: 6, count: 4 };

export const PALETTE = {
  skyTop: '#1a2340',
  skyMid: '#232c4d',
  skyBottom: '#2e3350',
  star: '#f4ead2',
  moon: '#f6eeda',
  moonShadow: '#d9cba6',
  beam: '#ffe9a8',
  settled: '#ffd98a',
  unsettled: '#8d94ad',
  line: '#6f7590',
  text: '#f2ead6',
  muted: '#b9b3a4',
  faint: '#8f8aa0',
  panel: '#20264a',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the visit count is kept between visits (this browser only). */
export const VISITS_KEY = 'lullock.visits';
