import { Ball as BallShape } from "../scene/ball.ts";
import { Camera, type Vec3 } from "../scene/projection.ts";
import type { Surface } from "../scene/raster.ts";
import { Solid, type Corner } from "../scene/solid.ts";
import { GLYPH_ROWS, type Wallpaper } from "../scene/wallpaper.ts";
import { BALL, GRAVITY, HALF_SQRT2, STEP } from "./config.ts";
import type { Piece, Random } from "./course.ts";
import { belowMouth, Entrance } from "./entrance.ts";
import { Run } from "./run.ts";

const MAX_STEPS_PER_FRAME = 10;
const VIEW_DISTANCE = 400;
const SIMPLE_BEYOND = 250;

// Camera places relative to the ball, and how far it looks down the slope.
const START_VIEW = { h: 2, s: -8, pitch: 0.02 };
const CHASE_VIEW = { h: 1.8, s: -4.2, pitch: 0.15 };
const CAMERA_SPEED = 1.5;
const CAMERA_TURN_SECONDS = 1.4;
/** Just before the ball lands, where runs with less motion begin. */
const LANDING_STEPS = 170;

const FOV = 62;
const SPEED_UP_FOV = { peak: 82, rise: 0.2, hold: 1.2, ease: 3 };
const BOOST_FOV = { peak: 67, rise: 0.2, hold: 0.2, ease: 1 };

const RAIN_COUNT = 56;
const RAIN_LENGTH = 220;

const BITS = 16;
const BIT_SIZE = 0.16;
const CUBE: Corner[][] = [0, 1, 2].flatMap((axis) =>
  [-1, 1].map((side) =>
    [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]): Corner => {
      const point = [0, 0, 0];
      point[axis] = side * BIT_SIZE;
      point[(axis + 1) % 3] = a * BIT_SIZE;
      point[(axis + 2) % 3] = b * BIT_SIZE;
      return [point[0], point[1], point[2]];
    }),
  ),
);

type Bit = { x: number; h: number; s: number; vx: number; vh: number; vs: number };

function easeOut(share: number) {
  const left = 1 - Math.min(1, Math.max(0, share));
  return 1 - left * left;
}

/** How far a widened view is above normal, `since` seconds after it began. */
function fovKick(since: number, kick: typeof SPEED_UP_FOV) {
  if (since < 0) return 0;
  const height = kick.peak - FOV;
  if (since < kick.rise) return (height * since) / kick.rise;
  if (since < kick.hold) return height;
  return height * (1 - easeOut((since - kick.hold) / kick.ease));
}

