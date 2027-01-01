import {
  BALL,
  BUILD_AHEAD,
  FALL_DEPTH,
  PACE,
  STEP,
  SURGE,
} from "./config.ts";
import { Course, movePiece, type Piece, type Random } from "./course.ts";
import { newBall, Physics } from "./physics.ts";

export type Ending = "crash" | "fall" | "broken";

/** Pieces this far behind the ball are finished with. */
const KEEP_BEHIND = 60;

/** One play of the game: ball, track, score and ending. Draws nothing. */
export class Run {
  readonly ball = newBall();
  /** The speed the ball is being pulled towards. 0 until it lands. */
  pace = 0;
  /** What is left of the last uplink's burst of speed. */
  surge = 0;
  readonly course: Course;
  /** The pieces still in play, moved to where they are at this step. */
  readonly pieces: Piece[] = [];
  steps = 0;
  score = 0;
  speedUps = 0;
  ending: Ending | null = null;
  private readonly physics = new Physics();
  private readonly homes: Piece[] = [];
  private taken = 0;
  /** The stretch of track the ball is on. */
  private level = 0;

  constructor(random: Random) {
    this.course = new Course(random);
    this.build();
  }

  /** Seconds of play so far. */
  get time() {
    return this.steps * STEP;
  }

  /** Advances one physics step. `steer` is -1 for left, 1 for right, or 0. */
  step(steer: number) {
    if (this.ending) return;
    const { ball, course, pieces, homes } = this;
    this.steps += 1;

    if (this.pace > 0) this.pace += PACE.perSecond * STEP;
    else if (ball.s > 0) this.pace = PACE.first;
    this.surge = Math.max(
      0,
      this.surge - (SURGE.speed / SURGE.seconds) * STEP,
    );

    for (let i = 0; i < pieces.length; i += 1) {
      if (homes[i].motion) movePiece(pieces[i], homes[i], this.steps);
    }

    const result = this.physics.step(
      ball,
      this.pace + this.surge,
      steer,
      pieces,
    );
    if (result !== "ok") {
      this.ending = result;
      return;
    }

    const front = ball.s + BALL.radius;
    if (
      this.score < course.gates.length &&
      front > course.gates[this.score]
    ) {
      this.score += 1;
    }
    if (
      this.speedUps < course.speedUps.length &&
      front > course.speedUps[this.speedUps]
    ) {
      this.speedUp();
    }
    if (course.cursor.s < ball.s + BUILD_AHEAD) this.build();

    const { levels } = course;
    while (levels[this.level + 1].s < ball.s) this.level += 1;
    if (ball.h < levels[this.level + 1].h - FALL_DEPTH) this.ending = "fall";
  }

  private speedUp() {
    this.speedUps += 1;
    this.pace += PACE.perSpeedUp;
    this.surge = SURGE.speed;
  }

  /** Keeps the track going well past the ball. */
  private build() {
    while (this.course.cursor.s < this.ball.s + BUILD_AHEAD) {
      this.course.addLap();
    }
    this.dropPassed();
    this.takePieces();
  }

  /** Forgets pieces the ball has left behind. Runs only when building. */
  private dropPassed() {
    const { pieces, homes, ball } = this;
    let kept = 0;
    for (let i = 0; i < pieces.length; i += 1) {
      if (homes[i].s + homes[i].shape.max[2] < ball.s - KEEP_BEHIND) continue;
      pieces[kept] = pieces[i];
      homes[kept] = homes[i];
      kept += 1;
    }
    pieces.length = kept;
    homes.length = kept;
  }

  private takePieces() {
    const placed = this.course.pieces;
    for (; this.taken < placed.length; this.taken += 1) {
      this.homes.push(placed[this.taken]);
      this.pieces.push({ ...placed[this.taken] });
    }
  }
}
