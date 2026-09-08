"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";

const RAIN_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  uniform float uReduced;

  attribute float aSpeed;
  attribute float aGlyph;
  attribute float aBright;

  varying float vGlyph;
  varying float vBright;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    float t = mix(uTime, 0.0, uReduced);
    float span = 15.5;
    pos.y = mod(position.y - t * aSpeed, span) - 4.2;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float depth = -mvPosition.z;
    gl_PointSize = clamp(uSize * uPixelRatio * (9.5 / max(depth, 0.8)), 3.0, 28.0);

    vGlyph = aGlyph;
    vBright = aBright;

    float depthFade = smoothstep(1.2, 4.0, depth) * smoothstep(26.0, 11.0, depth);
    float sideFade = smoothstep(1.2, 5.5, length(pos.xz));
    vAlpha = depthFade * mix(0.42, 1.0, sideFade);
  }
`;

const RAIN_FRAG = /* glsl */ `
  uniform sampler2D uMap;

  varying float vGlyph;
  varying float vBright;
  varying float vAlpha;

  void main() {
    float cells = 4.0;
    float idx = floor(vGlyph + 0.5);
    vec2 cell = vec2(mod(idx, cells), floor(idx / cells));
    vec2 local = vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y);
    vec2 uv = (local + cell) / cells;

    vec4 tex = texture2D(uMap, uv);
    if (tex.a < 0.14) discard;

    vec3 neon = vec3(0.365, 1.0, 0.541);
    vec3 hot = vec3(0.224, 1.0, 0.078);
    vec3 color = mix(neon, hot, vBright);
    float alpha = tex.a * vAlpha * mix(0.28, 0.55, vBright);

    gl_FragColor = vec4(color, alpha);
  }
`;

const GLYPHS = "0123456789ABCDEF";

function createGlyphAtlas() {
  const size = 256;
  const cells = 4;
  const cell = size / cells;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return new THREE.Texture();
  }

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = "#5dff8a";
  ctx.font = `600 ${Math.floor(cell * 0.58)}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(57, 255, 20, 0.35)";
  ctx.shadowBlur = 8;

  for (let i = 0; i < cells * cells; i += 1) {
    const x = (i % cells) * cell + cell / 2;
    const y = Math.floor(i / cells) * cell + cell / 2;
    ctx.fillText(GLYPHS[i] ?? "0", x, y);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

function buildRainData() {
  const narrow =
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 700px)").matches;
  const cols = narrow ? 16 : 24;
  const perCol = narrow ? 5 : 6;
  const count = cols * perCol;

  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const glyphs = new Float32Array(count);
  const brights = new Float32Array(count);

  for (let col = 0; col < cols; col += 1) {
    const wing = col < cols / 2 ? -1 : 1;
    const wingIndex = col % Math.floor(cols / 2);
    const wingT = wingIndex / Math.max(Math.floor(cols / 2) - 1, 1);
    const x = wing * (4.6 + wingT * 7.2 + (col % 3) * 0.18);
    const z = -9.5 + (wingIndex % 8) * 1.55 + (col % 2) * 0.28;

    for (let row = 0; row < perCol; row += 1) {
      const i = col * perCol + row;
      positions[i * 3] = x + ((row % 3) - 1) * 0.06;
      positions[i * 3 + 1] = (row / perCol) * 12.5 - 1.4 + (col % 5) * 0.28;
      positions[i * 3 + 2] = z;
      speeds[i] = 0.85 + (col % 7) * 0.26 + row * 0.05;
      glyphs[i] = (col * 3 + row * 5) % 16;
      brights[i] = row === 0 ? 0.9 : 0.14 + (row % 3) * 0.08;
    }
  }

  return { positions, speeds, glyphs, brights };
}

type RainProps = {
  reduced: boolean;
};

export function Rain({ reduced }: RainProps) {
  const atlas = useMemo(() => createGlyphAtlas(), []);
  const data = useMemo(() => buildRainData(), []);
  const timer = useMemo(() => new THREE.Timer(), []);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(data.positions, 3));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(data.speeds, 1));
    geo.setAttribute("aGlyph", new THREE.BufferAttribute(data.glyphs, 1));
    geo.setAttribute("aBright", new THREE.BufferAttribute(data.brights, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3.5, -4), 22);
    return geo;
  }, [data]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMap: { value: atlas },
      uPixelRatio: { value: 1 },
      uSize: { value: 20 },
      uReduced: { value: 0 },
    }),
    [atlas],
  );

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: RAIN_VERT,
        fragmentShader: RAIN_FRAG,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.NormalBlending,
        toneMapped: false,
      }),
    [uniforms],
  );

  useEffect(() => {
    timer.connect(document);

    return () => {
      timer.dispose();
      geometry.dispose();
      material.dispose();
      atlas.dispose();
    };
  }, [atlas, geometry, material, timer]);

  useFrame((state) => {
    timer.update();

    /* Three.js shader uniforms are mutable GPU handles, not React state. */
    /* eslint-disable-next-line react-hooks/immutability -- GPU uniform mutation */
    uniforms.uTime.value = timer.getElapsed();
    uniforms.uPixelRatio.value = state.viewport.dpr;
    uniforms.uReduced.value = reduced ? 1 : 0;
  });

  return (
    <points
      geometry={geometry}
      material={material}
      frustumCulled={false}
    />
  );
}
