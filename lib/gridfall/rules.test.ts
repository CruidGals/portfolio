import assert from "node:assert/strict";
import { test } from "node:test";
import { CLIMB, DECK, INSANE, PACE, PRESS_DROP, STEP, STREAM, SURGE, SWEEP } from "./config.ts";
import { Course, movePiece, seeded, type Piece } from "./course.ts";
import { newBall, Physics } from "./physics.ts";
import { SHAPES, type PieceKind } from "./pieces.ts";
import { Run } from "./run.ts";

function placed(kind: PieceKind, x: number, h: number, s: number): Piece {
  return { kind, shape: SHAPES[kind], x, h, s, motion: null };
}

function close(actual: number, expected: number, within: number) {
  assert.ok(
    Math.abs(actual - expected) <= within,
    `${actual} is not within ${within} of ${expected}`,
  );
}

/** The sections of each of the first `count` laps. */
function laps(seed: number, count: number) {
  const course = new Course(seeded(seed));
  return Array.from({ length: count }, () => {
    const before = course.sections.length;
    course.addLap();
    return course.sections.slice(before);
  });
}

const INSANE_NAMES = ["crosstalk", "clock", "press", "drift", "firewall"];

test("laps grow to five obstacles, then insane ones, then an uplink", () => {
  for (let seed = 0; seed < 500; seed += 1) {
    laps(seed, 7).forEach((lap, i) => {
      const insane =
        i + 1 < INSANE.from ? 0 : i + 1 < INSANE.doubleFrom ? 1 : 2;
      assert.equal(lap.length, Math.min(i + 2, 5) + insane + 1);
      const hard = lap.map((section) => INSANE_NAMES.includes(section));
      assert.equal(hard.filter(Boolean).length, insane);
      // They come last, just before the uplink.
      assert.ok(hard.slice(lap.length - 1 - insane, -1).every(Boolean));
      assert.equal(lap.indexOf("uplink"), lap.length - 1);
    });
  }
});

test("obstacles wait for their lap, and never come twice in a row", () => {
  const first = { fork: 2, bypass: 2, trough: 2, bank: 2, crown: 3, shutter: 3, conduit: 3, packets: 4 };
  const seen = new Set<string>();
  for (let seed = 0; seed < 500; seed += 1) {
    const all = laps(seed, 7);
    for (const [name, lap] of Object.entries(first)) {
      const early = all.slice(0, lap - 1).flat() as string[];
      assert.ok(!early.includes(name));
    }
    const played = all.flat().filter((section) => section !== "uplink");
    played.forEach((section, i) => assert.notEqual(section, played[i - 1]));
    played.forEach((section) => seen.add(section));
  }
  assert.equal(seen.size, 12 + INSANE_NAMES.length);
});

test("every section scores, insane ones more, and each lap speeds up once", () => {
  for (let seed = 0; seed < 500; seed += 1) {
    const course = new Course(seeded(seed));
    for (let k = 0; k < 5; k += 1) course.addLap();
    const { sections } = course;
    const insane = sections.filter((name) => INSANE_NAMES.includes(name));
    assert.equal(insane.length, 2);
    assert.equal(course.warnings.length, insane.length);
    assert.equal(
      course.gates.length,
      sections.length + insane.length * (INSANE.points - 1),
    );
    assert.equal(course.speedUps.length, 6);
    for (const list of [course.gates, course.speedUps]) {
      list.forEach((s, i) => assert.ok(i === 0 || s >= list[i - 1]));
    }
    course.levels.forEach(({ s, h }, i) => {
      if (i === 0) return;
      assert.ok(s > course.levels[i - 1].s && h < course.levels[i - 1].h);
    });
  }
});

test("shutters swing and packets run back up the track", () => {
  const home: Piece = {
    ...placed("shutter", 5, 0, 100),
    motion: { path: "sweep", phase: 0, ...SWEEP },
  };
  const piece = { ...home };
  movePiece(piece, home, SWEEP.seconds / 4 / STEP);
  close(piece.x, 5 + SWEEP.reach, 1e-9);
  movePiece(piece, home, SWEEP.seconds / STEP);
  close(piece.x, 5, 1e-9);

  const start: Piece = {
    ...placed("packet", 5, 0, 100),
    motion: { path: "stream", phase: 0, length: 120 },
  };
  const packet = { ...start };
  movePiece(packet, start, 0);
  close(packet.s, 220, 1e-9);
  close(packet.h, -STREAM.sink, 1e-9);
  movePiece(packet, start, 5 / STEP);
  close(packet.s, 220 - 5 * STREAM.speed, 1e-9);
  close(packet.h, 0, 1e-9);
});

