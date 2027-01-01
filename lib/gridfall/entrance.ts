import type { Ball } from "../scene/ball.ts";
import type { Camera, Projected, Vec3 } from "../scene/projection.ts";
import type { Surface } from "../scene/raster.ts";
import type { Corner, Solid } from "../scene/solid.ts";
import {
  BALL_CENTER,
  BALL_RADIUS,
  drawDrop,
  GRID_EXTENT,
  GRID_MAX_DEPTH,
  GRID_STEP,
  GLYPH_ROWS,
  WALLPAPER_FOV,
  type Wallpaper,
} from "../scene/wallpaper.ts";
import { BALL, HALF_SQRT2 } from "./config.ts";

/** Seconds the camera takes to go from the wallpaper's view to the game's. */
const CAMERA_SECONDS = 1.2;
const SECONDS = 1.75;
const RING_SECONDS = 0.1;

/** Size of a wallpaper unit in the game, which makes the balls match. */
const SCALE = BALL.radius / BALL_RADIUS;
const GLYPH_REACH = 60;
/** How far below the floor the shaft starts, so it rises into view. */
const MOUTH_DEPTH = 10;
const SHAFT_GLYPHS = 28;

/**
 * Places a wallpaper point in the game. The slope is tipped 45 degrees, so
 * the wallpaper is tipped the other way for up to stay up.
 */
function place(x: number, y: number, z: number): [number, number, number] {
  const up = (y - BALL_CENTER.y) * SCALE;
  const near = (z - BALL_CENTER.z) * SCALE;
  return [
    BALL.start.x + (x - BALL_CENTER.x) * SCALE,
    BALL.start.h + (up - near) * HALF_SQRT2,
    -BALL.start.s + (up + near) * HALF_SQRT2,
  ];
}

/** How high a point is, measured straight up in the world. */
function heightOf(y: number, z: number) {
  return (y + z) * HALF_SQRT2;
}

const [, floorY, floorZ] = place(0, 0, 0);
const MOUTH_HEIGHT = heightOf(floorY, floorZ) - MOUTH_DEPTH;

type GridLine = { from: Corner; to: Corner; ring: number };

/** One line per cell side, with the ring of cells whose opening removes it. */
const GRID: GridLine[] = [];
for (let i = -GRID_EXTENT; i <= GRID_EXTENT; i += 1) {
  for (let j = -GRID_EXTENT; j < GRID_EXTENT; j += 1) {
    const ring = Math.max(Math.abs(i) + 1, Math.abs(j + 0.5) + 0.5);
    const line = i * GRID_STEP;
    const start = j * GRID_STEP;
    const end = start + GRID_STEP;
    GRID.push(
      { from: place(line, 0, start), to: place(line, 0, end), ring },
      { from: place(start, 0, line), to: place(end, 0, line), ring },
    );
  }
}

/** Characters hanging in the shaft, which stream upward as the ball falls. */
const HANGING = Array.from({ length: SHAFT_GLYPHS }, (_, i) => {
  const side = i % 2 === 0 ? -1 : 1;
  return place(
    side * (5 + ((i * 7) % 11)),
    -22 - i * 1.4,
    -8 + ((i * 5) % 13),
  );
});

/** Cuts off the part of a shape above the shaft's mouth. */
export function belowMouth(corners: readonly Corner[], origin: Corner) {
  const kept: Corner[] = [];
  const above = (corner: Corner) =>
    heightOf(corner[1] + origin[1], corner[2] + origin[2]) -
    MOUTH_HEIGHT;
  corners.forEach((from, i) => {
    const to = corners[(i + 1) % corners.length];
    const a = above(from);
    const b = above(to);
    if (a <= 0) kept.push(from);
    if (a <= 0 === b <= 0) return;
    const share = a / (a - b);
    kept.push([
      from[0] + (to[0] - from[0]) * share,
      from[1] + (to[1] - from[1]) * share,
      from[2] + (to[2] - from[2]) * share,
    ]);
  });
  return kept;
}

/**
 * Turns the wallpaper into the start of the game. The wallpaper's floor and
 * characters are drawn in the game's world, where its ball is the game's ball,
 * while the camera moves from one view to the other.
 */
