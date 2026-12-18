import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { ACTIVITIES, GROUPS, LANDFORMS, QUIZ, TOUR } from './data/curriculum';
import { createARController, type ARController } from './engine/ar';
import { exportGLB } from './engine/glb';
import { M, U, V, type Vec3 } from './engine/math';
import { DioramaRenderer } from './engine/renderer';
import * as T from './engine/terrain';
import { buildWorld } from './engine/world';
import {
  playCelebrate,
  playClick,
  playDiscover,
  playQuizResult,
  startAmbientMusic,
  stopAmbientMusic,
  unlockAudio,
} from '../utils/soundEngine';
import type {
  ARMode,
  CameraState,
  DioramaMode,
  DisasterRenderState,
  DisasterType,
  GroupId,
  RenderOptions,
  RenderViewParams,
  SelectedItem,
} from './types';
import { InfoPanel } from './components/InfoPanel';
import { MateriDrawer, type SpotlightTarget } from './components/MateriDrawer';
import { TourCard } from './components/TourCard';
import { QuizCard, type QuizRunState } from './components/QuizCard';
import {
  ARBar,
  ARChoiceModal,
  DisasterControls,
  ElevationLegend,
  HelpModal,
  LayersPanel,
  StartModal,
} from './components/Overlays';

interface DioramaAppProps {
  onBackHome: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

const FOV = (30 * Math.PI) / 180;

const esc = (s: string) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c);

function shuffle<A>(a: A[]): A[] {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function loadSeen(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem('nm-seen') || '[]');
    if (Array.isArray(raw)) return raw.filter((id) => ACTIVITIES.some((a) => a.id === id));
  } catch {
    // Ignore storage access errors
  }
  return [];
}

function saveSeen(ids: string[]) {
  try {
    localStorage.setItem('nm-seen', JSON.stringify(ids));
  } catch {
    // Ignore storage access errors
  }
}

interface LabelEntry {
  type: 'land' | 'act';
  item: (typeof LANDFORMS)[number] | (typeof ACTIVITIES)[number];
  el: HTMLButtonElement;
  anchor: Vec3;
  w: number;
}

