import { U, V, type Vec3 } from './math';
import * as T from './terrain';

const { clamp, lerp, smooth, noise, fbm } = U;

export interface DisasterGeometries {
  craterLava: Float32Array;     // layout [3, 3] => x, y, z, normR, angle, seed
  lavaStreams: Float32Array;    // layout [3, 3] => x, y, z, tDown, edge, seed
  magmaUnit: Float32Array;      // layout [3, 3] => x, y, z, nx, ny, nz
  plumeUnit: Float32Array;      // layout [3, 3] => x, y, z, nx, ny, nz
  floodGrid: { verts: Float32Array; idx: Uint32Array }; // layout [3, 4] => x, groundY, z, refY, maxRise, delay, flowMag
  rainDrops: Float32Array;      // layout [3, 3] => x, y, z, seed, streak, 0
  tsunamiGrid: { verts: Float32Array; idx: Uint32Array }; // layout [3, 4] => x, groundY, z, coastZ, isSide, sideBaseY, 0
}

export function buildCraterLavaGeometry(): Float32Array {
  const data: number[] = [];
  const segs = 36;
  const rings = 8;
  const maxR = 0.72;
  const pushV = (x: number, y: number, z: number, nr: number, ang: number, seed: number) => {
    data.push(x, y, z, nr, ang, seed);
  };
  for (let r = 0; r < rings; r++) {
    const r0 = (r / rings) * maxR;
    const r1 = ((r + 1) / rings) * maxR;
    const nr0 = r / rings;
    const nr1 = (r + 1) / rings;
    for (let s = 0; s < segs; s++) {
      const a0 = (s / segs) * Math.PI * 2;
      const a1 = ((s + 1) / segs) * Math.PI * 2;
      const pt = (rad: number, ang: number, nr: number): [number, number, number, number, number, number] => {
        const px = T.VOLC.x + Math.cos(ang) * rad;
        const pz = T.VOLC.z + Math.sin(ang) * rad;
        const gy = T.height(px, pz);
        return [px, gy, pz, nr, ang, noise(px * 2.1, pz * 2.1)];
      };
      const A = pt(r0, a0, nr0);
      const B = pt(r0, a1, nr0);
      const C = pt(r1, a1, nr1);
      const D = pt(r1, a0, nr1);
      if (r === 0) {
        pushV(...A);
        pushV(...C);
        pushV(...D);
      } else {
        pushV(...A);
        pushV(...B);
        pushV(...C);
        pushV(...A);
        pushV(...C);
        pushV(...D);
      }
    }
  }
  return new Float32Array(data);
}

export function buildLavaStreamsGeometry(): Float32Array {
  const data: number[] = [];
  const streams: { angle: number; curve: number; width: number; lenR: number; seed: number }[] = [
    { angle: 0.78, curve: 0.24, width: 0.34, lenR: 4.35, seed: 1.1 }, // SE toward foothills
    { angle: 1.48, curve: -0.22, width: 0.30, lenR: 4.25, seed: 2.7 }, // S toward terasering slope
    { angle: 2.25, curve: 0.18, width: 0.25, lenR: 3.9, seed: 4.3 },  // SW flank
    { angle: 0.18, curve: -0.16, width: 0.24, lenR: 3.85, seed: 5.9 }, // E flank
    { angle: -0.82, curve: 0.2, width: 0.22, lenR: 3.6, seed: 7.4 },  // NE flank
  ];

  const steps = 46;
  const crossOffsets = [-1.0, -0.5, 0.0, 0.5, 1.0];

  const pushV = (p: Vec3, tDown: number, edge: number, seed: number) => {
    data.push(p[0], p[1], p[2], tDown, edge, seed);
  };

  for (const st of streams) {
    const rows: { pts: Vec3[]; t: number }[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const r = lerp(0.45, st.lenR, t);
      const ang =
        st.angle +
        Math.sin(t * Math.PI * 2.1 + st.seed) * st.curve +
        fbm(t * 3.0, st.seed) * 0.12;
      const cx = T.VOLC.x + Math.cos(ang) * r;
      const cz = T.VOLC.z + Math.sin(ang) * r;

      // Perpendicular tangent
      const nx = -Math.sin(ang);
      const nz = Math.cos(ang);
      const halfW = st.width * (0.45 + 0.75 * Math.sin(clamp(t * 1.15, 0.05, 0.95) * Math.PI)) * (1 + 0.15 * noise(t * 8, st.seed));

      const pts: Vec3[] = crossOffsets.map((e) => {
        const px = cx + nx * halfW * e;
        const pz = cz + nz * halfW * e;
        const h = T.height(px, pz);
        // Rounded molten channel bulge in center, seated cleanly into terrain at edges
        const profile = (1 - e * e) * 0.058 + 0.008;
        return [px, h + profile, pz];
      });
      rows.push({ pts, t });
    }

    for (let i = 0; i < steps; i++) {
      const rA = rows[i];
      const rB = rows[i + 1];
      for (let c = 0; c < crossOffsets.length - 1; c++) {
        const e0 = crossOffsets[c];
        const e1 = crossOffsets[c + 1];
        pushV(rA.pts[c], rA.t, e0, st.seed);
        pushV(rA.pts[c + 1], rA.t, e1, st.seed);
        pushV(rB.pts[c + 1], rB.t, e1, st.seed);

        pushV(rA.pts[c], rA.t, e0, st.seed);
        pushV(rB.pts[c + 1], rB.t, e1, st.seed);
        pushV(rB.pts[c], rB.t, e0, st.seed);
      }
    }
  }

  return new Float32Array(data);
}

