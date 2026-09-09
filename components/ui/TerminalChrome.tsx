import type { ReactNode } from "react";

type TerminalChromeProps = {
  children: ReactNode;
  className?: string;
};

export function TerminalChrome({ children, className }: TerminalChromeProps) {
  return (
    <div className={`terminal-chrome ${className ?? ""}`}>
      <span className="min-w-0 truncate">{children}</span>
    </div>
  );
}