test("a bypass can be climbed by steering into its wall", () => {
  for (const lap of [2, 4, 7, 10]) {
    const course = new Course(seeded(lap));
    for (let k = 0; k < lap; k += 1) course.addLap();
    const from = course.pieces.length;
    course.add("bypass");
    const pieces = course.pieces.slice(from);
    const wall = pieces.find(({ kind }) => kind.startsWith("climb"));
    const end = pieces.find(({ kind }) => kind === "deadEnd");
    assert.ok(wall && end);
    const pace = PACE.first + lap * PACE.perSpeedUp * 1.5;
    const steer = wall.kind === "climbLeft" ? -1 : 1;
    const ball = { ...newBall(), x: wall.x, h: wall.h + 0.5, s: wall.s };
    ball.vs = pace;
    const physics = new Physics();
    while (ball.h < wall.h + CLIMB.height + 0.45) {
      assert.equal(physics.step(ball, pace, steer, pieces), "ok");
      assert.ok(ball.s < end.s, `lap ${lap} ran out of wall`);
    }
  }
});

test("riding the sides of a conduit does not get around its walls", () => {
  for (const lap of [3, 5, 8, 11]) {
    for (const steer of [-1, 1]) {
      const course = new Course(seeded(lap));
      for (let k = 0; k < lap; k += 1) course.addLap();
      const from = course.pieces.length;
      course.add("conduit");
      const pieces = course.pieces.slice(from);
      const pipe = pieces.find(({ kind }) => kind === "pipe");
      const last = pieces.findLast(({ kind }) => kind.startsWith("valve"));
      assert.ok(pipe && last);
      const pace = PACE.first + lap * PACE.perSpeedUp * 1.5;
      const ball = { ...newBall(), x: pipe.x, h: pipe.h + 0.5, s: pipe.s };
      ball.vs = pace;
      const physics = new Physics();
      let result = "ok";
      while (result === "ok" && ball.s < last.s + 5) {
        result = physics.step(ball, pace, steer, pieces);
      }
      assert.equal(result, "crash", `lap ${lap} was ridden around`);
    }
  }
});

test("one side of a press is always open", () => {
  const make = (phase: number): Piece => ({
    ...placed("pressLeft", 0, 0, 0),
    motion: { path: "press", phase },
  });
  const [left, right] = [make(0), make(0.5)];
  const [a, b] = [{ ...left }, { ...right }];
  for (let step = 0; step < PRESS_DROP.seconds / STEP; step += 1) {
    movePiece(a, left, step);
    movePiece(b, right, step);
    assert.ok(Math.max(a.h, b.h) > 2);
    assert.ok(Math.min(a.h, b.h) >= 0);
  }
});

test("the ball settles at the pace, which climbs and jumps at each uplink", () => {
  const pieces = Array.from({ length: 60 }, (_, i) =>
    placed("deck", 0, 0, i * DECK),
  );
  const physics = new Physics();
  const ball = { ...newBall(), x: 0, h: 0.5, s: 1, vs: 5 };
  for (let i = 0; i < 500; i += 1) physics.step(ball, 50, 0, pieces);
  close(ball.vs, 50, 3);

  const run = new Run(seeded(1));
  while (run.ball.s < 1) run.step(0);
  close(run.pace, PACE.first, 0.1);
  const landed = run.time;
  while (run.speedUps === 0) run.step(0);
  const climbed = (run.time - landed) * PACE.perSecond;
  close(run.pace, PACE.first + climbed + PACE.perSpeedUp, 0.05);
  assert.equal(run.surge, SURGE.speed);
});

test("the ball crosses flush pieces without a bump", () => {
  const pieces = Array.from({ length: 40 }, (_, i) =>
    placed("deck", 0, 0, i * DECK),
  );
  const ball = { ...newBall(), x: 0, h: 0.5, s: 1, vs: 150 };
  const physics = new Physics();
  while (ball.s < 39 * DECK) {
    assert.equal(physics.step(ball, 74, 0, pieces), "ok");
    close(ball.h, 0.5, 1e-6);
    assert.ok(ball.vh < 1e-6);
  }
});

