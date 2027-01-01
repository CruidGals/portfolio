import { Ball } from "./ball.ts";
import { Camera, type Projected, type Vec3 } from "./projection.ts";
import type { Surface } from "./raster.ts";

export const WALLPAPER_FOV = (48 * Math.PI) / 180;
const GRID_STEPS = 18;
export const GRID_MAX_DEPTH = 20;
/** Lines on each side of the middle one, and the gap between them. */
export const GRID_EXTENT = 6;
export const GRID_STEP = 2.75;
export const BALL_CENTER: Vec3 = { x: 0, y: 3.4, z: -1.15 };
export const BALL_RADIUS = 1.82;
const HOVER_SPIN = 6;
const LOADING_SPIN = 24;
// A ball put back after a run starts this high, then springs into place.
const DROP_HEIGHT = 5;
const DROP_SECONDS = 0.7;
// 5x7 bitmaps for 0-F, one number per row, so characters stay hard-edged.
export const GLYPH_ROWS = [
  [14, 17, 19, 21, 25, 17, 14], [4, 12, 4, 4, 4, 4, 14],
  [14, 17, 1, 2, 4, 8, 31], [31, 2, 4, 2, 1, 17, 14],
  [2, 6, 10, 18, 31, 2, 2], [31, 16, 30, 1, 1, 17, 14],
  [6, 8, 16, 30, 17, 17, 14], [31, 1, 2, 4, 8, 8, 8],
  [14, 17, 17, 14, 17, 17, 14], [14, 17, 17, 15, 1, 2, 12],
  [14, 17, 17, 31, 17, 17, 17], [30, 17, 17, 30, 17, 17, 30],
  [14, 17, 16, 16, 16, 17, 14], [28, 18, 17, 17, 17, 18, 28],
  [31, 16, 16, 30, 16, 16, 31], [31, 16, 16, 30, 16, 16, 16],
];

type RainDrop = {
  x: number;
  y: number;
  z: number;
  speed: number;
  glyph: number;
};

function buildRain(narrow: boolean): RainDrop[] {
  const cols = narrow ? 16 : 24;
  const perCol = narrow ? 2 : 3;
  const drops: RainDrop[] = [];

  for (let col = 0; col < cols; col += 1) {
    const wing = col < cols / 2 ? -1 : 1;
    const wingIndex = col % Math.floor(cols / 2);
    const wingT = wingIndex / Math.max(Math.floor(cols / 2) - 1, 1);
    const x = wing * (4.6 + wingT * 7.2 + (col % 3) * 0.18);
    const z = -9.5 + (wingIndex % 8) * 1.55 + (col % 2) * 0.28;

    for (let row = 0; row < perCol; row += 1) {
      drops.push({
        x: x + ((row % 3) - 1) * 0.06,
        y: (row / perCol) * 12.5 - 1.4 + (col % 5) * 0.28,
        z,
        speed: 0.85 + (col % 7) * 0.26 + row * 0.05,
        glyph: (col * 3 + row * 5) % 16,
      });
    }
  }

  return drops;
}

/** Draws a falling character. Near ones are double size. */
export function drawDrop(surface: Surface, glyph: number, at: Projected) {
  if (at.depth < 2 || at.depth > 22) return;
  const size = at.depth < 8 ? 2 : 1;
  surface.glyph(
    GLYPH_ROWS[glyph],
    Math.round(at.x - 2.5 * size),
    Math.round(at.y - 3.5 * size),
    size,
  );
}

/** What the ball is reacting to, which sets how fast it spins. */
export type BallMood = "idle" | "hover" | "loading";

/** The desktop background: a grid floor, falling characters and the ball. */
export class Wallpaper {
  /** Where the pointer is, from -1 to 1 on each axis. */
  readonly pointer = { x: 0, y: 0 };
  /** Times the grid was worked out instead of reused, for checking. */
  gridDraws = 0;
  mood: BallMood = "idle";
  /** Where the ball is on the surface, as of the last draw. */
  readonly ballSpot = { x: 0, y: 0, radius: 0 };
  drops: RainDrop[] = [];
  readonly look: Vec3 = { x: 0, y: 1.02, z: -4 };
  private readonly camera = new Camera();
  private readonly center: Vec3 = { ...BALL_CENTER };
  private spin = 1;
  private droppedFor = Infinity;
  private readonly ball = new Ball();
  private rotX = 0.4;
  private rotY = 0;
  private readonly pointA: Projected = { x: 0, y: 0, depth: 0 };
  private readonly pointB: Projected = { x: 0, y: 0, depth: 0 };
  private readonly gridStart: Vec3 = { x: 0, y: 0, z: 0 };
  private readonly gridEnd: Vec3 = { x: 0, y: 0, z: 0 };
  private narrow: boolean | null = null;
  private elapsed = 0;
  private cameraMoved = true;
  private savedGrid: Uint32Array | null = null;
  private savedGridValid = false;

  constructor() {
    this.camera.eye.y = 2.18;
    this.camera.eye.z = 8.35;
  }

  get eye(): Readonly<Vec3> {
    return this.camera.eye;
  }

  /** Turns a ball the way this one is turned. */
  pose(ball: Ball) {
    ball.setAngles(this.rotX, this.rotY);
  }

  /** Height of a falling character, `ahead` seconds from now. */
  dropY(drop: RainDrop, ahead = 0) {
    const time = this.elapsed + ahead;
    // Until time passes (reduced motion), drops sit where they were built.
    if (time === 0) return drop.y;
    return ((((drop.y - time * drop.speed) % 15.5) + 15.5) % 15.5) - 4.2;
  }

