import type { Camera, Projected, Vec3 } from "./projection.ts";

const BANDS = 8; // pole to pole
const SLICES = 12; // around the middle

type Edge = { from: number; to: number; faceA: number; faceB: number };

// Vertex 0 is the top pole and the last vertex is the bottom pole.
const VERTS: Vec3[] = [{ x: 0, y: 1, z: 0 }];
for (let band = 1; band < BANDS; band += 1) {
  const down = (Math.PI * band) / BANDS;
  for (let slice = 0; slice < SLICES; slice += 1) {
    const around = (2 * Math.PI * slice) / SLICES;
    VERTS.push({
      x: Math.sin(down) * Math.cos(around),
      y: Math.cos(down),
      z: Math.sin(down) * Math.sin(around),
    });
  }
}
VERTS.push({ x: 0, y: -1, z: 0 });

function vertAt(band: number, slice: number) {
  if (band === 0) return 0;
  if (band === BANDS) return VERTS.length - 1;
  return 1 + (band - 1) * SLICES + (slice % SLICES);
}

// How far a flat face sits from the center, as a share of the radius.
const FACE_INSET = Math.cos(Math.PI / BANDS / 2) * Math.cos(Math.PI / SLICES);

const FACES: Array<[number, number, number, number]> = [];
const FACE_NORMALS: Vec3[] = [];
for (let band = 0; band < BANDS; band += 1) {
  const down = (Math.PI * (band + 0.5)) / BANDS;
  for (let slice = 0; slice < SLICES; slice += 1) {
    const around = (2 * Math.PI * (slice + 0.5)) / SLICES;
    FACE_NORMALS.push({
      x: Math.sin(down) * Math.cos(around),
      y: Math.cos(down),
      z: Math.sin(down) * Math.sin(around),
    });
    FACES.push([
      vertAt(band, slice),
      vertAt(band, slice + 1),
      vertAt(band + 1, slice + 1),
      vertAt(band + 1, slice),
    ]);
  }
}

const EDGES: Edge[] = [];
for (let band = 0; band < BANDS; band += 1) {
  for (let slice = 0; slice < SLICES; slice += 1) {
    const face = band * SLICES + slice;
    EDGES.push({
      from: vertAt(band, slice),
      to: vertAt(band + 1, slice),
      faceA: face,
      faceB: band * SLICES + ((slice + SLICES - 1) % SLICES),
    });
    if (band > 0) {
      EDGES.push({
        from: vertAt(band, slice),
        to: vertAt(band, slice + 1),
        faceA: face,
        faceB: face - SLICES,
      });
    }
  }
}

/** What a ball is drawn onto. With `fill`, it hides what is behind it. */
export type BallPainter = {
  line(from: Projected, to: Projected): void;
  fill?(a: Projected, b: Projected, c: Projected, d: Projected): void;
};

/** A wireframe ball that only shows the side facing the camera. */
export class Ball {
  // Where the ball's own x, y and z directions point.
  private readonly axisX: Vec3 = { x: 1, y: 0, z: 0 };
  private readonly axisY: Vec3 = { x: 0, y: 1, z: 0 };
  private readonly axisZ: Vec3 = { x: 0, y: 0, z: 1 };
  private readonly points: Projected[] = VERTS.map(() => ({
    x: 0,
    y: 0,
    depth: 0,
  }));
  private readonly shown: boolean[] = VERTS.map(() => false);
  private readonly facing: boolean[] = FACE_NORMALS.map(() => false);
  private readonly turned: Vec3 = { x: 0, y: 0, z: 0 };

  /** Points the ball by turning it around y, then around x. */
  setAngles(rotX: number, rotY: number) {
    const { axisX, axisY, axisZ } = this;
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    axisX.x = cosY;
    axisX.y = sinY * sinX;
    axisX.z = -sinY * cosX;
    axisY.x = 0;
    axisY.y = cosX;
    axisY.z = sinX;
    axisZ.x = sinY;
    axisZ.y = -cosY * sinX;
    axisZ.z = cosY * cosX;
  }

  /** Turns the ball around the given axis, whose length is the angle. */
  roll(x: number, y: number, z: number) {
    const angle = Math.hypot(x, y, z);
    if (angle < 1e-9) return;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle) / angle;
    const { axisX, axisY, axisZ } = this;
    for (const axis of [axisX, axisY]) {
      const along =
        ((axis.x * x + axis.y * y + axis.z * z) * (1 - cos)) / (angle * angle);
      const ax = axis.x * cos + (y * axis.z - z * axis.y) * sin + x * along;
      const ay = axis.y * cos + (z * axis.x - x * axis.z) * sin + y * along;
      const az = axis.z * cos + (x * axis.y - y * axis.x) * sin + z * along;
      const length = Math.hypot(ax, ay, az);
      axis.x = ax / length;
      axis.y = ay / length;
      axis.z = az / length;
    }
    // Square the axes up again so small errors never build up.
    const lean = axisX.x * axisY.x + axisX.y * axisY.y + axisX.z * axisY.z;
    axisY.x -= axisX.x * lean;
    axisY.y -= axisX.y * lean;
    axisY.z -= axisX.z * lean;
    axisZ.x = axisX.y * axisY.z - axisX.z * axisY.y;
    axisZ.y = axisX.z * axisY.x - axisX.x * axisY.z;
    axisZ.z = axisX.x * axisY.y - axisX.y * axisY.x;
  }

  private turn(point: Vec3) {
    const { axisX, axisY, axisZ, turned } = this;
    turned.x = axisX.x * point.x + axisY.x * point.y + axisZ.x * point.z;
    turned.y = axisX.y * point.x + axisY.y * point.y + axisZ.y * point.z;
    turned.z = axisX.z * point.x + axisY.z * point.y + axisZ.z * point.z;
  }

  draw(painter: BallPainter, camera: Camera, center: Vec3, radius: number) {
    const { points, shown, facing, turned } = this;
    for (let i = 0; i < VERTS.length; i += 1) {
      this.turn(VERTS[i]);
      shown[i] = camera.project(
        center.x + turned.x * radius,
        center.y + turned.y * radius,
        center.z + turned.z * radius,
        points[i],
      );
    }

    const toEyeX = (camera.eye.x - center.x) / radius;
    const toEyeY = (camera.eye.y - center.y) / radius;
    const toEyeZ = (camera.eye.z - center.z) / radius;
    for (let i = 0; i < FACE_NORMALS.length; i += 1) {
      this.turn(FACE_NORMALS[i]);
      facing[i] =
        turned.x * toEyeX + turned.y * toEyeY + turned.z * toEyeZ > FACE_INSET;
    }

    if (painter.fill) {
      for (let i = 0; i < FACES.length; i += 1) {
        const [a, b, c, d] = FACES[i];
        if (!facing[i] || !shown[a] || !shown[b] || !shown[c] || !shown[d]) {
          continue;
        }
        painter.fill(points[a], points[b], points[c], points[d]);
      }
    }
    for (const edge of EDGES) {
      if (!facing[edge.faceA] && !facing[edge.faceB]) continue;
      if (!shown[edge.from] || !shown[edge.to]) continue;
      painter.line(points[edge.from], points[edge.to]);
    }
  }
}
