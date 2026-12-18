import { U, V, type Vec3 } from './math';

export type ColorInput = number | Vec3;

interface TransformState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  s: number;
  c: number;
  n: number;
}

const col = (c: ColorInput): Vec3 => (typeof c === 'number' ? U.hex(c) : c);

export class Builder {
  data: number[] = [];
  lod: number;
  t: TransformState = { x: 0, y: 0, z: 0, yaw: 0, s: 1, c: 1, n: 0 };
  stack: TransformState[] = [];
  anim: number[] | null = null;

  constructor(lod = 0) {
    this.lod = lod;
  }

  get count(): number {
    return this.data.length / 16;
  }

  push(x: number, y: number, z: number, yaw = 0, s = 1): this {
    const p = this.t;
    const o = this._p([x, y, z]);
    this.stack.push(p);
    const ny = p.yaw + yaw;
    this.t = {
      x: o[0],
      y: o[1],
      z: o[2],
      yaw: ny,
      s: p.s * s,
      c: Math.cos(ny),
      n: Math.sin(ny),
    };
    return this;
  }

  pop(): this {
    const prev = this.stack.pop();
    if (prev) this.t = prev;
    return this;
  }

  _p(v: Vec3): Vec3 {
    const t = this.t;
    return [
      t.x + t.s * (t.c * v[0] + t.n * v[2]),
      t.y + t.s * v[1],
      t.z + t.s * (-t.n * v[0] + t.c * v[2]),
    ];
  }

  _n(v: Vec3): Vec3 {
    const t = this.t;
    return [t.c * v[0] + t.n * v[2], v[1], -t.n * v[0] + t.c * v[2]];
  }

  swing(pivot: Vec3, amp: number, speed: number, phase: number, fn: () => void): this {
    const old = this.anim;
    this.anim = [...this._p(pivot), amp, speed, phase, this.t.yaw];
    fn();
    this.anim = old;
    return this;
  }

  bob(amp: number, speed: number, phase: number, fn: () => void): this {
    const old = this.anim;
    this.anim = [0, 0, 0, -amp * this.t.s, speed, phase, 0];
    fn();
    this.anim = old;
    return this;
  }

