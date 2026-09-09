import Link from "next/link";
import { X } from "lucide-react";
import type { ReactNode } from "react";

type TerminalChromeProps = {
  children: ReactNode;
  className?: string;
  closeHref?: string;
};

export function TerminalChrome({
  children,
  className,
  closeHref,
}: TerminalChromeProps) {
  return (
    <div className={`terminal-chrome ${className ?? ""}`}>
      <span className="min-w-0 truncate">{children}</span>
      {closeHref ? (
        <Link
          href={closeHref}
          className="chrome-close -mr-1 rounded-sm p-1 transition-colors hover:text-[var(--danger)] focus-visible:text-[var(--danger)] focus-visible:outline-none"
          aria-label="Close window"
        >
          <X className="h-3.5 w-3.5" strokeWidth={2.25} />
        </Link>
      ) : null}
    </div>
  );
}
