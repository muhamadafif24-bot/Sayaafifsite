import { ACTIVITIES } from '../data/curriculum';
import { buildDisasterGeometries, type DisasterGeometries } from './disasters';
import { Builder } from './geometry';
import { M, U } from './math';
import * as T from './terrain';

export interface DynamicItem {
  b: Builder;
  update: (t: number) => Float32Array;
}

export interface WorldData {
  ground: T.TerrainGrid;
  water: Float32Array;
  dynamics: DynamicItem[];
  disasters?: DisasterGeometries;
  statics: {
    Medan_Samping: Builder;
    Vegetasi: Builder;
    Pertanian: Builder;
    Bangunan: Builder;
    Warga: Builder;
  };
}

const TAU = Math.PI * 2;

export function buildWorld(lod = 0): WorldData {
  const R = U.rng(20261126);
  const rnd = (a: number, b: number) => a + R() * (b - a);
  const pick = <A,>(a: A[]): A => a[(R() * a.length) | 0];

  const ground = T.buildTerrain(lod ? 0.28 : 0.1);
  const H = (x: number, z: number) => T.heightAt(x, z);

  const veg = new Builder(lod);
  const farm = new Builder(lod);
  const town = new Builder(lod);
  const folk = new Builder(lod);
  const base = new Builder(lod);
  const dynamics: DynamicItem[] = [];
  const dyn = (make: (b: Builder) => void, update: (t: number) => Float32Array) => {
    const b = new Builder(lod);
    make(b);
    dynamics.push({ b, update });
  };

  T.buildSides(base, lod ? 0.56 : 0.2);

  /* ================= MINIATUR WARGA ================= */
  const SHIRT = [0xd9463e, 0x2f7fd1, 0xf2b134, 0x7b4fb5, 0x2f9e6e, 0xe97b3a, 0xf4f1e8, 0xd4558a];
  const SKIN = [0xc98a5e, 0xb9774c, 0xd89c70];
  interface PersonOpts {
    act?: 'idle' | 'walk' | 'work' | 'carry' | 'wave' | 'fish' | 'sit' | 'rake';
    hat?: 'caping' | 'topi' | 'kerudung' | 'none';
    shirt?: number;
    s?: number;
    carry?: boolean;
  }

  function person(b: Builder, x: number, y: number, z: number, yaw: number, o: PersonOpts = {}) {
    const act = o.act || 'idle';
    const shirt = o.shirt || pick(SHIRT);
    const skin = pick(SKIN);
    const hat = o.hat || pick(['none', 'topi', 'kerudung', 'none', 'caping']);
    const ph = rnd(0, 6.28);
    const pants = pick([0x33415c, 0x4a3b32, 0x2d2d33, 0x5b6b4a]);
    b.push(x, y, z, yaw, o.s || 1);
    const sit = act === 'sit';
    const bend = act === 'work';
    const hipY = sit ? 0.055 : 0.125;

    for (const sx of [-0.032, 0.032]) {
      const leg = () => {
        if (sit) {
          b.beam([sx, hipY, 0], [sx, hipY, 0.09], 0.025, 0.022, 5, pants);
          b.beam([sx, hipY, 0.09], [sx, 0, 0.1], 0.022, 0.02, 5, pants);
        } else {
          b.beam([sx, 0, 0], [sx, hipY, 0], 0.021, 0.029, 5, pants);
        }
      };
      if (act === 'walk') b.swing([sx, hipY, 0], 0.45, 6.5, ph + (sx > 0 ? 0 : Math.PI), leg);
      else leg();
    }

    const chest: [number, number, number] = bend ? [0, hipY + 0.075, 0.075] : [0, hipY + 0.11, 0];
    const head: [number, number, number] = bend ? [0, hipY + 0.105, 0.125] : [0, hipY + 0.158, 0];
    const upper = () => {
      b.beam([0, hipY, 0], chest, 0.045, 0.056, 6, shirt);
      b.ball(head[0], head[1], head[2], 0.043, 0.046, 0.043, skin);
      if (hat === 'caping') b.cone(head[0], head[1] + 0.022, head[2], 0.095, 0.05, 8, 0xd9b45f);
      else if (hat === 'topi') {
        b.cyl(head[0], head[1] + 0.02, head[2], 0.035, 0.046, 0.032, 7, pick(SHIRT));
        b.box(head[0], head[1] + 0.022, head[2] + 0.05, 0.05, 0.008, 0.04, 0x333333);
      } else if (hat === 'kerudung') {
        const c = pick([0xf4f1e8, 0x8e5ea2, 0x2f6f8f, 0xc9546b]);
        b.ball(head[0], head[1] + 0.012, head[2] - 0.01, 0.052, 0.05, 0.05, c);
        b.cone(head[0], head[1] - 0.085, head[2] - 0.018, 0.062, 0.08, 7, c);
      } else {
        b.ball(head[0], head[1] + 0.018, head[2] - 0.008, 0.046, 0.036, 0.046, 0x1f1713);
      }
      if (act === 'carry' || o.carry) {
        b.cyl(0, chest[1] - 0.07, -0.085, 0.055, 0.04, 0.1, 7, 0xb9823f);
        b.ball(0, chest[1] + 0.03, -0.085, 0.05, 0.03, 0.05, pick([0x5fa33a, 0xe6862e, 0x4e8f35]));
      }
    };
    if (act === 'work' || act === 'rake') b.swing([0, hipY, 0], 0.13, 2.6, ph, upper);
    else upper();

    for (const sx of [-1, 1]) {
      const sh: [number, number, number] = [sx * 0.062, chest[1] - 0.012, chest[2]];
      let hand: [number, number, number] = [sx * 0.092, chest[1] - 0.105, chest[2] + 0.012];
      let amp = 0.12;
      let sp = 1.7;
      let armPh = ph;
      if (act === 'walk') {
        amp = 0.38;
        sp = 6.5;
        armPh = ph + (sx > 0 ? Math.PI : 0);
      }
      if (bend) {
        hand = [sx * 0.05, 0.035, 0.16];
        amp = 0.35;
        sp = 4.2;
      }
      if (act === 'rake') {
        hand = [sx * 0.025, chest[1] - 0.06, 0.12];
        amp = 0.35;
        sp = 2.6;
      }
      if (act === 'fish') {
        hand = [sx * 0.02, chest[1] - 0.03, 0.12];
        amp = 0.14;
        sp = 1.5;
      }
      if (act === 'wave' && sx > 0) {
        hand = [0.13, chest[1] + 0.1, 0.02];
        amp = 0.5;
        sp = 6;
      }
      b.swing(sh, amp, sp, armPh, () => {
        b.beam(sh, hand, 0.02, 0.015, 4, shirt);
        b.ball(hand[0], hand[1], hand[2], 0.017, 0.017, 0.017, skin);
        if (sx > 0 && act === 'fish') {
          b.beam(hand, [0, hand[1] + 0.22, 0.34], 0.007, 0.004, 3, 0x6b4a2a);
          b.beam([0, hand[1] + 0.22, 0.34], [0, -0.06, 0.4], 0.002, 0.002, 3, 0xeeeeee);
        }
        if (sx > 0 && act === 'rake') {
          b.beam([0, hand[1] + 0.02, 0.09], [0, 0.015, 0.32], 0.008, 0.008, 3, 0x8a6238);
          b.box(0, 0.005, 0.32, 0.14, 0.018, 0.025, 0x6e4a28);
        }
      });
    }
    b.pop();
  }

  const P = (x: number, z: number, yaw: number, o?: PersonOpts, y?: number) =>
    person(folk, x, y === undefined ? H(x, z) : y, z, yaw, o);

  /* ================= JALAN ================= */
  const ROADS: T.SplinePoint[][] = [
    T.spline(
      [
        [-11.95, 3.35, 0, 0],
        [-9, 3.45, 0, 0],
        [-6, 3.38, 0, 0],
        [-3, 3.35, 0, 0],
        [0, 3.35, 0, 0],
        [3, 3.3, 0, 0],
        [5.5, 3.25, 0, 0],
        [8.5, 3.32, 0, 0],
        [11.95, 3.3, 0, 0],
      ],
      0.14
    ),
    T.spline(
      [
        [5.5, 3.25, 0, 0],
        [5.55, 1.8, 0, 0],
        [5.35, 0.3, 0, 0],
        [4.0, -0.8, 0, 0],
        [2.55, -1.4, 0, 0],
        [2.0, -2.35, 0, 0],
        [1.55, -3.1, 0, 0],
        [1.35, -3.65, 0, 0],
        [0.5, -3.65, 0, 0],
      ],
      0.14
    ),
  ];

  const roadDist = (x: number, z: number) => {
    let d = 99;
    for (const r of ROADS) {
      for (const p of r) {
        const q = Math.hypot(p.x - x, p.z - z);
        if (q < d) d = q;
      }
    }
    return d;
  };

  const roadY = ROADS.map((r) => {
    const info = r.map((p) => {
      const rv = T.nearRiver(p.x, p.z);
      return { y: H(p.x, p.z) + 0.025, bridge: !!(rv && rv.e < 0.2), wy: rv ? rv.y : 0 };
    });
    const ys = info.map((i) => i.y);
    info.forEach((i, k) => {
      if (!i.bridge) return;
      for (let j = Math.max(0, k - 6); j <= Math.min(r.length - 1, k + 6); j++) {
        const t = 1 - Math.abs(j - k) / 7;
        ys[j] = Math.max(ys[j], U.lerp(info[j].y, i.wy + 0.34, Math.min(1, t * 1.5)));
      }
    });
    for (let pass = 0; pass < 14; pass++) {
      const prev = ys.slice();
      for (let k = 1; k < ys.length - 1; k++) {
        ys[k] = Math.max(H(r[k].x, r[k].z) + 0.025, (prev[k - 1] + prev[k] * 2 + prev[k + 1]) / 4);
      }
    }
    return { ys, info };
  });

  ROADS.forEach((r, n) => {
    const { ys, info } = roadY[n];
    for (let i = 0; i < r.length - 1; i++) {
      const a = r[i];
      const b = r[i + 1];
      const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const sx = (-(b.z - a.z) / l) * 0.19;
      const sz = ((b.x - a.x) / l) * 0.19;
      const bridge = info[i].bridge || info[i + 1].bridge;
      const y0 = ys[i];
      const y1 = ys[i + 1];
      town.quad(
        [a.x + sx, y0, a.z + sz],
        [b.x + sx, y1, b.z + sz],
        [b.x - sx, y1, b.z - sz],
        [a.x - sx, y0, a.z - sz],
        bridge ? 0x8f8f94 : 0x6d7076
      );
      if (i % 3 === 0) {
        town.quad(
          [a.x + sx * 0.07, y0 + 0.004, a.z + sz * 0.07],
          [b.x + sx * 0.07, y1 + 0.004, b.z + sz * 0.07],
          [b.x - sx * 0.07, y1 + 0.004, b.z - sz * 0.07],
          [a.x - sx * 0.07, y0 + 0.004, a.z - sz * 0.07],
          0xf6edb0
        );
      }
      for (const s of [-1, 1]) {
        const A: [number, number, number] = [a.x + sx * s, y0, a.z + sz * s];
        const B: [number, number, number] = [b.x + sx * s, y1, b.z + sz * s];
        if (bridge || y0 - H(A[0], A[2]) > 0.06) {
          town.quad(A, B, [B[0], B[1] - 0.09, B[2]], [A[0], A[1] - 0.09, A[2]], 0x9a9488);
        }
        if (bridge) {
          town.beam([A[0], y0 + 0.11, A[2]], [B[0], y1 + 0.11, B[2]], 0.012, 0.012, 4, 0xd8473a);
          if (i % 2 === 0) town.beam(A, [A[0], y0 + 0.12, A[2]], 0.012, 0.012, 4, 0xf2f2ee);
        }
      }
      if (bridge && i % 4 === 0) town.cyl(a.x, y0 - 0.55, a.z, 0.06, 0.07, 0.5, 6, 0x8b857a);
    }
  });

  /* ================= VEGETASI ================= */
  const GREEN = [0x2f7d32, 0x3c8f3a, 0x276b30, 0x4a9a35, 0x1f5e2c, 0x5aa63c];
  function tree(b: Builder, x: number, z: number, type: string, s?: number, y?: number) {
    y = y === undefined ? H(x, z) : y;
    b.push(x, y - 0.02, z, rnd(0, 6.28), s || 1);
    if (type === 'pinus') {
      b.cyl(0, 0, 0, 0.025, 0.04, 0.16, 5, 0x6b4a2a);
      const c = pick([0x2b6b45, 0x23593a, 0x34784a]);
      b.cone(0, 0.1, 0, 0.19, 0.24, 6, c);
      b.cone(0, 0.23, 0, 0.15, 0.21, 6, c);
      b.cone(0, 0.35, 0, 0.1, 0.19, 6, c);
    } else if (type === 'palem') {
      const lx = rnd(0.04, 0.13);
      const top: [number, number, number] = [lx, 0.62, 0];
      b.beam([0, 0, 0], [lx * 0.35, 0.33, 0], 0.035, 0.028, 5, 0x8d6c43);
      b.beam([lx * 0.35, 0.33, 0], top, 0.028, 0.022, 5, 0x8d6c43);
      b.swing(top, 0.05, 1.4, rnd(0, 6), () => {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          const c = Math.cos(a);
          const n = Math.sin(a);
          const g = pick([0x3f9b3a, 0x56ad3e]);
          const mid: [number, number, number] = [lx + c * 0.15, 0.67, n * 0.15];
          const end: [number, number, number] = [lx + c * 0.31, 0.53, n * 0.31];
          b.tri(top, [mid[0] - n * 0.065, mid[1], mid[2] + c * 0.065], end, g);
          b.tri(top, end, [mid[0] + n * 0.065, mid[1], mid[2] - c * 0.065], g);
        }
        b.ball(lx - 0.03, 0.59, 0.02, 0.03, 0.035, 0.03, 0x8a6a2f);
        b.ball(lx + 0.035, 0.59, -0.02, 0.03, 0.035, 0.03, 0x9a7a35);
      });
    } else if (type === 'bambu') {
      for (let i = 0; i < 6; i++) {
        const bx = rnd(-0.09, 0.09);
        const bz = rnd(-0.09, 0.09);
        const top: [number, number, number] = [bx * 2.1, rnd(0.45, 0.68), bz * 2.1];
        b.beam([bx, 0, bz], top, 0.012, 0.007, 4, 0x9bb548);
        b.ball(top[0], top[1], top[2], 0.07, 0.035, 0.07, 0x78a83c);
      }
    } else {
      const c = pick(GREEN);
      b.cyl(0, 0, 0, 0.028, 0.045, 0.2, 5, 0x70492c);
      b.ball(0, 0.3, 0, 0.17, 0.15, 0.17, c);
      b.ball(rnd(-0.07, 0.07), 0.42, rnd(-0.07, 0.07), 0.12, 0.11, 0.12, pick(GREEN));
    }
    b.pop();
  }

  const nearSpot = (x: number, z: number, r: number) =>
    ACTIVITIES.some((a) => Math.hypot(a.pos[0] - x, a.pos[1] - z) < r);
  const flatHit = (x: number, z: number, keys: string[], pad: number) =>
    keys.some((k) => {
      const f = T.FLAT[k];
      return x > f[0] - pad && x < f[1] + pad && z > f[2] - pad && z < f[3] + pad;
    });
  const freeLand = (x: number, z: number) => {
    const r = T.nearRiver(x, z);
    return (
      !(r && r.e < 0.22) &&
      T.lakeE(x, z) > 1.25 &&
      z < T.coastZ(x) - 0.75 &&
      !flatHit(
        x,
        z,
        ['teh', 'sapi', 'sayur', 'kopi', 'kemah', 'terasDasar', 'sawah', 'pasar', 'desa', 'desaBarat', 'industri', 'garam', 'pelabuhan'],
        0.15
      ) &&
      roadDist(x, z) > 0.3
    );
  };

  /* ================= SAWAH ================= */
  function tuft(b: Builder, x: number, y: number, z: number, c: number, h: number) {
    b.tri([x - 0.035, y, z], [x + 0.035, y, z], [x, y + h, z], c);
    b.tri([x, y, z - 0.035], [x, y, z + 0.035], [x, y + h, z], c);
  }
  const STAGE = [
    { tanah: 0x7fb7b0, daun: 0x7fc34a, h: 0.055 },
    { tanah: 0x6d9a45, daun: 0x5fae35, h: 0.09 },
    { tanah: 0xc5a53e, daun: 0xf0cc3c, h: 0.11 },
    { tanah: 0xb08c4c, daun: 0xd9b04a, h: 0.05 },
  ];
  {
    const x0 = -10.1;
    const x1 = -3.8;
    const z0 = 1.45;
    const z1 = 3.0;
    const nx = 6;
    const nz = 2;
    const w = (x1 - x0) / nx;
    const d = (z1 - z0) / nz;
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        const cx = x0 + (i + 0.5) * w;
        const cz = z0 + (j + 0.5) * d;
        const st = STAGE[(i * 2 + j * 3) % 4 === 3 && i !== 3 ? 2 : (i + j * 2) % 3];
        const y = 0.335;
        farm.box(cx, y - 0.12, cz, w - 0.09, 0.13, d - 0.09, 0x7b5a36, st.tanah);
        for (const [bx, bz, bw, bd] of [
          [cx, cz - d / 2 + 0.025, w, 0.06],
          [cx, cz + d / 2 - 0.025, w, 0.06],
          [cx - w / 2 + 0.025, cz, 0.06, d],
          [cx + w / 2 - 0.025, cz, 0.06, d],
        ]) {
          farm.box(bx, y - 0.1, bz, bw, 0.15, bd, 0x8a6a3c, 0x7da13f);
        }
        const gap = lod ? 0.24 : 0.14;
        for (let x = cx - w / 2 + 0.13; x < cx + w / 2 - 0.1; x += gap) {
          for (let z = cz - d / 2 + 0.13; z < cz + d / 2 - 0.1; z += 0.17) {
            tuft(farm, x + rnd(-0.015, 0.015), y + 0.008, z, st.daun, st.h * rnd(0.8, 1.15));
          }
        }
      }
    }
    [[-9.0, 1.85], [-8.65, 2.0], [-8.3, 1.8], [-6.5, 2.65], [-6.15, 2.55], [-5.2, 1.9], [-4.55, 2.6], [-7.6, 2.75]].forEach(
      ([x, z]) => P(x, z, rnd(-1, 1), { act: 'work', hat: 'caping', s: 1.15 }, 0.345)
    );
    dyn(
      (b) => {
        b.box(0, 0.1, 0, 0.15, 0.13, 0.3, 0x4d4744);
        b.box(0, 0.15, 0.19, 0.1, 0.1, 0.11, 0x454040);
        b.beam([-0.04, 0.24, 0.2], [-0.14, 0.28, 0.16], 0.015, 0.004, 4, 0xd8d0bd);
        b.beam([0.04, 0.24, 0.2], [0.14, 0.28, 0.16], 0.015, 0.004, 4, 0xd8d0bd);
        for (const [x, z, ph] of [[-0.05, 0.1, 0], [0.05, 0.1, 3.1], [-0.05, -0.1, 3.1], [0.05, -0.1, 0]]) {
          b.swing([x, 0.11, z], 0.35, 5, ph, () => b.beam([x, 0, z], [x, 0.11, z], 0.022, 0.028, 4, 0x3d3836));
        }
        b.beam([0, 0.13, -0.15], [0, 0.05, -0.36], 0.012, 0.012, 3, 0x8a6238);
        b.box(0, 0.01, -0.37, 0.18, 0.03, 0.04, 0x6e4a28);
        person(b, 0, 0, -0.52, 0, { act: 'walk', hat: 'caping', s: 1.1 });
      },
      (t) => {
        const k = (t * 0.12) % 2;
        const f = k < 1;
        const x = f ? U.lerp(-7.6, -6.0, k) : U.lerp(-6.0, -7.6, k - 1);
        return M.trs(x, 0.33, 1.88, f ? 1.5708 : -1.5708, 1);
      }
    );
    farm.beam([-5.7, 0.33, 2.35], [-5.7, 0.65, 2.35], 0.012, 0.012, 4, 0x7a5530);
    farm.beam([-5.82, 0.55, 2.35], [-5.58, 0.55, 2.35], 0.012, 0.012, 4, 0x7a5530);
    farm.ball(-5.7, 0.68, 2.35, 0.05, 0.05, 0.05, 0xe6c27a);
    farm.cone(-5.7, 0.7, 2.35, 0.1, 0.07, 7, 0xc9402f);
    farm.box(-5.7, 0.44, 2.35, 0.13, 0.13, 0.03, 0x3b6ea5);
  }

  function hut(b: Builder, x: number, z: number, yaw: number, y?: number) {
    b.push(x, y === undefined ? H(x, z) : y, z, yaw);
    for (const sx of [-0.2, 0.2]) for (const sz of [-0.13, 0.13]) b.cyl(sx, 0, sz, 0.015, 0.018, 0.34, 4, 0x8a6238);
    b.box(0, 0.09, 0, 0.44, 0.025, 0.3, 0xa97b46);
    b.gable(0, 0.33, 0, 0.55, 0.16, 0.42, 0xa8843f, 0x8a6238);
    b.pop();
  }
  hut(farm, -4.0, 1.15, 0.1);
  person(folk, -4.0, H(-4.0, 1.15) + 0.11, 1.15, 0, { act: 'sit', hat: 'caping' });

  /* ================= SAWAH TERASERING ================= */
  {
    const levels = lod ? 6 : 7;
    for (let i = 0; i < levels; i++) {
      const cx = -7.4 - i * 0.04;
      const cz = -0.75 - i * 0.17;
      const rx = 2.15 - i * (1.75 / levels);
      const rz = 1.55 - i * (1.27 / levels);
      const y = 0.36 + i * (1.3 / levels) + 0.07;
      const yb = 0.28;
      const N = lod ? 26 : 44;
      const ring = (a: number, k: number): [number, number] => {
        const w = 1 + 0.12 * Math.sin(a * 3 + i * 0.7) + 0.06 * Math.sin(a * 5 + i);
        return [cx + Math.cos(a) * rx * w * k, cz + Math.sin(a) * rz * w * k];
      };
      const waterCol = [0x86c0b6, 0x93c94f, 0x74b23c, 0xd6bd48][i % 4];
      for (let s = 0; s < N; s++) {
        const a = (s / N) * TAU;
        const b = ((s + 1) / N) * TAU;
        const o0 = ring(a, 1);
        const o1 = ring(b, 1);
        const i0 = ring(a, 0.91);
        const i1 = ring(b, 0.91);
        farm.quad([o0[0], yb, o0[1]], [o1[0], yb, o1[1]], [o1[0], y + 0.025, o1[1]], [o0[0], y + 0.025, o0[1]], i % 2 ? 0x8b6136 : 0x7d5530);
        farm.quad([o0[0], y + 0.025, o0[1]], [o1[0], y + 0.025, o1[1]], [i1[0], y + 0.025, i1[1]], [i0[0], y + 0.025, i0[1]], 0x6f9a38);
        farm.tri([i0[0], y, i0[1]], [i1[0], y, i1[1]], [cx, y, cz], waterCol);
      }
      const n = Math.round((lod ? 14 : 34) * (1 - i / (levels + 1)));
      for (let k = 0; k < n; k++) {
        const q = ring((k / n) * TAU, 0.8);
        tuft(farm, q[0], y, q[1], i % 4 === 3 ? 0xf0cc3c : 0x4f9e2f, 0.07);
      }
      if (i < 4) {
        for (const a of [1.05 + i * 0.22, 2.15 - i * 0.1]) {
          const q = ring(a, 0.84);
          person(folk, q[0], y, q[1], rnd(-0.8, 0.8), { act: 'work', hat: 'caping', s: 1.05 });
        }
      }
    }
  }

  /* ================= KEBUN TEH, SAYUR, KOPI, SAPI ================= */
  {
    for (let r = 0; r < 7; r++) {
      for (let x = -4.7; x < -2.55; x += lod ? 0.24 : 0.15) {
        const z = -3.65 + r * 0.19 + Math.sin(x * 2.4) * 0.07;
        farm.ball(x, H(x, z) + 0.045, z, 0.095, 0.065, 0.07, r % 2 ? 0x3f8f34 : 0x4ea33a);
      }
    }
    [[-4.3, -3.46], [-3.7, -3.09], [-3.1, -2.72], [-2.85, -3.3], [-4.0, -2.7]].forEach(([x, z]) =>
      P(x, z, rnd(-0.6, 0.6), { act: 'carry', hat: 'caping', s: 1.2 })
    );
    for (let r = 0; r < 5; r++) {
      const z = -3.12 + r * 0.19;
      farm.box(0.18, H(0.18, z) - 0.02, z, 1.45, 0.055, 0.11, 0x6e4a2e);
      for (let x = -0.48; x < 0.9; x += lod ? 0.26 : 0.17) {
        const y = H(x, z) + 0.055;
        if (r % 2 === 0) {
          farm.ball(x, y, z, 0.058, 0.045, 0.058, 0x8fd061);
          farm.ball(x, y + 0.02, z, 0.032, 0.03, 0.032, 0xc6e9a0);
        } else {
          tuft(farm, x, y - 0.02, z, 0x3fa03a, 0.1);
          farm.ball(x, y - 0.01, z, 0.022, 0.022, 0.022, 0xf07f2a);
        }
      }
    }
    P(-0.2, -2.84, 0.4, { act: 'work', hat: 'caping', s: 1.2 });
    P(0.55, -2.48, -0.7, { act: 'work', hat: 'caping', s: 1.2 });
    P(0.98, -2.75, -1.6, { act: 'carry', hat: 'caping', s: 1.2 });
    farm.box(1.05, H(1.05, -3.1), -3.1, 0.18, 0.1, 0.14, 0xa8743c, 0x6fbf4a);

    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 4; j++) {
        const x = -0.5 + i * 0.31 + (j % 2) * 0.1;
        const z = -5.05 + j * 0.27;
        const y = H(x, z);
        if (i > 3 && j > 1) continue;
        veg.cyl(x, y, z, 0.012, 0.016, 0.08, 4, 0x6b4a2a);
        veg.ball(x, y + 0.15, z, 0.11, 0.13, 0.11, 0x1f6b32);
        for (let k = 0; k < (lod ? 2 : 5); k++) {
          const a = rnd(0, 6.28);
          veg.ball(x + Math.cos(a) * 0.1, y + rnd(0.09, 0.22), z + Math.sin(a) * 0.1, 0.02, 0.02, 0.02, 0xd9352b);
        }
      }
    }
    const yk = H(0.92, -4.2);
    farm.box(0.92, yk, -4.2, 0.36, 0.02, 0.34, 0xcdb48a);
    for (let k = 0; k < 26; k++) farm.ball(0.92 + rnd(-0.15, 0.15), yk + 0.025, -4.2 + rnd(-0.14, 0.14), 0.022, 0.014, 0.018, 0x6b3f22);
    P(0.85, -4.46, 0.2, { act: 'rake', hat: 'caping', s: 1.2 });
    P(-0.35, -4.35, 1.2, { act: 'carry', hat: 'caping', s: 1.2 });
    P(0.3, -4.75, -0.4, { act: 'work', hat: 'caping', s: 1.2 });

    const cow = (b: Builder, x: number, z: number, yaw: number) => {
      b.push(x, H(x, z), z, yaw, 1.15);
      for (const lx of [-0.05, 0.05]) for (const lz of [-0.1, 0.1]) b.cyl(lx, 0, lz, 0.022, 0.018, 0.11, 4, 0xeeeae0);
      b.box(0, 0.1, 0, 0.15, 0.12, 0.29, 0xf4f1ea);
      b.box(0.078, 0.12, -0.04, 0.004, 0.08, 0.1, 0x2b2725);
      b.box(-0.078, 0.14, 0.05, 0.004, 0.07, 0.09, 0x2b2725);
      b.box(0.01, 0.221, 0.04, 0.09, 0.004, 0.11, 0x2b2725);
      b.ball(0, 0.095, -0.06, 0.035, 0.025, 0.04, 0xf0a6a6);
      b.swing([0, 0.19, 0.14], 0.35, 1.1, rnd(0, 6), () => {
        b.box(0, 0.14, 0.2, 0.09, 0.09, 0.12, 0x2b2725);
        b.box(0, 0.14, 0.265, 0.07, 0.055, 0.03, 0xf0b6a6);
        b.cone(-0.04, 0.23, 0.18, 0.014, 0.04, 4, 0xe8dcc0);
        b.cone(0.04, 0.23, 0.18, 0.014, 0.04, 4, 0xe8dcc0);
      });
      b.pop();
    };
    cow(farm, -3.75, -4.25, 0.5);
    cow(farm, -3.1, -4.35, -1.2);
    cow(farm, -3.55, -4.75, 2.4);
    cow(farm, -2.95, -4.95, 0.9);

    const by = H(-4.0, -4.95);
    town.box(-3.98, by, -5.02, 0.55, 0.25, 0.32, 0xb5483a);
    town.gable(-3.98, by + 0.25, -5.02, 0.64, 0.18, 0.42, 0x7d7f85, 0xa13d31);
    town.box(-3.98, by, -4.855, 0.16, 0.17, 0.012, 0x5a2a20);
    const fx0 = -4.2;
    const fx1 = -2.7;
    const fz0 = -5.2;
    const fz1 = -3.95;
    const fence = (ax: number, az: number, bx: number, bz: number) => {
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.19);
      let prev: [number, number, number] | null = null;
      for (let i = 0; i <= n; i++) {
        const x = U.lerp(ax, bx, i / n);
        const z = U.lerp(az, bz, i / n);
        const y = H(x, z);
        farm.cyl(x, y, z, 0.012, 0.012, 0.13, 4, 0xdcc9a2);
        if (prev) farm.beam([prev[0], prev[1] + 0.095, prev[2]], [x, y + 0.095, z], 0.008, 0.008, 3, 0xdcc9a2);
        prev = [x, y, z];
      }
    };
    fence(fx0, fz0, fx1, fz0);
    fence(fx1, fz0, fx1, fz1);
    fence(fx1, fz1, fx0, fz1);
    fence(fx0, fz1, fx0, fz0);
    P(-3.38, -4.3, 1.9, { act: 'work', hat: 'topi', s: 1.2 });
    farm.cyl(-3.25, H(-3.25, -4.33), -4.33, 0.04, 0.032, 0.08, 7, 0xc8ccd2);
  }

  /* ================= WISATA GUNUNG ================= */
  function tent(b: Builder, x: number, z: number, yaw: number, c: number) {
    b.push(x, H(x, z), z, yaw);
    b.gable(0, 0, 0, 0.38, 0.23, 0.32, c, 0x3a3f4a);
    b.pop();
  }
  tent(town, -4.15, -6.4, 0.4, 0xf2792b);
  tent(town, -3.55, -6.45, -0.5, 0x2f8fd1);
  tent(town, -4.25, -5.9, 1.5, 0xe8c32e);
  P(-3.75, -6.1, 0.2, { act: 'wave', s: 1.2 });
  P(-3.45, -5.95, -0.9, { act: 'sit', s: 1.2 });
  P(-4.55, -6.1, 0.8, { act: 'carry', hat: 'topi', s: 1.2 });
  {
    const y = H(-3.75, -5.85);
    town.cone(-3.75, y, -5.85, 0.06, 0.04, 5, 0x6b4a2a);
    town.swing([-3.75, y + 0.03, -5.85], 0.12, 9, 0, () => town.cone(-3.75, y + 0.03, -5.85, 0.035, 0.11, 5, 0xff8a1f));
  }
  [[-5.55, -4.3], [-6.0, -4.55], [-6.45, -4.75]].forEach(([x, z]) => P(x, z, -1.1, { act: 'carry', hat: 'topi', s: 1.15 }));
  {
    const x = -6.78;
    const z = -5.3;
    const y = H(x, z);
    town.cyl(x, y, z, 0.012, 0.012, 0.55, 4, 0xd8d8d8);
    town.bob(0.012, 5, 0, () => {
      town.box(x + 0.13, y + 0.46, z, 0.24, 0.08, 0.012, 0xd9261c);
      town.box(x + 0.13, y + 0.38, z, 0.24, 0.08, 0.012, 0xf7f7f7);
    });
  }

  /* ================= RUMAH, SEKOLAH, WARUNG ================= */
  function house(b: Builder, x: number, z: number, yaw: number, s?: number) {
    b.push(x, H(x, z), z, yaw, s || 1);
    const wall = pick([0xf3e6c8, 0xe9efe6, 0xf2d5b8, 0xcfe0ee, 0xf7f1e1]);
    const roof = pick([0xb8472f, 0xc75b32, 0x8f3b2b, 0x9a5a35, 0x6f7682]);
    b.box(0, -0.03, 0, 0.46, 0.27, 0.34, wall);
    if (R() < 0.5) b.gable(0, 0.24, 0, 0.56, 0.19, 0.46, roof, wall);
    else b.hip(0, 0.24, 0, 0.58, 0.2, 0.46, roof);
    b.box(0.08, 0, 0.172, 0.09, 0.15, 0.008, 0x6a4328);
    b.box(-0.11, 0.09, 0.172, 0.1, 0.08, 0.008, 0x4d7f9e);
    b.box(0.236, 0.09, 0, 0.008, 0.08, 0.11, 0x4d7f9e);
    b.box(-0.236, 0.09, 0, 0.008, 0.08, 0.11, 0x4d7f9e);
    b.pop();
  }
  [
    [1.35, 0.1], [2.05, 0.0], [2.75, 0.05], [3.5, -0.05], [4.3, 0.9], [4.75, 0.35],
    [1.45, 0.95], [2.15, 1.1], [4.05, 1.35], [4.85, 1.4], [4.55, 2.35],
    [-3.1, 1.85], [-2.55, 2.4], [-3.15, 2.75], [-2.7, 1.75],
  ].forEach(([x, z], i) => house(town, x, z, i % 5 === 0 ? 0.25 : rnd(-0.12, 0.12), i > 10 ? 0.9 : 1));
  {
    const y = H(4.55, -0.25) - 0.02;
    town.box(4.35, y, -0.3, 0.8, 0.26, 0.28, 0xf7f4ea);
    town.gable(4.35, y + 0.26, -0.3, 0.9, 0.16, 0.38, 0xc0392b, 0xf7f4ea);
    for (let i = -3; i <= 3; i += 2) town.box(4.35 + i * 0.1, y + 0.08, -0.158, 0.11, 0.1, 0.006, 0x2f5f86);
    town.cyl(4.95, y, -0.05, 0.008, 0.008, 0.55, 4, 0xdddddd);
    town.bob(0.01, 4, 1, () => {
      town.box(5.04, y + 0.48, -0.05, 0.17, 0.055, 0.01, 0xd9261c);
      town.box(5.04, y + 0.425, -0.05, 0.17, 0.055, 0.01, 0xf8f8f8);
    });
  }

  function stall(b: Builder, x: number, z: number, yaw: number, c: number, goods: number[]) {
    b.push(x, H(x, z), z, yaw);
    for (const sx of [-0.19, 0.19]) for (const sz of [-0.11, 0.11]) b.cyl(sx, 0, sz, 0.012, 0.012, sz > 0 ? 0.27 : 0.34, 4, 0x8a6238);
    b.box(0, 0.09, 0.03, 0.4, 0.03, 0.18, 0xb98a50);
    for (let i = 0; i < 5; i++) {
      const x0 = -0.23 + i * 0.092;
      const x1 = x0 + 0.092;
      b.quad([x0, 0.26, 0.19], [x1, 0.26, 0.19], [x1, 0.37, -0.15], [x0, 0.37, -0.15], i % 2 ? 0xfaf6ee : c);
    }
    for (let i = 0; i < 9; i++) b.ball(-0.15 + (i % 5) * 0.075, 0.14, i < 5 ? 0.0 : 0.075, 0.028, 0.028, 0.028, goods[i % goods.length]);
    b.pop();
  }
  const GOODS = [
    [0xd9352b, 0xf07f2a],
    [0x6fbf4a, 0x2f8f3a],
    [0xf2d02e, 0xf0a82a],
    [0x7b4fb5, 0xd9352b],
    [0x9fb4c4, 0x6f8797],
  ];
  [[1.55, 1.8], [2.3, 1.75], [3.1, 1.8], [1.6, 2.75], [3.15, 2.75]].forEach(([x, z], i) => {
    const yaw = i < 3 ? 0 : Math.PI;
    stall(town, x, z, yaw, [0xd9463e, 0x2f7fd1, 0x2f9e6e, 0xe97b3a, 0x8e5ea2][i], GOODS[i]);
    P(x, z - (i < 3 ? 0.2 : -0.2), yaw, { act: 'wave', s: 1.15 });
    P(x + rnd(-0.1, 0.1), z + (i < 3 ? 0.28 : -0.28), yaw + Math.PI, { act: pick(['idle', 'carry']), s: 1.15 });
  });
  stall(town, 3.1, 0.55, 0.2, 0xe9b32b, GOODS[2]);
  P(3.1, 0.35, 0.2, { act: 'idle', s: 1.15 });
  P(3.2, 0.85, 3.3, { act: 'carry', s: 1.15 });

  const walker = (x0: number, z0: number, x1: number, z1: number, speed: number, off: number, o: PersonOpts) =>
    dyn(
      (b) => person(b, 0, 0, 0, 0, Object.assign({ act: 'walk', s: 1.15 }, o)),
      (t) => {
        const k = (t * speed + off) % 2;
        const f = k < 1;
        const u = f ? k : 2 - k;
        const x = U.lerp(x0, x1, u);
        const z = U.lerp(z0, z1, u);
        return M.trs(x, H(x, z), z, Math.atan2((x1 - x0) * (f ? 1 : -1), (z1 - z0) * (f ? 1 : -1)), 1);
      }
    );
  walker(1.35, 2.25, 3.4, 2.28, 0.14, 0, {});
  walker(3.4, 2.4, 1.5, 2.45, 0.11, 0.7, { hat: 'kerudung' });
  walker(1.4, 0.55, 2.6, 0.55, 0.12, 1.2, {});
  walker(3.6, 1.0, 3.65, 2.2, 0.15, 0.3, {});

  /* ================= INDUSTRI & GUDANG ================= */
  {
    const y = 0.31;
    town.box(7.35, y, 1.35, 1.45, 0.48, 0.8, 0xcfd2d3);
    for (let i = 0; i < 4; i++) {
      const x0 = 6.63 + i * 0.362;
      const x1 = x0 + 0.362;
      const t = y + 0.48;
      town.quad([x0, t, 1.75], [x1, t, 1.75], [x1, t, 0.95], [x0, t, 0.95], 0xaab0b4);
      town.quad([x0, t, 1.75], [x1, t + 0.2, 1.75], [x1, t + 0.2, 0.95], [x0, t, 0.95], 0x7d868d);
      town.quad([x1, t, 1.75], [x1, t, 0.95], [x1, t + 0.2, 0.95], [x1, t + 0.2, 1.75], 0x5f93b5);
      town.tri([x0, t, 1.75], [x1, t, 1.75], [x1, t + 0.2, 1.75], 0xcfd2d3);
      town.tri([x0, t, 0.95], [x1, t + 0.2, 0.95], [x1, t, 0.95], 0xcfd2d3);
      town.box(x0 + 0.18, y + 0.2, 1.756, 0.17, 0.13, 0.008, 0x4d7f9e);
    }
    for (const [x, z] of [[8.35, 1.05], [8.7, 1.05]]) {
      town.cyl(x, y, z, 0.085, 0.12, 1.15, 9, 0xd8d4cc);
      town.cyl(x, y + 0.82, z, 0.098, 0.102, 0.1, 9, 0xd9463e);
      town.cyl(x, y + 1.04, z, 0.092, 0.096, 0.1, 9, 0xd9463e);
    }
    const shed = (x: number, z: number, w: number, d: number, c: number) => {
      const N = 8;
      town.box(x, y, z, w, 0.2, d, 0xbfc2bd);
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI;
        const b = ((i + 1) / N) * Math.PI;
        const A = [(-Math.cos(a) * d) / 2, Math.sin(a) * 0.26];
        const B = [(-Math.cos(b) * d) / 2, Math.sin(b) * 0.26];
        town.quad(
          [x - w / 2, y + 0.2 + A[1], z + A[0]],
          [x + w / 2, y + 0.2 + A[1], z + A[0]],
          [x + w / 2, y + 0.2 + B[1], z + B[0]],
          [x - w / 2, y + 0.2 + B[1], z + B[0]],
          c
        );
        town.tri([x + w / 2, y + 0.2, z], [x + w / 2, y + 0.2 + A[1], z + A[0]], [x + w / 2, y + 0.2 + B[1], z + B[0]], 0x9ea3a0);
        town.tri([x - w / 2, y + 0.2, z], [x - w / 2, y + 0.2 + B[1], z + B[0]], [x - w / 2, y + 0.2 + A[1], z + A[0]], 0x9ea3a0);
      }
      town.box(x + w / 2 + 0.005, y, z, 0.008, 0.17, d * 0.4, 0x4f5358);
    };
    shed(9.75, 1.25, 1.25, 0.7, 0x6f94a8);
    shed(10.0, 2.45, 1.1, 0.6, 0xa7795b);
    shed(7.0, 2.55, 0.95, 0.55, 0x8d9a8a);
    for (let i = 0; i < 10; i++) {
      town.box(
        8.0 + (i % 4) * 0.2,
        y + Math.floor(i / 8) * 0.14,
        2.25 + Math.floor((i % 8) / 4) * 0.2,
        0.16,
        0.13,
        0.16,
        pick([0xb98a50, 0xa8743c, 0xc99a5c])
      );
    }
    [[7.85, 2.0], [8.85, 2.35], [9.15, 1.9]].forEach(([x, z]) => P(x, z, rnd(-2, 2), { act: 'carry', hat: 'topi', shirt: 0xf2b134, s: 1.15 }));
    walker(7.6, 2.15, 9.0, 2.7, 0.13, 0.5, { hat: 'topi', shirt: 0xe97b3a });
    for (let i = 0; i < 6; i++) {
      dyn(
        (b) => b.ball(0, 0, 0, 0.085, 0.07, 0.085, 0xd3d7dc),
        (t) => {
          const k = (t * 0.22 + i / 6) % 1;
          const x = i % 2 ? 8.35 : 8.7;
          return M.trs(x + k * 0.7, 1.5 + k * 1.0, 1.05 - k * 0.15, 0, 0.4 + Math.sin(k * Math.PI) * 0.9);
        }
      );
    }
  }

  /* ================= KENDARAAN ================= */
  function vehicle(b: Builder, c: number, truck: boolean) {
    if (truck) {
      b.box(0, 0.07, -0.07, 0.19, 0.17, 0.28, 0xf1efe8);
      b.box(0, 0.06, 0.15, 0.19, 0.15, 0.13, c);
      b.box(0, 0.14, 0.218, 0.15, 0.05, 0.008, 0x335a73);
    } else {
      b.box(0, 0.055, 0, 0.17, 0.08, 0.34, c);
      b.box(0, 0.13, -0.02, 0.15, 0.08, 0.18, c);
      b.box(0, 0.145, 0.073, 0.13, 0.05, 0.008, 0x335a73);
    }
    for (const x of [-0.095, 0.095]) {
      for (const z of [-0.11, 0.12]) b.beam([x - 0.018, 0.045, z], [x + 0.018, 0.045, z], 0.045, 0.045, 7, 0x25262a, true);
    }
  }
  const drive = (n: number, speed: number, off: number, c: number, truck: boolean, dir: number) => {
    const r = ROADS[n];
    const { ys } = roadY[n];
    dyn(
      (b) => vehicle(b, c, truck),
      (t) => {
        let k = (((t * speed + off) % 1) + 1) % 1;
        if (dir < 0) k = 1 - k;
        const f = k * (r.length - 1.001);
        const i = f | 0;
        const u = f - i;
        const a = r[i];
        const b = r[i + 1];
        const yaw = Math.atan2((b.x - a.x) * dir, (b.z - a.z) * dir);
        const side = 0.085;
        return M.trs(
          U.lerp(a.x, b.x, u) - Math.cos(yaw) * side,
          U.lerp(ys[i], ys[i + 1], u),
          U.lerp(a.z, b.z, u) + Math.sin(yaw) * side,
          yaw,
          1
        );
      }
    );
  };
  drive(0, 0.028, 0.1, 0x2f7fd1, true, 1);
  drive(0, 0.036, 0.55, 0xd9463e, false, 1);
  drive(0, 0.031, 0.3, 0xf2b134, true, -1);
  drive(0, 0.042, 0.8, 0x2f9e6e, false, -1);
  drive(1, 0.05, 0.2, 0xe97b3a, true, 1);

  /* ================= PERAHU ================= */
  interface BoatOpts {
    deck?: number;
    stripe?: number;
    sail?: number;
    canopy?: number;
    outrigger?: boolean;
    cargo?: number[];
  }
  function boat(b: Builder, len: number, wid: number, hull: number, o: BoatOpts = {}) {
    const l = len / 2;
    const w = wid / 2;
    const top = 0.075;
    const T0: [number, number, number][] = [
      [0, top + 0.03, l],
      [w, top, l * 0.5],
      [w, top, -l * 0.55],
      [0, top + 0.015, -l],
      [-w, top, -l * 0.55],
      [-w, top, l * 0.5],
    ];
    const B0: [number, number, number][] = T0.map((p) => [p[0] * 0.55, -0.02, p[2] * 0.8]);
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      b.quad(B0[i], B0[j], T0[j], T0[i], hull);
      b.tri([0, top - 0.025, 0], T0[i], T0[j], o.deck || 0xc8975a);
    }
    if (o.stripe) {
      b.beam(T0[0], T0[1], 0.012, 0.012, 3, o.stripe);
      b.beam(T0[1], T0[2], 0.012, 0.012, 3, o.stripe);
      b.beam(T0[0], T0[5], 0.012, 0.012, 3, o.stripe);
      b.beam(T0[5], T0[4], 0.012, 0.012, 3, o.stripe);
    }
    if (o.sail) {
      b.cyl(0, top, 0.02, 0.01, 0.012, 0.55, 4, 0x6b4a2a);
      b.tri([0, 0.62, 0.02], [0, 0.15, 0.02], [0, 0.15, -l * 0.85], o.sail);
      b.tri([0, 0.55, 0.03], [0, 0.13, l * 0.75], [0, 0.15, 0.03], o.sail);
    }
    if (o.canopy) {
      for (const x of [-w * 0.75, w * 0.75]) {
        for (const z of [-l * 0.4, l * 0.15]) b.cyl(x, top, z, 0.008, 0.008, 0.25, 4, 0x7a5530);
      }
      b.gable(0, top + 0.24, -l * 0.13, wid * 1.05, 0.07, len * 0.42, o.canopy, o.canopy);
    }
    if (o.outrigger) {
      for (const s of [-1, 1]) {
        b.beam([s * (w + 0.13), 0.01, -l * 0.5], [s * (w + 0.13), 0.01, l * 0.55], 0.018, 0.018, 5, 0xe8d9b0);
        for (const z of [-l * 0.25, l * 0.25]) b.beam([0, top, z], [s * (w + 0.13), 0.02, z], 0.008, 0.008, 3, 0x8a6238);
      }
    }
    if (o.cargo) {
      o.cargo.forEach((c, i) =>
        b.ball(i % 2 ? 0.045 : -0.045, top + 0.025, l * 0.45 - Math.floor(i / 2) * 0.085, 0.045, 0.038, 0.045, c)
      );
    }
  }

  function sail(path: [number, number][], waterY: number | null, speed: number, off: number, make: (b: Builder) => void) {
    const pts = path.length > 1 ? T.spline(path.map((p) => [p[0], p[1], 0, 0]), 0.1) : null;
    dyn(make, (t) => {
      const bobY = Math.sin(t * 2 + off * 7) * 0.008;
      const roll = Math.sin(t * 1.3 + off * 5) * 0.05;
      if (!pts) return M.trs(path[0][0], (waterY || 0) + bobY, path[0][1], off * 6 + roll, 1);
      const n = pts.length - 1;
      const k = (((t * speed) / n) * 10 + off) % 2;
      const kk = (k + 2) % 2;
      const f = kk < 1;
      const u = (f ? kk : 2 - kk) * (n - 0.001);
      const i = u | 0;
      const a = pts[i];
      const b = pts[i + 1];
      const q = u - i;
      const x = U.lerp(a.x, b.x, q);
      const z = U.lerp(a.z, b.z, q);
      const rv = waterY === null ? T.nearRiver(x, z) : null;
      return M.trs(
        x,
        (rv ? rv.y + 0.012 : waterY || 0) + bobY,
        z,
        Math.atan2((b.x - a.x) * (f ? 1 : -1), (b.z - a.z) * (f ? 1 : -1)),
        1
      );
    });
  }

  sail([[-1.48, 0.55]], 0.3, 0, 0.2, (b) => {
    boat(b, 0.55, 0.2, 0x7a4a28, { stripe: 0x2f7fd1 });
    person(b, 0, 0.055, 0.14, 0.9, { act: 'fish', hat: 'caping' });
    person(b, 0, 0.055, -0.12, -1.2, { act: 'sit', hat: 'caping' });
  });
  sail([[-0.95, -0.5], [-1.7, 0.7], [-1.2, 1.9], [0.0, 3.1], [0.33, 4.2]], null, 0.36, 0.35, (b) => {
    boat(b, 0.62, 0.22, 0x2f7fd1, { canopy: 0xf2b134, stripe: 0xf8f8f8 });
    person(b, 0, 0.055, -0.23, 0, { act: 'sit', hat: 'caping' });
    person(b, 0, 0.055, -0.02, 0, { act: 'sit' });
    person(b, 0, 0.055, 0.13, 0, { act: 'sit', hat: 'kerudung' });
  });
  [[-0.55, 2.4, 0xf2d02e, 0.19], [-0.3, 2.75, 0xd9352b, 0.17], [-0.85, 2.25, 0x6fbf4a, 0.18]].forEach(([x, z, c, y], i) => {
    const rv = T.nearRiver(x, z);
    sail([[x, z]], (rv ? rv.y : y) + 0.012, 0, 0.1 + i * 0.31, (b) => {
      boat(b, 0.48, 0.19, 0x8a5a32, { cargo: [c, 0x6fbf4a, c, 0xf07f2a] });
      person(b, 0, 0.055, -0.12, 0, { act: i === 1 ? 'wave' : 'sit', hat: 'caping' });
    });
  });
  P(-0.05, 2.05, -2.2, { act: 'carry' });

  function cage(b: Builder, x: number, y: number, z: number, s: number, nx: number, nz: number) {
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        const cx = x + (i - (nx - 1) / 2) * s;
        const cz = z + (j - (nz - 1) / 2) * s;
        b.bob(0.006, 1.8, i + j, () => {
          for (const [dx, dz, w, d] of [
            [0, -s / 2, s + 0.04, 0.04],
            [0, s / 2, s + 0.04, 0.04],
            [-s / 2, 0, 0.04, s],
            [s / 2, 0, 0.04, s],
          ]) {
            b.box(cx + dx, y - 0.012, cz + dz, w, 0.045, d, 0xb98a50);
          }
          for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) b.beam([cx + (sx * s) / 2, y, cz + (sz * s) / 2], [cx + (sx * s) / 2, y + 0.1, cz + (sz * s) / 2], 0.011, 0.011, 4, 0x2f7fd1);
          }
          for (let k = 1; k < 4; k++) {
            const o = -s / 2 + (k * s) / 4;
            b.box(cx + o, y + 0.006, cz, 0.006, 0.004, s, 0x44535a);
            b.box(cx, y + 0.006, cz + o, s, 0.004, 0.006, 0x44535a);
          }
        });
        for (let k = 0; k < 3; k++) {
          const fx = cx + rnd(-0.08, 0.08);
          const fz = cz + rnd(-0.08, 0.08);
          b.bob(0.025, rnd(3, 5), rnd(0, 6), () => b.ball(fx, y + 0.01, fz, 0.045, 0.015, 0.018, pick([0xf08a3a, 0xd8dde0])));
        }
      }
    }
  }
  {
    const rv = T.nearRiver(-0.75, -0.1);
    cage(farm, -0.74, (rv ? rv.y : 0.35) + 0.012, -0.08, 0.24, 1, 2);
    P(-0.28, -0.05, -1.6, { act: 'work', hat: 'caping' });
  }
  cage(farm, 5.05, 1.355, -2.75, 0.34, 3, 2);
  sail([[5.05, -2.15]], 1.36, 0, 0.26, (b) => {
    boat(b, 0.45, 0.17, 0x2f9e6e);
    person(b, 0, 0.05, 0, 0, { act: 'work', hat: 'caping' });
  });
  sail([[3.35, -3.85]], 1.36, 0, 0.62, (b) => {
    boat(b, 0.45, 0.17, 0x8a5a32, { stripe: 0xd9463e });
    person(b, 0, 0.05, 0.08, 1.5, { act: 'fish', hat: 'caping' });
  });
  sail([[2.9, -3.2], [3.2, -2.65], [3.8, -2.35], [3.9, -3.0], [3.3, -3.35]], 1.36, 0.22, 0.1, (b) => {
    boat(b, 0.55, 0.22, 0xd9463e, { canopy: 0xf8f4e8, stripe: 0xf2d02e });
    person(b, 0, 0.055, -0.2, 0, { act: 'sit', hat: 'topi' });
    person(b, 0, 0.055, 0.02, 0, { act: 'sit' });
    person(b, 0, 0.055, 0.17, 0.5, { act: 'wave' });
  });

  for (let i = 0; i < 8; i++) {
    town.box(4.35, 1.4, -4.62 + i * 0.11, 0.34, 0.025, 0.095, i % 2 ? 0xa97b46 : 0x956a3a);
    if (i % 3 === 1) for (const s of [-0.15, 0.15]) town.cyl(4.35 + s, 1.1, -4.62 + i * 0.11, 0.018, 0.018, 0.36, 4, 0x6b4a2a);
  }
  P(4.35, -3.9, 0.1, { act: 'fish', hat: 'topi' }, 1.425);
  hut(town, 5.45, -4.35, -0.2);
  P(2.35, -3.9, 1.4, { act: 'idle' });

  [[[-9.9, 6.2], [-8.2, 7.0], [-7.0, 6.4]], [[-8.8, 8.1], [-6.3, 7.8]], [[-1.9, 7.9], [1.6, 8.2]]].forEach((path, i) =>
    sail(path as [number, number][], T.SEA + 0.015, 0.18, i * 0.37, (b) => {
      boat(b, 0.8, 0.22, [0x2f7fd1, 0xf8f6ee, 0x2f9e6e][i], {
        outrigger: true,
        sail: [0xf6f1e1, 0xe8553f, 0xf2b134][i],
        stripe: 0xd9463e,
      });
      person(b, 0, 0.055, 0.17, rnd(-1.5, 1.5), { act: 'work', hat: 'caping' });
      person(b, 0, 0.055, -0.24, rnd(-1, 1), { act: 'fish', hat: 'caping' });
    })
  );
  sail([[1.2, 6.0], [3.0, 6.5], [4.7, 5.8]], T.SEA + 0.015, 0.3, 0.4, (b) => {
    boat(b, 0.65, 0.25, 0xf2d02e, { canopy: 0xd9463e });
    person(b, 0, 0.055, -0.22, 0, { act: 'sit', hat: 'topi' });
    person(b, 0, 0.055, 0.0, 0.7, { act: 'wave' });
    person(b, 0, 0.055, 0.18, -0.4, { act: 'sit' });
  });

  {
    const bx = -6.2;
    const bz = T.coastZ(-6.2) - 0.28;
    farm.push(bx, H(bx, bz) + 0.02, bz, 1.2);
    boat(farm, 0.6, 0.2, 0x2f7fd1, { outrigger: true, stripe: 0xf2d02e });
    farm.pop();
    P(-6.65, 4.55, 1.4, { act: 'work', hat: 'caping' });
    P(-5.75, 4.5, -1.3, { act: 'carry', hat: 'caping' });
    for (const x of [-7.05, -6.75]) {
      const y = H(x, 4.05);
      farm.box(x, y + 0.09, 4.05, 0.24, 0.012, 0.18, 0x9c7a4a);
      for (const s of [-0.1, 0.1]) farm.cyl(x + s, y, 4.05, 0.01, 0.01, 0.1, 4, 0x6b4a2a);
      for (let k = 0; k < 6; k++) farm.ball(x - 0.08 + (k % 3) * 0.08, y + 0.11, 4.01 + Math.floor(k / 3) * 0.08, 0.032, 0.01, 0.014, 0xc9d2d8);
    }
  }

  /* ================= TAMBAK GARAM ================= */
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 2; j++) {
      const x = -11.35 + i * 0.72;
      const z = 3.96 + j * 0.46;
      const y = 0.08;
      farm.box(x, y - 0.08, z, 0.64, 0.09, 0.38, 0x8d7458, [0x9ccfd6, 0xc9e4e2, 0xf1f4ef, 0xb4dade, 0xe2eeea][(i + j * 2) % 5]);
      for (const [dx, dz, w, d] of [[0, -0.205, 0.72, 0.045], [0, 0.205, 0.72, 0.045], [-0.34, 0, 0.045, 0.41], [0.34, 0, 0.045, 0.41]]) {
        farm.box(x + dx, y - 0.06, z + dz, w, 0.1, d, 0xa98a62);
      }
      if ((i + j) % 2 === 0) for (let k = 0; k < 3; k++) farm.cone(x - 0.18 + k * 0.18, y + 0.01, z, 0.07, 0.11, 7, 0xffffff);
    }
  }
  [[-10.9, 3.98], [-9.5, 4.4], [-8.75, 3.95], [-10.1, 4.42]].forEach(([x, z]) => P(x, z, rnd(-1.5, 1.5), { act: 'rake', hat: 'caping', s: 1.15 }, 0.09));
  hut(town, -7.55, 4.05, 0.1);
  for (let k = 0; k < 5; k++) town.ball(-7.62 + (k % 3) * 0.09, H(-7.6, 4.05) + 0.14, 4.0 + Math.floor(k / 3) * 0.09, 0.045, 0.04, 0.045, 0xf2efe4);

  /* ================= RUMPUT LAUT ================= */
  for (let r = 0; r < 6; r++) {
    const z = 5.85 + r * 0.24;
    farm.box(-4.1, T.SEA - 0.012, z, 2.5, 0.008, 0.012, 0xdfe8e4);
    for (let x = -5.35; x <= -2.84; x += lod ? 0.5 : 0.25) {
      farm.ball(x, T.SEA - 0.005, z, 0.04, 0.026, 0.04, r % 2 ? 0x8a5b2e : 0x4f8a2e);
      farm.bob(0.008, 2, x * 3 + r, () => farm.ball(x + 0.12, T.SEA + 0.008, z, 0.07, 0.014, 0.038, r % 2 ? 0x7f9a2a : 0x9c6b2f));
    }
    for (const x of [-5.4, -2.8]) farm.bob(0.012, 2, r, () => farm.ball(x, T.SEA + 0.03, z, 0.045, 0.045, 0.045, 0xf2792b));
  }
  sail([[-4.75, 6.45]], T.SEA + 0.015, 0, 0.27, (b) => {
    boat(b, 0.5, 0.19, 0xf2b134);
    person(b, 0, 0.05, 0, 1.2, { act: 'work', hat: 'caping' });
  });
  sail([[-3.25, 6.92]], T.SEA + 0.015, 0, 0.76, (b) => {
    boat(b, 0.5, 0.19, 0x2f7fd1, { cargo: [0x6f8f2a, 0x8a5b2e] });
    person(b, 0, 0.05, -0.1, -1.8, { act: 'work', hat: 'caping' });
  });

  /* ================= PELABUHAN ================= */
  {
    const dk = 0.2;
    const deck = (x: number, z: number, w: number, d: number) => {
      town.box(x, dk - 0.07, z, w, 0.08, d, 0x9a9a98, 0xbcbcb8);
      for (let px = x - w / 2 + 0.08; px < x + w / 2; px += 0.42) {
        for (let pz = z - d / 2 + 0.08; pz < z + d / 2; pz += 0.42) town.cyl(px, -0.7, pz, 0.035, 0.04, 0.85, 5, 0x6d6a64);
      }
    };
    deck(8.9, 5.0, 5.2, 0.5);
    deck(7.4, 6.0, 0.55, 1.7);
    deck(10.3, 5.9, 0.5, 1.5);
    const CC = [0xd9463e, 0x2f7fd1, 0x2f9e6e, 0xf2b134, 0xe97b3a];
    for (let i = 0; i < 16; i++) {
      const x = 6.35 + (i % 4) * 0.4;
      const z = 3.9 + Math.floor((i % 8) / 4) * 0.27;
      town.box(x, 0.2 + Math.floor(i / 8) * 0.17, z, 0.35, 0.16, 0.2, pick(CC));
    }
    const crane = (x: number, z: number) => {
      for (const s of [-0.14, 0.14]) for (const q of [-0.1, 0.1]) town.cyl(x + s, dk, z + q, 0.018, 0.022, 0.72, 4, 0xf2b134);
      town.box(x, dk + 0.72, z, 0.36, 0.09, 0.28, 0xf2b134);
      town.beam([x, dk + 0.84, z - 0.3], [x, dk + 0.84, z + 0.95], 0.032, 0.025, 4, 0xe89a1e);
      town.swing([x, dk + 0.83, z + 0.8], 0.2, 1.3, x, () => {
        town.beam([x, dk + 0.83, z + 0.8], [x, dk + 0.43, z + 0.8], 0.004, 0.004, 3, 0x333333);
        town.box(x, dk + 0.32, z + 0.8, 0.2, 0.11, 0.14, 0xd9463e);
      });
    };
    crane(8.35, 4.97);
    crane(9.55, 4.97);
    sail([[8.85, 6.35]], T.SEA + 0.03, 0, 0.2618, (b) => {
      b.push(0, 0, 0, 0, 1);
      boat(b, 2.3, 0.62, 0x23456b, { deck: 0xa33b30, stripe: 0xf4f4ee });
      b.box(0, 0.05, -0.72, 0.42, 0.28, 0.34, 0xf4f4ee);
      b.box(0, 0.33, -0.72, 0.34, 0.14, 0.24, 0xf4f4ee);
      b.box(0, 0.36, -0.595, 0.28, 0.065, 0.008, 0x335a73);
      b.cyl(0, 0.47, -0.76, 0.055, 0.065, 0.18, 8, 0xd9463e);
      for (let i = 0; i < 12; i++) {
        b.box(-0.13 + (i % 2) * 0.26, 0.06 + Math.floor(i / 6) * 0.13, -0.28 + Math.floor((i % 6) / 2) * 0.32, 0.23, 0.12, 0.29, CC[(i * 3) % 5]);
      }
      b.pop();
    });
    {
      const x = 11.45;
      const z = 4.45;
      const y = H(x, z);
      for (let i = 0; i < 5; i++) town.cyl(x, y + i * 0.24, z, 0.17 - i * 0.018 - 0.018, 0.17 - i * 0.018, 0.24, 10, i % 2 ? 0xd9463e : 0xf7f7f2);
      town.cyl(x, y + 1.2, z, 0.1, 0.1, 0.14, 8, 0xffe36b);
      town.cone(x, y + 1.34, z, 0.14, 0.14, 8, 0xb8362c);
    }
    [[6.6, 4.55], [7.4, 5.3], [7.35, 6.4], [8.9, 4.85], [10.3, 5.55], [10.9, 4.85]].forEach(([x, z]) =>
      P(x, z, rnd(-3, 3), { act: pick(['carry', 'carry', 'wave']), hat: 'topi', shirt: 0xf2b134, s: 1.15 }, dk + 0.012)
    );
    walker(6.8, 4.72, 8.0, 4.72, 0.12, 0.2, { carry: true, hat: 'topi' });
  }

  /* ================= WISATA BAHARI ================= */
  {
    [[2.2, 4.55, 0xd9463e], [2.85, 4.75, 0x2f7fd1], [3.75, 4.55, 0xf2b134], [4.55, 4.7, 0x2f9e6e]].forEach(([x, z, c], i) => {
      const y = H(x, z);
      town.beam([x, y, z], [x + 0.03, y + 0.37, z], 0.01, 0.01, 4, 0xe8e4da);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU;
        const b = ((k + 1) / 8) * TAU;
        town.tri(
          [x + 0.035, y + 0.45, z],
          [x + Math.cos(a) * 0.24, y + 0.33, z + Math.sin(a) * 0.24],
          [x + Math.cos(b) * 0.24, y + 0.33, z + Math.sin(b) * 0.24],
          k % 2 ? 0xfaf6ee : c
        );
      }
      town.box(x + 0.18, y + 0.004, z + 0.03, 0.13, 0.012, 0.24, c);
      P(x + 0.18, z, 0.1, { act: i % 2 ? 'sit' : 'wave' });
      P(x - 0.22, z + rnd(-0.1, 0.14), rnd(-1, 1), { act: i % 2 ? 'idle' : 'sit' });
    });
    stall(town, 1.45, 4.25, 0.15, 0xe97b3a, GOODS[2]);
    P(1.45, 4.05, 0.15, { act: 'wave', hat: 'topi' });
    walker(1.7, 4.62, 5.0, 4.45, 0.07, 0.9, { hat: 'topi' });
    for (const [x, z] of [[2.6, 5.45], [3.5, 5.65], [4.2, 5.35]]) {
      folk.bob(0.016, 2.4, x, () => {
        folk.ball(x, T.SEA + 0.025, z, 0.05, 0.045, 0.05, 0xc98a5e);
        folk.box(x, T.SEA + 0.035, z + 0.04, 0.075, 0.027, 0.02, 0x35c9d6);
        folk.cyl(x + 0.052, T.SEA + 0.03, z, 0.008, 0.008, 0.1, 4, 0xf2792b);
      });
    }
    for (let i = 0; i < (lod ? 50 : 170); i++) {
      const x = rnd(0.9, 5.2);
      const z = rnd(5.55, 7.3);
      const y = T.height(x, z);
      const c = pick([0xf06a8a, 0xf29a3a, 0xb06ad0, 0x4fc7b0, 0xf2d04a]);
      if (R() < 0.55) farm.ball(x, y + 0.02, z, rnd(0.03, 0.075), rnd(0.02, 0.055), rnd(0.03, 0.075), c);
      else farm.cone(x, y - 0.01, z, 0.025, rnd(0.07, 0.13), 5, c);
    }
    for (let i = 0; i < 4; i++) {
      dyn(
        (b) => {
          b.ball(0, 0, 0, 0.025, 0.035, 0.075, i % 2 ? 0xf2792b : 0xf2d02e);
          b.tri([0, 0, -0.06], [0, 0.04, -0.12], [0, -0.04, -0.12], 0xffffff);
        },
        (t) => {
          const a = t * 0.6 + i * 1.6;
          return M.trs(2.9 + Math.cos(a) * 1.2, -0.18 - i * 0.04, 6.3 + Math.sin(a) * 0.55, Math.atan2(-Math.sin(a) * 1.2, Math.cos(a) * 0.55), 1);
        }
      );
    }
  }

  /* ================= HUTAN ================= */
  {
    const hx = 7.3;
    const hz = -1.85;
    const hy = H(hx, hz);
    veg.cyl(hx, hy, hz, 0.06, 0.11, 0.75, 7, 0x6b4a2a);
    veg.ball(hx, hy + 0.98, hz, 0.42, 0.3, 0.4, 0x2c7a34, 1);
    veg.ball(hx - 0.22, hy + 0.84, hz, 0.23, 0.18, 0.22, 0x3c8f3a, 1);
    veg.beam([hx, hy + 0.6, hz], [hx + 0.35, hy + 0.72, hz + 0.22], 0.025, 0.015, 4, 0x6b4a2a);
    veg.ball(hx + 0.3, hy + 0.56, hz + 0.19, 0.075, 0.12, 0.06, 0xe8a51f);
    for (let i = 0; i < 6; i++) {
      dyn(
        (b) => b.ball(0, 0, 0, 0.014, 0.012, 0.018, i % 2 ? 0xf2c22e : 0x4a3a14),
        (t) => {
          const a = t * 3 + i;
          return M.trs(hx + 0.3 + Math.cos(a + i) * 0.15, hy + 0.58 + Math.sin(a * 1.7) * 0.1, hz + 0.19 + Math.sin(a) * 0.13, -a, 1);
        }
      );
    }
    P(7.62, -1.45, -2.4, { act: 'wave', hat: 'caping', s: 1.15 });
    P(7.05, -1.42, 0.4, { act: 'work', hat: 'caping', s: 1.15 });
    P(7.9, -1.8, -1.4, { act: 'carry', hat: 'topi', s: 1.15 });
    for (let i = 0; i < 4; i++) {
      const y = H(7.45, -1.25) + 0.02 + i * 0.025;
      farm.beam([7.35, y, -1.2 - i * 0.01], [7.75, y, -1.3 - i * 0.01], 0.013, 0.013, 4, 0xd9b56a);
    }
    for (let i = 0; i < 4; i++) farm.cyl(6.92 + i * 0.08, H(7, -1.2), -1.16, 0.022, 0.027, 0.07, 6, 0xe89a1e);

    const tx = 9.45;
    const tz = -3.25;
    const ty = H(tx, tz);
    for (const sx of [-0.18, 0.18]) {
      for (const sz of [-0.18, 0.18]) town.beam([tx + sx * 1.3, ty - 0.1, tz + sz * 1.3], [tx + sx, ty + 0.85, tz + sz], 0.022, 0.018, 4, 0x8a6238);
    }
    town.box(tx, ty + 0.84, tz, 0.5, 0.04, 0.5, 0xa97b46);
    for (const sx of [-0.22, 0.22]) for (const sz of [-0.22, 0.22]) town.cyl(tx + sx, ty + 0.86, tz + sz, 0.012, 0.012, 0.34, 4, 0x8a6238);
    town.hip(tx, ty + 1.2, tz, 0.62, 0.22, 0.62, 0x7d5a30);
    person(town, tx - 0.08, ty + 0.88, tz + 0.12, 0.3, { act: 'wave', hat: 'topi' });
    person(town, tx + 0.12, ty + 0.88, tz + 0.08, -0.5, { act: 'fish' });

    const walk = T.spline([[7.9, -2.9, 0, 0], [8.6, -2.55, 0, 0], [9.35, -2.65, 0, 0], [10.2, -2.2, 0, 0]], 0.16);
    walk.forEach((p, i) => {
      if (i === walk.length - 1) return;
      const q = walk[i + 1];
      const yaw = Math.atan2(q.x - p.x, q.z - p.z);
      town.push(p.x, H(p.x, p.z) + 0.07, p.z, yaw);
      town.box(0, 0, 0, 0.3, 0.025, 0.13, i % 2 ? 0xb4854c : 0x9c713e);
      if (i % 3 === 0) for (const s of [-0.14, 0.14]) town.cyl(s, -0.1, 0, 0.012, 0.012, 0.22, 4, 0x7a5530);
      town.pop();
    });
    walker(8.1, -2.8, 9.0, -2.58, 0.1, 0.2, { hat: 'topi' });
    P(9.5, -2.6, 0.5, { act: 'idle', hat: 'topi', s: 1.15 }, H(9.5, -2.6) + 0.1);

    const ox = 8.45;
    const oz = -3.35;
    const oy = H(ox, oz);
    veg.cyl(ox, oy, oz, 0.035, 0.06, 0.8, 6, 0x6b4a2a);
    veg.beam([ox, oy + 0.75, oz], [ox + 0.55, oy + 0.85, oz + 0.15], 0.024, 0.014, 4, 0x6b4a2a);
    veg.ball(ox, oy + 0.95, oz, 0.3, 0.2, 0.3, 0x2f7d32, 1);
    veg.swing([ox + 0.38, oy + 0.82, oz + 0.1], 0.35, 1.6, 0, () => {
      const x = ox + 0.38;
      const z = oz + 0.1;
      const c = 0xc4561f;
      veg.beam([x, oy + 0.82, z], [x, oy + 0.62, z], 0.018, 0.025, 5, c);
      veg.ball(x, oy + 0.55, z, 0.085, 0.11, 0.07, c, 1);
      veg.ball(x, oy + 0.69, z + 0.045, 0.06, 0.058, 0.055, c);
      veg.ball(x, oy + 0.675, z + 0.09, 0.036, 0.034, 0.025, 0xd8a07a);
      veg.beam([x + 0.05, oy + 0.5, z], [x + 0.11, oy + 0.4, z + 0.04], 0.026, 0.018, 5, c);
      veg.beam([x - 0.05, oy + 0.5, z], [x - 0.1, oy + 0.39, z + 0.04], 0.026, 0.018, 5, c);
    });

    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 3; j++) {
        const x = 6.65 + i * 0.23;
        const z = -0.62 + j * 0.24;
        const y = H(x, z);
        farm.cone(x, y, z, 0.055, 0.02, 6, 0x6e4a2e);
        farm.cyl(x, y, z, 0.007, 0.008, 0.07, 3, 0x6b4a2a);
        farm.ball(x, y + 0.1, z, 0.045, 0.055, 0.045, 0x78c23e);
        farm.cyl(x + 0.05, y, z, 0.006, 0.006, 0.15, 3, 0xdcc9a2);
      }
    }
    P(6.78, -0.38, 1.2, { act: 'work', hat: 'caping', s: 1.15 });
    P(7.35, -0.1, -2.6, { act: 'work', hat: 'topi', s: 1.15 });
    P(7.82, -0.45, -1.4, { act: 'wave', hat: 'topi', shirt: 0x2f6b3a, s: 1.2 });
    const sy = H(6.8, 0.2);
    town.cyl(6.75, sy, 0.12, 0.012, 0.012, 0.2, 4, 0x7a5530);
    town.cyl(7.15, sy, 0.12, 0.012, 0.012, 0.2, 4, 0x7a5530);
    town.box(6.95, sy + 0.13, 0.12, 0.52, 0.17, 0.025, 0x2f6b3a);
    town.box(6.95, sy + 0.2, 0.137, 0.38, 0.03, 0.006, 0xf6edb0);
  }

  /* ================= SEBARAN POHON ================= */
  const scatter = (n: number, area: [number, number, number, number], types: string[], s0: number, s1: number, test?: (x: number, z: number) => boolean) => {
    let made = 0;
    let tries = 0;
    const count = Math.round(n * (lod ? 0.4 : 1));
    while (made < count && tries++ < count * 12) {
      const x = rnd(area[0], area[1]);
      const z = rnd(area[2], area[3]);
      if (!freeLand(x, z) || nearSpot(x, z, 0.6) || (test && !test(x, z))) continue;
      tree(veg, x, z, pick(types), rnd(s0, s1));
      made++;
    }
  };
  scatter(430, [6.3, 11.85, -6.2, -1.25], ['lebat', 'lebat', 'lebat', 'palem', 'bambu'], 0.7, 1.15, (x, z) => Math.hypot(x - 9.45, z + 3.25) > 0.55 && Math.hypot(x - 8.55, z + 3.25) > 0.4);
  scatter(220, [-11.85, -2.6, -8.85, -1.2], ['pinus', 'pinus', 'lebat'], 0.5, 0.9, (x, z) => H(x, z) < 2.5);
  scatter(170, [-3.2, 11.85, -8.85, -5.4], ['pinus'], 0.5, 0.85, (x, z) => H(x, z) < 3.0);
  scatter(70, [8.8, 11.85, -1.25, 0.65], ['pinus', 'lebat'], 0.55, 0.85);
  scatter(60, [-5, 6.5, -5.6, -2.3], ['lebat', 'pinus'], 0.45, 0.75);
  scatter(110, [-11.85, 11.85, -1.6, 3.9], ['lebat', 'lebat', 'palem'], 0.5, 0.8);
  scatter(50, [-11.85, -1.5, 3.7, 4.5], ['palem'], 0.65, 0.95);
  for (const x of [0.95, 1.8, 5.25, 5.6, -1.35, -2.1]) {
    const z = T.coastZ(x) - 0.55;
    if ((T.nearRiver(x, z) || { e: 1 }).e > 0.15) tree(veg, x, z, 'palem', rnd(0.75, 0.95));
  }
  for (let i = 0; i < (lod ? 25 : 90); i++) {
    const x = rnd(-11.8, 11.8);
    const z = rnd(-8.8, 3.9);
    if (freeLand(x, z)) veg.ball(x, H(x, z) + 0.02, z, rnd(0.04, 0.09), rnd(0.03, 0.07), rnd(0.04, 0.09), R() < 0.3 ? 0x9a958a : 0x4f9438);
  }

  /* ================= AWAN, BURUNG, BUIH AIR TERJUN ================= */
  for (let i = 0; i < 3; i++) {
    dyn(
      (b) => {
        for (const [x, y, z, r] of [[0, 0, 0, 0.38], [0.35, -0.04, 0.05, 0.27], [-0.36, -0.05, -0.02, 0.25], [0.1, 0.16, -0.05, 0.24]]) {
          b.ball(x, y, z, r, r * 0.62, r * 0.75, 0xffffff, 1);
        }
      },
      (t) => {
        const x = ((t * 0.12 + i * 8.3 + 12) % 24) - 12;
        return M.trs(x, 5.6 + i * 0.35, -7.6 + i * 0.5, 0, 0.75 * U.smooth(12, 9.5, Math.abs(x)));
      }
    );
  }
  for (let i = 0; i < 6; i++) {
    dyn(
      (b) => {
        b.ball(0, 0, 0, 0.022, 0.02, 0.06, 0xf5f5f5);
        b.bob(0.045, 11, 0, () => {
          b.tri([0, 0, 0.03], [0.17, 0.01, -0.03], [0, 0, -0.02], 0xffffff);
          b.tri([0, 0, 0.03], [0, 0, -0.02], [-0.17, 0.01, -0.03], 0xffffff);
        });
      },
      (t) => {
        const f = i < 3;
        const a = t * (f ? 0.35 : -0.28) + i * 2.1;
        const cx = f ? -3 + i : 9;
        const cz = f ? 6.4 : -2.8;
        const r = 1.2 + (i % 3) * 0.4;
        return M.trs(cx + Math.cos(a) * r, (f ? 1.3 : 2.9) + Math.sin(a * 2 + i) * 0.15, cz + Math.sin(a) * r * 0.6, Math.atan2(-Math.sin(a) * (f ? 1 : -1), Math.cos(a) * 0.6 * (f ? 1 : -1)), 1);
      }
    );
  }
  for (const [x, z, y] of [[-1.15, -1.72, 0.64], [1.12, -1.55, 0.74]]) {
    for (let k = 0; k < (lod ? 4 : 9); k++) {
      const dx = rnd(-0.22, 0.22);
      const dz = rnd(-0.05, 0.18);
      folk.bob(0.025, rnd(5, 9), rnd(0, 6), () => folk.ball(x + dx, y, z + dz, 0.055, 0.035, 0.055, 0xf2fbff));
    }
  }

  return {
    ground,
    water: T.buildWater(ground.step),
    dynamics,
    disasters: lod ? undefined : buildDisasterGeometries(),
    statics: { Medan_Samping: base, Vegetasi: veg, Pertanian: farm, Bangunan: town, Warga: folk },
  };
}
