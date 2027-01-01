"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useGame } from "@/components/gridfall/GameProvider";
import { highScore } from "@/lib/gridfall/high-score";
import type { EndReason } from "@/lib/gridfall/session";

const FAULTS: Partial<Record<EndReason, string>> = {
  stuck: "run ended: ball stuck",
  slow: "run ended: too slow on this device",
  broken: "run ended: something broke",
  error: "run ended: something broke",
  stalled: "run ended: something broke",
};

/** The wallpaper's ball as a button, with the scores below it. */
export function BallButton() {
  const { phase, lastRun, play, setHovered, ballRef } = useGame();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const best = useSyncExternalStore(
    highScore.subscribe,
    () => highScore.get(),
    () => 0,
  );
  const away = phase === "playing" || phase === "returning";
  const wasAway = useRef(false);

  useEffect(() => {
    if (wasAway.current && !away && document.activeElement === document.body) {
      buttonRef.current?.focus({ preventScroll: true });
    }
    wasAway.current = away;
  }, [away]);

  const fault = lastRun ? FAULTS[lastRun.reason] : undefined;

  return (
    <div ref={ballRef} className="ball-layer" hidden={away}>
      <button
        ref={buttonRef}
        type="button"
        className="ball-button"
        aria-label="Play the ball game"
        onClick={() => void play()}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={(event) => {
          if (event.currentTarget.matches(":focus-visible")) setHovered(true);
        }}
        onBlur={() => setHovered(false)}
      />
      {best > 0 || lastRun ? (
        <div className="score-panel" role="status">
          <dl>
            <div>
              <dt className={lastRun?.isRecord ? "blink" : undefined}>
                {lastRun?.isRecord ? "NEW HIGH SCORE" : "HIGH SCORE"}
              </dt>
              <dd>{best}</dd>
            </div>
            {lastRun ? (
              <div>
                <dt>last run</dt>
                <dd>{lastRun.score}</dd>
              </div>
            ) : null}
          </dl>
          {fault ? <p>{fault}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
