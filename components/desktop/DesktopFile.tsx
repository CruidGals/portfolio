"use client";

import { File, TerminalSquare } from "lucide-react";
import { memo } from "react";
import type {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import type { WorkspaceApp } from "@/lib/workspace";
import type { Point } from "@/lib/desktop-icons";

type DesktopFileProps = {
  file: WorkspaceApp;
  position: Point;
  onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerCancel: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onLostPointerCapture: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onClick: (event: ReactMouseEvent<HTMLButtonElement>) => void;
  fileRef: (node: HTMLButtonElement | null) => void;
};

export const DesktopFile = memo(function DesktopFile({
  file,
  position,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  onClick,
  fileRef,
}: DesktopFileProps) {
  const Icon = file.icon === "terminal" ? TerminalSquare : File;
  const privileged = file.icon === "terminal";
  const style: CSSProperties = {
    transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
  };

  return (
    <button
      ref={fileRef}
      type="button"
      className="desktop-file"
      style={style}
      data-privileged={privileged}
      data-dragging="false"
      data-invalid="false"
      aria-grabbed="false"
      draggable={false}
      onDragStart={(event) => event.preventDefault()}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onLostPointerCapture={onLostPointerCapture}
      onClick={onClick}
    >
      <Icon className="h-9 w-9" strokeWidth={1.4} aria-hidden="true" />
      <span className="text-xs">{file.name}</span>
    </button>
  );
});
