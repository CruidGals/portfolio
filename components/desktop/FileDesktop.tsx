"use client";

import { useDevSession } from "@/components/dev/DevSessionProvider";
import { useDesktop } from "@/components/desktop/DesktopProvider";
import { DesktopFile } from "@/components/desktop/DesktopFile";
import {
  clampPoint,
  collidesWith,
  defaultIconPadding,
  defaultIconSize,
  flowIconPositions,
  ICON_GAP,
  layoutMissingIcons,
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
  const { openWindow } = useDesktop();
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
  const animationRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const hydratedRef = useRef(false);
  const visibleKeyRef = useRef("");

  const [positions, setPositions] = useState<Record<string, Point>>(initialPositions);
  const [draggingId, setDraggingId] = useState<AppId | null>(null);
  const [dragPosition, setDragPosition] = useState<Point | null>(null);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    positionsRef.current = positions;
  }, [positions]);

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
    if (hydratedRef.current) savePositions(next);
  }, []);

  useLayoutEffect(() => {
    const ids = fileKey.split("|").filter(Boolean) as AppId[];
    const bounds = boundsOf();
    const columns = window.matchMedia("(max-width: 767px)").matches
      ? 3
      : undefined;

    if (!hydratedRef.current) {
      const saved = loadPositions();
      const defaults = flowIconPositions(
        ids.length,
        defaultIconSize,
        bounds,
        defaultIconPadding,
        { columns },
      );
      const restored: Record<string, Point> = {
        ...positionsRef.current,
        ...saved,
      };

      ids.forEach((id, index) => {
        if (saved?.[id]) return;
        restored[id] = defaults[index] ?? restored[id];
      });

      commitPositions(relayoutIcons(ids, restored, sizesOf(ids), bounds));
      hydratedRef.current = true;
      visibleKeyRef.current = fileKey;
      return;
    }

    const previous = new Set(
      visibleKeyRef.current.split("|").filter(Boolean),
    );
    const appearing = ids.filter((id) => !previous.has(id));
    visibleKeyRef.current = fileKey;
    if (appearing.length === 0) return;

    const next = layoutMissingIcons(
      ids,
      positionsRef.current,
      defaultIconSize,
      bounds,
      defaultIconPadding,
      { columns },
    );

    for (const id of appearing) {
      const origin = next[id] ?? {
        x: defaultIconPadding.left,
        y: defaultIconPadding.top,
      };
      const obstacles = ids
        .filter((otherId) => otherId !== id && next[otherId])
        .map((otherId) => ({
          position: next[otherId],
          size: sizeOf(otherId),
        }));
      next[id] =
        resolveIconPosition(origin, sizeOf(id), obstacles, bounds) ??
        clampPoint(origin, sizeOf(id), bounds);
    }

    commitPositions(next);
  }, [boundsOf, commitPositions, fileKey, sizeOf, sizesOf]);

  useEffect(() => {
    const onResize = () => {
      const ids = fileKey.split("|").filter(Boolean) as AppId[];
      commitPositions(
        relayoutIcons(ids, positionsRef.current, sizesOf(ids), boundsOf()),
      );
    };

    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [boundsOf, commitPositions, fileKey, sizesOf]);

  function paintFrame(id: AppId, next: Point) {
    frameRef.current = next;
    if (animationRef.current !== null) return;

    animationRef.current = window.requestAnimationFrame(() => {
      const position = frameRef.current;
      if (position) {
        setDragPosition({ ...position });
        setInvalid(collidesWith(position, sizeOf(id), obstaclesFor(id)));
      }
      animationRef.current = null;
    });
  }

  function startDrag(id: AppId, event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    if (window.matchMedia("(max-width: 767px)").matches) return;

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
      setDraggingId(drag.id);
      setDragPosition(drag.startFrame);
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
    if (animationRef.current !== null) {
      window.cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }

    const didMove = drag.moved;
    const drop = frameRef.current ?? drag.startFrame;
    frameRef.current = null;
    setDraggingId(null);
    setDragPosition(null);
    setInvalid(false);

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
        const position =
          draggingId === file.id && dragPosition
            ? dragPosition
            : positions[file.id];
        if (!position) return null;

        return (
          <DesktopFile
            key={file.id}
            file={file}
            position={position}
            dragging={draggingId === file.id}
            invalid={draggingId === file.id && invalid}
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
