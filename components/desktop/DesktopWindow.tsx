"use client";

import { File, TerminalSquare, X } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useDesktop, type WindowPosition } from "./DesktopProvider";
import type { WorkspaceApp } from "@/lib/workspace";

type DesktopWindowProps = {
  app: WorkspaceApp;
  position: WindowPosition;
  focused: boolean;
  stackIndex: number;
  children: ReactNode;
};

function clampPosition(
  position: WindowPosition,
  width: number,
  height: number,
) {
  const minX = -width / 2;
  const maxX = window.innerWidth - width / 2;
  const maxY = Math.max(0, window.innerHeight - height / 2);

  return {
    x: Math.min(maxX, Math.max(minX, position.x)),
    y: Math.min(maxY, Math.max(0, position.y)),
  };
}

export function DesktopWindow({
  app,
  position,
  focused,
  stackIndex,
  children,
}: DesktopWindowProps) {
  const { closeWindow, focusWindow, moveWindow } = useDesktop();
  const windowRef = useRef<HTMLElement>(null);
  const frameRef = useRef(position);
  const animationRef = useRef<number | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startPointer: WindowPosition;
    startFrame: WindowPosition;
    width: number;
    height: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [dragPosition, setDragPosition] = useState<WindowPosition | null>(null);

  useEffect(() => {
    frameRef.current = position;
  }, [position]);

  function paintFrame(next: WindowPosition) {
    frameRef.current = next;
    if (animationRef.current !== null) return;

    animationRef.current = window.requestAnimationFrame(() => {
      setDragPosition({ ...frameRef.current });
      animationRef.current = null;
    });
  }

  function startDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (window.matchMedia("(max-width: 767px)").matches) return;

    const node = windowRef.current;
    if (!node) return;

    event.preventDefault();
    focusWindow(app.id);
    event.currentTarget.setPointerCapture(event.pointerId);
    frameRef.current = position;
    setDragPosition(position);
    dragRef.current = {
      pointerId: event.pointerId,
      startPointer: { x: event.clientX, y: event.clientY },
      startFrame: position,
      width: node.offsetWidth,
      height: node.offsetHeight,
    };
    setDragging(true);
  }

  function continueDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    paintFrame(
      clampPosition(
        {
          x: drag.startFrame.x + event.clientX - drag.startPointer.x,
          y: drag.startFrame.y + event.clientY - drag.startPointer.y,
        },
        drag.width,
        drag.height,
      ),
    );
  }

  function finishDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (animationRef.current !== null) {
      window.cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    const finalPosition = frameRef.current;
    dragRef.current = null;
    setDragging(false);
    setDragPosition(null);
    moveWindow(app.id, finalPosition);
  }

  useEffect(() => {
    const onResize = () => {
      const node = windowRef.current;
      if (!node || window.matchMedia("(max-width: 767px)").matches) return;
      const next = clampPosition(
        frameRef.current,
        node.offsetWidth,
        node.offsetHeight,
      );
      frameRef.current = next;
      moveWindow(app.id, next);
    };

    window.addEventListener("resize", onResize);
    onResize();
    return () => {
      window.removeEventListener("resize", onResize);
      if (animationRef.current !== null) {
        window.cancelAnimationFrame(animationRef.current);
      }
    };
  }, [app.id, moveWindow]);

  const Icon = app.icon === "terminal" ? TerminalSquare : File;
  const renderedPosition = dragPosition ?? position;
  const style: CSSProperties = {
    width: `min(${app.width}px, calc(100vw - 32px))`,
    height: `min(${app.height}px, calc(100dvh - 32px))`,
    transform: `translate3d(${renderedPosition.x}px, ${renderedPosition.y}px, 0)`,
    zIndex: 10 + stackIndex,
  };

  return (
    <section
      ref={windowRef}
      className="desktop-window panel"
      style={style}
      data-focused={focused}
      data-dragging={dragging}
      aria-label={`${app.name} window`}
      onPointerDown={() => {
        if (!focused) focusWindow(app.id);
      }}
    >
      <div
        className="desktop-titlebar"
        onPointerDown={startDrag}
        onPointerMove={continueDrag}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {app.path} — {app.title}
          </span>
        </span>
        <button
          type="button"
          className="chrome-close window-close -mr-1 rounded-sm p-1 focus-visible:outline-none"
          aria-label={`Close ${app.name} window`}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={() => closeWindow(app.id)}
        >
          <X className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden="true" />
        </button>
      </div>
      <div className="desktop-window-content">{children}</div>
    </section>
  );
}
