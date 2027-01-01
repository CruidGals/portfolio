import {
  BALL,
  CLIMB,
  DECK,
  GRAVITY,
  HALF_SQRT2,
  INSANE,
  PACE,
  PRESS,
  PRESS_DROP,
  RAMP,
  STEP,
  STREAM,
  SWEEP,
} from "./config.ts";
import {
  BANK_TURNS,
  SHAPES,
  TRACE_TURNS,
  WAVE,
  type PieceKind,
  type Shape,
} from "./pieces.ts";

export type Random = () => number;

/** A random source that always gives the same numbers for the same seed. */
export function seeded(seed: number): Random {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** How a piece moves. `phase` is where in its cycle it starts, 0 to 1. */
type Motion =
  | { path: "sweep"; phase: number; reach: number; seconds: number }
  | { path: "press"; phase: number }
  | { path: "stream"; phase: number; length: number };

export type Piece = {
  kind: PieceKind;
  shape: Shape;
  x: number;
  h: number;
  s: number;
  motion: Motion | null;
};

/** Each obstacle, and the lap it first appears in. */
const OBSTACLES = {
  pins: 1,
  stack: 1,
  trace: 1,
  ripple: 1,
  bank: 2,
  fork: 2,
  bypass: 2,
  trough: 2,
  crown: 3,
  shutter: 3,
  conduit: 3,
  packets: 4,
} as const;

export type Obstacle = keyof typeof OBSTACLES;

/** The hardest sections. Each ends its lap, and is worth more. */
const INSANE_OBSTACLES = [
  "crosstalk",
  "clock",
  "press",
  "drift",
  "firewall",
] as const;
type Insane = (typeof INSANE_OBSTACLES)[number];
type Section = Obstacle | Insane | "uplink";


const MOST_PER_LAP = 5;
const MOST_DECKS = 6;
const LANE_OFFSET = 4.5;
const TILE = 4;
/** The fastest winding track may go sideways, and the seconds per leg. */
const TURN_DRIFT = 6;
const LEG_SECONDS = 1.1;

type Turn = (typeof TRACE_TURNS)[number];
const RINGS = ["ringA", "ringB", "ringC", "ringD"] as const;

/** Moves a piece to where it should be on a given physics step. */
export function movePiece(piece: Piece, home: Piece, step: number) {
  const { motion } = home;
  if (!motion) return;
  const time = step * STEP;
  if (motion.path === "sweep") {
    const turn = time / motion.seconds + motion.phase;
    piece.x = home.x + motion.reach * Math.sin(2 * Math.PI * turn);
    return;
  }
  if (motion.path === "press") {
    const turn = time / PRESS_DROP.seconds + motion.phase;
    // Clipped, so it waits at the top and the bottom and moves fast between.
    const wave = 1.8 * Math.sin(2 * Math.PI * turn);
    const share = (1 + Math.min(1, Math.max(-1, wave))) / 2;
    piece.h = home.h + PRESS_DROP.lift * share;
    return;
  }
  const along =
    (((time * STREAM.speed) / motion.length + motion.phase) % 1) *
    motion.length;
  const fromEnd = Math.min(along, motion.length - along);
  piece.s = home.s + motion.length - along;
  piece.h = home.h - Math.max(0, STREAM.sink - fromEnd);
}

/** Lays the track. Knows nothing about the ball or the screen. */
export class Course {
  readonly pieces: Piece[] = [];
  /** Distances down the track that score a point, in order. */
  readonly gates: number[] = [];
  readonly speedUps: number[] = [];
  /** Where each insane obstacle starts, so the player can be warned. */
  readonly warnings: number[] = [];
  /** The sections placed so far, in order. */
  readonly sections: Section[] = [];
  /** Where each stretch of track starts, and how high it is. */
  readonly levels: Array<{ s: number; h: number }> = [];
  /** Where the next piece goes. */
  readonly cursor = { x: BALL.start.x, h: 0, s: 0 };
  private readonly random: Random;
  private lap = 0;
  /** Obstacles still to be dealt before the pile is shuffled again. */
  private pile: Obstacle[] = [];
  private insanePile: Insane[] = [];

  constructor(random: Random) {
    this.random = random;
    this.opening();
  }

  /**
   * Builds the next lap: some obstacles, then an uplink that speeds things up.
   * Obstacles are dealt from a shuffled pile, so each comes up before any
   * comes up again, and new ones join as the laps go by.
   */
  addLap() {
    this.lap += 1;
    const count = Math.min(this.lap + 1, MOST_PER_LAP);
    for (let i = 0; i < count; i += 1) this.add(this.deal());
    const insane =
      this.lap < INSANE.from ? 0 : this.lap < INSANE.doubleFrom ? 1 : 2;
    for (let i = 0; i < insane; i += 1) this.add(this.dealInsane());
    this.add("uplink");
  }

  /** Adds one section. Laps do this; tests use it to pick the obstacle. */
  add(section: Section) {
    this.sections.push(section);
    const insane = (INSANE_OBSTACLES as readonly string[]).includes(section);
    if (insane) this.warnings.push(this.cursor.s);
    this[section]();
    const points = insane ? INSANE.points : 1;
    for (let i = 0; i < points; i += 1) this.gates.push(this.cursor.s);
  }

  /** Pieces between moves, which gives time to react as the ball speeds up. */
  private get room() {
    return Math.min(Math.max(1, this.lap) + 2, MOST_DECKS);
  }

  /**
   * The pace to expect in this lap. Each lap adds its uplink, and about half
   * as much again for the time it takes.
   */
  private get pace() {
    return PACE.first + Math.max(1, this.lap) * PACE.perSpeedUp * 1.5;
  }

  private deal(): Obstacle {
    const last = this.sections.at(-1) === "uplink" ? -2 : -1;
    if (this.pile.length === 0) {
      const names = Object.keys(OBSTACLES) as Obstacle[];
      this.pile = this.shuffled(
        names.filter((name) => OBSTACLES[name] <= this.lap),
      );
      // A fresh pile must not start with the obstacle just played.
      if (this.pile.at(-1) === this.sections.at(last)) this.pile.reverse();
    }
    return this.pile.pop() as Obstacle;
  }

  private dealInsane(): Insane {
    if (this.insanePile.length === 0) {
      this.insanePile = this.shuffled(INSANE_OBSTACLES);
    }
    return this.insanePile.pop() as Insane;
  }

  private shuffled<T>(items: readonly T[]): T[] {
    const pile = [...items];
    for (let i = pile.length - 1; i > 0; i -= 1) {
      const other = Math.floor(this.random() * (i + 1));
      [pile[i], pile[other]] = [pile[other], pile[i]];
    }
    return pile;
  }

  /** How many pieces the ball crosses in this long. */
  private decksIn(seconds: number) {
    return Math.max(2, Math.round((this.pace * seconds) / DECK));
  }

  private between(low: number, high: number) {
    return low + (high - low) * this.random();
  }

  private side() {
    return this.random() < 0.5 ? -1 : 1;
  }

  private place(
    kind: PieceKind,
    x = 0,
    s = 0,
    motion: Motion | null = null,
    shape: Shape = SHAPES[kind],
  ) {
    const { cursor } = this;
    this.pieces.push({
      kind,
      shape,
      x: cursor.x + x,
      h: cursor.h,
      s: cursor.s + s,
      motion,
    });
  }

  /** Lays pieces end to end, in one or more lanes, and moves past them. */
  private lay(
    count: number,
    kind: PieceKind = "deck",
    lanes = [0],
    motion: Motion | null = null,
  ) {
    for (let i = 0; i < count; i += 1) {
      for (const x of lanes) this.place(kind, x, 0, motion);
      this.cursor.s += DECK;
    }
  }

  /** Breaks the track, carrying on lower down and maybe to one side. */
  private jump(x: number, drop: number, length: number) {
    this.cursor.x += x;
    this.cursor.h -= drop;
    this.cursor.s += length;
    this.levels.push({ s: this.cursor.s, h: this.cursor.h });
  }

  /** How far the ball flies off a ramp at this lap's pace. */
  private flight(drop: number) {
    const { pace } = this;
    const up = pace * RAMP.rise;
    const pull = GRAVITY * HALF_SQRT2 + PRESS * pace;
    const air =
      (up + Math.sqrt(up * up + 2 * pull * (drop + RAMP.height))) / pull;
    return pace * air;
  }

  /**
   * A ramp, a gap to fly over, and clear track to land on. All of it is sized
   * by how far the ball should fly at the pace expected by this lap.
   */
  private launch(drop = 3) {
    const flight = this.flight(drop);
    const gap = flight * 0.4;
    this.place("ramp");
    this.cursor.s += DECK;
    this.jump(0, drop, gap);
    // Longer than the flight, for a ball that is going faster than expected.
    this.lay(Math.ceil((flight * 1.15 - gap) / DECK) + 1, "prompt");
  }

  private begin() {
    this.jump(this.between(-2, 2), 3, 7);
    this.place("cabinets", this.between(-3, 3), 4);
  }

  private opening() {
    this.cursor.h = -6;
    this.levels.push({ s: -Infinity, h: this.cursor.h });
    this.place("shaft");
    this.lay(5, "prompt");
    this.place("frame");
    this.speedUps.push(this.cursor.s);
    this.lay(3);
  }

  /** Posts in staggered rows: through the middle, then around it. */
  private pins() {
    this.begin();
    this.lay(1);
    for (const row of [[-3.4, 3.4], [-6, 0, 6], [-3.4, 3.4]]) {
      this.lay(this.room - 1);
      for (const x of row) this.place("pin", x);
    }
    this.lay(2);
    this.launch();
  }

  /** Twin lanes with nothing between them, and one of them is blocked. */
  private fork() {
    this.begin();
    this.lay(this.decksIn(0.8));
    for (let i = 0; i < 3; i += 1) {
      const blocked = this.side() * LANE_OFFSET;
      this.place("plug", blocked, DECK);
      this.lay(3, "lane", [-LANE_OFFSET, LANE_OFFSET]);
      // Only just long enough to see the next one and change lanes.
      this.lay(i < 2 ? this.decksIn(0.9) : 1);
    }
  }

  /** Platforms stepping down, each shifted to the other side. */
  private stack() {
    this.begin();
    let shift = this.side() * 1.75;
    this.lay(1);
    for (let i = 0; i < 4; i += 1) {
      this.jump(shift, 1.5, 4);
      this.lay(this.room - 1, "pad");
      shift = i === 0 ? -2 * shift : -shift;
    }
    this.jump(0, 1.5, 4);
    this.lay(1);
    this.launch();
  }

  /**
   * A path that zigzags, like a trace across a circuit board. The faster the
   * ball, the longer and gentler each leg, so there is always time to turn.
   */
  private trace() {
    this.wind(false);
  }

  /** Insane: the zigzag, with a block sliding across each leg. */
  private crosstalk() {
    this.wind(true);
  }

  /** Insane: walls in quick succession, their gaps swinging out of step. */
  private clock() {
    this.begin();
    this.lay(this.decksIn(0.8));
    let phase = this.random();
    const step = this.side() * 0.2;
    for (let i = 0; i < 5; i += 1) {
      this.place("shutter", 0, 0, { path: "sweep", phase, ...SWEEP });
      this.lay(this.decksIn(0.7));
      phase += step;
    }
  }

  /** Insane: blocks that slam down on one side, then the other. */
  private press() {
    this.begin();
    this.lay(this.decksIn(0.8));
    for (let i = 0; i < 5; i += 1) {
      const phase = this.random();
      this.place("frame");
      this.place("pressLeft", 0, 0, { path: "press", phase });
      this.place("pressRight", 0, 0, { path: "press", phase: phase + 0.5 });
      this.lay(this.decksIn(0.75));
    }
  }

  /** Insane: platforms that slide from side to side, with gaps to hop. */
  private drift() {
    this.begin();
    this.lay(this.decksIn(0.6));
    let phase = this.random();
    for (let i = 0; i < 5; i += 1) {
      this.jump(0, 2, this.pace * 0.15);
      this.lay(this.decksIn(0.8), "pad", [0], {
        path: "sweep",
        phase,
        reach: 2.6,
        seconds: 4.5,
      });
      phase += 0.3;
    }
    this.jump(0, 2, this.pace * 0.15);
    this.lay(2);
  }

  /** Insane: a wall right across the track, and a narrow ramp over it. */
  private firewall() {
    this.begin();
    let side = this.side();
    this.lay(this.decksIn(0.9));
    for (let i = 0; i < 3; i += 1) {
      this.place("kicker", side * 3.4);
      this.place("firewall", 0, DECK + 6);
      // Time to land, then to cross to the other side.
      const clear = this.flight(0) * 1.1 + this.pace * 0.9;
      this.lay(1 + Math.ceil(clear / DECK));
      side = -side;
    }
  }

  private wind(blocked: boolean) {
    this.begin();
    this.lay(this.room - 1);
    // Corners use track half as sharp, which is two steps further on.
    const level = this.sharpest(TRACE_TURNS.slice(0, -2));
    const bend = TRACE_TURNS[level + 2];
    const straight = Math.max(1, this.legLength - 2);
    let side = this.side();
    this.lay(1, "trace");
    for (let leg = 0; leg < 4; leg += 1) {
      this.turn("trace", bend, side);
      for (let i = 0; i < straight; i += 1) {
        if (blocked && i === straight >> 1) {
          this.place("slider", 0, 0, {
            path: "sweep",
            phase: this.random(),
            reach: 2.2,
            seconds: 2.6,
          });
        }
        this.turn("trace", TRACE_TURNS[level], side);
      }
      this.turn("trace", bend, side);
      // A level piece between legs, so no corner flips straight over.
      this.lay(1, "trace");
      side = -side;
    }
    this.lay(1);
  }

  /** The sharpest turn that is not too sharp for this lap's pace. */
  private sharpest(turns: readonly { slant: number }[]) {
    const fits = turns.findIndex(
      ({ slant }) => (slant / DECK) * this.pace <= TURN_DRIFT,
    );
    return fits < 0 ? turns.length - 1 : fits;
  }

  /** Pieces in one leg of a winding track, so each takes the same time. */
  private get legLength() {
    return Math.max(3, Math.round((this.pace * LEG_SECONDS) / DECK));
  }

  /** Lays one piece of winding track, following it sideways. */
  private turn(kind: "trace" | "bank", turn: Turn, side: number) {
    this.place(kind, 0, 0, null, side < 0 ? turn.left : turn.right);
    this.cursor.s += DECK;
    this.cursor.x += side * turn.slant;
  }

  /** Waves that throw the ball in the air, with posts in the hollows. */
  private ripple() {
    this.begin();
    this.lay(this.room - 1);
    let side = this.side();
    for (let wave = 0; wave < 4; wave += 1) {
      this.place("ripple");
      this.cursor.s += WAVE * DECK;
      this.place("pin", side * 2.6);
      side = -side;
    }
    this.lay(1);
  }

  /** Sweeping turns that lean inwards, each dropping on to the next. */
  private bank() {
    this.begin();
    this.lay(1);
    const bend = BANK_TURNS[this.sharpest(BANK_TURNS)];
    const count = this.legLength;
    let side = this.side();
    for (let turn = 0; turn < 3; turn += 1) {
      this.jump(0, 2.2, 5);
      for (let i = 0; i < count; i += 1) this.turn("bank", bend, side);
      side = -side;
    }
    this.jump(0, 2.2, 5);
    this.lay(1);
    this.launch();
  }

  /** A closed tunnel with walls across alternate sides of its floor. */
  private conduit() {
    this.begin();
    this.lay(1);
    let left = this.random() < 0.5;
    for (let i = 0; i < 3; i += 1) {
      this.pipe(this.room);
      this.place(left ? "valveLeft" : "valveRight");
      left = !left;
    }
    this.pipe(2);
    this.launch();
  }

  private pipe(count: number) {
    for (let i = 0; i < count; i += 1) {
      this.place("pipe");
      this.lay(1);
    }
  }

  /**
   * Dead ends, each with a wall to ride up to a higher track beside it. From
   * the top, a ramp throws the ball all the way back down.
   */
  private bypass() {
    this.begin();
    this.lay(this.decksIn(0.7));
    let side = this.side();
    const rides = 2;
    for (let i = 0; i < rides; i += 1) {
      for (let n = this.decksIn(1.7); n > 0; n -= 1) {
        this.place(side < 0 ? "climbLeft" : "climbRight");
        this.lay(1);
      }
      this.place("deadEnd", 0, -1.5);
      this.cursor.x += side * CLIMB.across;
      this.cursor.h += CLIMB.height;
      this.lay(this.decksIn(0.5));
      side = -side;
    }
    this.launch(3 + rides * CLIMB.height);
  }

  /** A valley with bars across alternate sides, so the ball has to climb. */
  private trough() {
    this.begin();
    let left = this.random() < 0.5;
    this.lay(this.room, "valley");
    for (let i = 0; i < 3; i += 1) {
      this.place(left ? "barLeft" : "barRight");
      this.lay(i < 2 ? this.room : 1, "valley");
      left = !left;
    }
    this.cursor.h -= 2;
  }

  /** A ridge that sheds the ball to either side, with a post to get around. */
  private crown() {
    this.begin();
    this.lay(1);
    this.lay(this.room, "ridge");
    this.place("pin");
    this.lay(this.room, "ridge");
    this.cursor.h -= 1.5;
  }

  /** Walls across the whole track, with a gap that swings from side to side. */
  private shutter() {
    this.begin();
    for (let i = 0; i < 2; i += 1) {
      this.lay(this.room);
      this.place("shutter", 0, 0, {
        path: "sweep",
        phase: this.random(),
        ...SWEEP,
      });
    }
    this.lay(1);
  }

  /** Blocks running up the track towards the ball, one to a lane. */
  private packets() {
    this.begin();
    this.lay(1);
    const count = 3 * this.room;
    const length = count * DECK;
    const phase = this.random();
    const side = this.side();
    for (const lane of [-1, 0, 1]) {
      this.place("packet", side * lane * TILE, 0, {
        path: "stream",
        phase: phase + lane / 3 + 1,
        length,
      });
    }
    this.lay(count);
  }

  /**
   * A clear run that speeds up the ball: in through an arch, down a tunnel of
   * rings that seem to turn as they rush past, and off a ramp at the end.
   */
  private uplink() {
    this.begin();
    this.lay(2, "prompt");
    this.place("frame");
    this.speedUps.push(this.cursor.s);
    const turn = this.side();
    for (let i = 0; i < 16; i += 1) {
      const ring = RINGS[(((i * turn) % 4) + 4) % 4];
      this.place(ring, 0, (i % 2) * (DECK / 2));
      if (i % 2 === 1) this.lay(1, "prompt");
    }
    this.place("frame");
    this.lay(1, "prompt");
    this.place("frame");
    this.launch();
  }
}
