import assert from "node:assert/strict";
import { test } from "node:test";
import { Camera } from "./projection.ts";
import { GREEN, Surface } from "./raster.ts";
import { Wallpaper } from "./wallpaper.ts";

const FOV = (48 * Math.PI) / 180;

function projectedAt(width: number, height: number) {
  const camera = new Camera();
  camera.setView(width, height, FOV);
  camera.lookAt({ x: 0, y: 0, z: -1 });
  const out = { x: 0, y: 0, depth: 0 };
  assert.ok(camera.project(1, 1, -10, out));
  return { x: out.x - width / 2, y: out.y - height / 2 };
}

test("landscape sizes frame the scene by height alone", () => {
  const base = projectedAt(720, 450);
  for (const [width, height] of [[406, 188], [960, 540], [1280, 720]]) {
    const point = projectedAt(width, height);
    assert.ok(Math.abs(point.x / height - base.x / 450) < 1e-9);
    assert.ok(Math.abs(point.y / height - base.y / 450) < 1e-9);
  }
});

test("tall sizes keep the width of a 0.75 view", () => {
  const limit = projectedAt(300, 400);
  const phone = projectedAt(188, 406);
  assert.ok(Math.abs(phone.x / 188 - limit.x / 300) < 1e-9);
});

test("the grid is reused once the camera stops, and looks the same", () => {
  const wallpaper = new Wallpaper();
  const surface = new Surface(720, 450);
  wallpaper.resize(720, 450, false);
  wallpaper.pointer.x = 0.7;
  wallpaper.pointer.y = -0.4;
  const frame = () => {
    wallpaper.update(1 / 30);
    wallpaper.draw(surface);
  };

  for (let i = 0; i < 300; i += 1) frame();
  const settled = wallpaper.gridDraws;
  assert.ok(settled < 300);
  for (let i = 0; i < 100; i += 1) frame();
  assert.equal(wallpaper.gridDraws, settled);

  const reused = surface.pixels.slice();
  wallpaper.resize(720, 450, false);
  wallpaper.draw(surface);
  assert.equal(wallpaper.gridDraws, settled + 1);
  assert.deepEqual(surface.pixels, reused);

  wallpaper.pointer.x = 0;
  frame();
  assert.equal(wallpaper.gridDraws, settled + 2);
});

test("lines running off the surface do not wrap around", () => {
  const surface = new Surface(10, 10);
  surface.clear();
  surface.line({ x: 5, y: 5, depth: 1 }, { x: 25, y: 5, depth: 1 });
  assert.equal(surface.pixels.filter((pixel) => pixel === GREEN).length, 5);
});
