export type Vec3 = { x: number; y: number; z: number };

/** Buffer position of a projected point, plus its distance from the camera. */
export type Projected = { x: number; y: number; depth: number };

// Screens narrower than this keep its full width in view by widening the camera.
const MIN_ASPECT = 0.75;
const UP: Vec3 = { x: 0, y: 1, z: 0 };
/** Nothing closer to the camera than this is drawn. */
export const NEAR = 0.12;

/**
 * The one camera every scene draws through, so they are all framed alike.
 * The vertical view is fixed and wider screens show more at the sides.
 */
export class Camera {
  readonly eye: Vec3 = { x: 0, y: 0, z: 0 };
  /** Buffer pixels covered by one world unit at depth 1. */
  scale = 1;
  private readonly right: Vec3 = { x: 1, y: 0, z: 0 };
  private readonly up: Vec3 = { x: 0, y: 1, z: 0 };
  private readonly back: Vec3 = { x: 0, y: 0, z: 1 };
  centerX = 0;
  centerY = 0;

  setView(width: number, height: number, fov: number) {
    const tall = Math.min(1, width / height / MIN_ASPECT);
    this.scale = ((height / 2) * tall) / Math.tan(fov / 2);
    this.centerX = width / 2;
    this.centerY = height / 2;
  }

  /** Faces a point, with `sky` (never sideways) pointing up the screen. */
  lookAt(target: Vec3, sky = UP) {
    const { eye, right, up, back } = this;
    back.x = eye.x - target.x;
    back.y = eye.y - target.y;
    back.z = eye.z - target.z;
    const length = Math.hypot(back.x, back.y, back.z) || 1;
    back.x /= length;
    back.y /= length;
    back.z /= length;

    right.x = sky.y * back.z - sky.z * back.y;
    right.y = sky.z * back.x;
    right.z = -sky.y * back.x;
    const flat = Math.hypot(right.x, right.y, right.z) || 1;
    right.x /= flat;
    right.y /= flat;
    right.z /= flat;

    up.x = back.y * right.z - back.z * right.y;
    up.y = back.z * right.x - back.x * right.z;
    up.z = back.x * right.y - back.y * right.x;
  }

  /** Turns a point into right, up and forward distances from the camera. */
  toView(x: number, y: number, z: number, out: Vec3) {
    const { eye, right, up, back } = this;
    const dx = x - eye.x;
    const dy = y - eye.y;
    const dz = z - eye.z;
    out.x = right.x * dx + right.y * dy + right.z * dz;
    out.y = up.x * dx + up.y * dy + up.z * dz;
    out.z = -(back.x * dx + back.y * dy + back.z * dz);
  }

  /** Writes the result to `out`; returns false if the point is behind the camera. */
  project(x: number, y: number, z: number, out: Projected): boolean {
    const { eye, right, up, back } = this;
    const dx = x - eye.x;
    const dy = y - eye.y;
    const dz = z - eye.z;
    const depth = -(back.x * dx + back.y * dy + back.z * dz);
    if (depth <= NEAR) return false;

    const perUnit = this.scale / depth;
    out.x = this.centerX + (right.x * dx + right.y * dy + right.z * dz) * perUnit;
    out.y = this.centerY - (up.x * dx + up.y * dy + up.z * dz) * perUnit;
    out.depth = depth;
    return true;
  }
}
