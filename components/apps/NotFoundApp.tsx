"use client";

import { usePathname } from "next/navigation";
import { Home } from "lucide-react";
import { useDesktopActions } from "@/components/desktop/DesktopProvider";
import { desktopApps } from "@/lib/workspace";
import { profile } from "@/lib/profile";
import { Pixelated } from "@/components/ui/Pixelated";

export function NotFoundApp() {
  const pathname = usePathname();
  const { openWindow } = useDesktopActions();

  return (
    <>
      <p className="mb-2 text-xs text-[var(--green)]">
        <span className="text-[var(--green)]">{profile.prompt}</span>
        :~$ cat {pathname}
        <span className="blink">_</span>
      </p>
      <p className="mb-3 text-xs uppercase tracking-widest text-[var(--green)]">
        exit code: 1
      </p>
      <h1 className="mb-3 text-2xl font-semibold text-[var(--green)]">
        404 — no such file
      </h1>
      <p className="mb-8 max-w-xl text-sm leading-6 text-[var(--green)]">
        ENOENT: the path you requested is not on this filesystem. Open a known
        file from the desktop or choose one below.
      </p>

      <button
        type="button"
        className="mb-8 inline-flex items-center gap-2 rounded border border-[var(--green)] px-3 py-2 text-sm text-[var(--green)] transition-colors hover:bg-[var(--green)] hover:text-[var(--black)]"
        onClick={() => openWindow("boot")}
      >
        <Pixelated className="h-4 w-4">
          <Home />
        </Pixelated>
        cd ~
      </button>

      <ul className="flex flex-wrap gap-3 text-sm text-[var(--green)]">
        {desktopApps
          .filter((app) => !app.requiresDev)
          .map((app) => (
            <li key={app.id}>
              <button
                type="button"
                className="nav-link underline-offset-4 hover:underline"
                onClick={() => openWindow(app.id)}
              >
                ./{app.name}
              </button>
            </li>
          ))}
      </ul>
    </>
  );
}
