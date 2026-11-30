// The renderer: everything the player sees, painted on one canvas.
// The sky is a slow indigo gradient that darkens one step per settled
// constellation; the moon glows pale at its centre, its beam pointing where the
// player turned it; the constellations wait on a faint ring around it. The words
// stay warm white at every dim level, so the night is always readable. The
// canvas is a fixed 1280x720 logical field scaled to the window, so the picture
// is the same on any screen.

import { FIELD, FONT, FONT_UI, MOON, PALETTE } from './config.js';
import { PHASE_BREATH, PHASE_NIGHT, PHASE_PLAY, PHASE_TITLE } from './puzzle.js';

/** Darken a hex colour by a factor (0 to 1). */
function shade(hex, factor) {
  const r = Math.round(parseInt(hex.slice(1, 3), 16) * factor);
  const g = Math.round(parseInt(hex.slice(3, 5), 16) * factor);
  const b = Math.round(parseInt(hex.slice(5, 7), 16) * factor);
  return `rgb(${r}, ${g}, ${b})`;
}

/** Draw one star: a soft dot with a faint cross sparkle when it is large. */
function drawStar(ctx, x, y, size, alpha, colour) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
  if (size >= 2.6) {
    ctx.globalAlpha = alpha * 0.5;
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - size * 2.2, y);
    ctx.lineTo(x + size * 2.2, y);
    ctx.moveTo(x, y - size * 2.2);
    ctx.lineTo(x, y + size * 2.2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = canvas.clientWidth * dpr;
    const height = canvas.clientHeight * dpr;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
  }

  /** The sky: a vertical indigo gradient, darkened by the dim factor. */
  function drawSky(dim) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, shade(PALETTE.skyTop, 0.55 + 0.45 * dim));
    gradient.addColorStop(0.55, shade(PALETTE.skyMid, 0.55 + 0.45 * dim));
    gradient.addColorStop(1, shade(PALETTE.skyBottom, 0.55 + 0.45 * dim));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  /** The background stars, twinkling slowly, fainter as the night deepens. */
  function drawSkyStars(stars, dim, time) {
    for (const star of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * 0.5 + star.twinkle);
      drawStar(ctx, star.x, star.y, star.size, (0.25 + 0.6 * dim) * twinkle, PALETTE.star);
    }
  }

  /** The moon: a pale disc with a soft glow and a shadowed crescent edge. */
  function drawMoon(dim) {
    const glow = ctx.createRadialGradient(MOON.x, MOON.y, MOON.radius * 0.4, MOON.x, MOON.y, MOON.radius * 2.1);
    glow.addColorStop(0, `rgba(246, 238, 218, ${0.20 * dim + 0.08})`);
    glow.addColorStop(1, 'rgba(246, 238, 218, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(MOON.x, MOON.y, MOON.radius * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(PALETTE.moon, 0.55 + 0.45 * dim);
    ctx.beginPath();
    ctx.arc(MOON.x, MOON.y, MOON.radius, 0, Math.PI * 2);
    ctx.fill();
    // The crescent shadow: a darker disc offset up and left, clipped to the moon.
    ctx.save();
    ctx.beginPath();
    ctx.arc(MOON.x, MOON.y, MOON.radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = shade(PALETTE.moonShadow, 0.5 + 0.5 * dim);
    ctx.beginPath();
    ctx.arc(MOON.x - MOON.radius * 0.42, MOON.y - MOON.radius * 0.3, MOON.radius * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // A few quiet craters, barely there.
    ctx.fillStyle = `rgba(217, 203, 166, ${0.35 * dim + 0.1})`;
    for (const [dx, dy, r] of [[-38, 22, 12], [30, -34, 9], [44, 40, 7], [-6, -52, 6]]) {
      ctx.beginPath();
      ctx.arc(MOON.x + dx, MOON.y + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** The moonbeam: a soft wedge of light from the moon toward the beam's angle. */
  function drawBeam(beam, dim) {
    const angle = (beam * Math.PI) / 180;
    const x = MOON.x + Math.cos(angle) * MOON.ringRadius;
    const y = MOON.y + Math.sin(angle) * MOON.ringRadius;
    const gradient = ctx.createLinearGradient(MOON.x, MOON.y, x, y);
    gradient.addColorStop(0, `rgba(255, 233, 168, ${0.34 * dim + 0.06})`);
    gradient.addColorStop(1, 'rgba(255, 233, 168, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(MOON.x, MOON.y);
    ctx.arc(MOON.x, MOON.y, MOON.ringRadius, angle - 0.055, angle + 0.055);
    ctx.closePath();
    ctx.fill();
    // The beam's tip: a small warm point where the light lands on the ring.
    ctx.fillStyle = PALETTE.beam;
    ctx.globalAlpha = 0.5 + 0.5 * dim;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  /** The faint ring the constellations wait on, and the constellations themselves. */
  function drawConstellations(puzzle, time) {
    ctx.strokeStyle = `rgba(143, 138, 160, ${0.35})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(MOON.x, MOON.y, MOON.ringRadius, 0, Math.PI * 2);
    ctx.stroke();
    const nearest = puzzle.nearestUnsettled();
    for (const entry of puzzle.state.constellations) {
      const colour = entry.settled ? PALETTE.settled : PALETTE.unsettled;
      if (entry.settled) {
        ctx.strokeStyle = `rgba(255, 217, 138, 0.55)`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        entry.stars.forEach((star, i) => {
          if (i === 0) ctx.moveTo(star.x, star.y);
          else ctx.lineTo(star.x, star.y);
        });
        ctx.stroke();
      }
      for (const star of entry.stars) {
        drawStar(ctx, star.x, star.y, star.size, entry.settled ? 0.95 : 0.6, colour);
      }
      if (entry === nearest) {
        // The next constellation to find: a slow pulse and its name, so the
        // player is guided, never lost.
        const pulse = 0.5 + 0.5 * Math.sin(time * 1.1);
        ctx.strokeStyle = `rgba(255, 233, 168, ${0.25 + 0.3 * pulse})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(MOON.x + Math.cos((entry.angle * Math.PI) / 180) * MOON.ringRadius, MOON.y + Math.sin((entry.angle * Math.PI) / 180) * MOON.ringRadius, 26 + pulse * 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = PALETTE.muted;
        ctx.font = `italic 17px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(entry.name, MOON.x + Math.cos((entry.angle * Math.PI) / 180) * (MOON.ringRadius + 52), MOON.y + Math.sin((entry.angle * Math.PI) / 180) * (MOON.ringRadius + 52) + 6);
      }
      if (entry.settled) {
        ctx.fillStyle = PALETTE.settled;
        ctx.font = `italic 16px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(entry.name, MOON.x + Math.cos((entry.angle * Math.PI) / 180) * (MOON.ringRadius + 52), MOON.y + Math.sin((entry.angle * Math.PI) / 180) * (MOON.ringRadius + 52) + 6);
      }
    }
  }

  /** The quiet progress line: four small stars, and the night's own words. */
  function drawHud(puzzle, muted) {
    const settled = puzzle.settledCount();
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `24px ${FONT}`;
    ctx.fillText('Lullock', 36, 52);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT_UI}`;
    ctx.fillText('a bedtime puzzle', 36, 76);
    // The hush, top right: three bars that shrink as the night quiets, or a
    // crossed note when muted.
    ctx.textAlign = 'right';
    ctx.fillStyle = muted ? PALETTE.faint : PALETTE.muted;
    ctx.font = `15px ${FONT_UI}`;
    const hush = ['▮▮▮', '▮▮', '▮', '·'][settled] ?? '·';
    ctx.fillText(muted ? 'sound off  (M)' : `hush ${hush}  (M)`, 1244, 52);
    // Progress stars, bottom centre.
    ctx.textAlign = 'center';
    for (let i = 0; i < 4; i++) {
      drawStar(ctx, 592 + i * 32, 688, 5, i < settled ? 0.95 : 0.3, i < settled ? PALETTE.settled : PALETTE.unsettled);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT_UI}`;
    const words = ['turn the moon to begin', 'one constellation settled — the night deepens', 'two settled — the night deepens', 'three settled — almost asleep', 'all four settled — breathe'][settled];
    ctx.fillText(words, 640, 662);
  }

  /** The hold hint: a thin arc that fills while the beam holds on a constellation. */
  function drawHold(puzzle) {
    if (puzzle.state.holdTime <= 0) return;
    const nearest = puzzle.nearestUnsettled();
    if (!nearest) return;
    const fraction = puzzle.state.holdTime / 0.9;
    const angle = (nearest.angle * Math.PI) / 180;
    ctx.strokeStyle = `rgba(255, 217, 138, 0.85)`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(MOON.x, MOON.y, MOON.ringRadius + 14, angle - 0.3, angle - 0.3 + fraction * 0.6);
    ctx.stroke();
  }

  function drawTitle(dim, visits) {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `64px ${FONT}`;
    ctx.fillText('Lullock', 640, 168);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `italic 24px ${FONT}`;
    ctx.fillText('Turn the moon, and the night will dim with you.', 640, 212);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `19px ${FONT_UI}`;
    ctx.fillText('Drag the moon in a circle — or hold ← → — to turn it slowly.', 640, 596);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `17px ${FONT_UI}`;
    ctx.fillText('Settle four constellations. No score, no timer, nothing to win.', 640, 626);
    ctx.fillText('Click or press Space to begin. Sound on is recommended — it fades as you play.', 640, 652);
    if (visits > 1) {
      ctx.fillStyle = PALETTE.faint;
      ctx.font = `15px ${FONT_UI}`;
      ctx.fillText(`Welcome back — visit ${visits}.`, 640, 686);
    }
    void dim;
  }

  /** The breathing cue: a ring that grows as you breathe in, shrinks as you breathe out. */
  function drawBreath(breath) {
    const state = breath.now();
    const radius = state.inhaling ? 66 + state.progress * 84 : 150 - state.progress * 84;
    ctx.textAlign = 'center';
    ctx.strokeStyle = `rgba(246, 238, 218, 0.75)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(MOON.x, MOON.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(246, 238, 218, 0.06)`;
    ctx.beginPath();
    ctx.arc(MOON.x, MOON.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `44px ${FONT}`;
    ctx.fillText(state.inhaling ? 'breathe in' : 'breathe out', 640, 168);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT_UI}`;
    ctx.fillText(`breath ${state.breath} of 4 — slow, in through the nose, out through the mouth`, 640, 204);
    ctx.fillStyle = PALETTE.faint;
    ctx.font = `15px ${FONT_UI}`;
    ctx.fillText('press Space to drift off now, or stay until the last breath', 640, 618);
  }

  function drawNight() {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `56px ${FONT}`;
    ctx.fillText('Good night.', 640, 300);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `italic 22px ${FONT}`;
    ctx.fillText('The night is yours now. Sleep well.', 640, 348);
    ctx.fillStyle = PALETTE.faint;
    ctx.font = `16px ${FONT_UI}`;
    ctx.fillText('press Space to turn the moon again', 640, 620);
  }

  /**
   * Paint one frame. `view` carries the puzzle, the breathing cue, the hush state
   * and the visit count; `time` is seconds since the page opened, for twinkles.
   */
  function draw(view, time) {
    resize();
    const { puzzle, breath, muted, visits } = view;
    const dim = puzzle.dim();
    const phase = puzzle.state.phase;
    drawSky(dim);
    drawSkyStars(puzzle.state.skyStars, dim, time);
    if (phase === PHASE_TITLE) {
      drawMoon(1.0);
      drawConstellations(puzzle, time);
      drawTitle(dim, visits);
      return;
    }
    drawMoon(dim);
    drawBeam(puzzle.state.beam, dim);
    drawConstellations(puzzle, time);
    if (phase === PHASE_PLAY) {
      drawHold(puzzle);
      drawHud(puzzle, muted);
    } else if (phase === PHASE_BREATH) {
      drawBreath(breath);
      drawHud(puzzle, muted);
    } else if (phase === PHASE_NIGHT) {
      drawNight();
    }
  }

  return { draw };
}

export const SCREEN_TITLE = PHASE_TITLE;
export const SCREEN_PLAY = PHASE_PLAY;
export const SCREEN_BREATH = PHASE_BREATH;
export const SCREEN_NIGHT = PHASE_NIGHT;
