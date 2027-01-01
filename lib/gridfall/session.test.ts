import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { Surface } from "../scene/raster.ts";
import { seeded } from "./course.ts";
import { Gridfall } from "./game.ts";
import { Session, type RunResult } from "./session.ts";

const LONG_SEED = 143; // Runs for about 27 seconds without steering.

class FakeWindow extends EventTarget {
  innerWidth = 1440;
}
class FakeDocument extends EventTarget {
  hidden = false;
}

let page: FakeWindow;
let now = 0;

function key(type: "keydown" | "keyup", code: string) {
  const event = Object.assign(new Event(type, { cancelable: true }), { code });
  page.dispatchEvent(event);
}

function start(seed = LONG_SEED, touch = false) {
  const results: RunResult[] = [];
  let wakes = 0;
  const messages: string[] = [];
  const session = new Session(
    seeded(seed),
    false,
    {
      touch,
      score: () => {},
      message: (text) => messages.push(text),
      end: (result) => results.push(result),
    },
    () => {
      wakes += 1;
    },
  );
  const surface = new Surface(180, 112);
  const frames = (seconds: number, fps = 60) => {
    for (let i = 0; i < seconds * fps && results.length === 0; i += 1) {
      now += 1000 / fps;
      mock.timers.tick(1000 / fps);
      session.frame(now, surface);
    }
  };
  // The tests reach inside to break things that never break on their own.
  const { game } = session as unknown as { game: Gridfall };
  return { session, results, messages, frames, game, wakes: () => wakes };
}

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ["setInterval"] });
  mock.restoreAll();
  now = 1000;
  mock.method(performance, "now", () => now);
  page = new FakeWindow();
  Object.assign(globalThis, { window: page, document: new FakeDocument() });
});

test("a run plays the same at 30, 60 and 120fps", () => {
  const play = (fps: number) => {
    const game = new Gridfall(seeded(LONG_SEED));
    for (let i = 0; i < 9 * fps; i += 1) {
      // Steering changes on times that every rate has a frame for.
      const beat = Math.floor((i / fps) * 30 + 1e-6) % 30;
      game.advance(1 / fps, beat < 2 ? 1 : beat >= 15 && beat < 17 ? -1 : 0);
    }
    const { steps, score, ball } = game.run;
    return { steps, score, ...ball };
  };
  const [slow, normal, fast] = [30, 60, 120].map(play);
  assert.ok(slow.steps > 890);
  for (const other of [normal, fast]) {
    // A frame can end on either side of a step, but no further apart.
    assert.ok(Math.abs(other.steps - slow.steps) <= 1);
    assert.ok(Math.abs(other.x - slow.x) < 0.2);
    assert.ok(Math.abs(other.s - slow.s) < 1);
    assert.equal(other.score, slow.score);
  }
});

test("resizing during a run changes nothing about it", () => {
  const play = (sizes: Array<[number, number]>) => {
    const game = new Gridfall(seeded(LONG_SEED));
    const surfaces = sizes.map(([width, height]) => new Surface(width, height));
    for (let i = 0; i < 540; i += 1) {
      game.advance(1 / 60, i % 90 < 6 ? 1 : i % 90 > 83 ? -1 : 0);
      game.draw(surfaces[Math.floor(i / 20) % surfaces.length]);
    }
    return { ...game.run.ball, steps: game.run.steps, score: game.run.score };
  };
  assert.deepEqual(
    play([[720, 450]]),
    play([[188, 406], [406, 188], [1280, 720], [1, 1]]),
  );
});

test("the ball's place on screen depends only on height in landscape", () => {
  const ballRow = (width: number, height: number) => {
    const game = new Gridfall(seeded(LONG_SEED));
    for (let i = 0; i < 480; i += 1) game.advance(1 / 60, 0);
    game.draw(new Surface(width, height));
    const { camera, center } = game as unknown as {
      camera: import("../scene/projection.ts").Camera;
      center: import("../scene/projection.ts").Vec3;
    };
    const out = { x: 0, y: 0, depth: 0 };
    camera.project(center.x, center.y, center.z, out);
    return [out.x / width, out.y / height];
  };
  const [x, y] = ballRow(720, 450);
  for (const [width, height] of [[406, 188], [960, 540], [1280, 720]]) {
    const [otherX, otherY] = ballRow(width, height);
    assert.ok(Math.abs(otherX - x) < 1e-9);
    assert.ok(Math.abs(otherY - y) < 1e-9);
  }
});

