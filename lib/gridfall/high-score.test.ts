import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

const KEY = "portfolio.gridfall.v1";
let loads = 0;

/** Loads the module afresh, as a new page would. */
async function open(storage: unknown) {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: storage,
  });
  loads += 1;
  const file: typeof import("./high-score.ts") = await import(
    `./high-score.ts?page=${loads}`
  );
  return file.highScore;
}

function storageWith(saved?: string) {
  const items = new Map(saved === undefined ? [] : [[KEY, saved]]);
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "localStorage");
});

test("a better score is saved, and a worse one is not", async () => {
  const storage = storageWith();
  const first = await open(storage);
  assert.equal(first.get(), 0);
  assert.equal(first.record(0), false);
  assert.equal(first.record(12), true);
  assert.equal(first.record(12), false);
  assert.equal(first.record(5), false);
  assert.equal((await open(storage)).get(), 12);
});

test("a better score from another tab is kept", async () => {
  const storage = storageWith();
  const here = await open(storage);
  here.record(5);
  (await open(storage)).record(30);
  assert.equal(here.record(9), false);
  assert.equal(here.get(), 30);
});

test("damaged or blocked storage counts as no score", async () => {
  for (const saved of ["", "{", "null", '{"best":"9"}', '{"best":-4}']) {
    assert.equal((await open(storageWith(saved))).get(), 0);
  }
  const blocked = () => {
    throw new Error("blocked");
  };
  const score = await open({ getItem: blocked, setItem: blocked });
  assert.equal(score.record(7), true);
  assert.equal(score.get(), 7);
});
