export type Fault = "stuck" | "slow";

const STUCK_SECONDS = 3;
const STUCK_DISTANCE = 1;
const EASE_OFF_FPS = 50;
const EASE_OFF_SECONDS = 2;
const TOO_SLOW_FPS = 15;
const TOO_SLOW_SECONDS = 5;

/** Notices when a run cannot sensibly go on. Paused time is never passed in. */
export class Watchdog {
  /** Set once the device cannot hold 60fps, so drawing drops to 30. */
  easedOff = false;
  private markS = -Infinity;
  private stillFor = 0;
  private belowTarget = 0;
  private tooSlow = 0;

  /** Call once per frame with real seconds passed and distance down the track. */
  frame(seconds: number, s: number): Fault | null {
    if (s - this.markS >= STUCK_DISTANCE) {
      this.markS = s;
      this.stillFor = 0;
    } else {
      this.stillFor += seconds;
      if (this.stillFor >= STUCK_SECONDS) return "stuck";
    }

    if (!this.easedOff) {
      this.belowTarget = this.sustained(
        this.belowTarget,
        seconds,
        EASE_OFF_FPS,
      );
      if (this.belowTarget >= EASE_OFF_SECONDS) this.easedOff = true;
      return null;
    }
    this.tooSlow = this.sustained(this.tooSlow, seconds, TOO_SLOW_FPS);
    return this.tooSlow >= TOO_SLOW_SECONDS ? "slow" : null;
  }

  /** Adds up slow time. Good frames take it back off, so one hiccup is fine. */
  private sustained(total: number, seconds: number, fps: number) {
    return seconds > 1 / fps ? total + seconds : Math.max(0, total - seconds);
  }
}
