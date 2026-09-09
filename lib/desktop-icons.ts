export type Point = {
  x: number;
  y: number;
};

export type Size = {
  width: number;
  height: number;
};

export type Rect = Point & Size;

export type Padding = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export const ICON_WIDTH = 112;
export const ICON_HEIGHT = 88;
export const ICON_GAP = 8;
export const ICON_PADDING = 16;

export const defaultIconSize: Size = {
  width: ICON_WIDTH,
  height: ICON_HEIGHT,
};

export const defaultIconPadding: Padding = {
  top: ICON_PADDING,
  right: ICON_PADDING,
  bottom: ICON_PADDING,
  left: ICON_PADDING,
};

type Obstacle = {
  position: Point;
  size: Size;
};

function rect(position: Point, size: Size): Rect {
  return { x: position.x, y: position.y, width: size.width, height: size.height };
}

function distance2(a: Point, b: Point) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

export function roundPoint(point: Point): Point {
  return { x: Math.round(point.x), y: Math.round(point.y) };
}

export function overlaps(a: Rect, b: Rect, gap = ICON_GAP) {
  return !(
    a.x + a.width + gap <= b.x ||
    b.x + b.width + gap <= a.x ||
    a.y + a.height + gap <= b.y ||
    b.y + b.height + gap <= a.y
  );
}

export function clampPoint(
  position: Point,
  size: Size,
  bounds: Size,
  padding: Padding = defaultIconPadding,
): Point {
  const minX = padding.left;
  const minY = padding.top;
  const maxX = Math.max(minX, bounds.width - size.width - padding.right);
  const maxY = Math.max(minY, bounds.height - size.height - padding.bottom);

  return {
    x: Math.min(maxX, Math.max(minX, position.x)),
    y: Math.min(maxY, Math.max(minY, position.y)),
  };
}

export function collidesWith(
  position: Point,
  size: Size,
  obstacles: Obstacle[],
  gap = ICON_GAP,
) {
  const candidate = rect(position, size);
  return obstacles.some((obstacle) =>
    overlaps(candidate, rect(obstacle.position, obstacle.size), gap),
  );
}

export function flowIconPositions(
  count: number,
  size: Size,
  bounds: Size,
  padding: Padding = defaultIconPadding,
  options?: { gap?: number; columns?: number },
): Point[] {
  const gap = options?.gap ?? ICON_GAP;
  const positions: Point[] = [];

  if (options?.columns && options.columns > 1) {
    const columns = options.columns;
    const innerWidth = Math.max(size.width, bounds.width - padding.left - padding.right);
    const colStride = innerWidth / columns;
    const rowStride = size.height + gap;

    for (let index = 0; index < count; index += 1) {
      const col = index % columns;
      const row = Math.floor(index / columns);
      positions.push({
        x: padding.left + col * colStride + Math.max(0, (colStride - size.width) / 2),
        y: padding.top + row * rowStride,
      });
    }

    return positions;
  }

  const colStride = size.width + gap;
  const rowStride = size.height + gap;
  const maxY = bounds.height - padding.bottom - size.height;
  let x = padding.left;
  let y = padding.top;

  for (let index = 0; index < count; index += 1) {
    if (index > 0 && y > maxY) {
      x += colStride;
      y = padding.top;
    }
    positions.push({ x, y });
    y += rowStride;
  }

  return positions;
}

export function resolveIconPosition(
  desired: Point,
  size: Size,
  obstacles: Obstacle[],
  bounds: Size,
  padding: Padding = defaultIconPadding,
  gap = ICON_GAP,
): Point | null {
  const start = clampPoint(desired, size, bounds, padding);
  if (!collidesWith(start, size, obstacles, gap)) return roundPoint(start);

  let best: Point | null = null;
  let bestDist = Infinity;

  const consider = (point: Point) => {
    const next = roundPoint(clampPoint(point, size, bounds, padding));
    if (collidesWith(next, size, obstacles, gap)) return;
    const dist = distance2(next, desired);
    if (dist < bestDist) {
      best = next;
      bestDist = dist;
    }
  };

  for (const obstacle of obstacles) {
    consider({
      x: obstacle.position.x - size.width - gap,
      y: start.y,
    });
    consider({
      x: obstacle.position.x + obstacle.size.width + gap,
      y: start.y,
    });
    consider({
      x: start.x,
      y: obstacle.position.y - size.height - gap,
    });
    consider({
      x: start.x,
      y: obstacle.position.y + obstacle.size.height + gap,
    });
  }

  if (best) return best;

  const step = 12;
  const limit = Math.max(bounds.width, bounds.height);

  for (let radius = step; radius <= limit; radius += step) {
    for (let dx = -radius; dx <= radius; dx += step) {
      for (let dy = -radius; dy <= radius; dy += step) {
        if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue;
        consider({ x: start.x + dx, y: start.y + dy });
      }
    }
    if (best) return best;
  }

  return best;
}

export function layoutMissingIcons(
  ids: string[],
  current: Record<string, Point>,
  size: Size,
  bounds: Size,
  padding: Padding = defaultIconPadding,
  options?: { gap?: number; columns?: number },
) {
  const next = { ...current };
  const defaults = flowIconPositions(ids.length, size, bounds, padding, options);

  ids.forEach((id, index) => {
    if (next[id]) return;
    const obstacles = ids
      .filter((otherId) => otherId !== id && next[otherId])
      .map((otherId) => ({ position: next[otherId], size }));
    next[id] =
      resolveIconPosition(defaults[index] ?? defaults[0], size, obstacles, bounds, padding) ??
      clampPoint(defaults[index] ?? { x: padding.left, y: padding.top }, size, bounds, padding);
  });

  return next;
}

export function relayoutIcons(
  ids: string[],
  current: Record<string, Point>,
  sizes: Record<string, Size>,
  bounds: Size,
  padding: Padding = defaultIconPadding,
) {
  const next = { ...current };

  for (const id of ids) {
    const size = sizes[id] ?? defaultIconSize;
    const origin = next[id] ?? { x: padding.left, y: padding.top };
    const obstacles = ids
      .filter((otherId) => otherId !== id && next[otherId])
      .map((otherId) => ({
        position: next[otherId],
        size: sizes[otherId] ?? defaultIconSize,
      }));
    next[id] =
      resolveIconPosition(origin, size, obstacles, bounds, padding) ??
      clampPoint(origin, size, bounds, padding);
  }

  return next;
}
