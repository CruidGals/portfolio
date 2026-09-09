"use client";

import { File, TerminalSquare } from "lucide-react";
import { useDevSession } from "@/components/dev/DevSessionProvider";
import { useDesktop } from "@/components/desktop/DesktopProvider";
import { desktopApps } from "@/lib/workspace";

export function FileDesktop() {
  const { unlocked, status } = useDevSession();
  const { openWindow } = useDesktop();
  const files = desktopApps.filter(
    (file) => !file.requiresDev || (status !== "loading" && unlocked),
  );

  return (
    <nav
      aria-label="Desktop files"
      className="desktop-files"
    >
      {files.map((file) => {
        const Icon = file.icon === "terminal" ? TerminalSquare : File;
        const privileged = file.icon === "terminal";

        return (
          <button
            type="button"
            key={file.id}
            className="desktop-file"
            data-privileged={privileged}
            onClick={() => openWindow(file.id)}
          >
            <Icon className="h-9 w-9" strokeWidth={1.4} aria-hidden="true" />
            <span className="text-xs">{file.name}</span>
          </button>
        );
      })}
    </nav>
  );
}
