"use client";

import { X } from "lucide-react";
import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useDesktopActions, type WindowPosition } from "./DesktopProvider";
import type { WorkspaceApp } from "@/lib/workspace";
import { appIcons } from "./app-icons";
import { Pixelated } from "@/components/ui/Pixelated";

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

function applyTransform(node: HTMLElement, position: WindowPosition) {
  node.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;
}

export const DesktopWindow = memo(function DesktopWindow({
  app,
  position,
  focused,
  stackIndex,
  children,
}: DesktopWindowProps) {
  const { closeWindow, focusWindow, moveWindow } = useDesktopActions();
  const windowRef = useRef<HTMLElement>(null);
  const frameRef = useRef(position);
  const dragRef = useRef<{
    pointerId: number;
    startPointer: WindowPosition;
    startFrame: WindowPosition;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    if (dragRef.current) return;
    frameRef.current = position;
  }, [position]);

  useLayoutEffect(() => {
    const node = windowRef.current;
    if (!node || !dragRef.current) return;
    applyTransform(node, frameRef.current);
    node.dataset.dragging = "true";
  });

  function paintFrame(next: WindowPosition) {
    frameRef.current = next;
    const node = windowRef.current;
    if (node) applyTransform(node, next);
  }

  function startDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (window.matchMedia("(max-width: 767px)").matches) return;

    const node = windowRef.current;
    if (!node) return;

    event.preventDefault();
    focusWindow(app.id);
    event.currentTarget.setPointerCapture(event.pointerId);
    frameRef.current = position;
    dragRef.current = {
      pointerId: event.pointerId,
      startPointer: { x: event.clientX, y: event.clientY },
      startFrame: position,
      width: node.offsetWidth,
      height: node.offsetHeight,
    };
    node.dataset.dragging = "true";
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
    const finalPosition = frameRef.current;
    dragRef.current = null;
    const node = windowRef.current;
    if (node) node.dataset.dragging = "false";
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
    };
  }, [app.id, moveWindow]);

  const Icon = appIcons[app.icon];
  const style: CSSProperties = {
    width: `min(${app.width}px, calc(100vw - 32px))`,
    height: `min(${app.height}px, calc(100dvh - 32px))`,
    transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
    zIndex: 10 + stackIndex,
  };

  return (
    <section
      ref={windowRef}
      className="desktop-window panel"
      style={style}
      data-focused={focused}
      data-dragging="false"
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
          <Pixelated className="h-4 w-4 shrink-0">
            <Icon />
          </Pixelated>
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
          <Pixelated className="h-3.5 w-3.5">
            <X strokeWidth={2.25} />
          </Pixelated>
        </button>
      </div>
      <div className="desktop-window-content">{children}</div>
    </section>
  );
});
