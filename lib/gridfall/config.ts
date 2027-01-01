// Every number that decides how Gridfall plays.
// Axes follow the track: x right, h up off it, s down it. The track itself
// slopes down at 45 degrees. See docs/gridfall/spec.md sections 3 and 4.

export const STEP = 0.01; // seconds per physics step
export const GRAVITY = 9.81;
export const HALF_SQRT2 = Math.SQRT1_2;
/** Width of the full track, and length of one piece of it. */
export const TRACK = 12;
export const DECK = 12;

export const BALL = {
  radius: 0.5,
  spinDrag: 0.2,
  maxSpin: 9,
  // Level with the wallpaper's ball, so the fall starts where that one is.
  start: { x: 5, h: 4.6, s: -10.25 },
};

/** Farthest the ball may move between collision checks. */
export const MAX_MOVE = 0.25;
export const MAX_PARTS = 32;

export const FRICTION = 0.3;

/**
 * The speed the track pulls the ball towards. It climbs every second, jumps at
 * each uplink, and never stops rising.
 */
export const PACE = { first: 30, perSpeedUp: 7, perSecond: 0.25 };
/** Extra speed just after an uplink, and the seconds it takes to fade. */
export const SURGE = { speed: 16, seconds: 2 };
/** How hard the ball is pulled to that speed, and the most it can be. */
export const PULL = { rate: 1.5, most: 30 };
/** Steering push, which grows with the pace, and how fast drifting fades. */
export const STEER = { base: 17, perPace: 0.25, fade: 0.5 };
/** Extra pull onto the track per unit of pace, so jumps stay short. */
export const PRESS = 0.3;

/** How high a ramp's lip is, and how steeply the ball leaves it. */
export const RAMP = { height: 1.5, rise: 0.23 };

/** The lap insane obstacles start in, the lap they double, and their worth. */
export const INSANE = { from: 4, doubleFrom: 7, points: 3 };

/** A wall to ride up: how high it goes, and how far over the top is. */
export const CLIMB = { height: 3.5, across: 18 };

/** How far past the ball the course is always built. */
export const BUILD_AHEAD = 450;
/** A ball this far below the next stretch of track has fallen off. */
export const FALL_DEPTH = 4;

/** A press hangs this high, and slams down once per `seconds`. */
export const PRESS_DROP = { lift: 5.5, seconds: 2.4 };
/** A shutter's gap swings this far each way, once per `seconds`. */
export const SWEEP = { reach: 3.2, seconds: 4 };
/** Packets run up the track at this speed, rising and sinking at the ends. */
export const STREAM = { speed: 12, sink: 2 };
