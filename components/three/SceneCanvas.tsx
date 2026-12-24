"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const HackerScene = dynamic(() => import("@/components/three/HackerScene"), {
  ssr: false,
});

export function SceneCanvas() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[var(--bg-forest)]">
      {ready ? <HackerScene /> : null}
    </div>
  );
}
