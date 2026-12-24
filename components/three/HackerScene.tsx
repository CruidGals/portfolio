"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/components/three/usePrefersReducedMotion";

const FOREST = "#07140c";
const FOREST_DEEP = "#040c08";
const CELL = "#1b7a3a";
const SECTION = "#5dff8a";
const GLYPHS = "0123456789ABCDEF";
const FOV = (48 * Math.PI) / 180;
const PHI = (1 + Math.sqrt(5)) / 2;
const GRID_STEPS = 18;
const ALPHA_BUCKETS = 12;
const MAX_BACKING_WIDTH = 1600;
const FONT_STACK =
  "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
const RAIN_FONTS = Array.from(
  { length: 19 },
  (_, index) => `600 ${index + 10}px ${FONT_STACK}`,
);

type Vec3 = { x: number; y: number; z: number };
type RainDrop = {
  x: number;
  y: number;
  z: number;
  speed: number;
  glyph: string;
  bright: number;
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

function fogAlpha(depth: number) {
  if (depth <= 14) return 1;
  if (depth >= 30) return 0;
  return 1 - (depth - 14) / 16;
}

function buildRain(): RainDrop[] {
  const narrow = window.matchMedia("(max-width: 700px)").matches;
  const cols = narrow ? 16 : 24;
  const perCol = narrow ? 5 : 6;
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
        glyph: GLYPHS[(col * 3 + row * 5) % 16] ?? "0",
        bright: row === 0 ? 0.9 : 0.14 + (row % 3) * 0.08,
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

function makeBuckets() {
  return Array.from({ length: ALPHA_BUCKETS }, () => new Path2D());
}

export default function HackerScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", {
      alpha: false,
      desynchronized: true,
    });
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let raf = 0;
    let lastFrame = 0;
    let elapsed = 0;
    let rotX = 0;
    let rotY = 0;
    let drops = buildRain();
    const backdrop = document.createElement("canvas");
    const backdropCtx = backdrop.getContext("2d", { alpha: false });
    const vignetteLayer = document.createElement("canvas");
    const vignetteCtx = vignetteLayer.getContext("2d");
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
    const cellPaths = makeBuckets();
    const sectionPaths = makeBuckets();

    const rebuildBackdrop = () => {
      if (!backdropCtx || !vignetteCtx) return;
      backdrop.width = width;
      backdrop.height = height;
      vignetteLayer.width = width;
      vignetteLayer.height = height;

      const background = backdropCtx.createRadialGradient(
        width * 0.5,
        height * -0.1,
        40,
        width * 0.5,
        height * 0.35,
        Math.max(width, height) * 0.85,
      );
      background.addColorStop(0, "#12331f");
      background.addColorStop(0.42, FOREST);
      background.addColorStop(1, FOREST_DEEP);
      backdropCtx.fillStyle = background;
      backdropCtx.fillRect(0, 0, width, height);

      const vignette = vignetteCtx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.2,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.72,
      );
      vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
      vignette.addColorStop(1, "rgba(0, 0, 0, 0.55)");
      vignetteCtx.clearRect(0, 0, width, height);
      vignetteCtx.fillStyle = vignette;
      vignetteCtx.fillRect(0, 0, width, height);
    };

    const resize = () => {
      const cssWidth = window.innerWidth || 1;
      const cssHeight = window.innerHeight || 1;
      const scale = Math.min(1, MAX_BACKING_WIDTH / cssWidth);
      width = Math.max(1, Math.round(cssWidth * scale));
      height = Math.max(1, Math.round(cssHeight * scale));
      canvas.width = width;
      canvas.height = height;
      drops = buildRain();
      rebuildBackdrop();
      draw(0);
    };

    const onPointerMove = (event: PointerEvent) => {
      pointer.x = (event.clientX / (window.innerWidth || 1)) * 2 - 1;
      pointer.y = (event.clientY / (window.innerHeight || 1)) * 2 - 1;
    };

    const addGridSegment = (
      start: Vec3,
      end: Vec3,
      section: boolean,
      baseAlpha: number,
    ) => {
      const paths = section ? sectionPaths : cellPaths;
      let prevVisible = false;

      for (let stepIndex = 0; stepIndex <= GRID_STEPS; stepIndex += 1) {
        const t = stepIndex / GRID_STEPS;
        const visible = project(
          start.x + (end.x - start.x) * t,
          start.y + (end.y - start.y) * t,
          start.z + (end.z - start.z) * t,
          view,
          width,
          height,
          projectedB,
        );
        if (!visible) {
          prevVisible = false;
          continue;
        }
        if (prevVisible) {
          const alpha =
            baseAlpha * fogAlpha((projectedA.depth + projectedB.depth) / 2);
          if (alpha >= 0.02) {
            const bucket = Math.min(
              ALPHA_BUCKETS - 1,
              Math.round(alpha * (ALPHA_BUCKETS - 1)),
            );
            const path = paths[bucket];
            path.moveTo(projectedA.x, projectedA.y);
            path.lineTo(projectedB.x, projectedB.y);
          }
        }
        projectedA.x = projectedB.x;
        projectedA.y = projectedB.y;
        projectedA.depth = projectedB.depth;
        prevVisible = true;
      }
    };

    const drawGrid = () => {
      const extent = 28;
      const step = 0.55;
      const sectionEvery = 5;
      const zNear = 10;
      const zFar = -18;
      const x0 = -extent * step;
      const x1 = extent * step;

      for (let i = 0; i < ALPHA_BUCKETS; i += 1) {
        cellPaths[i] = new Path2D();
        sectionPaths[i] = new Path2D();
      }

      for (let i = -extent; i <= extent; i += 1) {
        const coord = i * step;
        const section = i % sectionEvery === 0;
        const alpha = section ? 0.55 : 0.28;
        gridStart.x = coord;
        gridStart.y = 0;
        gridStart.z = zFar;
        gridEnd.x = coord;
        gridEnd.y = 0;
        gridEnd.z = zNear;
        addGridSegment(gridStart, gridEnd, section, alpha);
        gridStart.x = x0;
        gridStart.z = coord;
        gridEnd.x = x1;
        gridEnd.z = coord;
        addGridSegment(gridStart, gridEnd, section, alpha);
      }

      ctx.lineWidth = 1;
      for (let bucket = 1; bucket < ALPHA_BUCKETS; bucket += 1) {
        const alpha = bucket / (ALPHA_BUCKETS - 1);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = CELL;
        ctx.stroke(cellPaths[bucket]);
        ctx.strokeStyle = SECTION;
        ctx.stroke(sectionPaths[bucket]);
      }
      ctx.globalAlpha = 1;
    };

    const drawCore = () => {
      const originX = 0;
      const originY = 3.85;
      const originZ = -1.15;
      const shells = [
        { radius: 1.82, color: "rgba(93, 255, 138, 0.36)" },
        { radius: 1.9, color: "rgba(57, 255, 20, 0.09)" },
      ];

      for (let i = 0; i < ICOSA_VERTS.length; i += 1) {
        rotatePoint(ICOSA_VERTS[i], rotX, rotY, rotated[i]);
      }

      ctx.lineWidth = 1;
      for (const shell of shells) {
        ctx.strokeStyle = shell.color;
        ctx.beginPath();
        for (const [ia, ib] of ICOSA_EDGES) {
          const a = rotated[ia];
          const b = rotated[ib];
          const aVisible = project(
            originX + a.x * shell.radius,
            originY + a.y * shell.radius,
            originZ + a.z * shell.radius,
            view,
            width,
            height,
            projectedA,
          );
          const bVisible = project(
            originX + b.x * shell.radius,
            originY + b.y * shell.radius,
            originZ + b.z * shell.radius,
            view,
            width,
            height,
            projectedB,
          );
          if (!aVisible || !bVisible) continue;
          ctx.moveTo(projectedA.x, projectedA.y);
          ctx.lineTo(projectedB.x, projectedB.y);
        }
        ctx.stroke();
      }
    };

    const drawRain = () => {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      let lastFont = "";
      let lastFill = "";

      for (const drop of drops) {
        const y = reduced
          ? drop.y
          : ((((drop.y - elapsed * drop.speed) % 15.5) + 15.5) % 15.5) - 4.2;
        if (!project(drop.x, y, drop.z, view, width, height, projectedA)) {
          continue;
        }

        const depthFade =
          Math.min(1, Math.max(0, (projectedA.depth - 1.2) / 2.8)) *
          Math.min(1, Math.max(0, (26 - projectedA.depth) / 15));
        const sideFade = Math.min(
          1,
          Math.max(0, (Math.hypot(drop.x, drop.z) - 1.2) / 4.3),
        );
        const alpha =
          depthFade * (0.42 + 0.58 * sideFade) * (0.28 + 0.27 * drop.bright);
        if (alpha < 0.04) continue;

        const size = Math.min(
          28,
          Math.max(10, Math.round(22 * (9.5 / Math.max(projectedA.depth, 0.8)))),
        );
        const font = RAIN_FONTS[size - 10] ?? RAIN_FONTS[3];
        const fill = drop.bright > 0.6 ? "#39ff14" : "#5dff8a";
        if (font !== lastFont) {
          ctx.font = font;
          lastFont = font;
        }
        if (fill !== lastFill) {
          ctx.fillStyle = fill;
          lastFill = fill;
        }
        ctx.globalAlpha = alpha;
        ctx.fillText(drop.glyph, projectedA.x, projectedA.y);
      }
      ctx.globalAlpha = 1;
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
      ctx.drawImage(backdrop, 0, 0);

      drawGrid();
      drawCore();
      drawRain();

      ctx.drawImage(vignetteLayer, 0, 0);
    };

    const tick = (now: number) => {
      raf = window.requestAnimationFrame(tick);
      if (document.hidden) return;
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
