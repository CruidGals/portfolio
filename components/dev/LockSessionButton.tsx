"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { useDesktopActions } from "@/components/desktop/DesktopProvider";
import { useDevSession } from "@/components/dev/DevSessionProvider";
import { Pixelated } from "@/components/ui/Pixelated";

export function LockSessionButton() {
  const { lock } = useDevSession();
  const { closeWindow } = useDesktopActions();
  const [locking, setLocking] = useState(false);

  async function lockSession() {
    setLocking(true);

    try {
      await fetch("/api/dev/lock", { method: "POST" });
    } catch {
      setLocking(false);
      return;
    }

    lock();
    closeWindow("dev");
  }

  return (
    <button
      type="button"
      onClick={() => {
        void lockSession();
      }}
      disabled={locking}
      className="inline-flex items-center gap-2 rounded-md border border-[var(--green)] bg-[var(--black)] px-4 py-2.5 text-sm text-[var(--green)] transition-colors hover:bg-[var(--green)] hover:text-[var(--black)] disabled:cursor-wait"
    >
      <Pixelated className="h-4 w-4">
        <Lock />
      </Pixelated>
      {locking ? "locking..." : "lock session"}
    </button>
  );
}