export function DioramaApp({ onBackHome, muted, onToggleMute }: DioramaAppProps) {
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const camVideoRef = useRef<HTMLVideoElement | null>(null);
  const uiRef = useRef<HTMLDivElement | null>(null);
  const gestureRef = useRef<HTMLDivElement | null>(null);
  const labelsRef = useRef<HTMLDivElement | null>(null);
  const miniCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const rendererRef = useRef<DioramaRenderer | null>(null);
  const arRef = useRef<ARController | null>(null);
  const labelItemsRef = useRef<LabelEntry[]>([]);
  const lastViewRef = useRef<RenderViewParams | null>(null);
  const viewSizeRef = useRef({ w: 1, h: 1 });
  const maxDprRef = useRef(1.75);
  const runningRef = useRef(false);
  const rafRef = useRef(0);
  const lastTRef = useRef(0);
  const clockRef = useRef(0);
  const lastMiniRef = useRef(0);

  const camRef = useRef<CameraState>({ tx: 0, ty: 0.3, tz: 0, yaw: -0.3, pitch: 0.7, dist: 45, ox: 0, oy: 0 });
  const goalRef = useRef<CameraState>({ tx: 0, ty: 0.3, tz: 0, yaw: -0.3, pitch: 0.7, dist: 45, ox: 0, oy: 0 });

  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showStart, setShowStart] = useState(true);
  const [mode, setMode] = useState<DioramaMode>('explore');
  const [group, setGroup] = useState<GroupId>('semua');
  const [selected, setSelected] = useState<SelectedItem | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [materiOpen, setMateriOpen] = useState(false);
  const [spin, setSpin] = useState(false);
  const [activeDisaster, setActiveDisaster] = useState<DisasterType | null>(null);
  const [disasterProgress, setDisasterProgress] = useState(0);
  const [seenIds, setSeenIds] = useState<string[]>(loadSeen);
  const [opts, setOpts] = useState<RenderOptions>({
    label: true,
    spot: true,
    contour: true,
    elev: false,
  });
  const [tourStepIdx, setTourStepIdx] = useState(0);
  const [quizState, setQuizState] = useState<QuizRunState | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const [arUiState, setArUiState] = useState<{
    mode: ARMode;
    message: string;
    placeLabel: string;
    size: number;
    sizeLabel: string;
  }>({
    mode: null,
    message: '',
    placeLabel: '📍 Letakkan di sini',
    size: 0.6,
    sizeLabel: '60 cm',
  });
  const [arChoice, setArChoice] = useState<{
    open: boolean;
    why: string;
    camera: boolean;
    xrSupported: boolean;
    inAppOrFramed: boolean;
    detail: string;
  }>({
    open: false,
    why: '',
    camera: false,
    xrSupported: false,
    inAppOrFramed: false,
    detail: '',
  });
  const [arBackdropUrl, setArBackdropUrl] = useState<string | null>(null);
  const arBackdropUrlRef = useRef<string | null>(null);

  // Mutable refs for 60fps imperative loop reads
  const modeRef = useRef(mode);
  const groupRef = useRef(group);
  const selectedRef = useRef(selected);
  const panelOpenRef = useRef(panelOpen);
  const optsRef = useRef(opts);
  const spinRef = useRef(spin);
  const activeDisasterRef = useRef<DisasterType | null>(activeDisaster);
  const disasterSimRef = useRef<DisasterRenderState>({
    active: null,
    erupsi: 0,
    banjir: 0,
    tsunami: 0,
    elapsed: 0,
  });
  const disasterPctRef = useRef(0);
  const showStartRef = useRef(showStart);
  const materiOpenRef = useRef(materiOpen);
  const seenRef = useRef(new Set(seenIds));

  modeRef.current = mode;
  groupRef.current = group;
  selectedRef.current = selected;
  panelOpenRef.current = panelOpen;
  optsRef.current = opts;
  spinRef.current = spin;
  activeDisasterRef.current = activeDisaster;
  disasterSimRef.current.active = activeDisaster;
  showStartRef.current = showStart;
  materiOpenRef.current = materiOpen;

  const toastTimerRef = useRef<number | undefined>(undefined);
  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastVisible(true);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastVisible(false), 3600);
  }, []);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  useEffect(() => {
    startAmbientMusic();
    return () => {
      stopAmbientMusic();
    };
  }, []);

  const stopSpeech = useCallback(() => {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (mutedRef.current) {
        stopSpeech();
        showToast('Suara sedang dibisukan. Aktifkan ikon speaker di atas untuk mendengarkan.');
        return;
      }
      if (!window.speechSynthesis) {
        showToast('Perangkat ini belum mendukung suara.');
        return;
      }
      if (window.speechSynthesis.speaking) {
        stopSpeech();
        return;
      }
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'id-ID';
      u.rate = 0.92;
      const voice = window.speechSynthesis.getVoices().find((v) => /^id/i.test(v.lang));
      if (voice) u.voice = voice;
      window.speechSynthesis.speak(u);
    },
    [showToast, stopSpeech]
  );

  const portrait = () => viewSizeRef.current.h > viewSizeRef.current.w * 1.15;

  const homeView = useCallback(() => {
    const { w, h } = viewSizeRef.current;
    const a = w / h;
    const t = Math.tan(FOV / 2);
    if (portrait()) {
      return { tx: 0.4, ty: 0, tz: 0.2, yaw: 1.34, pitch: 0.98, dist: U.clamp(9.7 / (t * a), 40, 100) };
    }
    return {
      tx: 0,
      ty: 0,
      tz: 0.3,
      yaw: -0.28,
      pitch: 0.74,
      dist: U.clamp(Math.max(14.2 / (t * a), 10.4 / t) * 1.2, 25, 100),
    };
  }, []);

  const setOffset = useCallback((nextPanel?: boolean, nextCard?: boolean) => {
    if (arRef.current?.mode === 'cam' || arRef.current?.mode === 'backdrop') return;
    const { w, h } = viewSizeRef.current;
    const isPort = h > w * 1.15;
    goalRef.current.ox = 0;
    goalRef.current.oy = isPort ? -0.02 : -0.085;
    const hasPanel = nextPanel ?? (panelOpenRef.current || materiOpenRef.current);
    const hasCard = nextCard ?? (modeRef.current === 'tour' || modeRef.current === 'quiz');
    const narrow = w <= 760;
    if (hasPanel) {
      if (narrow) goalRef.current.oy = 0.52;
      else goalRef.current.ox = materiOpenRef.current ? -430 / w : -395 / w;
    } else if (hasCard) {
      const cardEl = document.getElementById('card');
      goalRef.current.oy = Math.min(0.5, (cardEl?.offsetHeight || 220) / h);
    }
  }, []);

  const focusCam = useCallback((x: number, z: number, dist: number, hasSel = true) => {
    const h = T.surfaceAt(x, z);
    const k = portrait() ? 1.55 : 1;
    let yaw = goalRef.current.yaw;
    if (hasSel) {
      yaw = U.clamp(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -0.7, 0.7);
      goalRef.current.yaw = goalRef.current.yaw % (Math.PI * 2);
    }
    Object.assign(goalRef.current, { tx: x, ty: h * 0.8, tz: z, dist: dist * k, pitch: 0.68, yaw });
  }, []);

  const goHome = useCallback(() => {
    Object.assign(goalRef.current, homeView(), { ox: 0, oy: 0 });
    setSpin(false);
    setOffset(false, modeRef.current === 'tour' || modeRef.current === 'quiz');
  }, [homeView, setOffset]);

  const discoverActivity = useCallback(
    (id: string) => {
      if (seenRef.current.has(id)) return;
      const next = new Set(seenRef.current);
      next.add(id);
      seenRef.current = next;
      const arr = [...next];
      saveSeen(arr);
      setSeenIds(arr);
      const entry = labelItemsRef.current.find((o) => o.type === 'act' && o.item.id === id);
      if (entry) entry.el.classList.add('seen');
      if (arr.length === ACTIVITIES.length) {
        playCelebrate();
        showToast('🎉 Hebat! Semua 25 kegiatan ekonomi sudah kamu temukan.');
      }
    },
    [showToast]
  );

  const closePanel = useCallback(() => {
    panelOpenRef.current = false;
    setPanelOpen(false);
    document.body.classList.remove('has-panel');
    stopSpeech();
    if (modeRef.current === 'explore') {
      selectedRef.current = null;
      setSelected(null);
    }
    setOffset(false);
  }, [setOffset, stopSpeech]);

  const openItem = useCallback(
    (type: 'land' | 'act', id: string) => {
      const it =
        type === 'act' ? ACTIVITIES.find((a) => a.id === id) : LANDFORMS.find((l) => l.id === id);
      if (!it) return;
      const nextSel: SelectedItem =
        type === 'act'
          ? { type: 'act', item: it as (typeof ACTIVITIES)[number] }
          : { type: 'land', item: it as (typeof LANDFORMS)[number] };
      selectedRef.current = nextSel;
      setSelected(nextSel);
      materiOpenRef.current = false;
      setMateriOpen(false);
      panelOpenRef.current = true;
      setPanelOpen(true);
      setLayersOpen(false);
      stopSpeech();
      document.body.classList.add('has-panel');
      playDiscover();
      if (type === 'act') discoverActivity(id);
      setOffset(true, false);
      if (!arRef.current?.mode) {
        focusCam(it.pos[0], it.pos[1], type === 'act' ? 11 : 17, true);
      }
      lastMiniRef.current = 0;
    },
    [discoverActivity, focusCam, setOffset, stopSpeech]
  );

  const openItemRef = useRef(openItem);
  openItemRef.current = openItem;

  const focusSpotlight = useCallback(
    (target: SpotlightTarget | null) => {
      if (!target) {
        selectedRef.current = null;
        setSelected(null);
        if (!arRef.current?.mode) {
          Object.assign(goalRef.current, homeView());
        }
        setOffset(true, false);
        return;
      }
      const it =
        target.type === 'act'
          ? ACTIVITIES.find((a) => a.id === target.id)
          : LANDFORMS.find((l) => l.id === target.id);
      if (!it) return;
      const nextSel: SelectedItem =
        target.type === 'act'
          ? { type: 'act', item: it as (typeof ACTIVITIES)[number] }
          : { type: 'land', item: it as (typeof LANDFORMS)[number] };
      selectedRef.current = nextSel;
      setSelected(nextSel);
      setOffset(true, false);
      if (!arRef.current?.mode) {
        focusCam(it.pos[0], it.pos[1], target.type === 'act' ? 12 : 17, true);
      }
    },
    [focusCam, homeView, setOffset]
  );

  const closeMateri = useCallback(() => {
    stopSpeech();
    materiOpenRef.current = false;
    setMateriOpen(false);
    document.body.classList.remove('has-panel');
    selectedRef.current = null;
    setSelected(null);
    setOffset(false, false);
  }, [setOffset, stopSpeech]);

  const switchMode = useCallback(
    (m: DioramaMode) => {
      stopSpeech();
      setLayersOpen(false);
      setPanelOpen(false);
      panelOpenRef.current = false;

      if (m === 'materi') {
        setGroup('semua');
        groupRef.current = 'semua';
        modeRef.current = 'explore';
        setMode('explore');
        setQuizState(null);
        document.body.classList.remove('has-card');
        document.body.classList.add('has-panel');
        materiOpenRef.current = true;
        setMateriOpen(true);
        setOffset(true, false);
        return;
      }

      document.body.classList.remove('has-panel');
      materiOpenRef.current = false;
      setMateriOpen(false);
      modeRef.current = m;
      setMode(m);
      selectedRef.current = null;
      setSelected(null);

      if (m === 'explore') {
        document.body.classList.remove('has-card');
        setQuizState(null);
        setOffset(false, false);
      } else if (m === 'tour') {
        setGroup('semua');
        groupRef.current = 'semua';
        document.body.classList.add('has-card');
        setQuizState(null);
        setTourStepIdx(0);
        const s = TOUR[0];
        if (!s.id && !arRef.current?.mode) goHome();
        setOffset(false, true);
      } else if (m === 'quiz') {
        setGroup('semua');
        groupRef.current = 'semua';
        document.body.classList.add('has-card');
        const list = shuffle(QUIZ).slice(0, 8);
        const orders = list.map((q) => shuffle(q.pilihan.map((_, i) => i)));
        setQuizState({ list, orders, i: 0, score: 0, pickedOption: null });
        const q0 = list[0];
        const a0 = ACTIVITIES.find((a) => a.id === q0.sasaran);
        const l0 = a0 ? undefined : LANDFORMS.find((l) => l.id === q0.sasaran);
        const target = a0 || l0;
        if (target) {
          const sel: SelectedItem = a0 ? { type: 'act', item: a0 } : { type: 'land', item: l0! };
          selectedRef.current = sel;
          setSelected(sel);
          if (!arRef.current?.mode) focusCam(target.pos[0], target.pos[1], 14, true);
        }
        setOffset(false, true);
      }
    },
    [focusCam, goHome, setOffset, stopSpeech]
  );

  const selectTourStep = useCallback(
    (idx: number) => {
      const clamped = U.clamp(idx, 0, TOUR.length - 1);
      playClick();
      stopSpeech();
      setTourStepIdx(clamped);
      const s = TOUR[clamped];
      const a = s.id ? ACTIVITIES.find((x) => x.id === s.id) : undefined;
      const l = s.id && !a ? LANDFORMS.find((x) => x.id === s.id) : undefined;
      const it = a || l;
      if (it) {
        const sel: SelectedItem = a ? { type: 'act', item: a } : { type: 'land', item: l! };
        selectedRef.current = sel;
        setSelected(sel);
        if (a) discoverActivity(a.id);
        if (!arRef.current?.mode) focusCam(it.pos[0], it.pos[1], a ? 12 : 18, true);
      } else {
        selectedRef.current = null;
        setSelected(null);
        if (!arRef.current?.mode) goHome();
      }
      setOffset(false, true);
    },
    [discoverActivity, focusCam, goHome, setOffset, stopSpeech]
  );

  const handleSelectGroup = useCallback(
    (id: GroupId) => {
      playClick();
      setGroup(id);
      groupRef.current = id;
      if (modeRef.current !== 'explore') switchMode('explore');
      else closePanel();
      const g = GROUPS.find((x) => x.id === id);
      if (g?.fokus) {
        selectedRef.current = null;
        setSelected(null);
        focusCam(g.fokus[0], g.fokus[1], g.fokus[2] * 1.35, false);
      } else {
        goHome();
      }
    },
    [closePanel, focusCam, goHome, switchMode]
  );

  const handleQuizAnswer = (optIdx: number) => {
    setQuizState((prev) => {
      if (!prev || prev.pickedOption !== null) return prev;
      const ok = optIdx === prev.list[prev.i].benar;
      playQuizResult(ok);
      return { ...prev, pickedOption: optIdx, score: prev.score + (ok ? 1 : 0) };
    });
    setTimeout(() => setOffset(false, true), 50);
  };

  const handleQuizNext = () => {
    playClick();
    stopSpeech();
    setQuizState((prev) => {
      if (!prev) return prev;
      const nextI = prev.i + 1;
      if (nextI >= prev.list.length) {
        selectedRef.current = null;
        setSelected(null);
        if (!arRef.current?.mode) goHome();
      } else {
        const q = prev.list[nextI];
        const a = ACTIVITIES.find((x) => x.id === q.sasaran);
        const l = a ? undefined : LANDFORMS.find((x) => x.id === q.sasaran);
        const target = a || l;
        if (target) {
          const sel: SelectedItem = a ? { type: 'act', item: a } : { type: 'land', item: l! };
          selectedRef.current = sel;
          setSelected(sel);
          if (!arRef.current?.mode) focusCam(target.pos[0], target.pos[1], 14, true);
        }
      }
      return { ...prev, i: nextI, pickedOption: null };
    });
    setTimeout(() => setOffset(false, true), 50);
  };

  const openARSheet = useCallback((error?: string) => {
    const ar = arRef.current;
    if (!ar) return;
    const info = ar.check();
    const why = [error, info.why].filter(Boolean).join(' ');
    setArChoice({
      open: true,
      why,
      camera: info.camera,
      xrSupported: ar.xrSupported,
      inAppOrFramed: info.inAppOrFramed,
      detail: info.detail,
    });
  }, []);

  const handleStartAR = useCallback(async () => {
    setShowStart(false);
    const ar = arRef.current;
    if (!ar) return;
    if (ar.xrSupported) {
      try {
        await ar.startXR();
        return;
      } catch {
        openARSheet('WebXR penuh belum didukung di perangkat/browser ini. Gunakan AR Kamera Langsung atau AR Foto Meja di bawah ini.');
        return;
      }
    }
    openARSheet();
  }, [openARSheet]);

  const handleDownloadGLB = () => {
    showToast('Menyiapkan file GLB 3D…');
    window.setTimeout(() => {
      const url = URL.createObjectURL(new Blob([exportGLB()], { type: 'model/gltf-binary' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'diorama-nusantara.glb';
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, 60);
  };

  useEffect(() => {
    const canvas = glCanvasRef.current;
    const labelsRoot = labelsRef.current;
    const gestureEl = gestureRef.current;
    if (!canvas || !labelsRoot || !gestureEl) return;

    let renderer: DioramaRenderer;
    try {
      renderer = new DioramaRenderer(canvas);
      rendererRef.current = renderer;
    } catch (e) {
      setLoadError((e as Error).message);
      return;
    }

    const eyeOf = (c: CameraState): Vec3 => [
      c.tx + c.dist * Math.cos(c.pitch) * Math.sin(c.yaw),
      c.ty + c.dist * Math.sin(c.pitch),
      c.tz + c.dist * Math.cos(c.pitch) * Math.cos(c.yaw),
    ];

    const viewOf = (c: CameraState, w: number, h: number, fov: number) => {
      const proj = M.perspective(fov, w / h, Math.max(0.1, c.dist * 0.04), c.dist + 70);
      const eye = eyeOf(c);
      proj[8] -= c.ox || 0;
      proj[9] -= c.oy || 0;
      return { proj, view: M.lookAt(eye, [c.tx, c.ty, c.tz], [0, 1, 0]), camLocal: eye };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, maxDprRef.current);
      const w = window.innerWidth;
      const h = window.innerHeight;
      viewSizeRef.current = { w, h };
      const cw = Math.round(w * dpr);
      const ch = Math.round(h * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      labelItemsRef.current.forEach((o) => (o.w = 0));
    };

    const hidden3D = (from: Vec3, to: Vec3) => {
      for (let i = 1; i < 28; i++) {
        const t = i / 30;
        const x = U.lerp(to[0], from[0], t * 0.9);
        const y = U.lerp(to[1], from[1], t * 0.9);
        const z = U.lerp(to[2], from[2], t * 0.9);
        if (y > 6) return false;
        if (Math.abs(x) < 12 && Math.abs(z) < 9 && T.heightAt(x, z) > y + 0.12) return true;
      }
      return false;
    };

    const updateLabels = (v: RenderViewParams, hideAll: boolean) => {
      const { w: viewW, h: viewH } = viewSizeRef.current;
      const mvp = M.mul(M.mul(v.proj, v.view), v.root || M.identity());
      const taken: [number, number, number, number][] = [];
      const curSel = selectedRef.current;
      const curMode = modeRef.current;
      const curGroup = groupRef.current;
      const curOpts = optsRef.current;

      const list = labelItemsRef.current
        .map((o) => {
          const sel = !!(curSel && curSel.item.id === o.item.id && curSel.type === o.type);
          let show =
            !hideAll &&
            curMode !== 'quiz' &&
            (o.type === 'land' ? curOpts.label : curOpts.spot) &&
            (curGroup === 'semua' || o.item.grup === curGroup);
          if (curMode === 'tour') show = !hideAll && sel;
          if (sel && !hideAll && curMode !== 'quiz') show = true;
          const pri = sel ? 0 : o.type === 'act' ? 1 : 2;
          return { o, sel, show, pri };
        })
        .sort((a, b) => a.pri - b.pri);

      for (const { o, sel, show } of list) {
        const el = o.el;
        let vis = show;
        let x = 0;
        let y = 0;
        if (vis) {
          const p = o.anchor;
          const w = mvp[3] * p[0] + mvp[7] * p[1] + mvp[11] * p[2] + mvp[15];
          const c = M.transform(mvp, p);
          x = (c[0] * 0.5 + 0.5) * viewW;
          y = (0.5 - c[1] * 0.5) * viewH;
          vis = w > 0 && x > -20 && x < viewW + 20 && y > -20 && y < viewH + 20 && (sel || !hidden3D(v.camLocal, p));
        }
        let small = false;
        let lift = 0;
        if (vis) {
          if (!o.w) o.w = o.type === 'land' ? el.offsetWidth || 120 : 34;
          const free = (r: [number, number, number, number]) =>
            !taken.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
          if (o.type === 'land') {
            const at = (k: number): [number, number, number, number] => [x - o.w / 2, y - 36 - k, x + o.w / 2, y - 9 - k];
            const k = [0, 22, 44, -30].find((kk) => free(at(kk)));
            if (k === undefined && !sel) vis = false;
            else {
              lift = k || 0;
              taken.push(at(lift));
            }
          } else {
            const r: [number, number, number, number] = [x - 16, y - 16, x + 16, y + 16];
            if (free(r) || sel) taken.push(r);
            else small = true;
          }
        }
        el.classList.toggle('off', !vis);
        el.classList.toggle('sel', !!sel);
        el.classList.toggle('small', small);
        if (vis) {
          const tx = o.type === 'land' ? x - o.w / 2 : x - (small ? 7.5 : 17);
          const ty = o.type === 'land' ? y - 36 - lift : y - (small ? 7.5 : 17);
          el.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px)`;
        }
      }
    };

    const drawMini = (time: number) => {
      const c = miniCanvasRef.current;
      const curSel = selectedRef.current;
      if (!curSel || !panelOpenRef.current || !c || time - lastMiniRef.current < 120) return;
      lastMiniRef.current = time;
      const [x, z] = curSel.item.pos;
      const mc: CameraState = {
        tx: x,
        ty: T.surfaceAt(x, z) + 0.2,
        tz: z,
        yaw: Math.sin(renderer.time * 0.35) * 0.55,
        pitch: curSel.type === 'act' ? 0.55 : 0.62,
        dist: curSel.type === 'act' ? 5.2 : 12,
        ox: 0,
        oy: 0,
      };
      const v: RenderViewParams = {
        ...viewOf(mc, 480, 270, FOV),
        viewport: [0, 0, 480, 270],
        opts: optsRef.current,
      };
      const img = renderer.snapshot(v, 480, 270);
      const g = c.getContext('2d');
      if (g) {
        g.save();
        g.translate(0, 270);
        g.scale(1, -1);
        g.drawImage(img, 0, 0);
        g.restore();
      }
    };

    let frames = 0;
    let since = 0;
    const tick = (now: number) => {
      const dt = lastTRef.current ? U.clamp((now - lastTRef.current) / 1000, 0, 0.1) : 0.016;
      lastTRef.current = now;
      clockRef.current += dt;
      renderer.update(clockRef.current);
      if (spinRef.current) {
        if (arRef.current?.mode === 'xr') arRef.current.rotate(dt * 0.4);
        else goalRef.current.yaw += dt * 0.3;
      }
      frames++;
      since += dt;
      if (since > 4) {
        if (frames / since < 22 && maxDprRef.current > 1) {
          maxDprRef.current = 1;
          resize();
        }
        frames = 0;
        since = 0;
      }
      return dt;
    };

    const marker = (): [number, number, number] | null => {
      const s = selectedRef.current;
      return s ? [s.item.pos[0], T.surfaceAt(s.item.pos[0], s.item.pos[1]), s.item.pos[1]] : null;
    };

    const afterRender = (v: RenderViewParams | null, time: number, hideAll: boolean) => {
      lastViewRef.current = v;
      if (v) updateLabels(v, hideAll);
      drawMini(time);
    };

    const loop = (now: number) => {
      if (!runningRef.current) return;
      if (arRef.current?.mode === 'xr') {
        runningRef.current = false;
        return;
      }
      rafRef.current = requestAnimationFrame(loop);
      if (window.innerWidth !== viewSizeRef.current.w || window.innerHeight !== viewSizeRef.current.h) {
        resize();
        setOffset();
      }
      const dt = tick(now);
      const k = 1 - Math.exp(-dt * 7);
      const c = camRef.current;
      const g = goalRef.current;
      c.tx += (g.tx - c.tx) * k;
      c.ty += (g.ty - c.ty) * k;
      c.tz += (g.tz - c.tz) * k;
      c.yaw += (g.yaw - c.yaw) * k;
      c.pitch += (g.pitch - c.pitch) * k;
      c.dist += (g.dist - c.dist) * k;
      c.ox += (g.ox - c.ox) * k;
      c.oy += (g.oy - c.oy) * k;

      const sim = disasterSimRef.current;
      const act = activeDisasterRef.current;
      sim.active = act;
      const disasterKeys: DisasterType[] = ['erupsi', 'banjir', 'tsunami'];
      for (const key of disasterKeys) {
        if (act === key) {
          sim[key] = Math.min(1, sim[key] + dt / 5.2);
        } else {
          sim[key] = Math.max(0, sim[key] - dt * 0.9);
        }
      }
      if (act) {
        sim.elapsed += dt;
        const pct = Math.round(sim[act] * 100);
        if (pct !== disasterPctRef.current) {
          disasterPctRef.current = pct;
          setDisasterProgress(sim[act]);
        }
      } else {
        if (sim.erupsi === 0 && sim.banjir === 0 && sim.tsunami === 0) {
          sim.elapsed = 0;
        }
        if (disasterPctRef.current !== 0) {
          disasterPctRef.current = 0;
          setDisasterProgress(0);
        }
      }

      const baseV = viewOf(c, viewSizeRef.current.w, viewSizeRef.current.h, FOV);
      const v: RenderViewParams = {
        ...baseV,
        viewport: [0, 0, renderer.canvas.width, renderer.canvas.height],
        clear: [0, 0, 0, 0],
        opts: optsRef.current,
        disasterState: { ...sim },
        marker: marker(),
        ground: arRef.current?.mode !== 'cam',
      };
      renderer.render(v);
      afterRender(v, now, showStartRef.current);
    };

    const startLoop = () => {
      if (!runningRef.current) {
        runningRef.current = true;
        lastTRef.current = 0;
        rafRef.current = requestAnimationFrame(loop);
      }
    };

    const ar = createARController({
      renderer,
      get opts() {
        return optsRef.current;
      },
      getDisasterState: () => ({ ...disasterSimRef.current }),
      marker,
      tick,
      afterRender,
      setModeExplore: () => switchMode('explore'),
      closePanel,
      resize,
      home: goHome,
      cameraAR: () => {
        resize();
        Object.assign(goalRef.current, homeView(), {
          pitch: 0.55,
          yaw: portrait() ? 1.2 : -0.2,
          ox: 0,
          oy: -0.08,
        });
        goalRef.current.dist *= 1.12;
        Object.assign(camRef.current, goalRef.current);
      },
      onGyroDelta: (dyaw, dpitch) => {
        if (pts.size === 0) {
          goalRef.current.yaw += dyaw;
          goalRef.current.pitch = U.clamp(goalRef.current.pitch + dpitch, 0.14, 1.46);
        }
      },
      loop: startLoop,
      toast: showToast,
      getUIElement: () => uiRef.current,
      getVideoElement: () => camVideoRef.current,
      onARStateChange: setArUiState,
    });
    arRef.current = ar;

    // Pick & tap raycasting
    const pickTerrain = (px: number, py: number) => {
      const lv = lastViewRef.current;
      if (!lv) return null;
      const inv = M.invert(M.mul(M.mul(lv.proj, lv.view), lv.root || M.identity()));
      const nx = (px / viewSizeRef.current.w) * 2 - 1;
      const ny = 1 - (py / viewSizeRef.current.h) * 2;
      const a = M.transform(inv, [nx, ny, -1]);
      const b = M.transform(inv, [nx, ny, 1]);
      const d = V.norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      let t = 0;
      if (a[1] > 6 && d[1] < 0) t = (6 - a[1]) / d[1];
      for (let i = 0; i < 1600; i++, t += 0.04) {
        const x = a[0] + d[0] * t;
        const y = a[1] + d[1] * t;
        const z = a[2] + d[2] * t;
        if (y < T.BASE) break;
        if (Math.abs(x) <= 12 && Math.abs(z) <= 9 && y <= T.surfaceAt(x, z) + 0.03) return [x, y, z];
      }
      return null;
    };

    const identify = (x: number, z: number): { type: 'land' | 'act'; id: string } => {
      let best: (typeof ACTIVITIES)[number] | null = null;
      let bd = 0.75;
      for (const a of ACTIVITIES) {
        const d = Math.hypot(a.pos[0] - x, a.pos[1] - z);
        if (d < bd) {
          bd = d;
          best = a;
        }
      }
      if (best) return { type: 'act', id: best.id };
      if (Math.abs(z - 3.35) < 0.28) return { type: 'land', id: 'jalan' };
      return { type: 'land', id: T.classify(x, z) };
    };

    const handleTap = (px: number, py: number) => {
      setLayersOpen(false);
      if (ar.mode === 'xr' && ar.isPlacing()) {
        ar.place();
        return;
      }
      if (modeRef.current !== 'explore') return;
      const p = pickTerrain(px, py);
      if (!p) {
        if (!materiOpenRef.current) closePanel();
        return;
      }
      const hit = identify(p[0], p[2]);
      openItemRef.current(hit.type, hit.id);
    };

    // Gestures
    const pts = new Map<number, { x: number; y: number; pan: boolean }>();
    let startPt: { x: number; y: number; t: number; moved: boolean } | null = null;
    let multi = false;

    const pan = (dx: number, dy: number) => {
      const k = (2 * goalRef.current.dist * Math.tan(FOV / 2)) / viewSizeRef.current.h;
      const s = Math.sin(goalRef.current.yaw);
      const c = Math.cos(goalRef.current.yaw);
      goalRef.current.tx = U.clamp(goalRef.current.tx - (c * dx + s * dy * 1.3) * k, -12, 12);
      goalRef.current.tz = U.clamp(goalRef.current.tz - (-s * dx + c * dy * 1.3) * k, -9, 9);
    };
    const zoom = (k: number) => {
      goalRef.current.dist = U.clamp(goalRef.current.dist * k, 4, 130);
    };

    const onPointerDown = (e: PointerEvent) => {
      unlockAudio();
      try {
        gestureEl.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure
      }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey });
      if (pts.size === 1) {
        startPt = { x: e.clientX, y: e.clientY, t: e.timeStamp, moved: false };
        multi = false;
      } else {
        multi = true;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const prev = [...pts.values()].map((q) => ({ x: q.x, y: q.y }));
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (startPt && Math.hypot(e.clientX - startPt.x, e.clientY - startPt.y) > 9) startPt.moved = true;

      if (pts.size === 1) {
        if (!startPt || !startPt.moved) return;
        if (ar.mode === 'xr') ar.rotate(dx * 0.012);
        else if (ar.mode === 'cam' || ar.mode === 'backdrop') {
          goalRef.current.ox += (dx * 2) / viewSizeRef.current.w;
          goalRef.current.oy -= (dy * 2) / viewSizeRef.current.h;
          camRef.current.ox = goalRef.current.ox;
          camRef.current.oy = goalRef.current.oy;
        } else if (p.pan) pan(dx, dy);
        else {
          goalRef.current.yaw -= dx * 0.0075;
          goalRef.current.pitch = U.clamp(goalRef.current.pitch + dy * 0.006, 0.16, 1.5);
        }
      } else if (pts.size === 2) {
        const q = [...pts.values()];
        const d0 = Math.hypot(prev[0].x - prev[1].x, prev[0].y - prev[1].y);
        const d1 = Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y);
        let tw = Math.atan2(q[1].y - q[0].y, q[1].x - q[0].x) - Math.atan2(prev[1].y - prev[0].y, prev[1].x - prev[0].x);
        tw = Math.atan2(Math.sin(tw), Math.cos(tw));
        const mx = (q[0].x + q[1].x - prev[0].x - prev[1].x) / 2;
        const my = (q[0].y + q[1].y - prev[0].y - prev[1].y) / 2;
        const k = d0 > 10 && d1 > 10 ? d1 / d0 : 1;
        if (ar.mode === 'xr') {
          ar.scale(k);
          ar.rotate(-tw);
        } else if (ar.mode === 'cam' || ar.mode === 'backdrop') {
          zoom(1 / k);
          goalRef.current.yaw += tw;
          goalRef.current.pitch = U.clamp(goalRef.current.pitch + my * 0.005, 0.1, 1.5);
        } else {
          zoom(1 / k);
          goalRef.current.yaw += tw;
          pan(mx, my);
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pts.delete(e.pointerId)) return;
      if (!pts.size && startPt && !startPt.moved && !multi && e.type === 'pointerup' && e.timeStamp - startPt.t < 700) {
        handleTap(e.clientX, e.clientY);
      }
    };

    const onContext = (e: MouseEvent) => e.preventDefault();
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom(Math.exp(U.clamp(e.deltaY, -120, 120) * 0.0012));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key;
      if (k === 'Escape') {
        closePanel();
        setLayersOpen(false);
        setHelpOpen(false);
        closeMateri();
        setArChoice((prev) => ({ ...prev, open: false }));
        return;
      }
      if (materiOpenRef.current) return;
      if (k === 'ArrowLeft') goalRef.current.yaw -= 0.15;
      else if (k === 'ArrowRight') goalRef.current.yaw += 0.15;
      else if (k === 'ArrowUp') goalRef.current.pitch = U.clamp(goalRef.current.pitch + 0.1, 0.16, 1.5);
      else if (k === 'ArrowDown') goalRef.current.pitch = U.clamp(goalRef.current.pitch - 0.1, 0.16, 1.5);
      else if (k === '+' || k === '=') zoom(0.85);
      else if (k === '-') zoom(1.18);
    };

    const onBeforeXrSelect = (e: Event) => e.preventDefault();
    const onWebglLost = (e: Event) => {
      e.preventDefault();
      runningRef.current = false;
      setLoadError('Koneksi grafis 3D terputus sementara. Silakan kembali ke beranda atau muat ulang halaman.');
    };

    gestureEl.addEventListener('pointerdown', onPointerDown);
    gestureEl.addEventListener('pointermove', onPointerMove);
    gestureEl.addEventListener('pointerup', onPointerUp);
    gestureEl.addEventListener('pointercancel', onPointerUp);
    gestureEl.addEventListener('contextmenu', onContext);
    gestureEl.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    uiRef.current?.addEventListener('beforexrselect', onBeforeXrSelect);
    canvas.addEventListener('webglcontextlost', onWebglLost);

    const buildLabels = () => {
      labelsRoot.innerHTML = '';
      const entries: LabelEntry[] = [];
      const addEntry = (type: 'land' | 'act', item: (typeof LANDFORMS)[number] | (typeof ACTIVITIES)[number]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = (type === 'land' ? 'map-tag' : 'map-spot') + ' off';
        b.setAttribute('aria-label', item.nama);
        b.innerHTML =
          type === 'land'
            ? `${item.ikon} ${esc(item.nama)}`
            : `${item.ikon}<em>${esc(item.nama)}</em>`;
        if (type === 'act' && seenRef.current.has(item.id)) b.classList.add('seen');
        b.addEventListener('click', () => {
          if (modeRef.current === 'quiz') return;
          if (modeRef.current === 'tour') switchMode('explore');
          openItemRef.current(type, item.id);
        });
        labelsRoot.appendChild(b);
        const s = T.surfaceAt(item.pos[0], item.pos[1]);
        const extra = type === 'land' ? (item as (typeof LANDFORMS)[number]).pos[2] : 0.62;
        entries.push({ type, item, el: b, anchor: [item.pos[0], s + extra, item.pos[1]], w: 0 });
      };
      LANDFORMS.forEach((l) => addEntry('land', l));
      ACTIVITIES.forEach((a) => addEntry('act', a));
      labelItemsRef.current = entries;
    };

    const bootTimer = window.setTimeout(() => {
      try {
        renderer.load(buildWorld(0));
        buildLabels();
        resize();
        Object.assign(goalRef.current, homeView(), { ox: 0, oy: -0.085 });
        Object.assign(camRef.current, goalRef.current, {
          dist: goalRef.current.dist * 1.25,
          yaw: goalRef.current.yaw - 0.35,
        });
        startLoop();
        setReady(true);
      } catch (e) {
        setLoadError((e as Error).message || 'Gagal menyusun diorama 3D.');
      }
    }, 60);

    return () => {
      window.clearTimeout(bootTimer);
      window.clearTimeout(toastTimerRef.current);
      runningRef.current = false;
      cancelAnimationFrame(rafRef.current);
      stopSpeech();
      ar.stop();
      if (arBackdropUrlRef.current) {
        URL.revokeObjectURL(arBackdropUrlRef.current);
        arBackdropUrlRef.current = null;
      }
      document.body.classList.remove('ar', 'xr', 'cam', 'backdrop', 'has-panel', 'has-card');
      gestureEl.removeEventListener('pointerdown', onPointerDown);
      gestureEl.removeEventListener('pointermove', onPointerMove);
      gestureEl.removeEventListener('pointerup', onPointerUp);
      gestureEl.removeEventListener('pointercancel', onPointerUp);
      gestureEl.removeEventListener('contextmenu', onContext);
      gestureEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      uiRef.current?.removeEventListener('beforexrselect', onBeforeXrSelect);
      canvas.removeEventListener('webglcontextlost', onWebglLost);
      labelsRoot.innerHTML = '';
      labelItemsRef.current = [];
      renderer.destroy();
      rendererRef.current = null;
    };
  }, [closePanel, goHome, homeView, showToast, stopSpeech, switchMode]);

  const handleCamButton = (c: 'spin' | 'home') => {
    playClick();
    if (c === 'spin') {
      setSpin((prev) => !prev);
    } else {
      setGroup('semua');
      groupRef.current = 'semua';
      closePanel();
      goHome();
    }
  };

  const handleARButton = (c: 'smaller' | 'bigger' | 'left' | 'right' | 'up' | 'down') => {
    const ar = arRef.current;
    const isXr = ar?.mode === 'xr';
    const g = goalRef.current;
    if (c === 'bigger') {
      if (isXr && ar) ar.scale(1.2);
      else g.dist = U.clamp(g.dist / 1.2, 4, 160);
    } else if (c === 'smaller') {
      if (isXr && ar) ar.scale(1 / 1.2);
      else g.dist = U.clamp(g.dist * 1.2, 4, 160);
    } else if (c === 'left') {
      if (isXr && ar) ar.rotate(-Math.PI / 8);
      else g.yaw -= Math.PI / 8;
    } else if (c === 'right') {
      if (isXr && ar) ar.rotate(Math.PI / 8);
      else g.yaw += Math.PI / 8;
    } else {
      g.pitch = U.clamp(g.pitch + (c === 'up' ? 0.15 : -0.15), 0.1, 1.5);
    }
  };

  const handleResetStars = () => {
    seenRef.current = new Set();
    saveSeen([]);
    setSeenIds([]);
    labelItemsRef.current.forEach((o) => o.el.classList.remove('seen'));
    setHelpOpen(false);
    showToast('Bintang dihapus. Ayo jelajahi lagi!');
  };

  const handlePickARPhoto = (file: File) => {
    const nextUrl = URL.createObjectURL(file);
    if (arBackdropUrlRef.current) URL.revokeObjectURL(arBackdropUrlRef.current);
    arBackdropUrlRef.current = nextUrl;
    setArBackdropUrl(nextUrl);
    arRef.current?.startBackdrop(true);
    showToast('📸 Foto meja berhasil dipasang sebagai latar AR!');
  };

  const handleTryLiveCamera = () => {
    arRef.current?.startCamera().catch((e) => {
      arRef.current?.startBackdrop(!!arBackdropUrlRef.current);
      showToast(arRef.current?.cameraError(e) || 'Kamera dibatasi, tetap gunakan AR Foto Meja.');
    });
  };

  const handleCopyARLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('🔗 Tautan disalin! Tempel di Chrome atau Safari untuk AR kamera penuh.');
    } catch {
      showToast('Salin alamat halaman dari bilah atas lalu buka di Chrome atau Safari.');
    }
  };

  return (
    <div className="diorama-shell">
      <div id="ar-backdrop" aria-hidden="true">
        {arBackdropUrl ? (
          <img src={arBackdropUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="h-full w-full bg-[linear-gradient(180deg,#d8e6ed_0%,#eae5dc_48%,#c9b296_52%,#9e7e5c_100%)]">
            <div
              className="absolute inset-x-0 bottom-0 h-[48%] opacity-35"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(48,56,65,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(48,56,65,0.22) 1px, transparent 1px)',
                backgroundSize: '42px 42px',
                transform: 'perspective(480px) rotateX(58deg)',
                transformOrigin: 'top center',
              }}
            />
          </div>
        )}
      </div>
      <video id="cam" ref={camVideoRef} playsInline muted autoPlay />
      <canvas id="gl" ref={glCanvasRef} aria-label="Diorama peta tiga dimensi" />

      <div id="ui" ref={uiRef}>
        <div id="gesture" ref={gestureRef} />
        <div id="labels" ref={labelsRef} />

        <header id="top">
          <button
            type="button"
            onClick={() => {
              playClick();
              onBackHome();
            }}
            aria-label="Kembali ke beranda portofolio"
            className="pill shrink-0 gap-1.5 text-[13px] text-[#303841] transition-colors hover:bg-[#e1d9cb]"
          >
            <span>←</span>
            <span>Beranda</span>
          </button>

          <div className="brand">
            <span className="logo">🗺️</span>
            <div className="min-w-0">
              <h1>Nusantara Mini</h1>
              <p>Bentang Alam &amp; Kegiatan Ekonomi</p>
            </div>
          </div>

          <div id="progress" className="pill shrink-0" title="Kegiatan yang sudah kamu temukan">
            ⭐ <b>{seenIds.length}/{ACTIVITIES.length}</b>
          </div>



          <button
            id="btnSound"
            type="button"
            onClick={onToggleMute}
            className={`round transition-colors ${muted ? 'opacity-75' : ''}`}
            aria-pressed={muted}
            aria-label={muted ? 'Aktifkan suara dan musik latar' : 'Bisukan suara dan musik latar'}
            title={muted ? 'Suara dibisukan — klik untuk menyalakan' : 'Suara aktif — klik untuk membisukan'}
          >
            {muted ? (
              <VolumeX className="h-[18px] w-[18px] text-[#c93b35]" aria-hidden="true" />
            ) : (
              <Volume2 className="h-[18px] w-[18px] text-[#303841]" aria-hidden="true" />
            )}
          </button>

          <button
            id="btnLayers"
            type="button"
            onClick={() => {
              playClick();
              setLayersOpen((prev) => !prev);
            }}
            className="round"
            aria-label="Tampilan peta"
          >
            🧩
          </button>
          <button
            id="btnHelp"
            type="button"
            onClick={() => {
              playClick();
              setHelpOpen(true);
            }}
            className="round"
            aria-label="Bantuan"
          >
            ❔
          </button>
        </header>

        <nav id="chips" aria-label="Pilih wilayah">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => handleSelectGroup(g.id)}
              className={group === g.id ? 'on' : ''}
            >
              {g.ikon} {g.nama}
            </button>
          ))}
        </nav>

        <div id="tools" aria-label="Kontrol kamera">
          <button
            type="button"
            data-cam="spin"
            onClick={() => handleCamButton('spin')}
            className={spin ? 'on' : ''}
            aria-label="Putar otomatis 360 derajat"
          >
            360°
          </button>
          <button type="button" data-cam="home" onClick={() => handleCamButton('home')} aria-label="Tampilan awal">
            ⌂
          </button>
        </div>

        <LayersPanel
          open={layersOpen}
          opts={opts}
          onToggleOpt={(key, checked) => setOpts((prev) => ({ ...prev, [key]: checked }))}
          onDownloadGLB={handleDownloadGLB}
        />

        <ElevationLegend show={opts.elev && !panelOpen && mode === 'explore'} />

        <nav id="modes" aria-label="Mode">
          <button
            type="button"
            onClick={() => {
              playClick();
              switchMode('explore');
              goHome();
            }}
            className={mode === 'explore' && !materiOpen ? 'on' : ''}
          >
            <span>🧭</span>Jelajah
          </button>
          <button
            type="button"
            onClick={() => {
              playClick();
              switchMode('materi');
            }}
            className={materiOpen ? 'on' : ''}
          >
            <span>📚</span>Materi
          </button>
          <button
            type="button"
            onClick={() => {
              playClick();
              switchMode('tour');
            }}
            className={mode === 'tour' && !materiOpen ? 'on' : ''}
          >
            <span>🎓</span>Belajar
          </button>
          <button
            type="button"
            onClick={() => {
              playClick();
              switchMode('quiz');
            }}
            className={mode === 'quiz' && !materiOpen ? 'on' : ''}
          >
            <span>🏆</span>Kuis
          </button>
          <button
            type="button"
            onClick={() => {
              playClick();
              handleStartAR();
            }}
            className="ar"
          >
            <span>📱</span>Mulai AR
          </button>
        </nav>

        <InfoPanel
          selected={selected}
          isOpen={panelOpen}
          miniCanvasRef={miniCanvasRef}
          onClose={closePanel}
          onSpeak={speak}
          onOpenItem={openItem}
        />

        {mode === 'tour' && (
          <TourCard
            stepIndex={tourStepIdx}
            onStepChange={selectTourStep}
            onFinishToQuiz={() => switchMode('quiz')}
            onSpeak={speak}
          />
        )}

        {mode === 'quiz' && quizState && (
          <QuizCard
            quiz={quizState}
            onAnswer={handleQuizAnswer}
            onNext={handleQuizNext}
            onRestart={() => switchMode('quiz')}
            onBackToExplore={() => {
              switchMode('explore');
              goHome();
            }}
          />
        )}

        <MateriDrawer
          open={materiOpen}
          onClose={closeMateri}
          onSpotlight={focusSpotlight}
          onSpeak={speak}
          onStartTour={() => switchMode('tour')}
          onStartQuiz={() => switchMode('quiz')}
        />

        <ARBar
          arMode={arUiState.mode}
          message={arUiState.message}
          placeLabel={arUiState.placeLabel}
          size={arUiState.size}
          sizeLabel={arUiState.sizeLabel}
          onPlaceToggle={() => arRef.current?.toggle()}
          onAction={handleARButton}
          onSelectSize={(s) => arRef.current?.size(s)}
          onPickPhoto={handlePickARPhoto}
          onTryCamera={handleTryLiveCamera}
          onExit={() => arRef.current?.stop()}
        />

        <ARChoiceModal
          open={arChoice.open}
          why={arChoice.why}
          cameraAvailable={arChoice.camera}
          xrSupported={arChoice.xrSupported}
          inAppOrFramed={arChoice.inAppOrFramed}
          detail={arChoice.detail}
          onStartXR={() => {
            setArChoice((prev) => ({ ...prev, open: false }));
            arRef.current?.startXR().catch(() => {
              openARSheet('WebXR penuh belum didukung di perangkat/browser ini. Gunakan AR Kamera Langsung atau AR Foto Meja di bawah ini.');
            });
          }}
          onStartCamera={() => {
            setArChoice((prev) => ({ ...prev, open: false }));
            handleTryLiveCamera();
          }}
          onStartBackdrop={() => {
            setArChoice((prev) => ({ ...prev, open: false }));
            arRef.current?.startBackdrop(!!arBackdropUrlRef.current);
          }}
          onCopyLink={handleCopyARLink}
          onClose={() => setArChoice((prev) => ({ ...prev, open: false }))}
        />

        <HelpModal open={helpOpen} onResetStars={handleResetStars} onClose={() => setHelpOpen(false)} />

        <DisasterControls
          active={activeDisaster}
          progress={disasterProgress}
          visible={!showStart && !arUiState.mode && mode !== 'quiz'}
          onSelect={(type) => {
            playClick();
            const next = type === null ? null : activeDisaster === type ? null : type;
            setActiveDisaster(next);
            activeDisasterRef.current = next;
            disasterSimRef.current.active = next;
            if (next) {
              disasterSimRef.current.elapsed = 0;
              const curVal = disasterSimRef.current[next];
              disasterPctRef.current = Math.round(curVal * 100);
              setDisasterProgress(curVal);
              if (!arRef.current?.mode) {
                if (next === 'erupsi') focusCam(-5.2, -3.5, 22, false);
                else if (next === 'banjir') focusCam(0.4, -0.4, 24, false);
                else focusCam(0.0, 4.6, 24, false);
              }
              showToast(
                next === 'erupsi'
                  ? '🌋 Gunung berapi meletus: asap vulkanik, semburan magma, dan lahar mengalir!'
                  : next === 'banjir'
                  ? '🌊 Hujan deras mengguyur! Danau dan sungai meluap menggenangi dataran.'
                  : '🌀 Air laut surut mendadak, gelombang tsunami besar menerjang pesisir!'
              );
            } else {
              disasterPctRef.current = 0;
              setDisasterProgress(0);
              if (activeDisaster !== null) {
                showToast('☀️ Simulasi dihentikan, diorama kembali ke keadaan normal.');
              }
            }
          }}
        />

        <StartModal
          visible={showStart}
          ready={ready}
          errorMsg={loadError}
          onExplore={() => {
            unlockAudio();
            playClick();
            setShowStart(false);
            switchMode('explore');
          }}
          onTour={() => {
            unlockAudio();
            playClick();
            setShowStart(false);
            switchMode('tour');
          }}
          onMateri={() => {
            unlockAudio();
            playClick();
            setShowStart(false);
            switchMode('materi');
          }}
          onAR={() => {
            unlockAudio();
            playClick();
            handleStartAR();
          }}
          onBackHome={() => {
            playClick();
            onBackHome();
          }}
        />

        <div id="toast" role="status" className={toastVisible ? 'show' : ''}>
          {toastMsg}
        </div>
      </div>
    </div>
  );
}
