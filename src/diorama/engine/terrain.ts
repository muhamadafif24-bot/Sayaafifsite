import { Builder } from './geometry';
import { U, V, type Vec3 } from './math';

const { clamp, lerp, smooth, noise, fbm, hex, mix } = U;

export interface SplinePoint {
  x: number;
  z: number;
  y: number;
  w: number;
}

export interface RiverHit {
  d: number;
  e: number;
  y: number;
  w: number;
}

export interface TerrainGrid {
  verts: Float32Array;
  idx: Uint32Array;
  nx: number;
  nz: number;
  step: number;
  H: Float32Array;
}

export const W = 12;
export const Z = 9;
export const BASE = -2.2;
export const SEA = 0.02;
export const LOW = 0.32;
export const LAKE = { x: 4.2, z: -3.2, rx: 1.9, rz: 1.35, y: 1.35 };
export const VOLC = { x: -7.4, z: -5.3, r: 4.7, h: 5.2 };

const RANGE: [number, number, number, number][] = [
  [-0.4, -8.3, 3.0, 2.5],
  [2.2, -8.0, 4.3, 2.9],
  [5.3, -7.9, 3.5, 2.5],
  [7.9, -7.7, 2.9, 2.6],
  [10.7, -7.3, 2.3, 2.4],
];

const HILLS: [number, number, number, number][] = [
  [8.4, -4.4, 1.3, 2.3],
  [10.5, -2.4, 1.5, 2.2],
  [10.7, 0.0, 1.55, 1.75],
  [-11.4, -1.0, 0.9, 2.0],
];

export const FLAT: Record<string, [number, number, number, number, number, number]> = {
  teh: [-4.8, -2.4, -3.7, -2.4, 1.6, 0.35],
  sapi: [-4.2, -2.7, -5.2, -3.95, 1.62, 0.35],
  sayur: [-0.65, 1.0, -3.25, -2.3, 1.58, 0.3],
  kopi: [-0.65, 1.15, -5.15, -4.0, 1.62, 0.35],
  kemah: [-4.6, -3.2, -6.75, -5.65, 1.95, 0.5],
  terasDasar: [-9.7, -5.2, -2.9, 1.2, 0.34, 0.8],
  sawah: [-10.2, -3.7, 1.35, 3.05, 0.31, 0.4],
  pasar: [1.15, 3.7, 1.45, 3.05, 0.33, 0.25],
  desa: [1.05, 5.0, -0.35, 1.45, 0.34, 0.3],
  desaBarat: [-3.45, -2.1, 1.5, 3.0, 0.31, 0.25],
  industri: [6.0, 10.9, 0.7, 3.05, 0.32, 0.4],
  garam: [-11.7, -7.9, 3.75, 4.65, 0.07, 0.2],
  pelabuhan: [5.9, 11.9, 3.0, 4.75, 0.2, 0.25],
};

export const coastZ = (x: number): number => {
  let c = 4.95 + 0.3 * Math.sin(x * 0.72) + 0.16 * Math.sin(x * 1.9 + 1);
  c = lerp(c, 4.78, smooth(5.2, 6.2, x));
  c = lerp(c, 4.78, 1 - smooth(-8.2, -7.2, x));
  return c;
};

