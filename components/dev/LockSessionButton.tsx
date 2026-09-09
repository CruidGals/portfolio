"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Lock } from "lucide-react";
import { useDevSession } from "@/components/dev/DevSessionProvider";

export function LockSessionButton() {
  const router = useRouter();
  const { lock } = useDevSession();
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
    router.push("/");
  }

  return (
    <button
      type="button"
      onClick={() => {
        void lockSession();
      }}
      disabled={locking}
      className="inline-flex items-center gap-2 rounded-md border border-[var(--accent-dim)] bg-[var(--accent-dim)]/20 px-4 py-2.5 text-sm text-[var(--accent)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-dim)]/30 disabled:cursor-wait disabled:opacity-60"
    >
      <Lock className="h-4 w-4" aria-hidden="true" />
      {locking ? "locking..." : "lock session"}
    </button>
  );
}
