import type { ReactNode } from "react";
import { TerminalChrome } from "@/components/ui/TerminalChrome";

type PageShellProps = {
  path: string;
  title: string;
  children: ReactNode;
};

export function PageShell({ path, title, children }: PageShellProps) {
  return (
    <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <section className="panel overflow-hidden">
        <TerminalChrome
          className="text-xs text-[var(--text-dim)]"
          closeHref="/desktop"
        >
          {path} — {title}
        </TerminalChrome>
        <div className="p-5 sm:p-8">{children}</div>
      </section>
    </main>
  );
}
