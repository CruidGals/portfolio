import assert from "node:assert/strict";
import { test } from "node:test";
import { GREEN, Surface } from "../scene/raster.ts";
import { Wallpaper } from "../scene/wallpaper.ts";
import { seeded } from "./course.ts";
import { belowMouth } from "./entrance.ts";
import { Gridfall } from "./game.ts";

function desktop(width: number, height: number) {
  const wallpaper = new Wallpaper();
  wallpaper.resize(width, height, width < 350);
  wallpaper.pointer.x = 0.7;
  wallpaper.pointer.y = -0.3;
  for (let i = 0; i < 90; i += 1) wallpaper.update(1 / 30);
  return wallpaper;
}

/** Share of lit pixels in `a` with no lit pixel within one of them in `b`. */
function strays(a: Surface, b: Surface) {
  let lit = 0;
  let missing = 0;
  for (let y = 1; y < a.height - 1; y += 1) {
    for (let x = 1; x < a.width - 1; x += 1) {
      if (a.pixels[y * a.width + x] !== GREEN) continue;
      lit += 1;
      let found = false;
      for (let near = 0; near < 9 && !found; near += 1) {
        const row = y - 1 + Math.floor(near / 3);
        found = b.pixels[row * b.width + x - 1 + (near % 3)] === GREEN;
      }
      if (!found) missing += 1;
    }
  }
  return missing / lit;
}

test("the game's first frame matches the wallpaper it came from", () => {
  for (const [width, height] of [[720, 450], [188, 406], [406, 188]]) {
    const wallpaper = desktop(width, height);
    const before = new Surface(width, height);
    const after = new Surface(width, height);
    wallpaper.draw(before);
    new Gridfall(seeded(1), false, wallpaper).draw(after);
    assert.ok(strays(before, after) < 0.02);
    assert.ok(strays(after, before) < 0.01);
  }
});

test("starting from the wallpaper does not change the run", () => {
  const fromDesktop = new Gridfall(seeded(72), false, desktop(720, 450));
  const plain = new Gridfall(seeded(72));
  const surface = new Surface(188, 112);
  for (let i = 0; i < 300; i += 1) {
    const steer = i % 90 < 5 ? 1 : i % 90 > 84 ? -1 : 0;
    fromDesktop.advance(1 / 60, steer);
    fromDesktop.draw(surface);
    plain.advance(1 / 60, steer);
  }
  assert.deepEqual(fromDesktop.run.ball, plain.run.ball);

  // By now the entrance is over, so the picture is the same too, once the two
  // balls are turned the same way. One kept the wallpaper ball's rotation.
  const other = new Surface(188, 112);
  Object.assign(plain, {
    ballShape: (fromDesktop as unknown as { ballShape: unknown }).ballShape,
  });
  plain.draw(other);
  fromDesktop.draw(surface);
  assert.ok(strays(surface, other) < 0.01);
});

test("with less motion, a run starts as the ball lands", () => {
  const game = new Gridfall(seeded(1), true, desktop(720, 450));
  assert.ok(game.run.time > 1.6 && game.run.time < 1.75);
  game.draw(new Surface(188, 112));
});

test("shapes are cut at the mouth of the shaft", () => {
  const wall = [[0, -50, 0], [1, -50, 0], [1, 50, 0], [0, 50, 0]] as const;
  const cut = belowMouth(wall, [0, 0, 0]);
  assert.equal(cut.length, 4);
  assert.equal(Math.min(...cut.map(([, y]) => y)), -50);
  const tops = cut.map(([, y]) => y).filter((y) => y > -50);
  assert.equal(tops.length, 2);
  assert.ok(Math.abs(tops[0] - tops[1]) < 1e-9 && tops[0] < 50);
});