const phi = (1 + Math.sqrt(5)) / 2;
const RAW_P: Vec3[] = [
  [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
  [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
  [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
];
const ICO_P = RAW_P.map(V.norm);
const ICO_I: [number, number, number][] = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
];

function buildSubdividedSphere(subdivisions: number, jitter: number): Float32Array {
  let faces: [Vec3, Vec3, Vec3][] = ICO_I.map((f) => [ICO_P[f[0]], ICO_P[f[1]], ICO_P[f[2]]]);
  for (let s = 0; s < subdivisions; s++) {
    const next: [Vec3, Vec3, Vec3][] = [];
    for (const [a, b, c] of faces) {
      const m = (p: Vec3, q: Vec3): Vec3 => V.norm([p[0] + q[0], p[1] + q[1], p[2] + q[2]]);
      const ab = m(a, b);
      const bc = m(b, c);
      const ca = m(c, a);
      next.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
    }
    faces = next;
  }

  const deform = (v: Vec3): Vec3 => {
    if (jitter <= 0) return v;
    const k = 1 + jitter * (fbm(v[0] * 2.5 + 1.3, v[1] * 2.5 - v[2] * 2.1) - 0.15);
    return [v[0] * k, v[1] * k, v[2] * k];
  };

  const out: number[] = [];
  for (const [a, b, c] of faces) {
    const pa = deform(a);
    const pb = deform(b);
    const pc = deform(c);
    const na = V.norm(a);
    const nb = V.norm(b);
    const nc = V.norm(c);
    out.push(pa[0], pa[1], pa[2], na[0], na[1], na[2]);
    out.push(pb[0], pb[1], pb[2], nb[0], nb[1], nb[2]);
    out.push(pc[0], pc[1], pc[2], nc[0], nc[1], nc[2]);
  }
  return new Float32Array(out);
}

export function buildFloodGeometry(): { verts: Float32Array; idx: Uint32Array } {
  const step = 0.18;
  const xMin = -T.W + 0.04;
  const xMax = T.W - 0.04;
  const zMin = -T.Z + 0.04;
  const zMax = 5.35;
  const nx = Math.round((xMax - xMin) / step) + 1;
  const nz = Math.round((zMax - zMin) / step) + 1;
  const verts = new Float32Array(nx * nz * 7);

  for (let j = 0; j < nz; j++) {
    const z = zMin + j * step;
    for (let i = 0; i < nx; i++) {
      const x = xMin + i * step;
      const groundY = T.height(x, z);
      const cz = T.coastZ(x);
      const e = T.lakeE(x, z);
      const r = T.nearRiver(x, z);

      let refY = groundY - 0.25;
      let maxRise = 0.0;
      let delay = 0.0;
      let flowMag = 0.3;

      if (z < cz + 0.15) {
        // 1. Lake basin & plateau rim overflow
        const lakeProximity = clamp(1 - (e - 0.8) / 1.45, 0, 1);
        // 2. River channel & foothills surge
        const rivDist = r ? Math.max(0, r.e) : 99;
        const rivProximity = r ? clamp(1 - rivDist / 2.2, 0, 1) : 0;
        // 3. Broad lowland floodplain connected to main river & lake outflow
        const inLowlandCorridor =
          x > -10.8 && x < 7.2 && z > -2.3 && z < cz + 0.05 && groundY < 0.72;
        const plainEdgeFade = inLowlandCorridor
          ? clamp((7.2 - x) / 1.6, 0, 1) * clamp((x + 10.8) / 1.4, 0, 1) * clamp((0.72 - groundY) / 0.28, 0, 1)
          : 0;

        if (lakeProximity > 0.01 && e < 2.25) {
          const lakeLevel = T.LAKE.y;
          refY = lakeLevel - 0.03;
          maxRise = 0.44 * lakeProximity;
          delay = clamp((e - 0.95) * 0.35, 0, 0.35);
          flowMag = 0.45;
        }

        if (rivProximity > 0.01 && r) {
          const rivRef = r.y - 0.01;
          const rivRise = 0.46 * rivProximity;
          const rivDelay = clamp(rivDist * 0.22, 0.02, 0.45);
          if (rivRef + rivRise > refY + maxRise) {
            refY = rivRef;
            maxRise = rivRise;
            delay = rivDelay;
            flowMag = 1.0;
          }
        }

        if (plainEdgeFade > 0.02) {
          // Lowland river mouth / plain level ~0.26..0.34, rising to ~0.70 at peak flood
          const plainRef = 0.26;
          const plainRise = 0.44 * plainEdgeFade;
          const distFromMainRiver = r ? Math.max(0, r.e) : Math.abs(x + 0.8);
          const plainDelay = clamp(0.18 + distFromMainRiver * 0.08, 0.18, 0.72);
          if (plainRef + plainRise > refY + maxRise) {
            refY = plainRef;
            maxRise = plainRise;
            delay = plainDelay;
            flowMag = 0.65;
          }
        }
      }

      const off = (j * nx + i) * 7;
      verts[off] = x;
      verts[off + 1] = groundY;
      verts[off + 2] = z;
      verts[off + 3] = refY;
      verts[off + 4] = maxRise;
      verts[off + 5] = delay;
      verts[off + 6] = flowMag;
    }
  }

  const idx: number[] = [];
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }

  return { verts, idx: new Uint32Array(idx) };
}

export function buildTsunamiGeometry(): { verts: Float32Array; idx: Uint32Array } {
  const step = 0.15;
  const xMin = -T.W;
  const xMax = T.W;
  const zMin = 1.1;
  const zMax = T.Z;
  const nx = Math.round((xMax - xMin) / step) + 1;
  const nz = Math.round((zMax - zMin) / step) + 1;

  const vertsList: number[] = [];
  const idx: number[] = [];

  const pushV = (x: number, groundY: number, z: number, coastZ: number, isSide: number, sideBaseY: number) => {
    vertsList.push(x, groundY, z, coastZ, isSide, sideBaseY, 0);
  };

  // Main tsunami ocean + coastal run-up surface
  for (let j = 0; j < nz; j++) {
    const z = Math.min(zMax, zMin + j * step);
    for (let i = 0; i < nx; i++) {
      const x = Math.min(xMax, xMin + i * step);
      const gy = T.height(x, z);
      const cz = T.coastZ(x);
      pushV(x, gy, z, cz, 0, 0);
    }
  }
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }

  // Cutaway side skirts along x = -W, x = +W, z = Z so the giant wave forms a solid museum cross-section block!
  const addSkirt = (pts: { x: number; z: number }[]) => {
    const baseIdx = vertsList.length / 7;
    for (let i = 0; i < pts.length; i++) {
      const { x, z } = pts[i];
      const gy = T.height(x, z);
      const cz = T.coastZ(x);
      const botY = Math.min(gy, T.SEA);
      // Top vertex moves with wave; bottom vertex stays anchored at seabed
      pushV(x, gy, z, cz, 1, botY); // top (moves)
      pushV(x, gy, z, cz, 2, botY); // bottom (fixed at seabed)
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const t0 = baseIdx + i * 2;
      const b0 = t0 + 1;
      const t1 = t0 + 2;
      const b1 = t0 + 3;
      idx.push(b0, b1, t1, b0, t1, t0);
    }
  };

  const frontPts: { x: number; z: number }[] = [];
  for (let i = 0; i < nx; i++) frontPts.push({ x: Math.min(xMax, xMin + i * step), z: T.Z + 0.004 });
  addSkirt(frontPts);

  const leftPts: { x: number; z: number }[] = [];
  for (let j = 0; j < nz; j++) leftPts.push({ x: -T.W - 0.004, z: Math.min(zMax, zMin + j * step) });
  addSkirt(leftPts);

  const rightPts: { x: number; z: number }[] = [];
  for (let j = 0; j < nz; j++) rightPts.push({ x: T.W + 0.004, z: Math.min(zMax, zMin + j * step) });
  addSkirt(rightPts);

  return { verts: new Float32Array(vertsList), idx: new Uint32Array(idx) };
}

export function buildRainGeometry(): Float32Array {
  const R = U.rng(994411);
  const count = 650;
  const data: number[] = [];
  for (let i = 0; i < count; i++) {
    const x = -11.6 + R() * 23.2;
    const y = R() * 7.5;
    const z = -8.6 + R() * 14.5;
    const seed = R();
    const len = 0.28 + R() * 0.24;
    const tilt = 0.05;
    // Triangle thin streak (store base y in all 3 vertices and len in aMeta.z to prevent wrap stretching)
    data.push(x, y, z, seed, 0, len);
    data.push(x + 0.014, y, z, seed, 0, len);
    data.push(x + tilt, y, z + 0.012, seed, 1, len);
  }
  return new Float32Array(data);
}

export function buildDisasterGeometries(): DisasterGeometries {
  return {
    craterLava: buildCraterLavaGeometry(),
    lavaStreams: buildLavaStreamsGeometry(),
    magmaUnit: buildSubdividedSphere(1, 0.28),
    plumeUnit: buildSubdividedSphere(2, 0.16),
    floodGrid: buildFloodGeometry(),
    rainDrops: buildRainGeometry(),
    tsunamiGrid: buildTsunamiGeometry(),
  };
}
