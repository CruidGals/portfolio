import assert from "node:assert/strict";
import { test } from "node:test";
import { DECK, PACE, STEP, STREAM, SWEEP } from "./config.ts";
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

test("laps grow to five obstacles, then an uplink", () => {
  for (let seed = 0; seed < 500; seed += 1) {
    laps(seed, 7).forEach((lap, i) => {
      assert.equal(lap.length, Math.min(i + 2, 5) + 1);
      assert.equal(lap.indexOf("uplink"), lap.length - 1);
    });
  }
});

test("obstacles wait for their lap, and never come twice in a row", () => {
  const first = { bitmap: 2, trough: 2, crown: 3, shutter: 3, packets: 4 };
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
  assert.equal(seen.size, 8);
});

test("every section scores once, and each lap speeds up once", () => {
  for (let seed = 0; seed < 500; seed += 1) {
    const course = new Course(seeded(seed));
    for (let k = 0; k < 5; k += 1) course.addLap();
    assert.equal(course.gates.length, course.sections.length);
    assert.equal(course.speedUps.length, 6);
    for (const list of [course.gates, course.speedUps]) {
      list.forEach((s, i) => assert.ok(i === 0 || s > list[i - 1]));
    }
    course.levels.forEach(({ s, h }, i) => {
      if (i === 0) return;
      assert.ok(s > course.levels[i - 1].s && h < course.levels[i - 1].h);
    });
  }
});

test("the bitmap always has a tile to roll on to", () => {
  for (let seed = 0; seed < 500; seed += 1) {
    const course = new Course(seeded(seed));
    course.add("bitmap");
    const rows = new Map<number, number[]>();
    for (const { kind, s, x } of course.pieces) {
      if (kind === "lane") rows.set(s, [...(rows.get(s) ?? []), x]);
    }
    const list = [...rows.values()];
    list.slice(1).forEach((row, i) => {
      assert.ok(row.some((x) => list[i].includes(x)));
    });
  }
});

test("shutters swing and packets run back up the track", () => {
  const home: Piece = {
    ...placed("shutter", 5, 0, 100),
    motion: { path: "sweep", phase: 0 },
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

test("the ball settles at the pace, and each uplink raises it", () => {
  const pieces = Array.from({ length: 60 }, (_, i) =>
    placed("deck", 0, 0, i * DECK),
  );
  const physics = new Physics();
  const ball = { ...newBall(), x: 0, h: 0.5, s: 1, vs: 5 };
  for (let i = 0; i < 500; i += 1) physics.step(ball, 50, 0, pieces);
  close(ball.vs, 50, 3);

  const run = new Run(seeded(1));
  while (run.ball.s < 1) run.step(0);
  assert.equal(run.pace, PACE.first);
  while (run.speedUps === 0) run.step(0);
  assert.equal(run.pace, PACE.first + PACE.perSpeedUp);
});

test("the ball crosses flush pieces without a bump", () => {
  const pieces = Array.from({ length: 40 }, (_, i) =>
    placed("deck", 0, 0, i * DECK),
  );
  const ball = { ...newBall(), x: 0, h: 0.5, s: 1, vs: 150 };
  const physics = new Physics();
  while (ball.s < 39 * DECK) {
    assert.equal(physics.step(ball, PACE.most, 0, pieces), "ok");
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
      result = physics.step(ball, PACE.most, 0, pieces);
    }
    assert.equal(result, "crash");
  }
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
