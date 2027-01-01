"use client";

import { memo, useEffect, useRef, type RefObject } from "react";
import { useGame, type Stage } from "@/components/gridfall/GameProvider";
import { usePrefersReducedMotion } from "@/components/three/usePrefersReducedMotion";
import { BLACK, PIXEL_SIZE, Surface } from "@/lib/scene/raster";
import { Wallpaper } from "@/lib/scene/wallpaper";
import type { Session } from "@/lib/gridfall/session";

const FPS = 30;
const GAME_FPS = 60;

// After a run, the last frame blinks out a set of rows at a time.
const WIPE_STEPS = 4;
const WIPE_STEP_MS = 50;

/**
 * Runs the wallpaper on a canvas, drawing only while something can be seen.
 * A game run borrows the same canvas and loop, then hands them back.
 */
function startScene(
  canvas: HTMLCanvasElement,
  reduced: boolean,
  ballRef: RefObject<HTMLElement | null>,
) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return null;

  const wallpaper = new Wallpaper();
  const stats = { frames: 0, buffers: 0, gridDraws: 0 };
  let surface: Surface | null = null;
  let raf = 0;
  let lastFrame = 0;
  let covered = true;
  let resized = true;
  let session: Session | null = null;
  let wipeStart = 0;
  let wiped = WIPE_STEPS;
  /** Set from the end of a run until the wallpaper is back. */
  let onBack: (() => void) | null = null;
  let skipping: AbortController | null = null;
  const placed = { x: NaN, y: NaN, radius: NaN };

  const fit = () => {
    resized = false;
    const width = Math.max(1, Math.ceil(window.innerWidth / PIXEL_SIZE));
    const height = Math.max(1, Math.ceil(window.innerHeight / PIXEL_SIZE));
    if (surface?.width === width && surface.height === height) return;

    surface = new Surface(width, height);
    stats.buffers += 1;
    canvas.width = width;
    canvas.height = height;
    // Sized from the buffer, not the window, so pixels are never stretched.
    canvas.style.width = `${width * PIXEL_SIZE}px`;
    canvas.style.height = `${height * PIXEL_SIZE}px`;
    wallpaper.resize(
      width,
      height,
      window.matchMedia("(max-width: 700px)").matches,
    );
  };

  /** Keeps the button over the ball, moving it only when that would show. */
  const placeButton = () => {
    const element = ballRef.current;
    const { x, y, radius } = wallpaper.ballSpot;
    const moved = Math.max(
      Math.abs(x - placed.x),
      Math.abs(y - placed.y),
      Math.abs(radius - placed.radius),
    );
    if (!element || moved * PIXEL_SIZE < 1) return;
    placed.x = x;
    placed.y = y;
    placed.radius = radius;
    element.style.setProperty("--ball-x", `${x * PIXEL_SIZE}px`);
    element.style.setProperty("--ball-y", `${y * PIXEL_SIZE}px`);
    element.style.setProperty("--ball-radius", `${radius * PIXEL_SIZE}px`);
  };

  const finishReturn = () => {
    const done = onBack;
    onBack = null;
    skipping?.abort();
    skipping = null;
    done?.();
  };

  /** Lets a fresh key press or tap cut the way back short. */
  const allowSkip = () => {
    skipping = new AbortController();
    const { signal } = skipping;
    const skip = () => {
      wiped = WIPE_STEPS;
      wallpaper.settle();
      restart();
      finishReturn();
    };
    window.addEventListener(
      "keydown",
      (event) => {
        if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) {
          return;
        }
        // The ball gets focus next, and must not be pressed by the same key.
        event.preventDefault();
        skip();
      },
      { signal },
    );
    // Waits for the click so that it cannot land on whatever comes back, and
    // ignores the click that ended the run.
    let pressed = false;
    window.addEventListener("pointerdown", () => (pressed = true), { signal });
    window.addEventListener("click", () => pressed && skip(), { signal });
  };

  /** Blanks more rows of the last frame. Returns true when all are gone. */
  const wipe = (now: number, target: Surface) => {
    wipeStart ||= now;
    const steps = Math.min(
      WIPE_STEPS,
      Math.floor((now - wipeStart) / WIPE_STEP_MS) + 1,
    );
    if (steps === wiped) return false;
    for (let y = 0; y < target.height; y += 1) {
      if (y % WIPE_STEPS >= steps) continue;
      target.pixels.fill(BLACK, y * target.width, (y + 1) * target.width);
    }
    wiped = steps;
    target.present(ctx);
    stats.frames += 1;
    return wiped === WIPE_STEPS;
  };

  const tick = (now: number) => {
    const once = session ? session.paused : reduced;
    raf = once ? 0 : window.requestAnimationFrame(tick);
    // Some slack so timer jitter does not skip an extra display frame.
    const wait = session
      ? 1000 / session.fps - 3
      : onBack
        ? 1000 / GAME_FPS - 3
        : 1000 / FPS - 1;
    if (!resized && now - lastFrame < wait) return;
    if (resized) fit();
    if (!surface) return;

    if (session) {
      lastFrame = now;
      session.frame(now, surface);
      // The run may have just ended, which starts the wallpaper again.
      if (!session) return;
      surface.present(ctx);
      stats.frames += 1;
      return;
    }

    if (wiped < WIPE_STEPS) {
      if (wipe(now, surface)) wallpaper.dropBall();
      lastFrame = now;
      return;
    }

    if (!reduced) {
      wallpaper.update(
        lastFrame === 0 ? 1 / 60 : Math.min((now - lastFrame) / 1000, 0.1),
      );
      lastFrame = now;
    }
    wallpaper.draw(surface);
    surface.present(ctx);
    stats.frames += 1;
    stats.gridDraws = wallpaper.gridDraws;
    placeButton();
    if (onBack && !wallpaper.settling) finishReturn();
  };

  const sync = () => {
    const run = (session || onBack || !covered) && !document.hidden;
    if (run && !raf) {
      lastFrame = 0;
      raf = window.requestAnimationFrame(tick);
    } else if (!run && raf) {
      window.cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  const onResize = () => {
    resized = true;
    sync();
  };

  const onPointerMove = (event: PointerEvent) => {
    wallpaper.pointer.x = (event.clientX / (window.innerWidth || 1)) * 2 - 1;
    wallpaper.pointer.y = (event.clientY / (window.innerHeight || 1)) * 2 - 1;
  };

  window.addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", sync);
  if (!reduced) {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
  }
  if (process.env.NODE_ENV === "development") {
    Object.assign(window, { __sceneStats: stats });
  }

  const restart = () => {
    window.cancelAnimationFrame(raf);
    raf = 0;
    sync();
  };

  const stage: Stage = {
    setMood(mood) {
      wallpaper.mood = mood;
    },
    play(start, onEnd, back) {
      if (session || onBack) return false;
      session = start((result) => {
        session = null;
        onBack = back;
        if (!reduced) {
          wiped = 0;
          wipeStart = 0;
          allowSkip();
        }
        restart();
        onEnd(result);
      }, sync, wallpaper);
      restart();
      return true;
    },
  };

  return {
    stage,
    setCovered(next: boolean) {
      covered = next;
      sync();
    },
    stop() {
      session?.end("quit");
      finishReturn();
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", sync);
    },
  };
}

/** `covered` means nothing of the wallpaper shows, so it should not run. */
export default memo(function HackerScene({ covered }: { covered: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<ReturnType<typeof startScene>>(null);
  const reduced = usePrefersReducedMotion();
  const { stageRef, ballRef } = useGame();

  useEffect(() => {
    if (!canvasRef.current) return;
    const scene = startScene(canvasRef.current, reduced, ballRef);
    sceneRef.current = scene;
    stageRef.current = scene?.stage ?? null;
    return () => {
      stageRef.current = null;
      scene?.stop();
    };
  }, [ballRef, reduced, stageRef]);

  useEffect(() => {
    sceneRef.current?.setCovered(covered);
  }, [covered, reduced]);

  return <canvas ref={canvasRef} aria-hidden className="scene-canvas" />;
});
