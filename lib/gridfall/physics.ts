import {
  BALL,
  GRAVITY,
  HALF_SQRT2,
  MAX_MOVE,
  MAX_PARTS,
  PRESS,
  PULL,
  STEER,
  STEP,
} from "./config.ts";
import type { Piece } from "./course.ts";
import type { Face } from "./pieces.ts";

const MAX_CONTACTS = 4;
/** Extra reach when gathering faces, so nothing is missed within a step. */
const SEARCH_MARGIN = 0.1;
/** A solid ball: how much friction at the edge turns into spin. */
const SPIN_SHARE = 2.5;

export type Ball = {
  x: number;
  h: number;
  s: number;
  vx: number;
  vh: number;
  vs: number;
  spinX: number;
  spinH: number;
  spinS: number;
};


export function newBall(): Ball {
  const { x, h, s } = BALL.start;
  return { x, h, s, vx: 0, vh: 0, vs: 0, spinX: 0, spinH: 0, spinS: 0 };
}

/** What the ball ran into during a step. "broken" means the numbers failed. */
export type StepResult = "ok" | "crash" | "broken";

/**
 * Moves the ball. It is given only the ball, the pace, the steering and the
 * track, so nothing about the screen can change how a run plays out.
 */
export class Physics {
  // Reused every step, so that playing allocates nothing.
  private readonly near: Face[] = [];
  private readonly nearPiece: Piece[] = [];
  private readonly hit = { gap: 0, x: 0, h: 0, s: 0 };

  step(
    ball: Ball,
    pace: number,
    steer: number,
    pieces: readonly Piece[],
  ): StepResult {
    const fall = GRAVITY * HALF_SQRT2;
    // With no pace yet, the ball simply falls down the shaft.
    const pull =
      pace > 0
        ? Math.max(
            -PULL.most,
            Math.min(PULL.most, (pace - ball.vs) * PULL.rate),
          )
        : 0;
    const push = steer * (STEER.base + STEER.perPace * pace);
    const slowSpin = 1 - BALL.spinDrag * STEP;
    ball.vx += (push - ball.vx * STEER.fade) * STEP;
    ball.vh -= (fall + PRESS * pace) * STEP;
    ball.vs += (fall + pull) * STEP;
    ball.spinX *= slowSpin;
    ball.spinH *= slowSpin;
    ball.spinS *= slowSpin;

    const reach = Math.hypot(ball.vx, ball.vh, ball.vs) * STEP;
    const parts = Math.max(1, Math.ceil(reach / MAX_MOVE));
    if (!Number.isFinite(reach + ball.x + ball.h + ball.s)) return "broken";
    if (parts > MAX_PARTS) return "broken";

    this.gather(ball, reach + BALL.radius + SEARCH_MARGIN, pieces);
    for (let part = 0; part < parts; part += 1) {
      const time = STEP / parts;
      ball.x += ball.vx * time;
      ball.h += ball.vh * time;
      ball.s += ball.vs * time;
      if (this.collide(ball)) return "crash";
    }
    return "ok";
  }

  private gather(ball: Ball, reach: number, pieces: readonly Piece[]) {
    const { near, nearPiece } = this;
    near.length = 0;
    nearPiece.length = 0;
    for (const piece of pieces) {
      const { min, max, scenery } = piece.shape;
      if (scenery) continue;
      const x = ball.x - piece.x;
      const h = ball.h - piece.h;
      const s = ball.s - piece.s;
      if (s < min[2] - reach || s > max[2] + reach) continue;
      if (x < min[0] - reach || x > max[0] + reach) continue;
      if (h < min[1] - reach || h > max[1] + reach) continue;
      for (const face of piece.shape.faces) {
        const [corner] = face.points;
        const gap =
          (x - corner[0]) * face.normal[0] +
          (h - corner[1]) * face.normal[1] +
          (s - corner[2]) * face.normal[2];
        if (gap > reach || gap < -reach) continue;
        near.push(face);
        nearPiece.push(piece);
      }
    }
  }

