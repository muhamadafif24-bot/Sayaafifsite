import type {
  ARMode,
  DisasterRenderState,
  RenderOptions,
  RenderViewParams,
  XRFrameLike,
  XRSessionLike,
  XRWebGLLayerLike,
} from '../types';
import { M, U } from './math';
import type { DioramaRenderer } from './renderer';
import { BASE } from './terrain';

const BOTTOM = () => BASE - 0.62;
const WIDTH = 25.1;

interface XRNavigatorLike {
  isSessionSupported(mode: string): Promise<boolean>;
  requestSession(
    mode: string,
    opts: {
      requiredFeatures: string[];
      optionalFeatures?: string[];
      domOverlay?: { root: HTMLElement };
    }
  ): Promise<XRSessionLike>;
}

interface XRWindowLike {
  XRWebGLLayer: new (session: XRSessionLike, gl: WebGL2RenderingContext) => XRWebGLLayerLike;
}

export interface ARHostBridge {
  renderer: DioramaRenderer;
  opts: RenderOptions;
  getDisasterState?: () => DisasterRenderState;
  marker: () => [number, number, number] | null;
  tick: (now: number) => number;
  afterRender: (v: RenderViewParams | null, time: number, hideAll: boolean) => void;
  setModeExplore: () => void;
  closePanel: () => void;
  resize: () => void;
  home: () => void;
  cameraAR: () => void;
  onGyroDelta?: (dyaw: number, dpitch: number) => void;
  loop: () => void;
  toast: (msg: string) => void;
  getUIElement: () => HTMLElement | null;
  getVideoElement: () => HTMLVideoElement | null;
  onARStateChange: (state: {
    mode: ARMode;
    message: string;
    placeLabel: string;
    size: number;
    sizeLabel: string;
  }) => void;
}

export interface ARController {
  mode: ARMode;
  xrSupported: boolean;
  ready: Promise<boolean>;
  check: () => { why: string; camera: boolean; inAppOrFramed: boolean; detail: string };
  cameraError: (err: unknown) => string;
  startXR: () => Promise<void>;
  startCamera: () => Promise<void>;
  startBackdrop: (hasCustomPhoto?: boolean) => void;
  stop: () => void;
  place: () => void;
  toggle: () => void;
  isPlacing: () => boolean;
  rotate: (a: number) => void;
  scale: (k: number) => void;
  size: (w: number) => void;
  sceneViewerURL: () => string | null;
}

interface XRState {
  layer: XRWebGLLayerLike;
  ref: unknown;
  hitSource: unknown | null;
  placed: boolean;
  manual?: boolean;
  pos: [number, number, number] | null;
  yaw: number;
  width: number;
  cam: [number, number, number];
  lastForward?: [number, number, number];
  start: number;
  root: Float32Array | null;
}

