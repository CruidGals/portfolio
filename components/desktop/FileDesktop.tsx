"use client";

import { useDevSession } from "@/components/dev/DevSessionProvider";
import { useDesktopActions } from "@/components/desktop/DesktopProvider";
import { DesktopFile } from "@/components/desktop/DesktopFile";
import {
  clampPoint,
  collidesWith,
  defaultIconPadding,
  defaultIconSize,
  flowIconPositions,
  ICON_GAP,
  relayoutIcons,
  resolveIconPosition,
  roundPoint,
  type Point,
  type Size,
} from "@/lib/desktop-icons";
import { desktopApps, type AppId } from "@/lib/workspace";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

const STORAGE_KEY = "portfolio.desktop.files.v1";
const PHONE = "(max-width: 767px)";
const PORTRAIT = "(orientation: portrait)";

type DragState = {
  id: AppId;
  pointerId: number;
  startPointer: Point;
  startFrame: Point;
  size: Size;
  threshold: number;
  moved: boolean;
};

function initialPositions(): Record<string, Point> {
  return Object.fromEntries(
    desktopApps.map((file, index) => [
      file.id,
      {
        x: defaultIconPadding.left,
        y:
          defaultIconPadding.top +
          index * (defaultIconSize.height + ICON_GAP),
      },
    ]),
  );
}

function loadPositions(): Record<string, Point> | null {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : null;
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.version !== 1 || !parsed.positions || typeof parsed.positions !== "object") {
      return null;
    }

    const positions: Record<string, Point> = {};
    for (const [id, value] of Object.entries(
      parsed.positions as Record<string, unknown>,
    )) {
      if (!value || typeof value !== "object") continue;
      const { x, y } = value as { x?: unknown; y?: unknown };
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      positions[id] = { x: Number(x), y: Number(y) };
    }
    return positions;
  } catch {
    return null;
  }
}

function savePositions(positions: Record<string, Point>) {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, positions }),
    );
  } catch {
    // Storage can be unavailable in private or restricted browser contexts.
  }
}

function readSize(node: HTMLElement | null): Size {
  if (!node) return defaultIconSize;
  return { width: node.offsetWidth, height: node.offsetHeight };
}

