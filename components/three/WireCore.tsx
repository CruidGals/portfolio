"use client";

import { Icosahedron } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";

type WireCoreProps = {
  reduced: boolean;
};

export function WireCore({ reduced }: WireCoreProps) {
  const group = useRef<Group>(null);

  useFrame((_, delta) => {
    if (!group.current || reduced) return;
    group.current.rotation.y += delta * 0.11;
    group.current.rotation.x += delta * 0.038;
  });

  return (
    <group ref={group} position={[0, 3.85, -1.15]}>
      <Icosahedron args={[1.82, 0]}>
        <meshBasicMaterial
          color="#5dff8a"
          wireframe
          transparent
          opacity={0.36}
          depthWrite={false}
        />
      </Icosahedron>
      <Icosahedron args={[1.9, 0]}>
        <meshBasicMaterial
          color="#39ff14"
          wireframe
          transparent
          opacity={0.09}
          depthWrite={false}
        />
      </Icosahedron>
    </group>
  );
}