export function spline(pts: [number, number, number, number][], step: number): SplinePoint[] {
  const out: SplinePoint[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const cr = (j: number) =>
        0.5 *
        (2 * p1[j] +
          (-p0[j] + p2[j]) * t +
          (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 +
          (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
      out.push({ x: cr(0), z: cr(1), y: lerp(p1[2], p2[2], t), w: lerp(p1[3], p2[3], t) });
    }
  }
  const l = pts[pts.length - 1];
  out.push({ x: l[0], z: l[1], y: l[2], w: l[3] });
  return out;
}

export const RIVERS: SplinePoint[][] = [
  spline(
    [
      [-2.5, -6.9, 2.75, 0.1],
      [-2.3, -5.5, 2.0, 0.15],
      [-1.7, -4.1, 1.53, 0.22],
      [-1.35, -2.75, 1.45, 0.25],
      [-1.2, -2.25, 1.38, 0.25],
      [-1.15, -1.75, 0.62, 0.3],
      [-0.95, -0.6, 0.38, 0.34],
      [-1.7, 0.7, 0.29, 0.42],
      [-1.2, 1.9, 0.22, 0.46],
      [0.0, 3.1, 0.14, 0.48],
      [0.35, 4.3, 0.07, 0.55],
      [0.4, 5.5, 0.025, 0.85],
    ],
    0.12
  ),
  spline(
    [
      [2.55, -2.75, 1.35, 0.17],
      [1.7, -2.25, 1.27, 0.17],
      [1.15, -1.6, 0.72, 0.17],
      [0.35, -0.8, 0.44, 0.18],
      [-0.95, -0.6, 0.38, 0.2],
    ],
    0.12
  ),
  spline(
    [
      [4.5, -6.7, 2.6, 0.09],
      [4.75, -5.6, 1.85, 0.13],
      [4.4, -4.45, 1.37, 0.17],
      [4.3, -4.0, 1.35, 0.2],
    ],
    0.12
  ),
];

export function nearRiver(x: number, z: number): RiverHit | null {
  let best: RiverHit | null = null;
  let bd = 1e9;
  for (const r of RIVERS) {
    for (const p of r) {
      const dx = p.x - x;
      const dz = p.z - z;
      if (Math.abs(dx) > 2.2 || Math.abs(dz) > 2.2) continue;
      const d = Math.sqrt(dx * dx + dz * dz);
      const e = d - p.w;
      if (e < bd) {
        bd = e;
        best = { d, e, y: p.y, w: p.w };
      }
    }
  }
  return best;
}

const rectW = (x: number, z: number, r: number[], soft: number): number => {
  const dx = Math.max(r[0] - x, 0, x - r[1]);
  const dz = Math.max(r[2] - z, 0, z - r[3]);
  return 1 - smooth(0, soft, Math.hypot(dx, dz));
};

export const lakeE = (x: number, z: number): number =>
  Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) + noise(x * 1.8, z * 1.8) * 0.07;

export function height(x: number, z: number): number {
  const n = fbm(x * 0.9, z * 0.9);
  let h = LOW + n * 0.07;
  const pl = rectW(x, z, [-5.0, 6.5, -6.6, -2.5], 1.0);
  h = lerp(h, 1.58 + n * 0.1, pl);
  h = lerp(h, 1.52 + n * 0.06, rectW(x, z, [2.5, 6.3, -3.2, -1.65], 0.75));

  const dx = x - VOLC.x;
  const dz = z - VOLC.z;
  const d = Math.hypot(dx, dz);
  if (d < VOLC.r) {
    const a = Math.atan2(dz, dx);
    const gully =
      1 +
      (0.09 * Math.sin(a * 11 + noise(d, a) * 2) + 0.07 * fbm(x * 1.6, z * 1.6)) *
        smooth(0.5, 1.8, d);
    let c = VOLC.h * Math.pow(1 - d / VOLC.r, 1.45) * gully + LOW;
    if (d < 0.62) c = VOLC.h * Math.pow(1 - 0.62 / VOLC.r, 1.45) + LOW - (0.62 - d) * 1.35;
    h = Math.max(h, c);
  }
  for (const [px, pz, ph, pr] of RANGE) {
    const q = Math.hypot((x - px) * (1 + 0.12 * noise(x * 1.4, z * 1.4)), z - pz);
    if (q < pr) {
      h = Math.max(h, LOW + ph * Math.pow(1 - q / pr, 1.25) * (1 + 0.2 * fbm(x * 1.7, z * 1.7)));
    }
  }
  for (const [px, pz, ph, pr] of HILLS) {
    const q = Math.hypot(x - px, z - pz);
    if (q < pr) h = Math.max(h, LOW + ph * (1 - smooth(0, pr, q)) * (1 + 0.18 * n));
  }
  for (const k in FLAT) {
    const f = FLAT[k];
    const w = rectW(x, z, f, f[5]);
    if (w > 0) h = lerp(h, f[4], w);
  }

  const cz = z - coastZ(x);
  if (cz > -0.95) h = lerp(h, 0.06, smooth(-0.95, 0, cz) * (x > 5.6 || x < -7.8 ? 0.15 : 1));
  if (cz > 0) {
    h =
      Math.min(h, 0.04) -
      smooth(0, 0.35, cz) * 0.2 -
      smooth(0.2, 3.6, cz) * 1.35 +
      fbm(x * 1.3, z * 1.3) * 0.08 * smooth(0.3, 1, cz);
  }

  const e = lakeE(x, z);
  if (e < 1) h = LAKE.y - 0.07 - 0.5 * (1 - e * e);
  else if (e < 1.4) h = lerp(LAKE.y + 0.07, h, smooth(1, 1.4, e));

  const r = nearRiver(x, z);
  if (r && e >= 1) {
    if (r.e < 0) h = Math.min(cz > 0 ? h : 1e9, r.y - 0.06 - 0.17 * (1 - (r.d / r.w) ** 2));
    else if (r.e < 0.55 && cz < 0.1) h = lerp(r.y + 0.05, h, smooth(0, 0.55, r.e));
  }
  return h;
}

let grid: TerrainGrid | null = null;

export function heightAt(x: number, z: number): number {
  if (!grid) return height(x, z);
  const { nx, nz, step, H } = grid;
  const fx = clamp((x + W) / step, 0, nx - 1.001);
  const fz = clamp((z + Z) / step, 0, nz - 1.001);
  const i = fx | 0;
  const j = fz | 0;
  const u = fx - i;
  const v = fz - j;
  return lerp(lerp(H[j * nx + i], H[j * nx + i + 1], u), lerp(H[(j + 1) * nx + i], H[(j + 1) * nx + i + 1], u), v);
}

export function surfaceAt(x: number, z: number): number {
  let h = heightAt(x, z);
  if (z > coastZ(x) - 0.2) h = Math.max(h, SEA);
  if (lakeE(x, z) < 1.1) h = Math.max(h, LAKE.y);
  return h;
}

export function classify(x: number, z: number): string {
  const cz = z - coastZ(x);
  const r = nearRiver(x, z);
  if (cz > 0.15) return 'laut';
  if (lakeE(x, z) < 1.15) return 'danau';
  if (r && r.e < 0.14) return 'sungai';
  if (cz > -0.85) return 'pantai';
  const h = heightAt(x, z);
  if (rectW(x, z, FLAT.terasDasar, 0.1) > 0.5 && Math.hypot(x + 7.4, z + 0.9) < 2.4) return 'terasering';
  if (Math.hypot(x - VOLC.x, z - VOLC.z) < 3.5 && h > 1.0) return 'gunung';
  if (z < -5.6 && h > 2.0 && x > -3.5) return 'pegunungan';
  if (x > 6.2 && z < -1.2) return 'hutan';
  if (x > 8.8 && z < 1.0 && h > 0.6) return 'perbukitan';
  if (h > 1.2) return 'dataran-tinggi';
  if (rectW(x, z, FLAT.desa, 0.1) > 0.5 || rectW(x, z, FLAT.desaBarat, 0.1) > 0.5) return 'permukiman';
  return 'dataran-rendah';
}

function groundColor(x: number, z: number, h: number, slope: number): Vec3 {
  const cz = z - coastZ(x);
  const n = fbm(x * 2.3 + 3, z * 2.3);
  const n2 = noise(x * 6, z * 6);
  let c: Vec3;
  if (cz > 0.05) c = mix(hex(0xe3cf8f), hex(0x2c6178), smooth(0.05, 1.5, -h));
  else if (cz > -0.8 && h < 0.3 && x < 5.8 && x > -7.9) {
    c = mix(hex(0x9fc25a), hex(0xefdca6), smooth(-0.8, -0.5, cz));
  } else {
    c = hex(0x8fc752);
    c = mix(c, hex(0x86a948), smooth(0.8, 1.4, h));
    const forest = rectW(x, z, [6.5, 12, -6.2, -1.3], 1.1);
    c = mix(c, hex(0x2e6b32), forest);
    const dv = Math.hypot(x - VOLC.x, z - VOLC.z);
    if (dv < VOLC.r) {
      c = mix(c, hex(0x4f7a36), smooth(1.0, 1.8, h));
      c = mix(c, hex(0x9a7148), smooth(2.1, 2.9, h + n * 0.4));
      c = mix(c, hex(0x6f5a4c), smooth(3.6, 4.5, h + n * 0.3));
      if (dv < 0.6) c = mix(hex(0x3f302b), c, smooth(0.3, 0.6, dv));
    } else if (z < -5.0) {
      c = mix(c, hex(0x5d7f38), smooth(1.9, 2.4, h));
      c = mix(c, hex(0x9b744c), smooth(2.4, 3.1, h + n * 0.4));
      c = mix(c, hex(0xc4a886), smooth(3.8, 4.4, h + n * 0.3));
    }
    if (slope > 0.9 && h > 0.9) c = mix(c, hex(0x8d6a49), smooth(0.9, 2.0, slope) * (1 - forest * 0.8));
  }
  const paint = (f: string, color: number, soft?: number) => {
    const w = rectW(x, z, FLAT[f], soft || 0.15);
    if (w > 0) c = mix(c, hex(color), w * 0.92);
  };
  paint('teh', 0x6f9440);
  paint('sayur', 0x8b6240);
  paint('kopi', 0x7b7a3c);
  paint('sawah', 0xb9a24a);
  paint('pasar', 0xcbb98f);
  paint('industri', 0xa9aaa6);
  paint('garam', 0xb59a78, 0.05);
  paint('pelabuhan', 0xb4b4b0, 0.05);
  paint('desa', 0xa9c06a);
  paint('kemah', 0xa7b866);
  const r = nearRiver(x, z);
  if (r && r.e < 0.16 && cz < 0) c = mix(hex(0x7d7350), c, smooth(0, 0.16, r.e));
  const e = lakeE(x, z);
  if (e < 1.12) c = mix(hex(0x5d7458), c, smooth(1.0, 1.12, e));
  const k = 1 + n * 0.09 + n2 * 0.035;
  return [clamp(c[0] * k, 0, 1), clamp(c[1] * k, 0, 1), clamp(c[2] * k, 0, 1)];
}

export function buildTerrain(step: number): TerrainGrid {
  const nx = Math.round((2 * W) / step) + 1;
  const nz = Math.round((2 * Z) / step) + 1;
  const H = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      H[j * nx + i] = height(-W + i * step, -Z + j * step);
    }
  }
  const at = (i: number, j: number) => H[clamp(j, 0, nz - 1) * nx + clamp(i, 0, nx - 1)];
  const verts = new Float32Array(nx * nz * 16);
  const idx: number[] = [];
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = -W + i * step;
      const z = -Z + j * step;
      const h = at(i, j);
      const gx = (at(i + 1, j) - at(i - 1, j)) / (2 * step);
      const gz = (at(i, j + 1) - at(i, j - 1)) / (2 * step);
      const n = V.norm([-gx, 1, -gz]);
      const c = groundColor(x, z, h, Math.hypot(gx, gz));
      verts.set([x, h, z, n[0], n[1], n[2], c[0], c[1], c[2]], (j * nx + i) * 16);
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
  const g = { verts, idx: new Uint32Array(idx), nx, nz, step, H };
  if (!grid) grid = g;
  return g;
}

