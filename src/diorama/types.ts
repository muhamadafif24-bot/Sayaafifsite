export type GroupId =
  | 'semua'
  | 'pegunungan'
  | 'dataran'
  | 'sungai'
  | 'danau'
  | 'pantai'
  | 'hutan';

export type EconomicRole = 'Produksi' | 'Distribusi' | 'Konsumsi' | 'Jasa';

export interface GroupInfo {
  id: GroupId;
  nama: string;
  ikon: string;
  fokus?: [number, number, number];
}

export interface LandformInfo {
  id: string;
  ikon: string;
  nama: string;
  jenis: string;
  grup: GroupId;
  pos: [number, number, number];
  ketinggian: string;
  iklim: string;
  sda: string[];
  contohIndonesia: string[];
  info: string;
  ciri: string[];
  hubungan: string;
  adaptasi: string;
}

export interface ActivityInfo {
  id: string;
  ikon: string;
  nama: string;
  grup: GroupId;
  pos: [number, number];
  jenis: EconomicRole;
  pelaku: string;
  info: string;
  hubungan: string;
  rantaiEkonomi: {
    produksi: string;
    distribusi: string;
    konsumsi: string;
  };
  teknologi: {
    tradisional: string;
    modern: string;
  };
  dampakLingkungan: string;
  fakta: string;
}

export interface TourStep {
  id: string | null;
  judul: string;
  bab?: string;
  teks: string;
  cam?: [number, number, number];
}

export interface QuizQuestion {
  t: string;
  pilihan: string[];
  benar: number;
  alasan: string;
  sasaran: string;
}

export interface ChapterInfo {
  id: string;
  bab: string;
  ikon: string;
  judul: string;
  ringkas: string;
  poinKunci: { judul: string; isi: string }[];
  contohPeta: { label: string; type: 'land' | 'act'; id: string }[];
}

export interface AdaptationRow {
  wilayah: string;
  ikon: string;
  ketinggian: string;
  iklim: string;
  sda: string;
  mataPencaharian: string;
  adaptasiRumah: string;
  targetId: string;
}

export interface GlossaryTerm {
  istilah: string;
  arti: string;
  contoh: string;
}

export type DioramaMode = 'explore' | 'tour' | 'quiz' | 'materi';
export type ARMode = null | 'xr' | 'cam' | 'backdrop';

export interface RenderOptions {
  label: boolean;
  spot: boolean;
  contour: boolean;
  elev: boolean;
  shadow?: boolean;
}

export interface CameraState {
  tx: number;
  ty: number;
  tz: number;
  yaw: number;
  pitch: number;
  dist: number;
  ox: number;
  oy: number;
}

export type SelectedItem =
  | { type: 'land'; item: LandformInfo }
  | { type: 'act'; item: ActivityInfo };

export type DisasterType = 'erupsi' | 'banjir' | 'tsunami';

export interface DisasterRenderState {
  active: DisasterType | null;
  erupsi: number;
  banjir: number;
  tsunami: number;
  elapsed: number;
}

export interface RenderViewParams {
  fbo?: WebGLFramebuffer | null;
  viewport: [number, number, number, number];
  proj: Float32Array;
  view: Float32Array;
  root?: Float32Array;
  camLocal: [number, number, number];
  clear?: [number, number, number, number] | null;
  hidden?: boolean;
  reticle?: Float32Array | null;
  opts?: Partial<RenderOptions>;
  disasterState?: DisasterRenderState;
  marker?: [number, number, number] | null;
  ground?: boolean;
}

export interface XRRigidTransformLike {
  position: { x: number; y: number; z: number };
  matrix: Float32Array;
  inverse: { matrix: Float32Array };
}

export interface XRViewLike {
  transform: XRRigidTransformLike;
  projectionMatrix: Float32Array;
}

export interface XRWebGLLayerLike {
  framebuffer: WebGLFramebuffer;
  getViewport(view: XRViewLike): { x: number; y: number; width: number; height: number };
}

export interface XRFrameLike {
  getViewerPose(refSpace: unknown): {
    transform: XRRigidTransformLike;
    views: XRViewLike[];
  } | null;
  getHitTestResults(hitSource: unknown): Array<{
    getPose(refSpace: unknown): { transform: XRRigidTransformLike } | null;
  }>;
}

export interface XRSessionLike {
  updateRenderState(state: { baseLayer: XRWebGLLayerLike; depthNear?: number; depthFar?: number }): void;
  requestReferenceSpace(type: string): Promise<unknown>;
  requestHitTestSource(options: { space: unknown }): Promise<unknown>;
  addEventListener(type: string, listener: () => void): void;
  requestAnimationFrame(cb: (time: number, frame: XRFrameLike) => void): number;
  end(): Promise<void>;
}