/** Spreads numbers evenly without a random source. */
function scatter(index: number, salt: number) {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

/**
 * A run you can see. It draws with s running away from the camera, which is
 * the renderer's -z. The screen's size only ever reaches the camera.
 */
export class Gridfall {
  readonly run: Run;
  /** Seconds since the run ended. */
  afterEnd = 0;
  private readonly reduced: boolean;
  private readonly camera = new Camera();
  private readonly ballShape = new BallShape();
  private readonly look: Vec3 = { x: 0, y: 0, z: 0 };
  private readonly center: Vec3 = { x: 0, y: 0, z: 0 };
  private readonly before = { x: 0, h: 0, s: 0 };
  private readonly bits: Bit[] = [];
  /** Set while the wallpaper is still turning into the game. */
  private entrance: Entrance | null = null;
  private shaft: Piece["shape"]["drawn"] = [];
  private solid: Solid | null = null;
  private solidFor: Surface | null = null;
  private owed = 0;
  private boostAt = Infinity;
  private speedUpAt = -Infinity;
  private warned = 0;
  private warnedAt = -Infinity;

  /** Given the wallpaper, the run starts from its view and its ball. */
  constructor(random: Random, reduced = false, wallpaper?: Wallpaper) {
    this.run = new Run(random);
    this.reduced = reduced;
    if (reduced) {
      for (let i = 0; i < LANDING_STEPS; i += 1) this.run.step(0);
    } else if (wallpaper) {
      this.entrance = new Entrance(wallpaper, this.ballShape);
      this.cutShaft();
    }
    this.remember();
  }

  /** True while the message about the last speed-up should show. */
  get speedingUp() {
    return this.run.time - this.speedUpAt < 1.6;
  }

  /** True as an insane obstacle begins. */
  get warning() {
    return this.run.time - this.warnedAt < 1.6;
  }

  /** Moves the game on by real time, in fixed physics steps. */
  advance(seconds: number, steer: number) {
    const { run } = this;
    if (run.ending) {
      this.afterEnd += seconds;
      this.moveRemains(seconds);
      return;
    }

    this.owed = Math.min(this.owed + seconds, MAX_STEPS_PER_FRAME * STEP);
    while (this.owed >= STEP - 1e-9 && !run.ending) {
      this.owed -= STEP;
      this.remember();
      const { speedUps } = run;
      run.step(steer);
      const { ball } = run;
      this.ballShape.roll(
        -ball.spinX * STEP,
        -ball.spinH * STEP,
        ball.spinS * STEP,
      );
      if (this.boostAt === Infinity && run.pace > 0) {
        this.boostAt = run.time;
      }
      if (run.speedUps > speedUps) this.speedUpAt = run.time;
      if (ball.s > run.course.warnings[this.warned]) {
        this.warned += 1;
        this.warnedAt = run.time;
      }
    }
    if (run.ending) {
      this.owed = STEP;
      if (run.ending === "crash" && !this.reduced) this.burst();
    }
  }

  draw(surface: Surface) {
    if (this.solidFor !== surface || !this.solid) {
      this.solid = new Solid(surface, this.camera);
      this.solidFor = surface;
    }
    const { solid, run, center } = this;
    this.aim(surface);
    solid.begin();
    this.entrance?.drawFloor(solid, this.camera);
    this.drawTrack(solid);
    if (run.ending === "crash") {
      this.drawBits(solid);
    } else {
      const { eye } = this.camera;
      solid.startBall(
        Math.hypot(eye.x - center.x, eye.y - center.y, eye.z - center.z),
        BALL.radius,
      );
      this.ballShape.draw(solid, this.camera, center, BALL.radius);
    }
    solid.finish();
    const { entrance } = this;
    if (entrance) entrance.drawRain(surface, this.camera, solid);
    else this.drawRain(solid);
    if (entrance?.over) this.entrance = null;
  }

  /** Lowers the top of the shaft, which would loom over the wallpaper. */
  private cutShaft() {
    const piece = this.run.pieces.find(({ kind }) => kind === "shaft");
    if (!piece) return;
    const origin = [piece.x, piece.h, -piece.s] as const;
    this.shaft = piece.shape.drawn.map((drawn) => ({
      ...drawn,
      corners: belowMouth(drawn.corners, origin) as typeof drawn.corners,
    }));
  }

  private remember() {
    const { ball } = this.run;
    this.before.x = ball.x;
    this.before.h = ball.h;
    this.before.s = ball.s;
  }

  private aim(surface: Surface) {
    const { camera, look, center, before, run, reduced } = this;
    const { ball, time } = run;
    const share = Math.min(1, this.owed / STEP);
    center.x = before.x + (ball.x - before.x) * share;
    center.y = before.h + (ball.h - before.h) * share;
    center.z = -(before.s + (ball.s - before.s) * share);

    let fov = FOV;
    if (!reduced) {
      fov += Math.max(
        fovKick(time - this.speedUpAt, SPEED_UP_FOV),
        fovKick(time - this.boostAt, BOOST_FOV),
      );
    }
    fov *= Math.PI / 180;
    camera.setView(surface.width, surface.height, fov);

    if (run.ending === "fall") {
      // The camera stays where it was and turns to watch the ball drop.
      camera.lookAt(center);
      return;
    }
    if (run.ending) return;

    const rangeH = CHASE_VIEW.h - START_VIEW.h;
    const rangeS = CHASE_VIEW.s - START_VIEW.s;
    const moved = Math.min(
      1,
      (time * CAMERA_SPEED) / Math.hypot(rangeH, rangeS),
    );
    const turned = easeOut(time / CAMERA_TURN_SECONDS);
    const pitch =
      START_VIEW.pitch + (CHASE_VIEW.pitch - START_VIEW.pitch) * turned;
    camera.eye.x = center.x;
    camera.eye.y = center.y + START_VIEW.h + rangeH * moved;
    camera.eye.z = center.z - START_VIEW.s - rangeS * moved;
    look.x = 0;
    look.y = -Math.sin(pitch);
    look.z = -Math.cos(pitch);
    if (this.entrance) {
      const now = Math.max(0, time - STEP + this.owed);
      this.entrance.aim(now, camera, look, fov, surface);
      return;
    }
    look.x += camera.eye.x;
    look.y += camera.eye.y;
    look.z += camera.eye.z;
    camera.lookAt(look);
  }

  private drawTrack(solid: Solid) {
    const { eye } = this.camera;
    const eyeS = -eye.z;
    for (const piece of this.run.pieces) {
      const { min, max } = piece.shape;
      const drawn =
        piece.kind === "shaft" && this.shaft.length > 0
          ? this.shaft
          : piece.shape.drawn;
      if (piece.s + max[2] < eyeS - 1) continue;
      if (piece.s + min[2] > eyeS + VIEW_DISTANCE) continue;
      solid.moveTo(piece.x, piece.h, -piece.s);
      const x = eye.x - piece.x;
      const h = eye.y - piece.h;
      const s = eyeS - piece.s;
      for (const { face, corners, marks } of drawn) {
        if (face.closed) {
          const [corner] = face.points;
          const toward =
            (x - corner[0]) * face.normal[0] +
            (h - corner[1]) * face.normal[1] +
            (s - corner[2]) * face.normal[2];
          if (toward <= 0) continue;
        }
        const shown = solid.shape(
          corners,
          face.deadly,
          VIEW_DISTANCE,
          SIMPLE_BEYOND,
        );
        if (!shown) continue;
        for (const [from, to] of marks) solid.mark(from, to, SIMPLE_BEYOND);
      }
    }
  }

  private drawRain(solid: Solid) {
    const { eye } = this.camera;
    for (let i = 0; i < RAIN_COUNT; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (16 + scatter(i, 1) * 50);
      const h = -14 + scatter(i, 2) * 44 - ((this.run.time * 4) % 44);
      // Each one stays put in the world, and moves ahead once it is passed.
      const home = scatter(i, 3) * RAIN_LENGTH;
      const ahead = (((home + eye.z) % RAIN_LENGTH) + RAIN_LENGTH) % RAIN_LENGTH;
      const height = ((((h + 14) % 44) + 44) % 44) - 14;
      solid.glyph(
        GLYPH_ROWS[i % 16],
        eye.x + x,
        eye.y + height,
        eye.z - ahead,
        RAIN_LENGTH,
      );
    }
  }

  private burst() {
    const { ball } = this.run;
    for (let i = 0; i < BITS; i += 1) {
      const around = i * 2.39996;
      const up = scatter(i, 4);
      const speed = 3 + scatter(i, 5) * 6;
      this.bits.push({
        x: ball.x,
        h: ball.h,
        s: ball.s,
        vx: ball.vx * 0.3 + Math.cos(around) * speed,
        vh: 2 + up * 7,
        vs: Math.sin(around) * speed - 2,
      });
    }
  }

  /** After the end: the pieces of a crash fly off, or the ball keeps falling. */
  private moveRemains(seconds: number) {
    const pull = GRAVITY * HALF_SQRT2 * seconds;
    for (const bit of this.bits) {
      bit.vh -= pull;
      bit.vs += pull;
      bit.x += bit.vx * seconds;
      bit.h += bit.vh * seconds;
      bit.s += bit.vs * seconds;
    }
    if (this.run.ending !== "fall") return;
    const { ball } = this.run;
    ball.vh -= pull;
    ball.vs += pull;
    ball.x += ball.vx * seconds;
    ball.h += ball.vh * seconds;
    ball.s += ball.vs * seconds;
  }

  private drawBits(solid: Solid) {
    for (const bit of this.bits) {
      solid.moveTo(bit.x, bit.h, -bit.s);
      for (const side of CUBE) {
        solid.shape(side, true, VIEW_DISTANCE, SIMPLE_BEYOND);
      }
    }
  }
}