export class Entrance {
  over = false;
  private readonly wallpaper: Wallpaper;
  private readonly eye: Vec3;
  /** Which way the wallpaper's camera faces. */
  private readonly facing: Vec3;
  private readonly look: Vec3 = { x: 0, y: 0, z: 0 };
  private readonly up: Vec3 = { x: 0, y: 1, z: 0 };
  private readonly view: Vec3 = { x: 0, y: 0, z: 0 };
  private readonly point: Projected = { x: 0, y: 0, depth: 0 };
  private time = 0;
  /** Half a pixel at first, then none. */
  private shift = 0;

  constructor(wallpaper: Wallpaper, ball: Ball) {
    this.wallpaper = wallpaper;
    const { eye, look } = wallpaper;
    const from = place(eye.x, eye.y, eye.z);
    const to = place(look.x, look.y, look.z);
    const length = Math.hypot(
      to[0] - from[0],
      to[1] - from[1],
      to[2] - from[2],
    );
    this.eye = { x: from[0], y: from[1], z: from[2] };
    this.facing = {
      x: (to[0] - from[0]) / length,
      y: (to[1] - from[1]) / length,
      z: (to[2] - from[2]) / length,
    };
    wallpaper.pose(ball);
    ball.roll(Math.PI / 4, 0, 0);
  }

  /** Points the camera, mixing the wallpaper's view into the game's. */
  aim(
    time: number,
    camera: Camera,
    facing: Vec3,
    fov: number,
    surface: Surface,
  ) {
    this.time = time;
    this.over = time >= SECONDS;
    const t = Math.min(1, time / CAMERA_SECONDS);
    const share = t * t * (3 - 2 * t);
    const { eye } = camera;
    eye.x = this.eye.x + (eye.x - this.eye.x) * share;
    eye.y = this.eye.y + (eye.y - this.eye.y) * share;
    eye.z = this.eye.z + (eye.z - this.eye.z) * share;
    const { look, up } = this;
    look.x = eye.x + this.facing.x + (facing.x - this.facing.x) * share;
    look.y = eye.y + this.facing.y + (facing.y - this.facing.y) * share;
    look.z = eye.z + this.facing.z + (facing.z - this.facing.z) * share;
    up.y = HALF_SQRT2 + (1 - HALF_SQRT2) * share;
    up.z = HALF_SQRT2 * (1 - share);
    camera.lookAt(look, up);
    camera.setView(
      surface.width,
      surface.height,
      WALLPAPER_FOV + (fov - WALLPAPER_FOV) * share,
    );
    // The wallpaper rounds to the nearest pixel, and the game rounds down.
    this.shift = (1 - share) / 2;
    camera.centerX += this.shift;
    camera.centerY += this.shift;
  }

  drawFloor(solid: Solid, camera: Camera) {
    const open = Math.floor(this.time / RING_SECONDS + 1e-6);
    if (open >= GRID_EXTENT) return;
    solid.moveTo(0, 0, 0);
    const { view } = this;
    const far = GRID_MAX_DEPTH * SCALE;
    for (const { from, to, ring } of GRID) {
      if (ring <= open) continue;
      camera.toView(from[0], from[1], from[2], view);
      if (view.z > far) continue;
      camera.toView(to[0], to[1], to[2], view);
      if (view.z > far) continue;
      solid.mark(from, to, Infinity);
    }
  }

  drawRain(surface: Surface, camera: Camera, solid: Solid) {
    const { wallpaper, point, time } = this;
    for (const drop of wallpaper.drops) {
      const [x, y, z] = place(drop.x, wallpaper.dropY(drop, time), drop.z);
      if (!camera.project(x, y, z, point)) continue;
      point.depth /= SCALE;
      point.x -= this.shift;
      point.y -= this.shift;
      drawDrop(surface, drop.glyph, point);
    }
    HANGING.forEach(([x, y, z], i) => {
      solid.glyph(GLYPH_ROWS[(i * 5) % 16], x, y, z, GLYPH_REACH);
    });
  }
}
