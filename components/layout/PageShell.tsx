import type { ReactNode } from "react";

type PageShellProps = {
  path: string;
  title: string;
  children: ReactNode;
};

export function PageShell({ path, title, children }: PageShellProps) {
  return (
    <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <section className="panel overflow-hidden">
        <div className="terminal-chrome text-xs text-[var(--text-dim)]">
          <span className="dot bg-[#ff5f56]" />
          <span className="dot bg-[#ffbd2e]" />
          <span className="dot bg-[#27c93f]" />
          <span className="ml-3 truncate">
            {path} — {title}
          </span>
        </div>
        <div className="p-5 sm:p-8">{children}</div>
      </section>
    </main>
  );
}
