import type { BallPainter } from "./ball.ts";
import { NEAR, type Camera, type Projected, type Vec3 } from "./projection.ts";
import { BLACK, GREEN, type Surface } from "./raster.ts";

export type Corner = readonly [x: number, y: number, z: number];

const MAX_CORNERS = 16;
const MAX_LINES = 8192;
// x, y and nearness of both ends, then how much nearer to count it.
const LINE_SIZE = 7;
const LINE_ENDS = [[0, 3], [3, 0]] as const;

/**
 * Draws solid shapes with hidden parts left out. "Nearness" is 1 / distance:
 * it changes evenly across the screen, so it can be stepped pixel by pixel.
 */
export class Solid implements BallPainter {
  private readonly surface: Surface;
  private readonly camera: Camera;
  private readonly nearness: Float32Array;
  // Reused for every shape, so that drawing allocates nothing.
  private readonly view: Vec3 = { x: 0, y: 0, z: 0 };
  private readonly origin: Vec3 = { x: 0, y: 0, z: 0 };
  private readonly corners = new Float64Array(MAX_CORNERS * 3);
  private readonly clipped = new Float64Array(MAX_CORNERS * 3);
  private readonly drawEdge = new Uint8Array(MAX_CORNERS);
  private readonly screenX = new Float64Array(MAX_CORNERS);
  private readonly screenY = new Float64Array(MAX_CORNERS);
  private readonly lines = new Float32Array(MAX_LINES * LINE_SIZE);
  private readonly lineColors = new Uint32Array(MAX_LINES);
  private lineCount = 0;
  private ballNearness = 0;
  // Nearness across the shape being drawn: perX * x + perY * y + base.
  private perX = 0;
  private perY = 0;
  private base = 0;

  constructor(surface: Surface, camera: Camera) {
    this.surface = surface;
    this.camera = camera;
    this.nearness = new Float32Array(surface.width * surface.height);
  }

  begin() {
    this.surface.clear();
    this.nearness.fill(0);
    this.lineCount = 0;
  }

  /** Moves where the following shapes are measured from. */
  moveTo(x: number, y: number, z: number) {
    this.origin.x = x;
    this.origin.y = y;
    this.origin.z = z;
  }

  /**
   * Fills a flat shape and outlines it. Past `simpleBeyond`, outlines that run
   * across the view are skipped, since they would blur together.
   */
  shape(
    points: readonly Corner[],
    green: boolean,
    far: number,
    simpleBeyond: number,
  ): boolean {
    const { corners } = this;
    const count = points.length;
    let nearest = Infinity;
    for (let i = 0; i < count; i += 1) {
      this.look(points[i], corners, i * 3);
      nearest = Math.min(nearest, corners[i * 3 + 2]);
    }
    if (nearest > far) return false;

    const kept = this.clip(count);
    if (kept < 3 || !this.toScreen(kept) || !this.spread(count)) return false;
    this.fillShape(kept, green ? GREEN : BLACK);

    const color = green ? BLACK : GREEN;
    for (let i = 0; i < kept; i += 1) {
      if (!this.drawEdge[i]) continue;
      this.edge(this.clipped, i * 3, ((i + 1) % kept) * 3, color, simpleBeyond);
    }
    return true;
  }

  /** Draws a line lying on the last shape. */
  mark(from: Corner, to: Corner, simpleBeyond: number) {
    const { corners } = this;
    this.look(from, corners, 0);
    this.look(to, corners, 3);
    if (corners[2] < NEAR && corners[5] < NEAR) return;
    for (const [behind, front] of LINE_ENDS) {
      if (corners[behind + 2] >= NEAR) continue;
      const share =
        (NEAR - corners[behind + 2]) /
        (corners[front + 2] - corners[behind + 2]);
      corners[behind] += (corners[front] - corners[behind]) * share;
      corners[behind + 1] += (corners[front + 1] - corners[behind + 1]) * share;
      corners[behind + 2] = NEAR;
    }
    this.edge(corners, 0, 3, GREEN, simpleBeyond);
  }

  /** Draws every outline. Done last so that no fill can cover one. */
  finish() {
    const { lines, lineColors } = this;
    for (let i = 0; i < this.lineCount; i += 1) {
      const at = i * LINE_SIZE;
      this.drawLine(
        lines[at],
        lines[at + 1],
        lines[at + 2],
        lines[at + 3],
        lines[at + 4],
        lines[at + 5],
        lines[at + 6],
        lineColors[i],
      );
    }
  }

  /** Puts the ball in front of anything within one radius of it. */
  startBall(distance: number, radius: number) {
    this.ballNearness = 1 / Math.max(NEAR, distance - radius);
  }

