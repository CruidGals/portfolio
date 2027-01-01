import type { Surface } from "../scene/raster.ts";
import type { Wallpaper } from "../scene/wallpaper.ts";
import type { Random } from "./course.ts";
import { Gridfall } from "./game.ts";
import { Watchdog } from "./watchdog.ts";

export type EndReason =
  | "crash"
  | "fall"
  | "quit"
  | "stuck"
  | "broken"
  | "error"
  | "stalled"
  | "slow";

export type RunResult = { score: number; reason: EndReason };

/** Where the session shows its text and says that it is over. */
export type SessionView = {
  /** Whether to word the instructions for touch. */
  touch: boolean;
  score(text: string): void;
  message(text: string): void;
  end(result: RunResult): void;
};

const LEFT = new Set(["ArrowLeft", "KeyA", "KeyQ"]);
const RIGHT = new Set(["ArrowRight", "KeyD", "KeyE"]);
const DEATH_HOLD_SECONDS = 1;
// Someone still steering as they crash has not asked to skip.
const SKIP_AFTER_SECONDS = 0.4;
const HELP_SECONDS = 6;
const KEY_HELP = "← → to steer · esc to quit";
const TOUCH_HELP = "hold left or right to steer";
const STALLED_MS = 3000;
const LONGEST_FRAME = 0.1;

/**
 * One run from start to exit: controls, pausing, messages and safety checks.
 * Every way out goes through `end`, so the page is always put back.
 */
export class Session {
  paused = false;
  private readonly game: Gridfall;
  private readonly view: SessionView;
  /** Asks the page's drawing loop to run again after a pause. */
  private readonly wake: () => void;
  private readonly watchdog = new Watchdog();
  private readonly held = new Set<string>();
  private readonly touches = new Map<number, number>();
  private readonly listeners = new AbortController();
  private readonly stallTimer: ReturnType<typeof setInterval>;
  private lastFrame = 0;
  private aliveAt = performance.now();
  private shownScore = -1;
  private shownMessage = "";
  private goodScore = 0;
  private over = false;

  constructor(
    random: Random,
    reduced: boolean,
    view: SessionView,
    wake: () => void,
    wallpaper?: Wallpaper,
  ) {
    this.game = new Gridfall(random, reduced, wallpaper);
    this.view = view;
    this.wake = wake;
    this.listen();
    // A dead drawing loop cannot notice itself, so a timer watches it.
    this.stallTimer = setInterval(() => {
      if (this.paused) return;
      if (performance.now() - this.aliveAt > STALLED_MS) this.end("stalled");
    }, 1000);
  }

  /** Drawing rate to aim for. Physics runs at the same rate regardless. */
  get fps() {
    return this.watchdog.easedOff ? 30 : 60;
  }

  /** Moves on to `now` and draws. While paused, it only draws. */
  frame(now: number, surface: Surface) {
    if (this.over) return;
    try {
      if (!this.paused) this.advance(now);
      if (this.over) return;
      this.game.draw(surface);
      this.aliveAt = performance.now();
    } catch (error) {
      console.error(error);
      this.end("error");
    }
  }

  /** Stops the run and puts everything back. Safe to call more than once. */
  end(reason: EndReason) {
    if (this.over) return;
    this.over = true;
    clearInterval(this.stallTimer);
    this.listeners.abort();
    this.view.score("");
    this.view.message("");
    this.view.end({ score: this.goodScore, reason });
  }

  private advance(now: number) {
    const seconds = this.lastFrame ? (now - this.lastFrame) / 1000 : 1 / 60;
    this.lastFrame = now;
    const { game } = this;
    const { run } = game;
    game.advance(Math.min(seconds, LONGEST_FRAME), this.steer());
    this.goodScore = run.score;

    if (run.ending === "broken") {
      this.end("broken");
      return;
    }
    if (run.ending) {
      this.message("");
      if (game.afterEnd >= DEATH_HOLD_SECONDS) this.end(run.ending);
      return;
    }
    const fault = this.watchdog.frame(seconds, run.ball.s);
    if (fault) {
      this.end(fault);
      return;
    }
    this.report();
  }

  private report() {
    const { run, speedingUp, warning } = this.game;
    // The steering hint has the space to itself until there is a score.
    const showScore = run.score > 0 || run.time >= HELP_SECONDS;
    if (showScore && run.score !== this.shownScore) {
      this.shownScore = run.score;
      this.view.score(String(run.score));
    }
    if (warning) this.message("!! INSANE !!");
    else if (speedingUp) this.message("SPEED UP");
    else if (run.time < HELP_SECONDS) this.message(this.view.touch ? TOUCH_HELP : KEY_HELP);
    else this.message("");
  }

  private message(text: string) {
    if (text === this.shownMessage) return;
    this.shownMessage = text;
    this.view.message(text);
  }

  private steer() {
    let left = false;
    let right = false;
    for (const code of this.held) {
      if (LEFT.has(code)) left = true;
      else right = true;
    }
    for (const x of this.touches.values()) {
      if (x < window.innerWidth / 2) left = true;
      else right = true;
    }
    return Number(right) - Number(left);
  }

  private pause() {
    if (this.paused || this.over) return;
    this.paused = true;
    this.held.clear();
    this.touches.clear();
    this.message(
      this.view.touch ? "PAUSED · tap to go on" : "PAUSED · steer to go on",
    );
  }

  private resume() {
    if (!this.paused || document.hidden) return;
    this.paused = false;
    this.lastFrame = 0;
    this.aliveAt = performance.now();
    this.wake();
  }

  /** Any key or tap cuts the wait after dying short. */
  private skipHold() {
    const { afterEnd, run } = this.game;
    if (!run.ending) return false;
    if (afterEnd >= SKIP_AFTER_SECONDS) this.end(run.ending);
    return true;
  }

  private listen() {
    const { signal } = this.listeners;
    window.addEventListener(
      "keydown",
      (event) => {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        const steering = LEFT.has(event.code) || RIGHT.has(event.code);
        if (steering || event.code.startsWith("Arrow")) event.preventDefault();
        if (event.code === "Escape") {
          event.preventDefault();
          this.end("quit");
          return;
        }
        if (event.repeat || this.skipHold() || !steering) return;
        this.held.add(event.code);
        this.resume();
      },
      { signal },
    );
    window.addEventListener("keyup", (event) => this.held.delete(event.code), {
      signal,
    });

    window.addEventListener(
      "pointerdown",
      (event) => {
        // Buttons, such as the one that quits, handle their own taps.
        if (event.target instanceof Element && event.target.closest("button")) {
          return;
        }
        if (this.skipHold()) return;
        if (event.pointerType !== "mouse") {
          this.touches.set(event.pointerId, event.clientX);
        }
        this.resume();
      },
      { signal },
    );
    window.addEventListener(
      "pointermove",
      (event) => {
        if (this.touches.has(event.pointerId)) {
          this.touches.set(event.pointerId, event.clientX);
        }
      },
      { signal, passive: true },
    );
    for (const type of ["pointerup", "pointercancel"] as const) {
      window.addEventListener(
        type,
        (event) => this.touches.delete(event.pointerId),
        { signal },
      );
    }

    window.addEventListener("blur", () => this.pause(), { signal });
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) this.pause();
      },
      { signal },
    );
    window.addEventListener("popstate", () => this.end("quit"), { signal });
  }
}
