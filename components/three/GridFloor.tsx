"use client";

import { Grid } from "@react-three/drei";

export function GridFloor() {
  return (
    <Grid
      position={[0, 0, 0]}
      args={[1, 1]}
      cellSize={0.55}
      cellThickness={0.45}
      cellColor="#1b7a3a"
      sectionSize={2.75}
      sectionThickness={0.95}
      sectionColor="#5dff8a"
      fadeDistance={22}
      fadeStrength={1.55}
      fadeFrom={1}
      infiniteGrid
    />
  );
}
