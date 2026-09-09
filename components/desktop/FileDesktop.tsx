"use client";

import Link from "next/link";
import { useMemo } from "react";
import { File, TerminalSquare } from "lucide-react";
import { useDevSession } from "@/components/dev/DevSessionProvider";
import { workspaceFiles } from "@/lib/workspace";

export function FileDesktop() {
  const { unlocked } = useDevSession();

  const files = useMemo(
    () => workspaceFiles.filter((file) => !file.requiresDev || unlocked),
    [unlocked],
  );

  return (
    <nav
      aria-label="Desktop files"
      className="grid grid-cols-3 justify-items-center gap-2 sm:flex sm:flex-col sm:items-start sm:gap-3"
    >
      {files.map((file) => {
        const Icon = file.icon === "terminal" ? TerminalSquare : File;
        const privileged = file.icon === "terminal";

        return (
          <Link
            key={file.id}
            href={file.href}
            className={`flex w-full max-w-24 flex-col items-center gap-2 rounded-sm px-2 py-3 text-center transition-colors hover:bg-[var(--select)] focus-visible:bg-[var(--select)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] sm:w-28 ${
              privileged
                ? "text-[var(--accent-hot)] hover:text-[var(--accent-hot)]"
                : "text-[var(--text-dim)] hover:text-[var(--accent)]"
            }`}
          >
            <Icon className="h-8 w-8" strokeWidth={1.5} aria-hidden="true" />
            <span className="text-xs">{file.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
