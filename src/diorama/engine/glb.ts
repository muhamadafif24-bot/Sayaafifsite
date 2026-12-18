import { M, U, V } from './math';
import { BASE } from './terrain';
import { buildWorld } from './world';

const SCALE = 0.024;

type PackedVert = [number, number, number, number, number, number, number, number, number];

export function exportGLB(): ArrayBuffer {
  const world = buildWorld(1);
  const opaque: PackedVert[] = [];
  const water: PackedVert[] = [];

  const take = (arr: Float32Array, i: number, mat?: Float32Array): PackedVert => {
    const o = i * 16;
    let p: [number, number, number] = [arr[o], arr[o + 1], arr[o + 2]];
    let n: [number, number, number] = [arr[o + 3], arr[o + 4], arr[o + 5]];
    if (mat) {
      const tp = M.transform(mat, p);
      p = [tp[0], tp[1], tp[2]];
      n = V.norm([
        mat[0] * n[0] + mat[4] * n[1] + mat[8] * n[2],
        mat[1] * n[0] + mat[5] * n[1] + mat[9] * n[2],
        mat[2] * n[0] + mat[6] * n[1] + mat[10] * n[2],
      ]);
    }
    return [p[0], p[1], p[2], n[0], n[1], n[2], arr[o + 6], arr[o + 7], arr[o + 8]];
  };

  for (const i of world.ground.idx) opaque.push(take(world.ground.verts, i));
  for (const b of Object.values(world.statics)) {
    const a = b.array();
    for (let i = 0; i < b.count; i++) opaque.push(take(a, i));
  }
  for (const d of world.dynamics) {
    const a = d.b.array();
    const m = d.update(0);
    for (let i = 0; i < d.b.count; i++) opaque.push(take(a, i, m));
  }

  const w = world.water;
  for (let i = 0; i < w.length; i += 7) {
    const dep = w[i + 3];
    const k = w[i + 6];
    const c =
      k === 4
        ? [0.85, 0.95, 0.98]
        : U.mix([0.28, 0.74, 0.8], [0.04, 0.28, 0.55], k === 1 ? 0.3 : U.clamp(dep / (k === 2 ? 0.6 : 1.3), 0, 1));
    water.push([w[i], w[i + 1], w[i + 2], 0, 1, 0, c[0], c[1], c[2]]);
  }

  let bits = 5;
  let keys = new Map<number, number>();
  let palette: [number, number, number][] = [];
  const keyOf = (v: PackedVert) => {
    const q = (1 << bits) - 1;
    return (Math.round(v[6] * q) << (bits * 2)) | (Math.round(v[7] * q) << bits) | Math.round(v[8] * q);
  };
  for (; ; bits--) {
    keys = new Map();
    palette = [];
    for (const list of [opaque, water]) {
      for (const v of list) {
        const k = keyOf(v);
        if (!keys.has(k)) {
          keys.set(k, palette.length);
          palette.push([v[6], v[7], v[8]]);
        }
      }
    }
    if (palette.length <= 4096 || bits <= 3) break;
  }

  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const cx = cv.getContext('2d')!;
  palette.forEach((c, i) => {
    cx.fillStyle = `rgb(${c.map((x) => Math.round(U.clamp(x, 0, 1) * 255)).join(',')})`;
    cx.fillRect(i % 64, (i / 64) | 0, 1, 1);
  });
  const png = Uint8Array.from(atob(cv.toDataURL('image/png').split(',')[1]), (c) => c.charCodeAt(0));

  const chunks: Uint8Array[] = [];
  const views: Array<{ buffer: number; byteOffset: number; byteLength: number; target?: number }> = [];
  const accessors: Array<{
    bufferView: number;
    componentType: number;
    count: number;
    type: string;
    min?: number[];
    max?: number[];
  }> = [];
  let length = 0;

  const addView = (bytes: ArrayBufferView, target?: number) => {
    const pad = (4 - (bytes.byteLength % 4)) % 4;
    views.push({ buffer: 0, byteOffset: length, byteLength: bytes.byteLength, ...(target ? { target } : {}) });
    chunks.push(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength), new Uint8Array(pad));
    length += bytes.byteLength + pad;
    return views.length - 1;
  };

  const addAcc = (arr: Float32Array | Uint32Array, comp: number, type: string, size: number, target: number, minmax?: boolean) => {
    const a: {
      bufferView: number;
      componentType: number;
      count: number;
      type: string;
      min?: number[];
      max?: number[];
    } = { bufferView: addView(arr, target), componentType: comp, count: arr.length / size, type };
    if (minmax) {
      a.min = Array(size).fill(Infinity);
      a.max = Array(size).fill(-Infinity);
      for (let i = 0; i < arr.length; i++) {
        const k = i % size;
        a.min[k] = Math.min(a.min[k], arr[i]);
        a.max[k] = Math.max(a.max[k], arr[i]);
      }
    }
    accessors.push(a);
    return accessors.length - 1;
  };

  const primitive = (list: PackedVert[], material: number) => {
    const seen = new Map<string, number>();
    const pos: number[] = [];
    const nrm: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let t = 0; t < list.length; t += 3) {
      const tri: number[] = [];
      for (let j = 0; j < 3; j++) {
        const v = list[t + j];
        const c = keys.get(keyOf(v)) || 0;
        const k = `${v[0].toFixed(3)},${v[1].toFixed(3)},${v[2].toFixed(3)},${v[3].toFixed(2)},${v[4].toFixed(2)},${v[5].toFixed(2)},${c}`;
        let i = seen.get(k);
        if (i === undefined) {
          i = pos.length / 3;
          seen.set(k, i);
          const n = V.norm([v[3], v[4], v[5]]);
          if (!(Math.hypot(...n) > 0.5)) n.splice(0, 3, 0, 1, 0);
          pos.push(v[0], v[1], v[2]);
          nrm.push(...n);
          uv.push(((c % 64) + 0.5) / 64, (((c / 64) | 0) + 0.5) / 64);
        }
        tri.push(i);
      }
      if (tri[0] !== tri[1] && tri[1] !== tri[2] && tri[0] !== tri[2]) idx.push(...tri);
    }
    return {
      attributes: {
        POSITION: addAcc(new Float32Array(pos), 5126, 'VEC3', 3, 34962, true),
        NORMAL: addAcc(new Float32Array(nrm), 5126, 'VEC3', 3, 34962),
        TEXCOORD_0: addAcc(new Float32Array(uv), 5126, 'VEC2', 2, 34962),
      },
      indices: addAcc(new Uint32Array(idx), 5125, 'SCALAR', 1, 34963),
      material,
    };
  };

  const p0 = primitive(opaque, 0);
  const p1 = primitive(water, 1);
  const image = addView(png);
  const mat = (name: string, alpha: number) => ({
    name,
    doubleSided: true,
    pbrMetallicRoughness: {
      baseColorTexture: { index: 0 },
      baseColorFactor: [1, 1, 1, alpha],
      metallicFactor: 0,
      roughnessFactor: alpha < 1 ? 0.25 : 0.92,
    },
    ...(alpha < 1 ? { alphaMode: 'BLEND' } : {}),
  });

  const json = {
    asset: { version: '2.0', generator: 'Nusantara Mini' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [
      {
        name: 'DioramaNusantara',
        scale: [SCALE, SCALE, SCALE],
        translation: [0, -(BASE - 0.62) * SCALE, 0],
        children: [1, 2],
      },
      { name: 'Medan_dan_Objek', mesh: 0 },
      { name: 'Air', mesh: 1 },
    ],
    meshes: [{ primitives: [p0] }, { primitives: [p1] }],
    materials: [mat('Diorama', 1), mat('Air', 0.68)],
    textures: [{ source: 0, sampler: 0 }],
    samplers: [{ magFilter: 9728, minFilter: 9728, wrapS: 33071, wrapT: 33071 }],
    images: [{ bufferView: image, mimeType: 'image/png' }],
    accessors,
    bufferViews: views,
    buffers: [{ byteLength: length }],
  };

  const text = new TextEncoder().encode(JSON.stringify(json));
  const jpad = (4 - (text.length % 4)) % 4;
  const total = 12 + 8 + text.length + jpad + 8 + length;
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true);
  dv.setUint32(4, 2, true);
  dv.setUint32(8, total, true);
  dv.setUint32(12, text.length + jpad, true);
  dv.setUint32(16, 0x4e4f534a, true);
  out.set(text, 20);
  out.fill(32, 20 + text.length, 20 + text.length + jpad);
  let o = 20 + text.length + jpad;
  dv.setUint32(o, length, true);
  dv.setUint32(o + 4, 0x004e4942, true);
  o += 8;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out.buffer;
}
