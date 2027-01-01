import assert from "node:assert/strict";
import { test } from "node:test";
import { Camera } from "./projection.ts";
import { GREEN, Surface } from "./raster.ts";
import { Solid } from "./solid.ts";

test("lines crossing the whole screen have no gaps", () => {
  for (const [width, height] of [[188, 406], [384, 512], [720, 450]]) {
    const surface = new Surface(width, height);
    const solid = new Solid(surface, new Camera());
    for (let i = 0; i < 200; i += 1) {
      solid.begin();
      solid.startBall(5, 0.5);
      const y = 20.5;
      solid.line(
        { x: -50.3 - i * 7.31, y, depth: 5 },
        { x: width + 80.7 + i * 3.77, y, depth: 5 },
      );
      solid.finish();
      const drawn = surface.pixels.filter((pixel) => pixel === GREEN).length;
      assert.equal(drawn, width);
    }
  }
});