export function FileDesktop() {
  const { unlocked, status } = useDevSession();
  const { openWindow } = useDesktopActions();
  const files = useMemo(
    () =>
      desktopApps.filter(
        (file) => !file.requiresDev || (status !== "loading" && unlocked),
      ),
    [status, unlocked],
  );
  const fileKey = files.map((file) => file.id).join("|");
  const fileIds = useMemo(
    () => fileKey.split("|").filter(Boolean) as AppId[],
    [fileKey],
  );

  const containerRef = useRef<HTMLElement>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const positionsRef = useRef<Record<string, Point>>(initialPositions());
  const dragRef = useRef<DragState | null>(null);
  const frameRef = useRef<Point | null>(null);
  const suppressClickRef = useRef(false);
  const hydratedRef = useRef(false);
  // Phone layouts are fixed, so they never replace the saved positions.
  const phoneRef = useRef(false);

  const [positions, setPositions] = useState<Record<string, Point>>(initialPositions);

  useEffect(() => {
    positionsRef.current = positions;
  }, [positions]);

  useLayoutEffect(() => {
    const drag = dragRef.current;
    const frame = frameRef.current;
    if (!drag?.moved || !frame) return;
    const node = nodeRefs.current[drag.id];
    if (!node) return;
    node.style.transform = `translate3d(${frame.x}px, ${frame.y}px, 0)`;
    node.dataset.dragging = "true";
    node.setAttribute("aria-grabbed", "true");
  });

  const boundsOf = useCallback((): Size => {
    const node = containerRef.current;
    if (!node) {
      return {
        width: typeof window === "undefined" ? 1280 : window.innerWidth,
        height: typeof window === "undefined" ? 720 : window.innerHeight,
      };
    }
    return { width: node.clientWidth, height: node.clientHeight };
  }, []);

  const sizeOf = useCallback((id: string): Size => {
    return readSize(nodeRefs.current[id]);
  }, []);

  const sizesOf = useCallback(
    (ids: string[]) =>
      Object.fromEntries(ids.map((id) => [id, sizeOf(id)])) as Record<
        string,
        Size
      >,
    [sizeOf],
  );

  const obstaclesFor = useCallback(
    (id: string) =>
      fileIds
        .filter((otherId) => otherId !== id)
        .flatMap((otherId) => {
          const position = positionsRef.current[otherId];
          if (!position) return [];
          return [{ position, size: sizeOf(otherId) }];
        }),
    [fileIds, sizeOf],
  );

  const commitPositions = useCallback((next: Record<string, Point>) => {
    positionsRef.current = next;
    setPositions(next);
    if (hydratedRef.current && !phoneRef.current) savePositions(next);
  }, []);

  /** Lays the icons out for the screen as it is now. */
  const arrange = useCallback(() => {
    const ids = fileKey.split("|").filter(Boolean) as AppId[];
    const bounds = boundsOf();
    const phone = window.matchMedia(PHONE).matches;
    // Three across keeps them above the ball, but only on an upright phone.
    const columns =
      phone && window.matchMedia(PORTRAIT).matches ? 3 : undefined;
    const flow = flowIconPositions(
      ids.length,
      sizeOf(ids[0]),
      bounds,
      defaultIconPadding,
      { columns },
    );
    const defaults = Object.fromEntries(
      ids.map((id, index) => [id, roundPoint(flow[index])]),
    );

    const restore = !hydratedRef.current || phoneRef.current;
    phoneRef.current = phone;
    hydratedRef.current = true;
    if (phone) {
      commitPositions(defaults);
      return;
    }
    const current = restore ? loadPositions() : positionsRef.current;
    commitPositions(
      relayoutIcons(ids, { ...defaults, ...current }, sizesOf(ids), bounds),
    );
  }, [boundsOf, commitPositions, fileKey, sizeOf, sizesOf]);

  // Observing also reports the starting size, so this covers the first layout,
  // resizes, and changes to the set of icons.
  useLayoutEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const observer = new ResizeObserver(arrange);
    observer.observe(node);
    return () => observer.disconnect();
  }, [arrange]);

  function paintFrame(id: AppId, next: Point) {
    frameRef.current = next;
    const node = nodeRefs.current[id];
    if (!node) return;
    node.style.transform = `translate3d(${next.x}px, ${next.y}px, 0)`;
    node.dataset.dragging = "true";
    node.setAttribute("aria-grabbed", "true");
    node.dataset.invalid = collidesWith(next, sizeOf(id), obstaclesFor(id))
      ? "true"
      : "false";
  }

  function startDrag(id: AppId, event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    if (window.matchMedia(PHONE).matches) return;

    const origin = positionsRef.current[id];
    if (!origin) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    frameRef.current = origin;
    dragRef.current = {
      id,
      pointerId: event.pointerId,
      startPointer: { x: event.clientX, y: event.clientY },
      startFrame: origin,
      size: sizeOf(id),
      threshold: event.pointerType === "touch" ? 10 : 5,
      moved: false,
    };
  }

  function continueDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startPointer.x;
    const dy = event.clientY - drag.startPointer.y;
    if (!drag.moved && Math.hypot(dx, dy) < drag.threshold) return;

    if (!drag.moved) {
      drag.moved = true;
      suppressClickRef.current = true;
    }

    event.preventDefault();
    paintFrame(
      drag.id,
      clampPoint(
        {
          x: drag.startFrame.x + dx,
          y: drag.startFrame.y + dy,
        },
        drag.size,
        boundsOf(),
      ),
    );
  }

  function finishDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const didMove = drag.moved;
    const drop = frameRef.current ?? drag.startFrame;
    frameRef.current = null;
    const node = nodeRefs.current[drag.id];
    if (node) {
      node.dataset.dragging = "false";
      node.dataset.invalid = "false";
      node.setAttribute("aria-grabbed", "false");
    }

    if (!didMove) {
      suppressClickRef.current = true;
      openWindow(drag.id);
      return;
    }

    const resolved =
      resolveIconPosition(
        drop,
        drag.size,
        obstaclesFor(drag.id),
        boundsOf(),
      ) ?? roundPoint(drag.startFrame);

    commitPositions({
      ...positionsRef.current,
      [drag.id]: resolved,
    });
  }

  function handleClick(id: AppId, event: ReactMouseEvent<HTMLButtonElement>) {
    if (suppressClickRef.current) {
      event.preventDefault();
      suppressClickRef.current = false;
      return;
    }
    openWindow(id);
  }

  return (
    <nav
      ref={containerRef}
      aria-label="Desktop files"
      className="desktop-files"
    >
      {files.map((file) => {
        const position = positions[file.id];
        if (!position) return null;

        return (
          <DesktopFile
            key={file.id}
            file={file}
            position={position}
            fileRef={(node) => {
              nodeRefs.current[file.id] = node;
            }}
            onPointerDown={(event) => startDrag(file.id, event)}
            onPointerMove={continueDrag}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onLostPointerCapture={finishDrag}
            onClick={(event) => handleClick(file.id, event)}
          />
        );
      })}
    </nav>
  );
}
