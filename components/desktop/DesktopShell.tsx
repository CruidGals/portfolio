"use client";

import { useDevSession } from "@/components/dev/DevSessionProvider";
import { AppContent } from "@/components/desktop/AppContent";
import { useDesktopState } from "@/components/desktop/DesktopProvider";
import { DesktopWindow } from "@/components/desktop/DesktopWindow";
import { FileDesktop } from "@/components/desktop/FileDesktop";
import { useGame } from "@/components/gridfall/GameProvider";
import { getWorkspaceApp } from "@/lib/workspace";

export function DesktopShell() {
  const { unlocked } = useDevSession();
  const { order, windows } = useDesktopState();
  const { phase } = useGame();
  const playing = phase === "playing" || phase === "returning";
  const focusedId = order.at(-1) ?? null;

  return (
    <main className="desktop-shell" inert={playing} data-playing={playing}>
      <h1 className="sr-only">Kyle Chiem portfolio desktop</h1>
      <FileDesktop />
      <div className="desktop-windows" aria-live="polite">
        {order.map((id, stackIndex) => {
          const app = getWorkspaceApp(id);
          const windowState = windows[id];
          if (!app || !windowState) return null;
          if (app.requiresDev && !unlocked) return null;

          return (
            <DesktopWindow
              key={id}
              app={app}
              position={windowState.position}
              focused={id === focusedId}
              stackIndex={stackIndex}
            >
              <AppContent id={id} />
            </DesktopWindow>
          );
        })}
      </div>
    </main>
  );
}