  fill(a: Projected, b: Projected, c: Projected, d: Projected) {
    const { screenX, screenY } = this;
    screenX[0] = a.x;
    screenY[0] = a.y;
    screenX[1] = b.x;
    screenY[1] = b.y;
    screenX[2] = c.x;
    screenY[2] = c.y;
    screenX[3] = d.x;
    screenY[3] = d.y;
    this.perX = 0;
    this.perY = 0;
    this.base = this.ballNearness;
    this.fillShape(4, BLACK);
  }

  line(from: Projected, to: Projected) {
    const near = this.ballNearness;
    this.addLine(from.x, from.y, near, to.x, to.y, near, 0, GREEN);
  }

  /** Draws a bitmap centered on a point, unless something is in front. */
  glyph(rows: readonly number[], x: number, y: number, z: number, far: number) {
    const { camera, view, surface, nearness } = this;
    camera.toView(x, y, z, view);
    if (view.z < 2 || view.z > far) return;
    const { scale, centerX, centerY } = camera;
    const size = view.z < 24 ? 2 : 1;
    const left = Math.round(centerX + (view.x / view.z) * scale - 2.5 * size);
    const top = Math.round(centerY - (view.y / view.z) * scale - 3.5 * size);
    const middleX = left + 2 * size;
    const middleY = top + 3 * size;
    if (middleX < 0 || middleX >= surface.width) return;
    if (middleY < 0 || middleY >= surface.height) return;
    if (nearness[middleY * surface.width + middleX] > 1 / view.z) return;
    surface.glyph(rows, left, top, size);
  }

  private look(point: Corner, into: Float64Array, at: number) {
    const { view, origin } = this;
    this.camera.toView(
      origin.x + point[0],
      origin.y + point[1],
      origin.z + point[2],
      view,
    );
    into[at] = view.x;
    into[at + 1] = view.y;
    into[at + 2] = view.z;
  }

  /** Cuts off whatever is behind the camera. */
  private clip(count: number): number {
    const { corners, clipped, drawEdge } = this;
    let kept = 0;
    for (let i = 0; i < count; i += 1) {
      const a = i * 3;
      const b = ((i + 1) % count) * 3;
      const insideA = corners[a + 2] >= NEAR;
      const insideB = corners[b + 2] >= NEAR;
      if (insideA) {
        clipped[kept * 3] = corners[a];
        clipped[kept * 3 + 1] = corners[a + 1];
        clipped[kept * 3 + 2] = corners[a + 2];
        drawEdge[kept] = 1;
        kept += 1;
      }
      if (insideA === insideB) continue;
      const share =
        (NEAR - corners[a + 2]) / (corners[b + 2] - corners[a + 2]);
      clipped[kept * 3] = corners[a] + (corners[b] - corners[a]) * share;
      clipped[kept * 3 + 1] =
        corners[a + 1] + (corners[b + 1] - corners[a + 1]) * share;
      clipped[kept * 3 + 2] = NEAR;
      // Leaving the view starts the cut itself, which is not a real edge.
      drawEdge[kept] = insideA ? 0 : 1;
      kept += 1;
    }
    return kept;
  }

