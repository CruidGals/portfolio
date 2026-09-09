"use client";

import { useEffect, useState } from "react";
import { LockSessionButton } from "@/components/dev/LockSessionButton";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { TerminalChrome } from "@/components/ui/TerminalChrome";
import {
  formatMessageTimestamp,
  messageFileName,
  type ContactMessageResult,
} from "@/lib/contact-messages";

type LoadState =
  | { state: "loading" }
  | { state: "loaded"; result: ContactMessageResult }
  | { state: "failed" };

export function DevApp() {
  const [loadState, setLoadState] = useState<LoadState>({ state: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    void fetch("/api/dev/messages", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load messages");
        return (await response.json()) as ContactMessageResult;
      })
      .then((result) => setLoadState({ state: "loaded", result }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setLoadState({ state: "failed" });
      });

    return () => controller.abort();
  }, []);

  const result =
    loadState.state === "loaded" ? loadState.result : undefined;

  return (
    <div className="space-y-10">
      <section>
        <SectionHeader>session</SectionHeader>
        <p className="mb-6 text-sm text-[var(--text-dim)]">
          <span className="text-[var(--accent)]">$</span> sudo -s
          <span className="blink">_</span>
        </p>
        <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-mute)]">
          tty1 · root
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-[var(--accent)] sm:text-4xl">
          /dev
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-dim)]">
          privileged inbox. browser session only — lock to drop the cookie.
        </p>
        <div className="mt-6">
          <LockSessionButton />
        </div>
      </section>

      <section>
        <SectionHeader>form-response</SectionHeader>
        {loadState.state === "loading" ? (
          <p className="text-sm text-[var(--text-mute)]">
            reading form-response...
          </p>
        ) : loadState.state === "failed" || result?.error ? (
          <p className="text-sm text-[var(--danger)]">
            {result?.error === "unavailable"
              ? "contact store is not configured."
              : "failed to read form-response."}
          </p>
        ) : result && result.messages.length === 0 ? (
          <div className="rounded-lg border border-[var(--line)] bg-[var(--bg-forest-deep)]/60 p-5 text-sm leading-7">
            <p className="text-[var(--text-mute)]">
              $ select * from form-response
            </p>
            <p className="text-[var(--danger)]">0 rows</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {result?.messages.map((entry) => (
              <article
                key={entry.id}
                className="overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--panel-elevated)]"
              >
                <TerminalChrome className="text-[10px] text-[var(--text-dim)] sm:text-xs">
                  {messageFileName(entry.id)}
                </TerminalChrome>
                <div className="grid gap-3 p-4 sm:p-5">
                  <header className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-[var(--text)]">
                        {entry.name}
                      </h2>
                      <p className="mt-1 break-all text-sm text-[var(--accent)]">
                        {entry.email}
                      </p>
                    </div>
                    <p className="shrink-0 text-xs text-[var(--text-mute)] sm:text-sm">
                      {formatMessageTimestamp(entry.timestamp)}
                    </p>
                  </header>
                  <p className="whitespace-pre-wrap text-sm leading-7 text-[var(--text)]">
                    {entry.message}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
