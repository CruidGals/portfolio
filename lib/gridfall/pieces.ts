import { CLIMB, DECK, FRICTION, RAMP, TRACK } from "./config.ts";

type Point = readonly [x: number, h: number, s: number];

/** A flat convex side of a piece, set up so ball contact is quick to find. */
export type Face = {
  points: Point[];
  normal: Point;
  /** For each side, the in-plane direction that points out of the face. */
  outward: Point[];
  deadly: boolean;
  friction: number;
  /** Part of a closed box, so its back never shows. */
  closed?: boolean;
  /** Extra lines drawn on the face. */
  marks?: Array<readonly [from: Point, to: Point]>;
};

/** A face as the renderer wants it: s runs away from the camera, as -z. */
type DrawnFace = {
  face: Face;
  corners: Point[];
  marks: Array<readonly [from: Point, to: Point]>;
};

/** A piece's geometry, centered on the course cursor. */
export type Shape = {
  faces: Face[];
  drawn: DrawnFace[];
  min: Point;
  max: Point;
  /** Only for show: the ball passes straight through. */
  scenery: boolean;
};

function subtract(a: Point, b: Point): Point {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross(a: Point, b: Point): Point {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function unit(a: Point): Point {
  const length = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / length, a[1] / length, a[2] / length];
}

function face(
  points: Point[],
  deadly = false,
  friction: number = FRICTION,
): Face {
  const normal = unit(
    cross(subtract(points[1], points[0]), subtract(points[2], points[0])),
  );
  const outward = points.map((point, i) =>
    unit(cross(subtract(points[(i + 1) % points.length], point), normal)),
  );
  return { points, normal, outward, deadly, friction };
}

function shape(faces: Face[], scenery = false): Shape {
  const all = faces.flatMap((side) => side.points);
  const bound = (pick: (...values: number[]) => number): Point => [
    pick(...all.map((point) => point[0])),
    pick(...all.map((point) => point[1])),
    pick(...all.map((point) => point[2])),
  ];
  const away = ([x, h, s]: Point): Point => [x, h, -s];
  const drawn = faces.map((side) => ({
    face: side,
    corners: side.points.map(away),
    marks: (side.marks ?? []).map(
      ([from, to]) => [away(from), away(to)] as const,
    ),
  }));
  return { faces, drawn, min: bound(Math.min), max: bound(Math.max), scenery };
}

/** Points every side of a box outward, so hidden ones need not be drawn. */
function closed(faces: Face[]): Face[] {
  const corners = faces.flatMap((side) => side.points);
  const middle = [0, 1, 2].map(
    (axis) =>
      corners.reduce((sum, point) => sum + point[axis], 0) / corners.length,
  );
  return faces.map((side) => {
    const [corner] = side.points;
    const out = side.normal.reduce(
      (sum, value, axis) => sum + value * (corner[axis] - middle[axis]),
      0,
    );
    if (out >= 0) return { ...side, closed: true };
    const flipped = face([...side.points].reverse(), side.deadly, side.friction);
    return { ...flipped, closed: true };
  });
}

const DEADLY = true;
const THICKNESS = 1.5;

type Mark = readonly [from: Point, to: Point];

/** A solid block: an outline of [x, s] corners, pulled from h0 up to h1. */
function prism(
  outline: ReadonlyArray<readonly [x: number, s: number]>,
  h0: number,
  h1: number,
  deadly = false,
): Face[] {
  const level = (h: number) =>
    face(outline.map(([x, s]): Point => [x, h, s]), deadly);
  const sides = outline.map(([x0, s0], i) => {
    const [x1, s1] = outline[(i + 1) % outline.length];
    return face([[x0, h0, s0], [x1, h0, s1], [x1, h1, s1], [x0, h1, s0]], deadly);
  });
  return closed([level(h0), level(h1), ...sides]);
}

function box(
  [x0, x1]: readonly [number, number],
  [h0, h1]: readonly [number, number],
  [s0, s1]: readonly [number, number],
  deadly = false,
): Face[] {
  return prism([[x0, s0], [x1, s0], [x1, s1], [x0, s1]], h0, h1, deadly);
}

/** A length of track whose cross-section follows a list of [x, h] points. */
function track(
  profile: ReadonlyArray<readonly [x: number, h: number]>,
  marks: Mark[] = [],
): Face[] {
  return profile.slice(1).flatMap(([x1, h1], i) => {
    const [x0, h0] = profile[i];
    const top = face(
      [[x0, h0, 0], [x0, h0, DECK], [x1, h1, DECK], [x1, h1, 0]],
      false,
      FRICTION,
    );
    const front = face([
      [x0, h0, 0],
      [x1, h1, 0],
      [x1, h1 - THICKNESS, 0],
      [x0, h0 - THICKNESS, 0],
    ]);
    return [i === 0 ? { ...top, marks } : top, front];
  });
}

function flat(width: number, marks?: Mark[]) {
  return track([[-width / 2, 0], [width / 2, 0]], marks);
}

/** A line through the middle of a piece, as its cross-section bends. */
function across(profile: ReadonlyArray<readonly [x: number, h: number]>) {
  return profile.slice(1).map(([x, h], i): Mark => {
    const [x0, h0] = profile[i];
    return [[x0, h0, DECK / 2], [x, h, DECK / 2]];
  });
}

/** Ticks at the edges and a dash down the middle, so speed can be seen. */
const TRACES: Mark[] = [
  [[-TRACK / 2, 0, DECK / 2], [-TRACK / 2 + 2, 0, DECK / 2]],
  [[TRACK / 2 - 2, 0, DECK / 2], [TRACK / 2, 0, DECK / 2]],
  [[0, 0, DECK / 2 - 2], [0, 0, DECK / 2 + 2]],
];

/** A terminal prompt: an arrow down the track with a cursor beside it. */
const PROMPT: Mark[] = [
  [[-2, 0, 3], [0, 0, 7]],
  [[0, 0, 7], [2, 0, 3]],
  [[2.6, 0, 7], [4.6, 0, 7]],
];

/** The opening drop: a square chimney with a doorway onto the track. */
function shaft(): Shape {
  const half = TRACK / 2;
  const back = -14;
  const door = 5;
  const top = 14;
  // Straight up in the world is up and back in track directions.
  const up = (x: number, s: number, rise: number): Point => [x, rise, s - rise];
  const wall = (x0: number, s0: number, x1: number, s1: number, from = 0) =>
    face([
      up(x0, s0, from),
      up(x1, s1, from),
      up(x1, s1, top),
      up(x0, s0, top),
    ]);
  const panels = [-half, -half / 2, 0, half / 2, half];
  const middle = back / 2;
  return shape([
    face([[-half, 0, back], [-half, 0, 0], [half, 0, 0], [half, 0, back]]),
    ...panels.slice(1).flatMap((x, i) => [
      wall(panels[i], back, x, back),
      wall(panels[i], 0, x, 0, door),
    ]),
    ...[-half, half].flatMap((x) => [
      wall(x, back, x, middle),
      wall(x, middle, x, 0),
    ]),
  ]);
}

const VALLEY = [[-TRACK / 2, 0], [0, -2.6], [TRACK / 2, 0]] as const;
const RIDGE = [[-TRACK / 2, -1.6], [0, 0], [TRACK / 2, -1.6]] as const;

/** A cabinet beside the track, with lines across the side you see. */
function cabinet(x: number, height: number): Face[] {
  const sides = box([x - 2, x + 2], [-12, height], [0, 5]);
  return sides.map((side) => {
    if (side.normal[2] > -0.99) return side;
    const marks: Mark[] = [];
    for (let h = -9; h < height; h += 3) {
      marks.push([[x - 1.4, h, 0], [x + 1.4, h, 0]]);
    }
    return { ...side, marks };
  });
}

/** A square arch around the track. Its posts stand clear of the edges. */
function frame(): Face[] {
  const inner = TRACK / 2 + 1;
  const outer = inner + 1;
  return [
    ...box([-outer, -inner], [-3, 8], [0, 1]),
    ...box([inner, outer], [-3, 8], [0, 1]),
    ...box([-outer, outer], [8, 9], [0, 1]),
  ];
}

const TRACE_WIDTH = 7;
/** One wave of rippling track, in pieces. */
export const WAVE = 3;

/** Track that runs at an angle. Its edges can sit at different heights. */
function slanted(width: number, shift: number, left = 0, right = 0): Face[] {
  const half = width / 2;
  const near: Point[] = [[-half, left, 0], [half, right, 0]];
  const far: Point[] = [[-half + shift, left, DECK], [half + shift, right, DECK]];
  const middle = (left + right) / 2;
  return [
    {
      ...face([near[0], far[0], far[1], near[1]]),
      // An arrowhead pointing the way the track goes.
      marks: [-1, 1].map((side): Mark => [
        [side * half * 0.5 + shift / 3, side < 0 ? (left + middle) / 2 : (right + middle) / 2, DECK / 3],
        [shift / 2, middle, DECK / 2],
      ]),
    },
    face([
      near[0],
      near[1],
      [half, right - THICKNESS, 0],
      [-half, left - THICKNESS, 0],
    ]),
  ];
}

/** Full-width track that rises and falls once. */
function ripple(): Face[] {
  const parts = 10;
  const length = WAVE * DECK;
  const half = TRACK / 2;
  const at = (i: number) =>
    [
      (length * i) / parts,
      0.8 * (1 - Math.cos((2 * Math.PI * i) / parts)),
    ] as const;
  return Array.from({ length: parts }, (_, i) => {
    const [s0, h0] = at(i);
    const [s1, h1] = at(i + 1);
    return face([[-half, h0, s0], [-half, h1, s1], [half, h1, s1], [half, h0, s0]]);
  });
}

/** Track that curves up to a lip, and throws the ball off it. */
function ramp(width: number): Face[] {
  const parts = 6;
  const half = width / 2;
  const at = (i: number) =>
    [(DECK * i) / parts, RAMP.height * (i / parts) ** 2] as const;
  return Array.from({ length: parts }, (_, i) => {
    const [s0, h0] = at(i);
    const [s1, h1] = at(i + 1);
    const top = face([
      [-half, h0, s0],
      [-half, h1, s1],
      [half, h1, s1],
      [half, h0, s0],
    ]);
    // Rails that close in on the lip, so a ramp stands out from a wave.
    const marks = [-1, 1].map((edge): Mark => [
      [edge * half * (0.75 - i / 12), h0, s0],
      [edge * half * (0.75 - (i + 1) / 12), h1, s1],
    ]);
    // Closed sides, so the ball cannot slip in underneath.
    const sides = [-half, half].map((x) => {
      const points: Point[] = [[x, h1, s1], [x, 0, s1], [x, 0, s0]];
      return face(i === 0 ? points : [...points, [x, h0, s0]]);
    });
    return [{ ...top, marks }, ...sides];
  }).flat();
}

/**
 * A curved wall beside the track, and the higher track it leads up to. It is
 * never too steep to climb by holding the steering.
 */
function climb(side: -1 | 1): Face[] {
  const edge = TRACK / 2;
  const { height, across } = CLIMB;
  const profile = [
    [edge, 0], [edge + 2, height * 0.2], [edge + 4, height * 0.58],
    [across - edge, height], [across + edge, height],
  ].map(([x, h]) => [side * x, h] as const);
  // An arrow up the wall.
  const at = (i: number, s: number): Point => [profile[i][0], profile[i][1], s];
  const marks: Mark[] = [
    [at(0, 3), at(1, 4.5)], [at(1, 4.5), at(2, 6)], [at(2, 6), at(3, 7.5)],
    [at(2, 9.5), at(3, 7.5)],
  ];
  return track(side < 0 ? profile.reverse() : profile, marks);
}

/** The walls and roof of a tunnel that stands on a full piece of track. */
function pipe(): Face[] {
  const half = TRACK / 2;
  const profile = [
    [-half, 0], [-half - 2.5, 3], [-half - 1, 7.5], [-3, 10],
    [3, 10], [half + 1, 7.5], [half + 2.5, 3], [half, 0],
  ] as const;
  return profile.slice(1).map(([x1, h1], i) => {
    const [x0, h0] = profile[i];
    return face([[x0, h0, 0], [x0, h0, DECK], [x1, h1, DECK], [x1, h1, 0]]);
  });
}

/** An eight-sided ring around the track, turned by a share of one side. */
function ring(turn: number): Face[] {
  const corner = (i: number, radius: number): Point => {
    const angle = ((i + turn) * Math.PI) / 4;
    return [radius * Math.sin(angle), 3 + radius * Math.cos(angle), 0];
  };
  return Array.from({ length: 8 }, (_, i) =>
    face([corner(i, 9), corner(i + 1, 9), corner(i + 1, 10), corner(i, 10)]),
  );
}

/** Every piece the course can use. Built once; placed pieces share them. */
export const SHAPES = {
  shaft: shaft(),
  deck: shape(flat(TRACK, TRACES)),
  prompt: shape(flat(TRACK, PROMPT)),
  pad: shape(flat(8, [[[-1, 0, DECK / 2], [1, 0, DECK / 2]]])),
  lane: shape(flat(4, [[[-2, 0, DECK / 2], [2, 0, DECK / 2]]])),
  valley: shape(track(VALLEY, across(VALLEY))),
  ridge: shape(track(RIDGE, across(RIDGE))),
  trace: shape(slanted(TRACE_WIDTH, 0)),
  bank: shape(slanted(10, 0)),
  ripple: shape(ripple()),
  ramp: shape(ramp(TRACK)),
  kicker: shape(ramp(5)),
  firewall: shape(box([-TRACK / 2, TRACK / 2], [0, 2.2], [0, 1.5], DEADLY)),
  slider: shape(box([-1.3, 1.3], [0, 2], [0, 2], DEADLY)),
  pressLeft: shape(box([-TRACK / 2, -0.2], [0, 3.5], [0, 2.5], DEADLY)),
  pressRight: shape(box([0.2, TRACK / 2], [0, 3.5], [0, 2.5], DEADLY)),
  pipe: shape(pipe()),
  ringA: shape(ring(0), true),
  ringB: shape(ring(0.25), true),
  ringC: shape(ring(0.5), true),
  ringD: shape(ring(0.75), true),
  climbLeft: shape(climb(-1)),
  climbRight: shape(climb(1)),
  deadEnd: shape(box([-TRACK / 2, TRACK / 2], [0, 3], [0, 1.5], DEADLY)),
  pin: shape(prism([[0, -1.1], [1.1, 0], [0, 1.1], [-1.1, 0]], -1, 3, DEADLY)),
  plug: shape(box([-2, 2], [0, 2.4], [0, 1.5], DEADLY)),
  barLeft: shape(box([-TRACK / 2, 0.8], [-2.6, 0.8], [0, 1.5], DEADLY)),
  barRight: shape(box([-0.8, TRACK / 2], [-2.6, 0.8], [0, 1.5], DEADLY)),
  // Tall enough to stand out from the floor inside a tunnel.
  // The outer part goes up the tunnel's side, so it cannot be ridden around.
  valveLeft: shape([
    ...box([-TRACK / 2, 0.8], [0, 2.6], [0, 1.5], DEADLY),
    ...box([-9, -TRACK / 2], [0, 6], [0, 1.5], DEADLY),
  ]),
  valveRight: shape([
    ...box([-0.8, TRACK / 2], [0, 2.6], [0, 1.5], DEADLY),
    ...box([TRACK / 2, 9], [0, 6], [0, 1.5], DEADLY),
  ]),
  shutter: shape([
    ...box([-14, -2.3], [0, 3.2], [0, 1.2], DEADLY),
    ...box([2.3, 14], [0, 3.2], [0, 1.2], DEADLY),
  ]),
  packet: shape(box([-1.4, 1.4], [0, 1.6], [0, 4], DEADLY)),
  frame: shape(frame(), true),
  cabinets: shape([...cabinet(-17, 9), ...cabinet(17, 15)]),
} satisfies Record<string, Shape>;

export type PieceKind = keyof typeof SHAPES;

/**
 * Zigzag track from sharp to gentle, by how far each piece moves sideways.
 * Each is about 0.7 of the one before, so two steps on is half as sharp.
 */
export const TRACE_TURNS = [2, 1.4, 1, 0.7, 0.5, 0.35, 0.25].map((slant) => ({
  slant,
  left: shape(slanted(TRACE_WIDTH, -slant)),
  right: shape(slanted(TRACE_WIDTH, slant)),
}));

/** Banked turns from sharp to gentle, leaning the way they go. */
export const BANK_TURNS = [1.6, 1.1, 0.8, 0.55, 0.4].map((slant) => ({
  slant,
  left: shape(slanted(10, -slant, -1.8, 0)),
  right: shape(slanted(10, slant, 0, -1.8)),
}));