export function createARController(app: ARHostBridge): ARController {
  let session: XRSessionLike | null = null;
  let stream: MediaStream | null = null;
  let xr: XRState | null = null;
  let curMsg = '';
  let curPlaceLabel = '📍 Letakkan di sini';
  let curSize = 0.6;
  let curSizeLabel = '60 cm';
  let gyroActive = false;
  let lastBeta: number | null = null;
  let lastGamma: number | null = null;

  const emit = () => {
    app.onARStateChange({
      mode: AR.mode,
      message: curMsg,
      placeLabel: curPlaceLabel,
      size: curSize,
      sizeLabel: curSizeLabel,
    });
  };

  const setMsg = (t: string) => {
    if (curMsg !== t) {
      curMsg = t;
      emit();
    }
  };

  const setPlaceLabel = (t: string) => {
    if (curPlaceLabel !== t) {
      curPlaceLabel = t;
      emit();
    }
  };

  const setSize = (width: number) => {
    if (!xr) return;
    xr.width = U.clamp(width, 0.2, 4);
    curSize = xr.width;
    curSizeLabel = xr.width < 1 ? `${Math.round(xr.width * 100)} cm` : `${xr.width.toFixed(1)} m`;
    emit();
  };

  const onDeviceOrientation = (ev: DeviceOrientationEvent) => {
    if (!gyroActive || (AR.mode !== 'cam' && AR.mode !== 'backdrop')) return;
    if (ev.beta == null || ev.gamma == null) return;
    if (lastBeta === null || lastGamma === null) {
      lastBeta = ev.beta;
      lastGamma = ev.gamma;
      return;
    }
    const dGamma = U.clamp(ev.gamma - lastGamma, -8, 8);
    const dBeta = U.clamp(ev.beta - lastBeta, -8, 8);
    lastBeta = ev.beta;
    lastGamma = ev.gamma;
    app.onGyroDelta?.(dGamma * 0.0055, dBeta * 0.0045);
  };

  const startGyro = async () => {
    lastBeta = null;
    lastGamma = null;
    try {
      const DOE = window.DeviceOrientationEvent as
        | (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> })
        | undefined;
      if (DOE && typeof DOE.requestPermission === 'function') {
        const res = await Promise.race([
          DOE.requestPermission().catch(() => 'denied' as const),
          new Promise<'timeout'>((resolve) => window.setTimeout(() => resolve('timeout'), 900)),
        ]);
        if (res !== 'granted') return;
      }
      if (!gyroActive && typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
        gyroActive = true;
        window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });
      }
    } catch {
      // Ignore gyroscope permission failure; touch controls still work everywhere
    }
  };

  const stopGyro = () => {
    if (gyroActive) {
      gyroActive = false;
      window.removeEventListener('deviceorientation', onDeviceOrientation);
    }
    lastBeta = null;
    lastGamma = null;
  };

  const stopStream = () => {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    const v = app.getVideoElement();
    if (v) v.srcObject = null;
  };

  const enterUI = (kind: 'xr' | 'cam' | 'backdrop') => {
    AR.mode = kind;
    app.setModeExplore();
    app.closePanel();
    document.body.classList.remove('xr', 'cam', 'backdrop');
    document.body.classList.add('ar', kind);
    emit();
  };

  const exitUI = () => {
    stopGyro();
    document.body.classList.remove('ar', 'xr', 'cam', 'backdrop');
    AR.mode = null;
    app.closePanel();
    app.resize();
    app.home();
    emit();
  };

  const frame = (time: number, f: XRFrameLike) => {
    if (!session || !xr) return;
    session.requestAnimationFrame(frame);
    const gl = app.renderer.gl;
    const pose = f.getViewerPose(xr.ref);
    app.tick(time);
    gl.bindFramebuffer(gl.FRAMEBUFFER, xr.layer.framebuffer);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!pose) {
      setMsg('Mencari posisi kamera… gerakkan ponsel perlahan.');
      return;
    }
    const c = pose.transform.position;
    xr.cam = [c.x, c.y, c.z];
    const m = pose.transform.matrix;
    if (m) {
      const l = Math.hypot(m[8], m[10]) || 1;
      xr.lastForward = [-m[8] / l, 0, -m[10] / l];
    }
    let reticle: Float32Array | null = null;
    if (!xr.placed) {
      const hits = xr.hitSource ? f.getHitTestResults(xr.hitSource) : [];
      const hp = hits.length ? hits[0].getPose(xr.ref) : null;
      if (hp) {
        reticle = hp.transform.matrix;
        xr.pos = [reticle[12], reticle[13], reticle[14]];
        xr.yaw = Math.atan2(c.x - xr.pos[0], c.z - xr.pos[2]);
        setMsg('Bidang ditemukan! Ketuk layar atau tombol untuk meletakkan diorama.');
      } else if (!xr.hitSource) {
        const view = xr.lastForward || [0, 0, -1];
        xr.pos = [xr.cam[0] + view[0] * 0.85, xr.cam[1] - 0.38, xr.cam[2] + view[2] * 0.85];
        xr.yaw = Math.atan2(c.x - xr.pos[0], c.z - xr.pos[2]);
        xr.manual = true;
        setMsg('Ketuk "Letakkan di sini" untuk mengunci diorama di depanmu.');
        setPlaceLabel('📍 Letakkan di depan saya');
      } else {
        const slow = performance.now() - xr.start > 7000;
        setMsg(
          slow
            ? 'Belum menemukan bidang. Cari tempat terang dan bermotif, atau tekan "Letakkan di depan saya".'
            : 'Arahkan kamera ke meja atau lantai, lalu gerakkan perlahan.'
        );
        setPlaceLabel(slow ? '📍 Letakkan di depan saya' : '📍 Letakkan di sini');
        if (!xr.manual) xr.pos = null;
      }
    } else {
      setMsg('Geser 1 jari: putar • Cubit 2 jari: ubah ukuran • Ketuk gambar: info');
    }

    const s = xr.width / WIDTH;
    xr.root = xr.pos ? M.trs(xr.pos[0], xr.pos[1] - BOTTOM() * s, xr.pos[2], xr.yaw, s) : null;
    const inv = xr.root ? M.invert(xr.root) : null;
    let first: RenderViewParams | null = null;
    for (const view of pose.views) {
      const vp = xr.layer.getViewport(view);
      const p = view.transform.position;
      const camTr = inv ? M.transform(inv, [p.x, p.y, p.z]) : [0, 10, 20, 1];
      const v: RenderViewParams = {
        fbo: xr.layer.framebuffer,
        viewport: [vp.x, vp.y, vp.width, vp.height],
        proj: view.projectionMatrix,
        view: view.transform.inverse.matrix,
        root: xr.root || M.identity(),
        camLocal: [camTr[0], camTr[1], camTr[2]],
        clear: null,
        hidden: !xr.root,
        reticle: !xr.placed ? reticle : null,
        opts: app.opts,
        disasterState: app.getDisasterState?.(),
        marker: app.marker(),
      };
      app.renderer.render(v);
      if (!first) first = v;
    }
    app.afterRender(first, time, !xr.root);
  };

  const xrNav = (navigator as unknown as { xr?: XRNavigatorLike }).xr;

  const AR: ARController = {
    mode: null,
    xrSupported: false,
    ready: Promise.resolve(false),

    check() {
      const ua = navigator.userAgent;
      const ios = /iPhone|iPad|iPod/i.test(ua);
      const android = /Android/i.test(ua);
      const framed = window.self !== window.top;
      const docPol = document as unknown as {
        permissionsPolicy?: { allowsFeature: (name: string) => boolean };
        featurePolicy?: { allowsFeature: (name: string) => boolean };
      };
      const policy = docPol.permissionsPolicy || docPol.featurePolicy;
      const blockedByFrame = !!(framed && policy && !policy.allowsFeature('camera'));
      const secure = !!window.isSecureContext;
      const media = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
      const local = location.protocol === 'file:' || location.protocol === 'content:';
      const inApp = /; wv\)|FBAN|FBAV|Instagram|Line\/|MicroMessenger|TikTok|BytedanceWebview|WhatsApp|Telegram/i.test(ua);
      const HOST = 'Pastikan halaman dibuka melalui alamat HTTPS di Chrome atau Safari.';
      let why = '';
      let camera = true;
      if (blockedByFrame) {
        camera = false;
        why = 'Aplikasi ini dibuka di dalam pratinjau/bingkai yang membatasi kamera langsung. Gunakan AR Foto Meja agar tetap berjalan lancar!';
      } else if (!secure) {
        camera = false;
        why = 'Alamat ini belum memakai HTTPS sehingga kamera langsung diblokir. Gunakan AR Foto Meja atau buka lewat HTTPS.';
      } else if (!media) {
        camera = false;
        why = 'Browser aplikasi ini belum memberi akses kamera langsung. Gunakan AR Foto Meja atau buka di Chrome/Safari.';
      } else if (!AR.xrSupported) {
        if (local) why = 'Anda membuka berkas lokal. AR penuh membutuhkan alamat https://. ' + HOST;
        else if (inApp) why = 'Sedang dibuka di browser dalam aplikasi. Gunakan AR Kamera atau AR Foto Meja agar tetap bisa dipakai!';
        else if (ios) why = 'Gunakan AR Kamera Langsung atau AR Foto Meja untuk melihat diorama di dunia nyata.';
        else if (android) why = 'Pilih AR Kamera Langsung atau AR Foto Meja untuk menempatkan diorama di ruanganmu.';
        else why = 'Pilih AR Kamera Langsung (webcam) atau AR Foto Meja untuk mencoba diorama di atas meja.';
      }
      const yn = (v: boolean) => (v ? 'ya' : 'tidak');
      const detail = `alamat ${location.protocol.replace(':', '')} • aman: ${yn(secure)} • pratinjau: ${yn(framed)} • kamera: ${yn(media && !blockedByFrame)} • WebXR: ${yn(AR.xrSupported)}`;
      return { why, camera, inAppOrFramed: framed || inApp, detail };
    },

    cameraError(err: unknown) {
      const e = err as { name?: string; message?: string } | null;
      const n = e?.name;
      if (n === 'NotAllowedError' || n === 'SecurityError') {
        return 'Izin kamera langsung ditolak atau dibatasi oleh aplikasi. Beralih ke AR Foto Meja!';
      }
      if (n === 'NotFoundError' || n === 'DevicesNotFoundError') {
        return 'Kamera tidak ditemukan di perangkat ini. Beralih ke AR Foto Meja!';
      }
      if (n === 'NotReadableError' || n === 'TrackStartError') {
        return 'Kamera sedang dipakai aplikasi lain. Beralih ke AR Foto Meja!';
      }
      return `Kamera langsung belum tersedia (${n || 'galat'}). Beralih ke AR Foto Meja!`;
    },

    async startXR() {
      if (!xrNav) throw new Error('WebXR tidak tersedia.');
      const gl = app.renderer.gl;
      const uiRoot = app.getUIElement();
      const configs: Array<{
        requiredFeatures?: string[];
        optionalFeatures?: string[];
        domOverlay?: { root: HTMLElement };
      }> = [
        {
          requiredFeatures: ['hit-test'],
          optionalFeatures: ['local', ...(uiRoot ? ['dom-overlay'] : [])],
          ...(uiRoot ? { domOverlay: { root: uiRoot } } : {}),
        },
        {
          optionalFeatures: ['local', 'hit-test', ...(uiRoot ? ['dom-overlay'] : [])],
          ...(uiRoot ? { domOverlay: { root: uiRoot } } : {}),
        },
        {
          optionalFeatures: ['local', 'hit-test'],
        },
        {},
      ];
      let nextSession: XRSessionLike | null = null;
      let lastErr: unknown = null;
      for (const cfg of configs) {
        try {
          nextSession = await xrNav.requestSession(
            'immersive-ar',
            cfg as Parameters<XRNavigatorLike['requestSession']>[1]
          );
          break;
        } catch (err) {
          lastErr = err;
        }
      }
      if (!nextSession) {
        AR.xrSupported = false;
        throw lastErr || new Error('Konfigurasi sesi WebXR tidak didukung.');
      }
      session = nextSession;
      try {
        await (gl as unknown as { makeXRCompatible: () => Promise<void> }).makeXRCompatible();
        const LayerCtor = (window as unknown as XRWindowLike).XRWebGLLayer;
        const layer = new LayerCtor(session, gl);
        session.updateRenderState({ baseLayer: layer, depthNear: 0.02, depthFar: 60 });
        let ref: unknown;
        try {
          ref = await session.requestReferenceSpace('local');
        } catch {
          ref = await session.requestReferenceSpace('viewer');
        }
        let hitSource: unknown | null = null;
        try {
          const viewer = await session.requestReferenceSpace('viewer');
          hitSource = await session.requestHitTestSource({ space: viewer });
        } catch {
          hitSource = null;
        }
        xr = { layer, ref, hitSource, placed: false, pos: null, yaw: 0, width: 0.6, cam: [0, 0, 0], start: performance.now(), root: null };
      } catch (e) {
        await session.end().catch(() => {});
        session = null;
        throw e;
      }
      enterUI('xr');
      setSize(0.6);
      setPlaceLabel(xr.hitSource ? '📍 Letakkan di sini' : '📍 Letakkan di depan saya');
      session.addEventListener('select', () => {
        if (xr && !xr.placed) AR.place();
      });
      session.addEventListener('end', () => {
        session = null;
        xr = null;
        exitUI();
        app.loop();
      });
      session.requestAnimationFrame(frame);
    },

    async startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Browser tidak mengizinkan kamera langsung.');
      }
      void startGyro();
      let mediaStream: MediaStream;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
      } catch (err) {
        const name = (err as { name?: string } | null)?.name;
        if (name === 'OverconstrainedError' || name === 'NotFoundError' || name === 'ConstraintNotSatisfiedError') {
          mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } else {
          throw err;
        }
      }
      stream = mediaStream;
      const v = app.getVideoElement();
      if (v) {
        v.playsInline = true;
        v.muted = true;
        v.autoplay = true;
        v.setAttribute('playsinline', '');
        v.setAttribute('webkit-playsinline', '');
        v.setAttribute('muted', '');
        v.srcObject = stream;
        await v.play().catch(() => {});
      }
      enterUI('cam');
      app.cameraAR();
      setMsg('Geser 1 jari: pindahkan • Cubit: ukuran • Putar 2 jari: rotasi • Ketuk gambar: info');
    },

    startBackdrop(hasCustomPhoto = false) {
      stopStream();
      void startGyro();
      enterUI('backdrop');
      app.cameraAR();
      setMsg(
        hasCustomPhoto
          ? 'Diorama di atas foto mejamu! Geser 1 jari: pindahkan • Cubit: ukuran • Putar 2 jari: rotasi'
          : 'Ketuk "📸 Foto Meja" untuk memotret mejamu, atau langsung geser & putar diorama di sini!'
      );
    },

    stop() {
      if (session) {
        session.end().catch(() => {});
        return;
      }
      stopStream();
      if (AR.mode) exitUI();
    },

    place() {
      if (!xr) return;
      if (!xr.pos) {
        if (performance.now() - xr.start < 3000) {
          app.toast('Tunggu sebentar, kamera sedang mencari bidang.');
          return;
        }
        const view = xr.lastForward || [0, 0, -1];
        xr.pos = [xr.cam[0] + view[0] * 0.8, xr.cam[1] - 0.5, xr.cam[2] + view[2] * 0.8];
        xr.yaw = Math.atan2(xr.cam[0] - xr.pos[0], xr.cam[2] - xr.pos[2]);
        xr.manual = true;
      }
      xr.placed = true;
      setPlaceLabel('✋ Pindahkan');
    },

    toggle() {
      if (!xr) return;
      if (xr.placed) {
        xr.placed = false;
        xr.manual = false;
        xr.start = performance.now();
        app.closePanel();
        setPlaceLabel('📍 Letakkan di sini');
      } else {
        AR.place();
      }
    },

    isPlacing: () => !!(xr && !xr.placed),
    rotate: (a) => {
      if (xr) xr.yaw += a;
    },
    scale: (k) => {
      if (xr) setSize(xr.width * k);
    },
    size: (w) => setSize(w),

    sceneViewerURL() {
      return null;
    },
  };

  AR.ready = (async () => {
    try {
      AR.xrSupported = !!(
        window.isSecureContext &&
        xrNav &&
        (await xrNav.isSessionSupported('immersive-ar'))
      );
    } catch {
      AR.xrSupported = false;
    }
    return AR.xrSupported;
  })();

  return AR;
}
