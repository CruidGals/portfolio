"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  useDesktopActions,
  useDesktopState,
} from "@/components/desktop/DesktopProvider";
import { Typewriter } from "@/components/ui/Typewriter";
import { useDevSession } from "@/components/dev/DevSessionProvider";
import {
  BOOT_LINES,
  COMMAND_NAMES,
  runCommand,
  sudoDeniedOutput,
  sudoGrantedOutput,
} from "@/components/home/commands";
import { useGame } from "@/components/gridfall/GameProvider";
import { profile } from "@/lib/profile";

type LogItem = {
  id: string;
  node: ReactNode;
};

const linkClass =
  "text-[var(--green)] underline decoration-[var(--green)] underline-offset-4 hover:no-underline";

function PromptEcho({ command }: { command: string }) {
  return (
    <p className="flex flex-wrap gap-x-2">
      <span className="shrink-0 text-[var(--green)]">
        {profile.prompt}:~$
      </span>
      <span>{command}</span>
    </p>
  );
}

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function Terminal() {
  const { openByHref } = useDesktopActions();
  const { order } = useDesktopState();
  const { unlock } = useDevSession();
  const { play } = useGame();
  const focused = order.at(-1) === "boot";
  const inputRef = useRef<HTMLInputElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const draftRef = useRef("");
  const skipRef = useRef(false);
  const idPrefix = useId();
  const seq = useRef(0);

  const [bootLines, setBootLines] = useState<string[]>([]);
  const [showIntro, setShowIntro] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [ready, setReady] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [log, setLog] = useState<LogItem[]>([]);
  const [input, setInput] = useState("");
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState<number | null>(null);
  const [passwordMode, setPasswordMode] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  const nextId = useCallback(() => {
    seq.current += 1;
    return `${idPrefix}-${seq.current}`;
  }, [idPrefix]);

  const skipBoot = useCallback(() => {
    skipRef.current = true;
    setBootLines([...BOOT_LINES]);
    setShowIntro(true);
    setIntroDone(true);
    setReady(true);
    setSkipped(true);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) {
      skipRef.current = true;
      const timer = window.setTimeout(() => {
        setBootLines([...BOOT_LINES]);
        setShowIntro(true);
        setIntroDone(true);
        setReady(true);
        setSkipped(true);
      }, 0);
      return () => window.clearTimeout(timer);
    }

    let cancelled = false;
    let timer = 0;

    const run = async () => {
      for (let i = 0; i < BOOT_LINES.length; i += 1) {
        await new Promise<void>((resolve) => {
          timer = window.setTimeout(resolve, i === 0 ? 180 : 120);
        });
        if (cancelled || skipRef.current) return;
        setBootLines((prev) => [...prev, BOOT_LINES[i]]);
      }
      await new Promise<void>((resolve) => {
        timer = window.setTimeout(resolve, 160);
      });
      if (cancelled || skipRef.current) return;
      setShowIntro(true);
    };

    void run();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (ready || !focused) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter") {
        event.preventDefault();
        skipBoot();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focused, ready, skipBoot]);

  useEffect(() => {
    if (!ready || !focused) return;
    inputRef.current?.focus();
  }, [focused, ready, passwordMode]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (viewport) {
      viewport.scrollTop = viewport.scrollHeight;
    }
  }, [bootLines, showIntro, introDone, log, ready, passwordMode]);

  const submitPassword = async (secret: string) => {
    setUnlocking(true);
    setInput("");
    setHistIdx(null);

    let granted = false;

    try {
      const response = await fetch("/api/dev/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret }),
      });
      granted = response.ok;
    } catch {
      granted = false;
    }

    setLog((prev) => [
      ...prev,
      {
        id: nextId(),
        node: granted ? sudoGrantedOutput() : sudoDeniedOutput(),
      },
    ]);
    setPasswordMode(false);
    setUnlocking(false);

    if (granted) {
      unlock();
      openByHref("/dev");
    }
  };

  const submit = (raw: string) => {
    if (unlocking) {
      return;
    }

    if (passwordMode) {
      void submitPassword(raw);
      return;
    }

    const value = raw.trimEnd();
    if (!value.trim()) {
      setLog((prev) => [...prev, { id: nextId(), node: <PromptEcho command="" /> }]);
      setInput("");
      setHistIdx(null);
      return;
    }

    const result = runCommand(value);
    setCmdHistory((prev) => [...prev, value]);
    setHistIdx(null);
    draftRef.current = "";
    setInput("");

    if (result.type === "clear") {
      setLog([]);
      return;
    }

    if (result.type === "navigate") {
      setLog((prev) => [
        ...prev,
        { id: nextId(), node: <PromptEcho command={value} /> },
      ]);
      openByHref(result.href);
      return;
    }

    if (result.type === "play") {
      setLog((prev) => [
        ...prev,
        { id: nextId(), node: <PromptEcho command={value} /> },
      ]);
      void play().then((started) => {
        if (started) return;
        setLog((prev) => [
          ...prev,
          { id: nextId(), node: <p>play: could not load the game, try again</p> },
        ]);
      });
      return;
    }

    if (result.type === "sudo-prompt") {
      setLog((prev) => [
        ...prev,
        { id: nextId(), node: <PromptEcho command={value} /> },
      ]);
      setPasswordMode(true);
      return;
    }

    setLog((prev) => [
      ...prev,
      {
        id: nextId(),
        node: (
          <div className="space-y-2">
            <PromptEcho command={value} />
            {result.node}
          </div>
        ),
      },
    ]);
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!ready || unlocking) return;
    submit(input);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (passwordMode || unlocking) {
      if (event.key === "c" && event.ctrlKey) {
        event.preventDefault();
        setPasswordMode(false);
        setUnlocking(false);
        setInput("");
        setHistIdx(null);
        setLog((prev) => [
          ...prev,
          {
            id: nextId(),
            node: (
              <p className="text-[var(--green)]">
                [sudo] password for {profile.prompt}: ^C
              </p>
            ),
          },
        ]);
      }

      if (
        event.key === "Tab" ||
        event.key === "ArrowUp" ||
        event.key === "ArrowDown" ||
        (event.key === "l" && event.ctrlKey)
      ) {
        event.preventDefault();
      }

      return;
    }

    if (event.key === "l" && event.ctrlKey) {
      event.preventDefault();
      setLog([]);
      return;
    }

    if (event.key === "c" && event.ctrlKey) {
      event.preventDefault();
      if (input) {
        setLog((prev) => [
          ...prev,
          { id: nextId(), node: <PromptEcho command={`${input}^C`} /> },
        ]);
        setInput("");
        setHistIdx(null);
      }
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (cmdHistory.length === 0) return;
      if (histIdx === null) {
        draftRef.current = input;
        const idx = cmdHistory.length - 1;
        setHistIdx(idx);
        setInput(cmdHistory[idx] ?? "");
        return;
      }
      const idx = Math.max(0, histIdx - 1);
      setHistIdx(idx);
      setInput(cmdHistory[idx] ?? "");
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (histIdx === null) return;
      if (histIdx >= cmdHistory.length - 1) {
        setHistIdx(null);
        setInput(draftRef.current);
        return;
      }
      const idx = histIdx + 1;
      setHistIdx(idx);
      setInput(cmdHistory[idx] ?? "");
      return;
    }

    if (event.key === "Tab") {
      event.preventDefault();
      const token = input.trim();
      if (!token || input.includes(" ")) {
        if (token.toLowerCase() === "cat" || token.toLowerCase().startsWith("cat ")) {
          setInput("cat about.txt");
        }
        return;
      }
      const matches = COMMAND_NAMES.filter((name) =>
        name.startsWith(token.toLowerCase()),
      );
      if (matches.length === 1) {
        setInput(matches[0] === "cat" ? "cat " : matches[0]);
      } else if (matches.length > 1) {
        setLog((prev) => [
          ...prev,
          {
            id: nextId(),
            node: (
              <p className="text-[var(--green)]">{matches.join("    ")}</p>
            ),
          },
        ]);
      }
    }
  };

  return (
    <div
      className="flex min-h-[320px] flex-1 border border-[var(--green)] bg-[var(--black)] p-3 sm:min-h-[380px] sm:p-5"
      onClick={() => inputRef.current?.focus()}
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col text-xs leading-6 sm:text-sm sm:leading-7">
        <div
          ref={viewportRef}
          className="min-h-0 flex-1 overflow-y-auto [overflow-anchor:none]"
          aria-live="polite"
        >
          {bootLines.map((line) => (
            <p key={line} className="flex gap-3">
              <span className="text-[var(--green)]">[  OK  ]</span>
              <span className="text-[var(--green)]">{line}</span>
            </p>
          ))}

          {showIntro ? (
            <div className="mt-4 space-y-3">
              <p className="text-[var(--green)]">
                last login: tty1 on {profile.handle}
              </p>
              <p className="text-[var(--green)]">{profile.name}</p>
              <p className="text-[var(--green)]">
                {profile.title} · {profile.headline}
              </p>
              <p className="max-w-3xl text-[var(--green)]">
                {skipped ? (
                  profile.summary
                ) : (
                  <Typewriter
                    text={profile.summary}
                    cursor
                    onDone={() => {
                      setIntroDone(true);
                      setReady(true);
                    }}
                  />
                )}
              </p>
              {introDone ? (
                <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1">
                  <button
                    type="button"
                    className={linkClass}
                    onClick={() => openByHref("/about")}
                  >
                    ./about
                  </button>
                  <button
                    type="button"
                    className={linkClass}
                    onClick={() => openByHref("/experience")}
                  >
                    ./experience
                  </button>
                  <button
                    type="button"
                    className={linkClass}
                    onClick={() => openByHref("/projects")}
                  >
                    ./projects
                  </button>
                  <button
                    type="button"
                    className={linkClass}
                    onClick={() => openByHref("/skills")}
                  >
                    ./skills
                  </button>
                  <button
                    type="button"
                    className={linkClass}
                    onClick={() => openByHref("/blog")}
                  >
                    ./blog
                  </button>
                </div>
              ) : null}
              {ready ? (
                <p className="text-[var(--green)]">
                  type `help` to list commands
                </p>
              ) : (
                <button
                  type="button"
                  className="text-left text-[var(--green)] underline-offset-4 hover:underline"
                  onClick={skipBoot}
                >
                  esc skips boot
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              className="mt-3 text-left text-[var(--green)] underline-offset-4 hover:underline"
              onClick={skipBoot}
            >
              skipping init… press esc
            </button>
          )}

          <div className="mt-4 space-y-3">
            {log.map((item) => (
              <div key={item.id}>{item.node}</div>
            ))}
          </div>
        </div>

        <form
          onSubmit={onSubmit}
          className="mt-3 flex shrink-0 flex-wrap items-center gap-2 border-t border-[var(--green)] pt-3"
        >
          <label htmlFor="terminal-input" className="sr-only">
            {passwordMode ? "sudo password" : "terminal command"}
          </label>
          <span className="shrink-0 text-[var(--green)]">
            {passwordMode
              ? `[sudo] password for ${profile.prompt}:`
              : `${profile.prompt}:~$`}
          </span>
          <input
            id="terminal-input"
            ref={inputRef}
            type={passwordMode ? "password" : "text"}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onKeyDown}
            disabled={!ready || unlocking}
            autoComplete={passwordMode ? "new-password" : "off"}
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-base text-[var(--green)] caret-[var(--green)] outline-none disabled:cursor-default sm:text-sm"
            aria-label={passwordMode ? "sudo password" : "terminal command"}
          />
          {ready ? (
            <span className="blink pointer-events-none hidden text-[var(--green)] sm:inline">
              _
            </span>
          ) : null}
        </form>
      </div>
    </div>
  );
}
