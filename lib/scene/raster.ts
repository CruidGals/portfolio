import type { Projected } from "./projection.ts";

/** Screen pixels per buffer pixel, on every screen. Higher is chunkier. */
export const PIXEL_SIZE = 2;

// The site's two colors, packed as ABGR to match canvas byte order.
export const BLACK = 0xff000000;
export const GREEN = 0xff2a9e00;

/** A block of pixels that is drawn into directly, then copied to a canvas. */
export class Surface {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint32Array<ArrayBuffer>;
  private image: ImageData | null = null;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.pixels = new Uint32Array(width * height);
  }

  clear() {
    this.pixels.fill(BLACK);
  }

  line(from: Projected, to: Projected) {
    const { width, height, pixels } = this;
    let x = Math.round(from.x);
    let y = Math.round(from.y);
    const endX = Math.round(to.x);
    const endY = Math.round(to.y);
    if (
      Math.max(x, endX) < 0 ||
      Math.min(x, endX) >= width ||
      Math.max(y, endY) < 0 ||
      Math.min(y, endY) >= height
    ) {
      return;
    }
    const dx = Math.abs(endX - x);
    const dy = -Math.abs(endY - y);
    const stepX = x < endX ? 1 : -1;
    const stepY = y < endY ? 1 : -1;
    let error = dx + dy;

    for (;;) {
      if (x >= 0 && x < width && y >= 0 && y < height) {
        pixels[y * width + x] = GREEN;
      }
      if (x === endX && y === endY) return;
      const doubled = 2 * error;
      if (doubled >= dy) {
        error += dy;
        x += stepX;
      }
      if (doubled <= dx) {
        error += dx;
        y += stepY;
      }
    }
  }

  /** Draws a 5x7 bitmap, one number per row, with its top-left at (left, top). */
  glyph(rows: readonly number[], left: number, top: number, size: number) {
    const { width, height, pixels } = this;
    for (let y = 0; y < 7 * size; y += 1) {
      const py = top + y;
      if (py < 0 || py >= height) continue;
      const bits = rows[Math.floor(y / size)];
      for (let x = 0; x < 5 * size; x += 1) {
        const px = left + x;
        if (px < 0 || px >= width) continue;
        if (bits & (16 >> Math.floor(x / size))) {
          pixels[py * width + px] = GREEN;
        }
      }
    }
  }

  present(ctx: CanvasRenderingContext2D) {
    this.image ??= new ImageData(
      new Uint8ClampedArray(this.pixels.buffer),
      this.width,
      this.height,
    );
    ctx.putImageData(this.image, 0, 0);
  }
}