  /** Pushes the ball out of whatever it touches. Returns true on a crash. */
  private collide(ball: Ball): boolean {
    const { near, nearPiece, hit } = this;
    // Deepest first: once the ball is out of the track, the hidden edges where
    // two blocks meet no longer reach it, so it cannot catch on them.
    for (let contact = 0; contact < MAX_CONTACTS; contact += 1) {
      let best = -1;
      let gap = BALL.radius - 1e-9;
      let nx = 0;
      let nh = 0;
      let ns = 0;
      for (let i = 0; i < near.length; i += 1) {
        const piece = nearPiece[i];
        const touching = this.nearest(
          near[i],
          ball.x - piece.x,
          ball.h - piece.h,
          ball.s - piece.s,
          gap,
        );
        if (!touching) continue;
        best = i;
        gap = hit.gap;
        nx = hit.x;
        nh = hit.h;
        ns = hit.s;
      }
      if (best < 0) return false;
      if (near[best].deadly) return true;

      const push = BALL.radius - gap;
      ball.x += nx * push;
      ball.h += nh * push;
      ball.s += ns * push;
      this.rub(ball, nx, nh, ns, near[best].friction);
    }
    return false;
  }

  /** Fills `hit` if the face is closer to the point than `limit`. */
  private nearest(
    face: Face,
    x: number,
    h: number,
    s: number,
    limit: number,
  ): boolean {
    const { points, normal, outward } = face;
    const { hit } = this;
    const [corner] = points;
    const height =
      (x - corner[0]) * normal[0] +
      (h - corner[1]) * normal[1] +
      (s - corner[2]) * normal[2];
    if (height >= limit || height <= -limit) return false;

    let inside = true;
    let closest = limit * limit;
    let found = false;
    for (let i = 0; i < points.length; i += 1) {
      const from = points[i];
      const out = outward[i];
      const dx = x - from[0];
      const dh = h - from[1];
      const ds = s - from[2];
      if (dx * out[0] + dh * out[1] + ds * out[2] <= 0) continue;
      inside = false;

      const to = points[(i + 1) % points.length];
      const ex = to[0] - from[0];
      const eh = to[1] - from[1];
      const es = to[2] - from[2];
      const along = Math.min(
        1,
        Math.max(
          0,
          (dx * ex + dh * eh + ds * es) / (ex * ex + eh * eh + es * es),
        ),
      );
      const gx = dx - ex * along;
      const gh = dh - eh * along;
      const gs = ds - es * along;
      const squared = gx * gx + gh * gh + gs * gs;
      if (squared >= closest || squared === 0) continue;
      closest = squared;
      found = true;
      hit.x = gx;
      hit.h = gh;
      hit.s = gs;
    }

    if (inside) {
      const side = height < 0 ? -1 : 1;
      hit.gap = Math.abs(height);
      hit.x = normal[0] * side;
      hit.h = normal[1] * side;
      hit.s = normal[2] * side;
      return true;
    }
    if (!found) return false;
    hit.gap = Math.sqrt(closest);
    hit.x /= hit.gap;
    hit.h /= hit.gap;
    hit.s /= hit.gap;
    return true;
  }

  /** Stops the ball moving into a surface, and applies friction along it. */
  private rub(ball: Ball, nx: number, nh: number, ns: number, grip: number) {
    const into = ball.vx * nx + ball.vh * nh + ball.vs * ns;
    if (into >= 0) return;
    ball.vx -= into * nx;
    ball.vh -= into * nh;
    ball.vs -= into * ns;

    // How fast the ball's surface slides over the track, counting its spin.
    const { radius, maxSpin } = BALL;
    const slipX = ball.vx - radius * (ball.spinH * ns - ball.spinS * nh);
    const slipH = ball.vh - radius * (ball.spinS * nx - ball.spinX * ns);
    const slipS = ball.vs - radius * (ball.spinX * nh - ball.spinH * nx);
    const slip = Math.hypot(slipX, slipH, slipS);
    if (slip < 1e-9) return;

    const change = Math.min(slip / (1 + SPIN_SHARE), -into * grip) / slip;
    const jx = -slipX * change;
    const jh = -slipH * change;
    const js = -slipS * change;
    ball.vx += jx;
    ball.vh += jh;
    ball.vs += js;
    const twist = -SPIN_SHARE / radius;
    ball.spinX += twist * (nh * js - ns * jh);
    ball.spinH += twist * (ns * jx - nx * js);
    ball.spinS += twist * (nx * jh - nh * jx);

    const spin = Math.hypot(ball.spinX, ball.spinH, ball.spinS);
    if (spin > maxSpin) {
      ball.spinX *= maxSpin / spin;
      ball.spinH *= maxSpin / spin;
      ball.spinS *= maxSpin / spin;
    }
  }
}