  private _v(p: Vec3, n: Vec3, c: Vec3) {
    const a = this.anim;
    this.data.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2]);
    if (a) this.data.push(a[0], a[1], a[2], a[3], a[4], a[5], a[6]);
    else this.data.push(0, 0, 0, 0, 0, 0, 0);
  }

  tri(a: Vec3, b: Vec3, c: Vec3, color: ColorInput, na?: Vec3, nb?: Vec3, nc?: Vec3) {
    const A = this._p(a);
    const B = this._p(b);
    const C = this._p(c);
    const k = col(color);
    if (na && nb && nc) {
      this._v(A, this._n(na), k);
      this._v(B, this._n(nb), k);
      this._v(C, this._n(nc), k);
    } else {
      const n = V.norm(V.cross(V.sub(B, A), V.sub(C, A)));
      this._v(A, n, k);
      this._v(B, n, k);
      this._v(C, n, k);
    }
  }

  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, color: ColorInput) {
    this.tri(a, b, c, color);
    this.tri(a, c, d, color);
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: ColorInput, top?: ColorInput) {
    const x0 = x - w / 2;
    const x1 = x + w / 2;
    const y0 = y;
    const y1 = y + h;
    const z0 = z - d / 2;
    const z1 = z + d / 2;
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], color);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], color);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], color);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], color);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top === undefined ? color : top);
    if (y0 > 0.001 || this.anim) {
      this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], color);
    }
  }

  beam(p0: Vec3, p1: Vec3, r0: number, r1: number, seg: number, color: ColorInput, caps?: boolean) {
    const dir = V.norm(V.sub(p1, p0));
    const side = V.norm(V.cross(Math.abs(dir[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], dir));
    const up = V.cross(dir, side);
    if (this.lod) seg = Math.max(3, Math.round(seg * 0.65));
    const ring = (p: Vec3, r: number, i: number): Vec3 => {
      const a = (i / seg) * Math.PI * 2;
      const c = Math.cos(a) * r;
      const s = Math.sin(a) * r;
      return [p[0] + side[0] * c + up[0] * s, p[1] + side[1] * c + up[1] * s, p[2] + side[2] * c + up[2] * s];
    };
    for (let i = 0; i < seg; i++) {
      const a = ring(p0, r0, i);
      const b = ring(p0, r0, i + 1);
      const c = ring(p1, r1, i + 1);
      const d = ring(p1, r1, i);
      if (r1 < 1e-4) this.tri(a, b, p1, color);
      else if (r0 < 1e-4) this.tri(p0, c, d, color);
      else this.quad(a, b, c, d, color);
      if (caps !== false && r1 > 1e-4) {
        this.tri(p1, d, c, color);
      }
    }
  }

  cyl(
    x: number,
    y: number,
    z: number,
    rTop: number,
    rBot: number,
    h: number,
    seg: number,
    color: ColorInput,
    caps?: boolean
  ) {
    this.beam([x, y, z], [x, y + h, z], rBot, rTop, seg, color, caps);
  }

  cone(x: number, y: number, z: number, r: number, h: number, seg: number, color: ColorInput) {
    this.beam([x, y, z], [x, y + h, z], r, 0, seg, color, false);
  }

  ball(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    color: ColorInput,
    detail = 0
  ) {
    const F = detail && !this.lod ? ICO1 : ICO0;
    for (const f of F) {
      const p = f.map((v): Vec3 => [x + v[0] * rx, y + v[1] * ry, z + v[2] * rz]);
      const n = f.map((v): Vec3 => V.norm([v[0] / rx, v[1] / ry, v[2] / rz]));
      this.tri(p[0], p[1], p[2], color, n[0], n[1], n[2]);
    }
  }

  gable(x: number, y: number, z: number, w: number, h: number, d: number, roof: ColorInput, wall: ColorInput) {
    const x0 = x - w / 2;
    const x1 = x + w / 2;
    const z0 = z - d / 2;
    const z1 = z + d / 2;
    const t = y + h;
    this.quad([x0, y, z1], [x1, y, z1], [x1, t, z], [x0, t, z], roof);
    this.quad([x1, y, z0], [x0, y, z0], [x0, t, z], [x1, t, z], roof);
    this.tri([x1, y, z1], [x1, y, z0], [x1, t, z], wall);
    this.tri([x0, y, z0], [x0, y, z1], [x0, t, z], wall);
  }

  hip(x: number, y: number, z: number, w: number, h: number, d: number, roof: ColorInput) {
    const x0 = x - w / 2;
    const x1 = x + w / 2;
    const z0 = z - d / 2;
    const z1 = z + d / 2;
    const t = y + h;
    const r = Math.max(0, (w - d) / 2);
    const A: Vec3 = [x - r, t, z];
    const B: Vec3 = [x + r, t, z];
    this.quad([x0, y, z1], [x1, y, z1], B, A, roof);
    this.quad([x1, y, z0], [x0, y, z0], A, B, roof);
    this.tri([x1, y, z1], [x1, y, z0], B, roof);
    this.tri([x0, y, z0], [x0, y, z1], A, roof);
  }

  array(): Float32Array {
    return new Float32Array(this.data);
  }
}

const phi = (1 + Math.sqrt(5)) / 2;
const RAW_P: Vec3[] = [
  [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
  [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
  [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
];
const P = RAW_P.map(V.norm);
const I: [number, number, number][] = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
];
const ICO0: [Vec3, Vec3, Vec3][] = I.map((f) => [P[f[0]], P[f[1]], P[f[2]]]);
const ICO1: [Vec3, Vec3, Vec3][] = [];
for (const [a, b, c] of ICO0) {
  const m = (p: Vec3, q: Vec3): Vec3 => V.norm([p[0] + q[0], p[1] + q[1], p[2] + q[2]]);
  const ab = m(a, b);
  const bc = m(b, c);
  const ca = m(c, a);
  ICO1.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
}
