"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { useDesktopActions } from "@/components/desktop/DesktopProvider";
import type { BallMood, Wallpaper } from "@/lib/scene/wallpaper";
import { highScore } from "@/lib/gridfall/high-score";
import type { RunResult, Session, SessionView } from "@/lib/gridfall/session";

const LOAD_TIMEOUT_MS = 8000;
/** Matches the fade of the icons and windows in globals.css. */
const FADE_MS = 200;
/** The desktop comes back by then even if the way back to it fails. */
const RETURN_LIMIT_MS = 1500;

export type GamePhase = "idle" | "loading" | "playing" | "returning";

type LastRun = RunResult & { isRecord: boolean };

/** Makes the session for a run, once the canvas is ready to show it. */
type StartSession = (
  end: SessionView["end"],
  wake: () => void,
  wallpaper: Wallpaper,
) => Session;

/** The canvas that draws the wallpaper, which a run borrows. */
export type Stage = {
  /**
   * Returns false if it cannot take a run right now. `onEnd` is called when
   * the run is over, and `onBack` once the wallpaper has returned.
   */
  play(
    start: StartSession,
    onEnd: (result: RunResult) => void,
    onBack: () => void,
  ): boolean;
  setMood(mood: BallMood): void;
};

type GameContextValue = {
  phase: GamePhase;
  lastRun: LastRun | null;
  /** Resolves to false if the game could not start. */
  play: () => Promise<boolean>;
  /** Call as the pointer or focus reaches and leaves the ball. */
  setHovered: (hovered: boolean) => void;
  quit: () => void;
  stageRef: RefObject<Stage | null>;
  ballRef: RefObject<HTMLDivElement | null>;
  scoreRef: RefObject<HTMLParagraphElement | null>;
  messageRef: RefObject<HTMLParagraphElement | null>;
};

const GameContext = createContext<GameContextValue | null>(null);

function fetchGame() {
  return Promise.all([
    import("@/lib/gridfall/session"),
    import("@/lib/gridfall/course"),
  ]);
}

function loadGame() {
  return Promise.race([
    fetchGame(),
    new Promise<never>((_, reject) => {
      window.setTimeout(
        () => reject(new Error("The game took too long to load.")),
        LOAD_TIMEOUT_MS,
      );
    }),
  ]);
}

export function GameProvider({ children }: { children: ReactNode }) {
  const { closeAllWindows } = useDesktopActions();
  const [phase, setPhase] = useState<GamePhase>("idle");
  const [lastRun, setLastRun] = useState<LastRun | null>(null);
  const busyRef = useRef(false);
  const stageRef = useRef<Stage | null>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<Session | null>(null);
  const scoreRef = useRef<HTMLParagraphElement>(null);
  const messageRef = useRef<HTMLParagraphElement>(null);

  const play = useCallback(async () => {
    if (busyRef.current) return true;
    busyRef.current = true;
    setPhase("loading");
    stageRef.current?.setMood("loading");

    let returnTimer = 0;
    const stop = () => {
      busyRef.current = false;
      sessionRef.current = null;
      stageRef.current?.setMood("idle");
      setPhase("idle");
    };

    try {
      const [{ Session }, { seeded }] = await loadGame();
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const started = stageRef.current?.play(
        (end, wake, wallpaper) => {
          const session = new Session(
            seeded(Math.floor(Math.random() * 2 ** 32)),
            reduced,
            {
              touch: window.matchMedia("(pointer: coarse)").matches,
              // Written straight to the page, so nothing re-renders in play.
              score: (text) => {
                const element = scoreRef.current;
                if (!element) return;
                element.textContent = text;
                if (reduced || !Number(text)) return;
                element.animate(
                  { transform: ["scale(2)", "scale(1)"] },
                  { duration: 1000, easing: "steps(4, end)" },
                );
              },
              message: (text) => {
                if (messageRef.current) messageRef.current.textContent = text;
              },
              end,
            },
            wake,
            wallpaper,
          );
          sessionRef.current = session;
          return session;
        },
        (result) => {
          const isRecord = highScore.record(result.score);
          setLastRun({ ...result, isRecord });
          setPhase("returning");
          returnTimer = window.setTimeout(stop, RETURN_LIMIT_MS);
        },
        () => {
          window.clearTimeout(returnTimer);
          stop();
        },
      );
      if (!started) {
        stop();
        return false;
      }
      setPhase("playing");
      // They fade out first, along with the icons.
      window.setTimeout(closeAllWindows, reduced ? 0 : FADE_MS);
      return true;
    } catch (error) {
      console.error(error);
      stop();
      return false;
    }
  }, [closeAllWindows]);

  const setHovered = useCallback((hovered: boolean) => {
    if (busyRef.current) return;
    stageRef.current?.setMood(hovered ? "hover" : "idle");
    // A failed download is reported when the ball is clicked, not here.
    if (hovered) fetchGame().catch(() => {});
  }, []);

  const quit = useCallback(() => sessionRef.current?.end("quit"), []);

  const value = useMemo<GameContextValue>(
    () => ({
      phase,
      lastRun,
      play,
      setHovered,
      quit,
      stageRef,
      ballRef,
      scoreRef,
      messageRef,
    }),
    [lastRun, phase, play, quit, setHovered],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const value = useContext(GameContext);
  if (!value) throw new Error("useGame must be used within GameProvider");
  return value;
}
