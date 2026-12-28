"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/components/three/usePrefersReducedMotion";

const BLACK = "#000000";
const GREEN = "#00ff41";

// Retro knobs: tweak these two to change the look.
const FPS = 30;
const PIXEL_SIZE = 2; // screen pixels per background pixel; higher is chunkier
const FOV = (48 * Math.PI) / 180;
const PHI = (1 + Math.sqrt(5)) / 2;
const GRID_STEPS = 18;
const GRID_MAX_DEPTH = 20;
// 5x7 bitmaps for 0-F, one number per row, so characters stay hard-edged.
const GLYPH_ROWS = [
  [14, 17, 19, 21, 25, 17, 14], [4, 12, 4, 4, 4, 4, 14],
  [14, 17, 1, 2, 4, 8, 31], [31, 2, 4, 2, 1, 17, 14],
  [2, 6, 10, 18, 31, 2, 2], [31, 16, 30, 1, 1, 17, 14],
  [6, 8, 16, 30, 17, 17, 14], [31, 1, 2, 4, 8, 8, 8],
  [14, 17, 17, 14, 17, 17, 14], [14, 17, 17, 15, 1, 2, 12],
  [14, 17, 17, 31, 17, 17, 17], [30, 17, 17, 30, 17, 17, 30],
  [14, 17, 16, 16, 16, 17, 14], [28, 18, 17, 17, 17, 18, 28],
  [31, 16, 16, 30, 16, 16, 31], [31, 16, 16, 30, 16, 16, 16],
];

type Vec3 = { x: number; y: number; z: number };
type RainDrop = {
  x: number;
  y: number;
  z: number;
  speed: number;
  glyph: number;
};

type View = {
  xx: number;
  xy: number;
  xz: number;
  yx: number;
  yy: number;
  yz: number;
  zx: number;
  zy: number;
  zz: number;
  eye: Vec3;
};

type Projected = { x: number; y: number; depth: number };

const ICOSA_VERTS: Vec3[] = [
  { x: -1, y: PHI, z: 0 },
  { x: 1, y: PHI, z: 0 },
  { x: -1, y: -PHI, z: 0 },
  { x: 1, y: -PHI, z: 0 },
  { x: 0, y: -1, z: PHI },
  { x: 0, y: 1, z: PHI },
  { x: 0, y: -1, z: -PHI },
  { x: 0, y: 1, z: -PHI },
  { x: PHI, y: 0, z: -1 },
  { x: PHI, y: 0, z: 1 },
  { x: -PHI, y: 0, z: -1 },
  { x: -PHI, y: 0, z: 1 },
].map((vertex) => {
  const length = Math.hypot(vertex.x, vertex.y, vertex.z) || 1;
  return {
    x: vertex.x / length,
    y: vertex.y / length,
    z: vertex.z / length,
  };
});

