"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { GridFloor } from "@/components/three/GridFloor";
import { Rain } from "@/components/three/Rain";
import { usePrefersReducedMotion } from "@/components/three/usePrefersReducedMotion";
import { WireCore } from "@/components/three/WireCore";

const FOREST = "#07140c";
const FOREST_DEEP = "#040c08";

function CameraRig({ reduced }: { reduced: boolean }) {
  const pointer = useRef({ x: 0, y: 0 });
  const lookTarget = useMemo(() => new THREE.Vector3(0, 1.02, -4), []);

  useEffect(() => {
    if (reduced) return;

    const onMove = (event: PointerEvent) => {
      const width = window.innerWidth || 1;
      const height = window.innerHeight || 1;
      pointer.current.x = (event.clientX / width) * 2 - 1;
      pointer.current.y = (event.clientY / height) * 2 - 1;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced]);

  useFrame(({ camera }, delta) => {
    const nx = reduced ? 0 : pointer.current.x;
    const ny = reduced ? 0 : pointer.current.y;
    const lerp = 1 - Math.exp(-delta * 2.35);

    const tx = nx * 0.58;
    const ty = 2.18 - ny * 0.26;
    const tz = 8.35;

    camera.position.x += (tx - camera.position.x) * lerp;
    camera.position.y += (ty - camera.position.y) * lerp;
    camera.position.z += (tz - camera.position.z) * lerp;

    lookTarget.set(nx * 0.38, 0.98 - ny * 0.16, -4.1);
    camera.lookAt(lookTarget);
  });

  return null;
}

function SceneContent({ reduced }: { reduced: boolean }) {
  return (
    <>
      <color attach="background" args={[FOREST]} />
      <fog attach="fog" args={[FOREST_DEEP, 14, 30]} />
      <CameraRig reduced={reduced} />
      <GridFloor />
      <WireCore reduced={reduced} />
      <Rain reduced={reduced} />
    </>
  );
}

export default function HackerScene() {
  const reduced = usePrefersReducedMotion();

  return (
    <div aria-hidden className="h-full w-full">
      <Canvas
        className="h-full w-full"
        style={{ width: "100%", height: "100%", pointerEvents: "none" }}
        dpr={[1, 1.5]}
        flat
        frameloop={reduced ? "demand" : "always"}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
          stencil: false,
        }}
        camera={{ position: [0, 2.18, 8.35], fov: 48, near: 0.1, far: 42 }}
        onCreated={({ gl, invalidate }) => {
          gl.setClearColor(FOREST, 1);
          invalidate();
        }}
      >
        <SceneContent reduced={reduced} />
      </Canvas>
    </div>
  );
}