test("the ball cannot pass through a wall at 300 units a second", () => {
  for (let offset = 0; offset < 3; offset += 0.1) {
    const pieces = [
      placed("deck", 0, 0, 0),
      placed("deck", 0, 0, DECK),
      placed("plug", 0, 0, DECK),
    ];
    const ball = { ...newBall(), x: 0, h: 0.5, s: 1 + offset, vs: 300 };
    const physics = new Physics();
    let result = "ok";
    while (result === "ok" && ball.s < 2 * DECK) {
      result = physics.step(ball, 74, 0, pieces);
    }
    assert.equal(result, "crash");
  }
});

test("a ramp throws the ball over its gap and on to the landing", () => {
  for (const lap of [1, 2, 4, 7, 10]) {
    for (const share of [0.85, 1, 1.1]) {
      const course = new Course(seeded(lap));
      for (let k = 0; k < lap; k += 1) course.addLap();
      const at = course.pieces.findLastIndex(({ kind }) => kind === "ramp");
      const pieces = course.pieces.slice(at);
      const [ramp, landing] = pieces;
      const pace = (PACE.first + lap * PACE.perSpeedUp * 1.5) * share;
      const ball = { ...newBall(), x: ramp.x, h: ramp.h + 0.5, s: ramp.s };
      ball.vs = pace;
      const physics = new Physics();
      let highest = -Infinity;
      let landed = 0;
      while (ball.s < course.cursor.s - 1) {
        assert.equal(physics.step(ball, pace, 0, pieces), "ok");
        highest = Math.max(highest, ball.h - ramp.h);
        if (!landed && ball.h < landing.h + 0.51) landed = ball.s;
      }
      assert.ok(landed > landing.s, `lap ${lap} fell short`);
      assert.ok(highest > 2.5);
      close(ball.h, landing.h + 0.5, 0.01);
    }
  }
});

test("winding tracks get gentler as the pace rises, and never break", () => {
  for (const section of ["trace", "bank"] as const) {
    for (let lap = 1; lap <= 12; lap += 1) {
      const course = new Course(seeded(lap));
      for (let k = 0; k < lap; k += 1) course.addLap();
      const from = course.pieces.length;
      course.add(section);
      const pace = PACE.first + lap * PACE.perSpeedUp * 1.5;
      const pieces = course.pieces
        .slice(from)
        .filter(({ kind }) => kind === section);
      assert.ok(pieces.length >= 9);
      pieces.forEach(({ shape, x, s }, i) => {
        const [start, end] = shape.faces[0].points;
        const drift = ((end[0] - start[0]) / DECK) * pace;
        assert.ok(Math.abs(drift) < 7, `${section} drifts ${drift}`);
        const next = pieces[i + 1];
        if (!next || next.s - s > DECK + 1e-6) return;
        close(next.x + next.shape.faces[0].points[0][0], x + end[0], 1e-9);
      });
    }
  }
});

test("the ball passes through arches and rings", () => {
  const ball = { ...newBall(), x: 0, h: 8.5, s: -2, vs: 100 };
  const physics = new Physics();
  const pieces = [placed("frame", 0, 0, 0), placed("ringA", 0, 0, 2)];
  while (ball.s < 5) physics.step(ball, 100, 0, pieces);
  assert.ok(ball.vs > 90);
});

test("a run ends once, and says why", () => {
  const fell = new Run(seeded(1));
  fell.ball.x = 60;
  while (!fell.ending && fell.time < 10) fell.step(0);
  assert.equal(fell.ending, "fall");
  const { steps } = fell;
  fell.step(0);
  assert.equal(fell.steps, steps);

  const broken = new Run(seeded(1));
  broken.ball.vs = Number.NaN;
  broken.step(0);
  assert.equal(broken.ending, "broken");
});

test("the same seed and steering give the same run", () => {
  const play = () => {
    const run = new Run(seeded(9));
    while (!run.ending && run.time < 30) {
      run.step(Math.sign(Math.sin(run.time * 9)));
    }
    return { ...run.ball, steps: run.steps, score: run.score };
  };
  assert.deepEqual(play(), play());
});
