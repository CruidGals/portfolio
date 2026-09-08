"use client";

import dynamic from "next/dynamic";

const HackerScene = dynamic(() => import("@/components/three/HackerScene"), {
  ssr: false,
});

export function SceneCanvas() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <HackerScene />
    </div>
  );
}