  /** Returns false if the shape is entirely off one side of the screen. */
  private toScreen(count: number): boolean {
    const { clipped, screenX, screenY } = this;
    const { scale, centerX, centerY } = this.camera;
    const { width, height } = this.surface;
    let left = Infinity;
    let right = -Infinity;
    let top = Infinity;
    let bottom = -Infinity;
    for (let i = 0; i < count; i += 1) {
      const perUnit = scale / clipped[i * 3 + 2];
      const x = centerX + clipped[i * 3] * perUnit;
      const y = centerY - clipped[i * 3 + 1] * perUnit;
      screenX[i] = x;
      screenY[i] = y;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    return right >= 0 && left < width && bottom >= 0 && top < height;
  }

  /** Works out nearness across the shape. False if it is seen edge-on. */
  private spread(count: number): boolean {
    const { corners, camera } = this;
    let nx = 0;
    let ny = 0;
    let nz = 0;
    for (let i = 0; i < count; i += 1) {
      const a = i * 3;
      const b = ((i + 1) % count) * 3;
      nx += (corners[a + 1] - corners[b + 1]) * (corners[a + 2] + corners[b + 2]);
      ny += (corners[a + 2] - corners[b + 2]) * (corners[a] + corners[b]);
      nz += (corners[a] - corners[b]) * (corners[a + 1] + corners[b + 1]);
    }
    const length = Math.hypot(nx, ny, nz);
    const offset =
      (nx * corners[0] + ny * corners[1] + nz * corners[2]) / length;
    if (!(Math.abs(offset) > 1e-4)) return false;
    const share = 1 / (offset * length);
    this.perX = (nx * share) / camera.scale;
    this.perY = (-ny * share) / camera.scale;
    this.base =
      nz * share - this.perX * camera.centerX - this.perY * camera.centerY;
    return true;
  }

  private fillShape(count: number, color: number) {
    const { screenX, screenY, nearness, perX, perY, base } = this;
    const { width, height, pixels } = this.surface;
    let top = Infinity;
    let bottom = -Infinity;
    for (let i = 0; i < count; i += 1) {
      top = Math.min(top, screenY[i]);
      bottom = Math.max(bottom, screenY[i]);
    }
    const firstRow = Math.max(0, Math.ceil(top - 0.5));
    const lastRow = Math.min(height - 1, Math.ceil(bottom - 0.5) - 1);

    for (let y = firstRow; y <= lastRow; y += 1) {
      const middle = y + 0.5;
      let left = Infinity;
      let right = -Infinity;
      for (let i = 0; i < count; i += 1) {
        const next = i + 1 === count ? 0 : i + 1;
        const y0 = screenY[i];
        const y1 = screenY[next];
        if (y0 <= middle === y1 <= middle) continue;
        const x =
          screenX[i] +
          ((screenX[next] - screenX[i]) * (middle - y0)) / (y1 - y0);
        if (x < left) left = x;
        if (x > right) right = x;
      }
      const from = Math.max(0, Math.ceil(left - 0.5));
      const to = Math.min(width - 1, Math.ceil(right - 0.5) - 1);
      let near = base + perX * (from + 0.5) + perY * middle;
      const end = y * width + to;
      for (let at = y * width + from; at <= end; at += 1) {
        if (near > nearness[at]) {
          nearness[at] = near;
          pixels[at] = color;
        }
        near += perX;
      }
    }
  }

  private edge(
    from: Float64Array,
    a: number,
    b: number,
    color: number,
    simpleBeyond: number,
  ) {
    const depthA = from[a + 2];
    const depthB = from[b + 2];
    if (
      depthA > simpleBeyond &&
      depthB > simpleBeyond &&
      Math.abs(depthA - depthB) < Math.abs(from[a] - from[b])
    ) {
      return;
    }
    const { scale, centerX, centerY } = this.camera;
    this.addLine(
      centerX + (from[a] / depthA) * scale,
      centerY - (from[a + 1] / depthA) * scale,
      1 / depthA,
      centerX + (from[b] / depthB) * scale,
      centerY - (from[b + 1] / depthB) * scale,
      1 / depthB,
      // A line covers whole pixels, so allow for the slope within one.
      Math.abs(this.perX) + Math.abs(this.perY),
      color,
    );
  }

  private addLine(
    x0: number,
    y0: number,
    near0: number,
    x1: number,
    y1: number,
    near1: number,
    slack: number,
    color: number,
  ) {
    if (this.lineCount === MAX_LINES) return;
    const { lines } = this;
    const at = this.lineCount * LINE_SIZE;
    lines[at] = x0;
    lines[at + 1] = y0;
    lines[at + 2] = near0;
    lines[at + 3] = x1;
    lines[at + 4] = y1;
    lines[at + 5] = near1;
    lines[at + 6] = slack;
    this.lineColors[this.lineCount] = color;
    this.lineCount += 1;
  }

  private drawLine(
    x0: number,
    y0: number,
    near0: number,
    x1: number,
    y1: number,
    near1: number,
    slack: number,
    color: number,
  ) {
    const { nearness } = this;
    const { width, height, pixels } = this.surface;
    const dx = x1 - x0;
    const dy = y1 - y0;

    // Keep only the part on screen: from `start` to `end` along the line.
    let start = 0;
    let end = 1;
    for (let side = 0; side < 4; side += 1) {
      const step = side === 0 ? -dx : side === 1 ? dx : side === 2 ? -dy : dy;
      const room =
        side === 0
          ? x0
          : side === 1
            ? width - 1 - x0
            : side === 2
              ? y0
              : height - 1 - y0;
      if (step === 0) {
        if (room < 0) return;
      } else if (step < 0) {
        start = Math.max(start, room / step);
      } else {
        end = Math.min(end, room / step);
      }
    }
    if (start > end) return;

    const longest = Math.max(Math.abs(dx), Math.abs(dy)) * (end - start);
    const steps = Math.max(1, Math.ceil(longest));
    for (let i = 0; i <= steps; i += 1) {
      const along = start + ((end - start) * i) / steps;
      // The nudge stops rounding from skipping a pixel at whole numbers.
      const x = Math.floor(x0 + dx * along + 1e-6);
      const y = Math.floor(y0 + dy * along + 1e-6);
      const near = (near0 + (near1 - near0) * along) * 1.002 + slack;
      const at = y * width + x;
      if (near >= nearness[at]) pixels[at] = color;
    }
  }
}