const ICOSA_EDGES: Array<[number, number]> = (() => {
  const edges: Array<[number, number]> = [];
  const min = 1.2;
  for (let i = 0; i < ICOSA_VERTS.length; i += 1) {
    for (let j = i + 1; j < ICOSA_VERTS.length; j += 1) {
      const a = ICOSA_VERTS[i];
      const b = ICOSA_VERTS[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      if (dist < min) edges.push([i, j]);
    }
  }
  return edges;
})();

function lookAt(eye: Vec3, target: Vec3, view: View): View {
  let zx = eye.x - target.x;
  let zy = eye.y - target.y;
  let zz = eye.z - target.z;
  const zLen = Math.hypot(zx, zy, zz) || 1;
  zx /= zLen;
  zy /= zLen;
  zz /= zLen;

  let xx = zz;
  let xy = 0;
  let xz = -zx;
  const xLen = Math.hypot(xx, xy, xz) || 1;
  xx /= xLen;
  xy /= xLen;
  xz /= xLen;

  view.xx = xx;
  view.xy = xy;
  view.xz = xz;
  view.yx = zy * xz - zz * xy;
  view.yy = zz * xx - zx * xz;
  view.yz = zx * xy - zy * xx;
  view.zx = zx;
  view.zy = zy;
  view.zz = zz;
  view.eye = eye;
  return view;
}

function project(
  x: number,
  y: number,
  z: number,
  view: View,
  width: number,
  height: number,
  out: Projected,
): boolean {
  const dx = x - view.eye.x;
  const dy = y - view.eye.y;
  const dz = z - view.eye.z;
  const cx = view.xx * dx + view.xy * dy + view.xz * dz;
  const cy = view.yx * dx + view.yy * dy + view.yz * dz;
  const cz = view.zx * dx + view.zy * dy + view.zz * dz;
  if (cz >= -0.12) return false;

  const focal = 1 / Math.tan(FOV / 2);
  const aspect = width / Math.max(height, 1);
  const ndcX = ((cx / -cz) * focal) / aspect;
  const ndcY = (cy / -cz) * focal;
  out.x = (ndcX * 0.5 + 0.5) * width;
  out.y = (1 - (ndcY * 0.5 + 0.5)) * height;
  out.depth = -cz;
  return true;
}

function buildRain(): RainDrop[] {
  const narrow = window.matchMedia("(max-width: 700px)").matches;
  const cols = narrow ? 16 : 24;
  const perCol = narrow ? 2 : 3;
  const drops: RainDrop[] = [];

  for (let col = 0; col < cols; col += 1) {
    const wing = col < cols / 2 ? -1 : 1;
    const wingIndex = col % Math.floor(cols / 2);
    const wingT = wingIndex / Math.max(Math.floor(cols / 2) - 1, 1);
    const x = wing * (4.6 + wingT * 7.2 + (col % 3) * 0.18);
    const z = -9.5 + (wingIndex % 8) * 1.55 + (col % 2) * 0.28;

    for (let row = 0; row < perCol; row += 1) {
      drops.push({
        x: x + ((row % 3) - 1) * 0.06,
        y: (row / perCol) * 12.5 - 1.4 + (col % 5) * 0.28,
        z,
        speed: 0.85 + (col % 7) * 0.26 + row * 0.05,
        glyph: (col * 3 + row * 5) % 16,
      });
    }
  }

  return drops;
}

function rotatePoint(point: Vec3, rx: number, ry: number, out: Vec3) {
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = point.x * cosY + point.z * sinY;
  const z1 = -point.x * sinY + point.z * cosY;
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  out.x = x1;
  out.y = point.y * cosX - z1 * sinX;
  out.z = point.y * sinX + z1 * cosX;
}

export default function HackerScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let raf = 0;
    let lastFrame = 0;
    let elapsed = 0;
    let rotX = 0;
    let rotY = 0;
    let drops = buildRain();
    const gridStart = { x: 0, y: 0, z: 0 };
    const gridEnd = { x: 0, y: 0, z: 0 };
    const pointer = { x: 0, y: 0 };
    const camera = { x: 0, y: 2.18, z: 8.35 };
    const look = { x: 0, y: 1.02, z: -4 };
    const view: View = {
      xx: 1,
      xy: 0,
      xz: 0,
      yx: 0,
      yy: 1,
      yz: 0,
      zx: 0,
      zy: 0,
      zz: 1,
      eye: camera,
    };
    const projectedA: Projected = { x: 0, y: 0, depth: 0 };
    const projectedB: Projected = { x: 0, y: 0, depth: 0 };
    const rotated = ICOSA_VERTS.map(() => ({ x: 0, y: 0, z: 0 }));
    const resize = () => {
      width = Math.max(1, Math.ceil(window.innerWidth / PIXEL_SIZE));
      height = Math.max(1, Math.ceil(window.innerHeight / PIXEL_SIZE));
      canvas.width = width;
      canvas.height = height;
      drops = buildRain();
      draw(0);
    };

    const onPointerMove = (event: PointerEvent) => {
      pointer.x = (event.clientX / (window.innerWidth || 1)) * 2 - 1;
      pointer.y = (event.clientY / (window.innerHeight || 1)) * 2 - 1;
    };

    const pixelLine = (from: Projected, to: Projected) => {
      let x = Math.round(from.x);
      let y = Math.round(from.y);
      const endX = Math.round(to.x);
      const endY = Math.round(to.y);
      if (
        Math.max(x, endX) < 0 ||
        Math.min(x, endX) >= width ||
        Math.max(y, endY) < 0 ||
        Math.min(y, endY) >= height
      ) {
        return;
      }
      const dx = Math.abs(endX - x);
      const dy = -Math.abs(endY - y);
      const stepX = x < endX ? 1 : -1;
      const stepY = y < endY ? 1 : -1;
      let error = dx + dy;

      for (;;) {
        ctx.fillRect(x, y, 1, 1);
        if (x === endX && y === endY) return;
        const doubled = 2 * error;
        if (doubled >= dy) {
          error += dy;
          x += stepX;
        }
        if (doubled <= dx) {
          error += dx;
          y += stepY;
        }
      }
    };

    const addGridSegment = (start: Vec3, end: Vec3) => {
      let prevVisible = false;

      for (let stepIndex = 0; stepIndex <= GRID_STEPS; stepIndex += 1) {
        const t = stepIndex / GRID_STEPS;
        const visible =
          project(
            start.x + (end.x - start.x) * t,
            start.y + (end.y - start.y) * t,
            start.z + (end.z - start.z) * t,
            view,
            width,
            height,
            projectedB,
          ) && projectedB.depth < GRID_MAX_DEPTH;
        if (!visible) {
          prevVisible = false;
          continue;
        }
        if (prevVisible) pixelLine(projectedA, projectedB);
        projectedA.x = projectedB.x;
        projectedA.y = projectedB.y;
        projectedA.depth = projectedB.depth;
        prevVisible = true;
      }
    };

    const drawGrid = () => {
      const extent = 6;
      const step = 2.75;
      const zNear = 10;
      const zFar = -18;
      const x0 = -extent * step;
      const x1 = extent * step;

      for (let i = -extent; i <= extent; i += 1) {
        const coord = i * step;
        gridStart.x = coord;
        gridStart.z = zFar;
        gridEnd.x = coord;
        gridEnd.z = zNear;
        addGridSegment(gridStart, gridEnd);
        gridStart.x = x0;
        gridStart.z = coord;
        gridEnd.x = x1;
        gridEnd.z = coord;
        addGridSegment(gridStart, gridEnd);
      }
    };

    const drawCore = () => {
      const originX = 0;
      const originY = 3.85;
      const originZ = -1.15;
      const radius = 1.82;

      for (let i = 0; i < ICOSA_VERTS.length; i += 1) {
        rotatePoint(ICOSA_VERTS[i], rotX, rotY, rotated[i]);
      }

      for (const [ia, ib] of ICOSA_EDGES) {
        const a = rotated[ia];
        const b = rotated[ib];
        const aVisible = project(
          originX + a.x * radius,
          originY + a.y * radius,
          originZ + a.z * radius,
          view,
          width,
          height,
          projectedA,
        );
        const bVisible = project(
          originX + b.x * radius,
          originY + b.y * radius,
          originZ + b.z * radius,
          view,
          width,
          height,
          projectedB,
        );
        if (!aVisible || !bVisible) continue;
        pixelLine(projectedA, projectedB);
      }
    };

    const drawRain = () => {
      for (const drop of drops) {
        const y = reduced
          ? drop.y
          : ((((drop.y - elapsed * drop.speed) % 15.5) + 15.5) % 15.5) - 4.2;
        if (!project(drop.x, y, drop.z, view, width, height, projectedA)) {
          continue;
        }
        if (projectedA.depth < 2 || projectedA.depth > 22) continue;

        // Near characters are drawn at double size.
        const size = projectedA.depth < 8 ? 2 : 1;
        const left = Math.round(projectedA.x - 2.5 * size);
        const top = Math.round(projectedA.y - 3.5 * size);
        GLYPH_ROWS[drop.glyph].forEach((bits, row) => {
          for (let col = 0; col < 5; col += 1) {
            if (bits & (16 >> col)) {
              ctx.fillRect(left + col * size, top + row * size, size, size);
            }
          }
        });
      }
    };

    const draw = (dt: number) => {
      if (!reduced) {
        elapsed += dt;
        rotY += dt * 0.11;
        rotX += dt * 0.038;
        const lerp = 1 - Math.exp(-dt * 2.35);
        const tx = pointer.x * 0.58;
        const ty = 2.18 - pointer.y * 0.26;
        camera.x += (tx - camera.x) * lerp;
        camera.y += (ty - camera.y) * lerp;
        look.x = pointer.x * 0.38;
        look.y = 0.98 - pointer.y * 0.16;
      }

      lookAt(camera, look, view);
      ctx.fillStyle = BLACK;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = GREEN;
      drawGrid();
      drawCore();
      drawRain();
    };

    const tick = (now: number) => {
      raf = window.requestAnimationFrame(tick);
      if (document.hidden) return;
      // 1ms of slack so timer jitter does not skip an extra display frame.
      if (now - lastFrame < 1000 / FPS - 1) return;
      const dt =
        lastFrame === 0 ? 1 / 60 : Math.min((now - lastFrame) / 1000, 0.1);
      lastFrame = now;
      draw(dt);
    };

    const onVisibility = () => {
      if (!document.hidden && reduced) draw(0);
    };

    resize();

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    if (!reduced) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      raf = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduced]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="scene-canvas h-full w-full"
    />
  );
}