export function buildSides(b: Builder, step: number) {
  const layers: [number, number][] = [
    [0.16, 0x6f8f3c],
    [0.5, 0x8a5a36],
    [0.55, 0xb07b47],
    [0.6, 0x7a5a45],
    [9, 0x5b5360],
  ];
  const edge = (x0: number, z0: number, x1: number, z1: number) => {
    let a0 = height(x0, z0);
    let a1 = height(x1, z1);
    for (const [t, c] of layers) {
      const b0 = Math.max(BASE, a0 - t);
      const b1 = Math.max(BASE, a1 - t);
      b.quad([x0, b0, z0], [x1, b1, z1], [x1, a1, z1], [x0, a0, z0], c);
      a0 = b0;
      a1 = b1;
      if (a0 <= BASE && a1 <= BASE) break;
    }
  };
  for (let x = -W; x < W - 1e-6; x += step) {
    edge(x, Z, x + step, Z);
    edge(x + step, -Z, x, -Z);
  }
  for (let z = -Z; z < Z - 1e-6; z += step) {
    edge(-W, z, -W, z + step);
    edge(W, z + step, W, z);
  }
  b.box(0, BASE - 0.45, 0, 2 * W + 0.7, 0.45, 2 * Z + 0.7, 0x6b4328, 0x835735);
  b.box(0, BASE - 0.62, 0, 2 * W + 1.1, 0.17, 2 * Z + 1.1, 0x4a2d1b);
  b.tri([11.2, BASE + 0.01, -9.32], [11.55, BASE + 0.01, -9.05], [10.85, BASE + 0.01, -9.05], 0xf5d36b);
}

