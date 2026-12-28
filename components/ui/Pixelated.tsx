"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// How opaque a pixel must be to light up. Lower makes strokes heavier.
const THRESHOLD = 110;

const cache = new Map<string, string>();

function sourceUrl(node: Element, size: number) {
  if (node instanceof HTMLImageElement) return node.src;

  const clone = node.cloneNode(true) as SVGSVGElement;
  clone.removeAttribute("class");
  clone.setAttribute("width", String(size));
  clone.setAttribute("height", String(size));
  clone.setAttribute("color", "#000");
  const markup = new XMLSerializer().serializeToString(clone);
  return `data:image/svg+xml,${encodeURIComponent(markup)}`;
}

/** Draws the image at size x size and keeps each pixel either fully on or off. */
function rasterize(image: HTMLImageElement, size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return "";

  const scale = size / Math.max(image.naturalWidth, image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  ctx.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);

  const { data } = ctx.getImageData(0, 0, size, size);
  let path = "";
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (data[(y * size + x) * 4 + 3] >= THRESHOLD) {
        path += `M${x} ${y}h1v1h-1z`;
      }
    }
  }
  return path;
}

/**
 * Redraws its child (an svg icon or an img) as hard-edged 1px blocks in the
 * current text color. Size it with className; the child fills it.
 */
export function Pixelated({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [pixels, setPixels] = useState<{ size: number; path: string }>();

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let cancelled = false;

    const draw = () => {
      const node = host.querySelector(".pixel-source > *");
      const size = host.clientWidth;
      // Zero while the icon sits in a hidden window; the observer retries.
      if (!node || !size) return;

      const url = sourceUrl(node, size);
      const key = `${size} ${url}`;
      const cached = cache.get(key);
      if (cached) {
        setPixels({ size, path: cached });
        return;
      }

      const image = new Image();
      image.onload = () => {
        const path = rasterize(image, size);
        cache.set(key, path);
        if (!cancelled) setPixels({ size, path });
      };
      image.src = url;
    };

    const observer = new ResizeObserver(draw);
    observer.observe(host);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, []);

  return (
    <span
      ref={ref}
      className={`pixel-icon ${className}`}
      data-ready={Boolean(pixels?.path)}
      aria-hidden="true"
    >
      <span className="pixel-source">{children}</span>
      {pixels?.path ? (
        <svg
          viewBox={`0 0 ${pixels.size} ${pixels.size}`}
          fill="currentColor"
          shapeRendering="crispEdges"
        >
          <path d={pixels.path} />
        </svg>
      ) : null}
    </span>
  );
}
