"use client";

import { useGame } from "@/components/gridfall/GameProvider";

/** The score and messages over a run. The session fills in the text itself. */
export function GameHud() {
  const { phase, quit, scoreRef, messageRef } = useGame();

  return (
    <div
      className="game-hud"
      hidden={phase !== "playing"}
      // Holding a finger down to steer must not open a menu.
      onContextMenu={(event) => event.preventDefault()}
    >
      <p ref={scoreRef} className="game-score" />
      <p ref={messageRef} className="game-message" role="status" />
      <button
        type="button"
        className="game-quit window-close"
        aria-label="Quit the game"
        onClick={quit}
      >
        X
      </button>
    </div>
  );
}