export function buildWater(step: number): Float32Array {
  const d: number[] = [];
  const v = (x: number, y: number, z: number, dep: number, u: number, w: number, k: number) =>
    d.push(x, y, z, dep, u, w, k);
  const sstep = step < 0.2 ? 0.2 : 0.5;
  for (let x = -W; x < W - 1e-6; x += sstep) {
    for (let z = 3.8; z < Z - 1e-6; z += sstep) {
      const z1 = Math.min(z + sstep, Z);
      const x1 = x + sstep;
      const P: [number, number][] = [
        [x, z],
        [x1, z],
        [x1, z1],
        [x, z1],
      ];
      const hs = P.map((p) => height(p[0], p[1]));
      if (Math.min(...hs) > SEA || P.every((p) => p[1] < coastZ(p[0]) - 0.25)) continue;
      for (const k of [0, 1, 2, 0, 2, 3]) {
        v(P[k][0], SEA, P[k][1], Math.max(0, SEA - hs[k]), P[k][0], P[k][1], 0);
      }
    }
  }
  const side = (x0: number, z0: number, x1: number, z1: number) => {
    const h0 = height(x0, z0);
    const h1 = height(x1, z1);
    if (h0 > SEA && h1 > SEA) return;
    const Q: Vec3[] = [
      [x0, Math.min(h0, SEA), z0],
      [x1, Math.min(h1, SEA), z1],
      [x1, SEA, z1],
      [x0, SEA, z0],
    ];
    for (const k of [0, 1, 2, 0, 2, 3]) {
      v(Q[k][0], Q[k][1], Q[k][2], SEA - Q[k][1], 0, 0, 3);
    }
  };
  for (let x = -W; x < W - 1e-6; x += sstep) side(x, Z + 0.003, x + sstep, Z + 0.003);
  for (let z = 4; z < Z - 1e-6; z += sstep) {
    side(-W - 0.003, z, -W - 0.003, Math.min(Z, z + sstep));
    side(W + 0.003, z, W + 0.003, Math.min(Z, z + sstep));
  }
  RIVERS.forEach((r) => {
    let len = 0;
    const rows = r.map((p, i) => {
      const a = r[Math.max(0, i - 1)];
      const b = r[Math.min(r.length - 1, i + 1)];
      const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const sx = -(b.z - a.z) / l;
      const sz = (b.x - a.x) / l;
      if (i) len += Math.hypot(p.x - r[i - 1].x, p.z - r[i - 1].z);
      const slope = Math.abs(b.y - a.y) / l;
      return { p, sx, sz, len, fall: slope > 0.55 };
    });
    for (let i = 0; i < rows.length - 1; i++) {
      const A = rows[i];
      const B = rows[i + 1];
      if (A.p.z > coastZ(A.p.x) + 0.1) break;
      const kind = A.fall || B.fall ? 4 : 1;
      for (let s = 0; s < 3; s++) {
        const o0 = -1.12 + s * 0.7467;
        const o1 = o0 + 0.7467;
        const pt = (R: typeof A, o: number): [number, number, number, number, number, number, number] => [
          R.p.x + R.sx * R.p.w * o,
          R.p.y + 0.004,
          R.p.z + R.sz * R.p.w * o,
          0.22 * (1 - Math.min(1, o * o)) + 0.03,
          o,
          R.len,
          kind,
        ];
        const Q = [pt(A, o0), pt(A, o1), pt(B, o1), pt(B, o0)];
        for (const k of [0, 1, 2, 0, 2, 3]) v(...Q[k]);
      }
    }
  });
  const N = 48;
  const R = [0, 0.35, 0.7, 0.95, 1.13];
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < R.length - 1; j++) {
      const pt = (a: number, r: number): [number, number, number, number, number, number, number] => {
        const x = LAKE.x + Math.cos(a) * LAKE.rx * r;
        const z = LAKE.z + Math.sin(a) * LAKE.rz * r;
        return [x, LAKE.y, z, Math.max(0.02, 0.5 * (1 - r * r)), x, z, 2];
      };
      const a0 = (i / N) * 6.28318;
      const a1 = ((i + 1) / N) * 6.28318;
      const Q = [pt(a0, R[j]), pt(a1, R[j]), pt(a1, R[j + 1]), pt(a0, R[j + 1])];
      for (const k of [0, 1, 2, 0, 2, 3]) v(...Q[k]);
    }
  }
  return new Float32Array(d);
}
