"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useDesktopState } from "@/components/desktop/DesktopProvider";
import { useMediaQuery } from "@/components/three/useMediaQuery";

const HackerScene = dynamic(() => import("@/components/three/HackerScene"), {
  ssr: false,
});

export function SceneCanvas() {
  const [ready, setReady] = useState(false);
  const { order } = useDesktopState();
  // Windows fill the whole screen at this size.
  const fullscreenWindows = useMediaQuery("(max-width: 767px)");

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[var(--black)]">
      {ready ? <HackerScene covered={fullscreenWindows && order.length > 0} /> : null}
    </div>
  );
}