test("a ball that stops moving ends the run", () => {
  const { frames, game, results } = start();
  frames(4);
  mock.method(game, "advance", () => {});
  frames(2.8);
  assert.equal(results.length, 0);
  frames(0.4);
  assert.deepEqual(results.map((result) => result.reason), ["stuck"]);
});

test("broken numbers end the run and keep the last good score", () => {
  const { frames, game, results } = start();
  frames(13);
  const { score } = game.run;
  assert.ok(score > 0);
  game.run.ball.vs = Number.NaN;
  frames(1);
  assert.deepEqual(results, [{ score, reason: "broken" }]);
});

test("an error while drawing ends the run", () => {
  const { frames, game, results } = start();
  const log = mock.method(console, "error", () => {});
  mock.method(game, "draw", () => {
    throw new Error("test");
  });
  frames(1);
  assert.deepEqual(results.map((result) => result.reason), ["error"]);
  assert.equal(log.mock.callCount(), 1);
});

test("a drawing loop that dies ends the run", () => {
  const { frames, results } = start();
  frames(1);
  for (let i = 0; i < 5; i += 1) {
    now += 1000;
    mock.timers.tick(1000);
  }
  assert.deepEqual(results.map((result) => result.reason), ["stalled"]);
});

test("a device that cannot keep up drops to 30fps, then quits", () => {
  const { session, frames, results } = start();
  assert.equal(session.fps, 60);
  frames(2.2, 40);
  assert.equal(session.fps, 30);
  frames(3, 30);
  assert.equal(results.length, 0);
  frames(6, 12);
  assert.deepEqual(results.map((result) => result.reason), ["slow"]);
});

test("a ten-minute pause changes nothing", () => {
  const { session, frames, game, results, messages, wakes } = start();
  frames(3);
  const { steps } = game.run;
  page.dispatchEvent(new Event("blur"));
  assert.ok(session.paused);
  assert.match(messages.at(-1) ?? "", /PAUSED/);
  for (let i = 0; i < 600; i += 1) {
    now += 1000;
    mock.timers.tick(1000);
  }
  assert.equal(results.length, 0);

  key("keydown", "ArrowLeft");
  key("keyup", "ArrowLeft");
  assert.equal(wakes(), 1);
  frames(1 / 60);
  assert.ok(game.run.steps - steps <= 3);
  frames(1);
  assert.equal(results.length, 0);
});

test("a run ends once, and lets go of the page", () => {
  const { session, frames, results } = start();
  frames(1);
  key("keydown", "Escape");
  key("keydown", "Escape");
  session.end("error");
  page.dispatchEvent(new Event("popstate"));
  assert.deepEqual(results.map((result) => result.reason), ["quit"]);

  const after = new Event("keydown", { cancelable: true });
  page.dispatchEvent(Object.assign(after, { code: "ArrowLeft" }));
  assert.equal(after.defaultPrevented, false);
});

test("steering keys cancel out, and dying waits unless skipped", () => {
  const { frames, game, results } = start();
  frames(2.2);
  key("keydown", "ArrowLeft");
  key("keydown", "KeyD");
  frames(0.5);
  assert.equal(game.run.ball.vx, 0);

  key("keyup", "ArrowLeft");
  while (!game.run.ending) frames(1 / 60);
  key("keydown", "KeyA");
  assert.equal(results.length, 0);
  frames(0.6);
  assert.equal(results.length, 0);
  key("keydown", "Space");
  assert.deepEqual(results.map((result) => result.reason), [game.run.ending]);
});

test("touches steer by which half they are on, and any tap resumes", () => {
  const { session, frames, game, results, messages } = start(LONG_SEED, true);
  const touch = (type: string, pointerId: number, clientX: number) => {
    const event = Object.assign(new Event(type), {
      pointerId,
      clientX,
      pointerType: "touch",
    });
    page.dispatchEvent(event);
  };
  Object.assign(globalThis, { Element: class {} });
  frames(2.2);
  assert.equal(messages[0], "hold left or right to steer");

  touch("pointerdown", 1, 100);
  frames(0.1);
  assert.ok(game.run.ball.vx < 0);
  // Sliding across the middle changes direction without lifting.
  touch("pointermove", 1, 1300);
  frames(0.2);
  assert.ok(game.run.ball.vx > 0);
  touch("pointerup", 1, 1300);

  page.dispatchEvent(new Event("blur"));
  assert.equal(messages.at(-1), "PAUSED · tap to go on");
  touch("pointerdown", 2, 100);
  assert.equal(session.paused, false);
  touch("pointercancel", 2, 100);
  assert.equal(results.length, 0);
});