  /** Lets a new ball fall into place from above the screen. */
  dropBall() {
    this.droppedFor = 0;
  }

  /** Puts a falling ball straight into place. */
  settle() {
    this.droppedFor = Infinity;
  }

  /** True while a new ball is still settling. */
  get settling() {
    return this.droppedFor < DROP_SECONDS;
  }

  resize(width: number, height: number, narrow: boolean) {
    this.camera.setView(width, height, WALLPAPER_FOV);
    this.savedGrid = null;
    this.savedGridValid = false;
    if (narrow !== this.narrow) {
      this.narrow = narrow;
      this.drops = buildRain(narrow);
    }
  }

  update(dt: number) {
    const { camera, look, pointer } = this;
    this.elapsed += dt;
    const spin =
      this.mood === "idle" ? 1 : this.mood === "hover" ? HOVER_SPIN : LOADING_SPIN;
    this.spin += (spin - this.spin) * (1 - Math.exp(-dt * 6));
    this.rotY += dt * 0.11 * this.spin;
    this.rotX += dt * 0.038 * this.spin;
    this.droppedFor += dt;

    const targetX = pointer.x * 0.58;
    const targetY = 2.18 - pointer.y * 0.26;
    const lookX = pointer.x * 0.38;
    const lookY = 0.98 - pointer.y * 0.16;
    if (
      camera.eye.x === targetX &&
      camera.eye.y === targetY &&
      look.x === lookX &&
      look.y === lookY
    ) {
      return;
    }

    // Easing never quite arrives, so finish it once the rest is too small to
    // see: a tenth of a pixel on the nearest part of the grid.
    const unseen = 0.2 / camera.scale;
    const ease = 1 - Math.exp(-dt * 2.35);
    const restX = targetX - camera.eye.x;
    const restY = targetY - camera.eye.y;
    if (Math.abs(restX) < unseen && Math.abs(restY) < unseen) {
      camera.eye.x = targetX;
      camera.eye.y = targetY;
    } else {
      camera.eye.x += restX * ease;
      camera.eye.y += restY * ease;
    }
    look.x = lookX;
    look.y = lookY;
    this.cameraMoved = true;
  }

  draw(surface: Surface) {
    if (this.cameraMoved) this.camera.lookAt(this.look);
    this.paintGrid(surface);
    this.cameraMoved = false;
    this.pose(this.ball);
    this.center.y = BALL_CENTER.y + this.dropOffset();
    this.ball.draw(surface, this.camera, this.center, BALL_RADIUS);
    this.markBall();
    this.drawRain(surface);
  }

  private dropOffset() {
    if (!this.settling) return 0;
    const t = this.droppedFor;
    return DROP_HEIGHT * Math.exp(-8 * t) * Math.cos(11 * t);
  }

  private markBall() {
    const { camera, center, pointA, ballSpot } = this;
    camera.project(center.x, center.y, center.z, pointA);
    ballSpot.x = pointA.x;
    ballSpot.y = pointA.y;
    ballSpot.radius = (BALL_RADIUS * camera.scale) / pointA.depth;
  }

  /** Clears the surface and lays down the grid, reusing it while it is still. */
  private paintGrid(surface: Surface) {
    if (this.cameraMoved) {
      this.savedGridValid = false;
    } else if (this.savedGridValid && this.savedGrid) {
      surface.pixels.set(this.savedGrid);
      return;
    }

    surface.clear();
    this.drawGrid(surface);
    this.gridDraws += 1;

    // Only worth saving once the camera has stopped.
    if (!this.cameraMoved) {
      this.savedGrid ??= new Uint32Array(surface.pixels.length);
      this.savedGrid.set(surface.pixels);
      this.savedGridValid = true;
    }
  }

  private drawGrid(surface: Surface) {
    const { gridStart, gridEnd } = this;
    const extent = GRID_EXTENT;
    const step = GRID_STEP;

    for (let i = -extent; i <= extent; i += 1) {
      const coord = i * step;
      gridStart.x = coord;
      gridStart.z = -18;
      gridEnd.x = coord;
      gridEnd.z = 10;
      this.drawGridLine(surface);
      gridStart.x = -extent * step;
      gridStart.z = coord;
      gridEnd.x = extent * step;
      gridEnd.z = coord;
      this.drawGridLine(surface);
    }
  }

  private drawGridLine(surface: Surface) {
    const { camera, gridStart, gridEnd, pointA, pointB } = this;
    let prevVisible = false;

    for (let stepIndex = 0; stepIndex <= GRID_STEPS; stepIndex += 1) {
      const t = stepIndex / GRID_STEPS;
      const visible =
        camera.project(
          gridStart.x + (gridEnd.x - gridStart.x) * t,
          0,
          gridStart.z + (gridEnd.z - gridStart.z) * t,
          pointB,
        ) && pointB.depth < GRID_MAX_DEPTH;
      if (visible) {
        if (prevVisible) surface.line(pointA, pointB);
        pointA.x = pointB.x;
        pointA.y = pointB.y;
      }
      prevVisible = visible;
    }
  }

  private drawRain(surface: Surface) {
    const { camera, pointA } = this;
    for (const drop of this.drops) {
      if (camera.project(drop.x, this.dropY(drop), drop.z, pointA)) {
        drawDrop(surface, drop.glyph, pointA);
      }
    }
  }
}
