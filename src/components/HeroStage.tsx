import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownRight, Compass, RotateCcw } from 'lucide-react';
import { PROFILE } from '../data/landingContent';
import {
  BODY_PART_LABELS,
  buildCharacterRig,
  CHARACTER_ROSTER,
  CHARACTER_SPRITES,
  type CharacterInitConfig,
  type CharacterPoseId,
  type CharacterRig,
  detectBodyPart,
  DISC_COLOR,
  extractVideoExpressionSprites,
  FaceEngine,
  MOOD_LABELS,
  MOOD_TO_POSE,
  prepareCutoutSquare,
  RELEASE_FACES,
  RIG,
  type SpriteSource,
  type StageRect,
  VIDEO_EXPRESSION_TIMESTAMPS,
} from '../engine/faceEngine';
import type { BodyPartKey, CharacterId, MoodKey } from '../types/landing';
import { playBounce, playClick, playGrab, playPoke } from '../utils/soundEngine';

interface PointerRecord {
  charId: CharacterId;
  t: number;
  x: number;
  y: number;
  moved: number;
  u: number;
  v: number;
}

interface CharUiRuntime {
  mode: 'neutral' | 'held' | 'after';
  afterAt: number;
  lastRelease: MoodKey | null;
  mood: MoodKey;
  part: BodyPartKey | null;
}

interface HeroStageProps {
  onOpenDiorama: () => void;
}

function makeInitialRuntime(): Record<CharacterId, CharUiRuntime> {
  return {
    akasha: { mode: 'neutral', afterAt: 0, lastRelease: null, mood: 'base', part: null },
    akandra: { mode: 'neutral', afterAt: 0, lastRelease: null, mood: 'base', part: null },
    avindra: { mode: 'neutral', afterAt: 0, lastRelease: null, mood: 'base', part: null },
  };
}

export function HeroStage({ onOpenDiorama }: HeroStageProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  const engineRef = useRef<FaceEngine | null>(null);
  const stagesRef = useRef<Record<CharacterId, StageRect>>({
    akasha: { x: 0, y: 0, size: 1 },
    akandra: { x: 0, y: 0, size: 1 },
    avindra: { x: 0, y: 0, size: 1 },
  });
  const downsRef = useRef(new Map<number, PointerRecord>());
  const runtimeRef = useRef<Record<CharacterId, CharUiRuntime>>(makeInitialRuntime());
  const activeCharRef = useRef<CharacterId>('akasha');
  const cursorRef = useRef<{ x: number; y: number } | null>(null);

  const [activeChar, setActiveChar] = useState<CharacterId>('akasha');
  const [mood, setMood] = useState<MoodKey>('base');
  const [touchedPart, setTouchedPart] = useState<BodyPartKey | null>(null);
  const [patience, setPatience] = useState(100);
  const [pulls, setPulls] = useState(0);
  const [webglFallback, setWebglFallback] = useState(false);

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const lastAvailRef = useRef<number>(-1);

  const updateTitleScale = useCallback((force = false) => {
    const hero = heroRef.current;
    const title = titleRef.current;
    if (!hero || !title) return;

    const wide = window.matchMedia('(min-width: 768px)').matches;
    const cs = getComputedStyle(hero);
    const avail = Math.round(
      hero.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
    );
    if (!force && avail === lastAvailRef.current) return;
    lastAvailRef.current = avail;

    let nextFontSize = '';
    if (wide) {
      title.style.fontSize = '100px';
      const nat = title.offsetWidth;
      if (nat > 0) {
        nextFontSize = `${Math.min(180, (100 * avail) / nat)}px`;
      }
    }
    if (title.style.fontSize !== nextFontSize) {
      title.style.fontSize = nextFontSize;
    }
    const computedMega = getComputedStyle(title).fontSize;
    if (hero.style.getPropertyValue('--mega') !== computedMega) {
      hero.style.setProperty('--mega', computedMega);
    }
  }, []);

  const syncLayout = useCallback(() => {
    const canvas = canvasRef.current;
    const stageEl = stageRef.current;
    const hit = hitRef.current;
    const engine = engineRef.current;
    if (!canvas || !stageEl || !hit || !engine) return;

    const c = canvas.getBoundingClientRect();
    const r = stageEl.getBoundingClientRect();
    const size = Math.max(1, Math.round(r.height * 0.96));
    const y = Math.round(r.top - c.top + (r.height - size) * 0.5);

    const nextStages: Record<CharacterId, StageRect> = {
      akasha: {
        x: Math.round(r.left - c.left + CHARACTER_ROSTER[0].centerXFrac * r.width - size * 0.5),
        y,
        size,
      },
      akandra: {
        x: Math.round(r.left - c.left + CHARACTER_ROSTER[1].centerXFrac * r.width - size * 0.5),
        y,
        size,
      },
      avindra: {
        x: Math.round(r.left - c.left + CHARACTER_ROSTER[2].centerXFrac * r.width - size * 0.5),
        y,
        size,
      },
    };

    const prev = stagesRef.current;
    const changed =
      prev.akasha.x !== nextStages.akasha.x ||
      prev.akasha.y !== nextStages.akasha.y ||
      prev.akasha.size !== nextStages.akasha.size ||
      prev.akandra.x !== nextStages.akandra.x ||
      prev.avindra.x !== nextStages.avindra.x;

    if (changed) {
      stagesRef.current = nextStages;
      const padX = Math.round(size * 0.14);
      hit.style.left = `${Math.round(r.left - c.left - padX)}px`;
      hit.style.top = `${Math.round(r.top - c.top - 10)}px`;
      hit.style.width = `${Math.round(r.width + padX * 2)}px`;
      hit.style.height = `${Math.round(r.height + 16)}px`;
      engine.setStages(nextStages);
    }

    engine.resize(c.width, c.height, Math.min(window.devicePixelRatio || 1, 2));
  }, []);

  const syncTelemetry = useCallback((charId?: CharacterId) => {
    const id = charId ?? activeCharRef.current;
    const engine = engineRef.current;
    const rt = runtimeRef.current[id];
    setActiveChar(id);
    setMood(rt.mood);
    setTouchedPart(rt.part);
    if (engine) {
      setPatience(Math.round((1 - engine.getFlush(id)) * 100));
    }
  }, []);

  const showFace = useCallback(
    (charId: CharacterId, next: MoodKey, makeActive = true) => {
      runtimeRef.current[charId].mood = next;
      engineRef.current?.setFace(charId, next);
      if (makeActive) {
        activeCharRef.current = charId;
      }
      syncTelemetry(activeCharRef.current);
    },
    [syncTelemetry]
  );

  const neutralFace = useCallback((charId: CharacterId): MoodKey => {
    const cursor = cursorRef.current;
    const engine = engineRef.current;
    const st = stagesRef.current[charId];
    if (!cursor || !engine || st.size <= 0) return 'base';
    const rig = engine.getRig(charId);
    const picked = engine.pick(cursor.x, cursor.y);
    if (
      picked &&
      picked.charId === charId &&
      Math.hypot(picked.u - rig.nose.x, picked.v - rig.nose.y) < rig.nose.r * 1.45
    ) {
      return 'x_cross';
    }
    const dx = (cursor.x - (st.x + st.size / 2)) / st.size;
    return dx < -0.34 ? 'l_left' : dx > 0.34 ? 'l_right' : 'base';
  }, []);

  const grabFace = useCallback(
    (u: number, v: number, rig: CharacterRig): { mood: MoodKey; part: BodyPartKey } => {
      const part = detectBodyPart(u, v, rig);
      if (part === 'kepala') {
        if (v < rig.hairLine) return { mood: 'g_ouch', part };
        if (v < rig.eyeLine) return { mood: 'x_cross', part };
        return { mood: 'g_grimace', part };
      }
      if (part === 'badan') {
        return { mood: 'x_laugh', part };
      }
      if (part === 'tangan') {
        return { mood: u < 0.5 ? 'x_whistle' : 'x_smug', part };
      }
      return { mood: 'x_shock', part: 'kaki' };
    },
    []
  );

  useEffect(() => {
    let titleRaf = 0;
    const scheduleTitleScale = (force = false) => {
      cancelAnimationFrame(titleRaf);
      titleRaf = requestAnimationFrame(() => updateTitleScale(force));
    };

    updateTitleScale(true);
    document.fonts?.ready.then(() => scheduleTitleScale(true));

    const heroObs = heroRef.current
      ? new ResizeObserver(() => scheduleTitleScale(false))
      : null;
    if (heroRef.current) heroObs?.observe(heroRef.current);

    return () => {
      cancelAnimationFrame(titleRaf);
      heroObs?.disconnect();
    };
  }, [updateTitleScale]);

  useEffect(() => {
    let cancelled = false;
    let layoutRaf = 0;
    let layoutObsCanvas: ResizeObserver | null = null;
    let layoutObsStage: ResizeObserver | null = null;
    let io: IntersectionObserver | null = null;
    let reportTimer: number | null = null;

    const canvas = canvasRef.current;
    const hit = hitRef.current;
    const ring = ringRef.current;
    if (!canvas || !hit) return;

    const setRing = (ev: PointerEvent, over: boolean) => {
      if (!ring || ev.pointerType !== 'mouse') return;
      ring.style.transform = `translate3d(${ev.clientX}px, ${ev.clientY}px, 0)`;
      const held = engineRef.current?.anyHeld ?? false;
      const on = over || held;
      ring.dataset.on = on ? '1' : '';
      ring.dataset.held = held ? '1' : '';
      hit.style.cursor = on ? 'none' : '';
    };

    const getLocal = (ev: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
    };

    const loadImg = async (src: string) => {
      const img = new Image();
      img.src = src;
      try {
        await img.decode();
      } catch {
        // Fallback when decode fails
      }
      return img;
    };

    const init = async () => {
      const poseEntries = Object.entries(CHARACTER_SPRITES) as [CharacterPoseId, string][];
      const loadedPoses = new Map<CharacterPoseId, HTMLImageElement>();

      const [, akandraImg, avindraImg] = await Promise.all([
        Promise.all(
          poseEntries.map(async ([pose, src]) => {
            loadedPoses.set(pose, await loadImg(src));
          })
        ),
        loadImg(CHARACTER_ROSTER[1].singleImageSrc!),
        loadImg(CHARACTER_ROSTER[2].singleImageSrc!),
      ]);
      if (cancelled) return;

      const moodKeys = Object.keys(MOOD_LABELS) as MoodKey[];
      const fallbackImg = loadedPoses.get('base')!;
      const akashaImages = new Map<MoodKey, SpriteSource>(
        moodKeys.map((k) => [k, loadedPoses.get(MOOD_TO_POSE[k]) ?? fallbackImg])
      );

      // Akandra stands at the exact same height as AKASHA (topFrac 0.03 .. botFrac 0.96875)
      const akandraCutout = prepareCutoutSquare(akandraImg, 0.03, 0.96875);
      const akandraRig = buildCharacterRig('akandra', akandraCutout.box);
      const akandraImages = new Map<MoodKey, SpriteSource>([['base', akandraCutout.canvas]]);

      // Avindra stands on the same floor baseline with shorter baby/toddler proportions
      const avindraCutout = prepareCutoutSquare(avindraImg, 0.22875, 0.96875);
      const avindraRig = buildCharacterRig('avindra', avindraCutout.box);
      const avindraImages = new Map<MoodKey, SpriteSource>([['base', avindraCutout.canvas]]);

      const configs: CharacterInitConfig[] = [
        { id: 'akasha', rig: RIG, images: akashaImages, singleSprite: false },
        { id: 'akandra', rig: akandraRig, images: akandraImages, singleSprite: true },
        { id: 'avindra', rig: avindraRig, images: avindraImages, singleSprite: true },
      ];

      try {
        const engine = new FaceEngine(canvas, configs, DISC_COLOR);
        engineRef.current = engine;
        syncLayout();
        engine.start();
        engine.warm();

        void (async () => {
          const akandraVideoSrc = CHARACTER_ROSTER[1].expressionVideoSrc;
          if (akandraVideoSrc) {
            const extracted = await extractVideoExpressionSprites(
              akandraVideoSrc,
              VIDEO_EXPRESSION_TIMESTAMPS.akandra,
              0.03,
              0.96875
            );
            if (!cancelled && extracted) {
              engine.upgradeActorSprites(
                'akandra',
                extracted.images,
                buildCharacterRig('akandra', extracted.box)
              );
            }
          }
          const avindraVideoSrc = CHARACTER_ROSTER[2].expressionVideoSrc;
          if (!cancelled && avindraVideoSrc) {
            const extracted = await extractVideoExpressionSprites(
              avindraVideoSrc,
              VIDEO_EXPRESSION_TIMESTAMPS.avindra,
              0.22875,
              0.96875
            );
            if (!cancelled && extracted) {
              engine.upgradeActorSprites(
                'avindra',
                extracted.images,
                buildCharacterRig('avindra', extracted.box)
              );
            }
          }
        })();

        const scheduleLayout = () => {
          cancelAnimationFrame(layoutRaf);
          layoutRaf = requestAnimationFrame(syncLayout);
        };

        layoutObsCanvas = new ResizeObserver(scheduleLayout);
        layoutObsCanvas.observe(canvas);
        if (stageRef.current) {
          layoutObsStage = new ResizeObserver(scheduleLayout);
          layoutObsStage.observe(stageRef.current);
        }
        document.fonts?.ready.then(scheduleLayout);

        io = new IntersectionObserver(([entry]) => {
          if (!entry) return;
          if (entry.isIntersecting) engine.start();
          else engine.stop();
        });
        io.observe(canvas);

        reportTimer = window.setInterval(() => {
          const now = performance.now();
          for (const char of CHARACTER_ROSTER) {
            const rt = runtimeRef.current[char.id];
            if (
              rt.mode === 'after' &&
              !engine.isHeld(char.id) &&
              now - rt.afterAt > 5000
            ) {
              rt.mode = 'neutral';
              rt.part = null;
              showFace(char.id, neutralFace(char.id), char.id === activeCharRef.current);
            }
          }
          syncTelemetry();
        }, 120);
      } catch {
        setWebglFallback(true);
      }
    };

    init();

    const onPointerDown = (ev: PointerEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      syncLayout();
      const p = getLocal(ev);
      const at = engine.pick(p.x, p.y);
      if (!at) return;
      ev.preventDefault();
      hit.setPointerCapture(ev.pointerId);
      engine.grab(at.charId, ev.pointerId, at.u, at.v, p.x, p.y);
      downsRef.current.set(ev.pointerId, {
        charId: at.charId,
        t: performance.now(),
        x: p.x,
        y: p.y,
        moved: 0,
        u: at.u,
        v: at.v,
      });

      const rt = runtimeRef.current[at.charId];
      rt.mode = 'held';
      const hitZone = grabFace(at.u, at.v, engine.getRig(at.charId));
      rt.part = hitZone.part;
      activeCharRef.current = at.charId;
      showFace(at.charId, hitZone.mood, true);
      playGrab();
      setRing(ev, true);
    };

    const onPointerMoveHit = (ev: PointerEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      const p = getLocal(ev);
      const d = downsRef.current.get(ev.pointerId);
      if (d) {
        d.moved = Math.max(d.moved, Math.hypot(p.x - d.x, p.y - d.y));
        engine.drag(ev.pointerId, p.x, p.y);
      }
      setRing(ev, !!engine.pick(p.x, p.y));
    };

    const onPointerUpOrCancel = (ev: PointerEvent) => {
      const engine = engineRef.current;
      const d = downsRef.current.get(ev.pointerId);
      if (!d || !engine) return;
      downsRef.current.delete(ev.pointerId);
      engine.release(ev.pointerId);
      const lp = getLocal(ev);
      setRing(ev, !!engine.pick(lp.x, lp.y));

      // Check if another pointer is still holding the same character
      for (const other of downsRef.current.values()) {
        if (other.charId === d.charId) return;
      }

      const rt = runtimeRef.current[d.charId];
      const rig = engine.getRig(d.charId);
      activeCharRef.current = d.charId;

      if (performance.now() - d.t < 240 && d.moved < 8) {
        engine.poke(d.charId, d.u, d.v);
        const hitZone = grabFace(d.u, d.v, rig);
        rt.part = hitZone.part;
        showFace(d.charId, hitZone.mood, true);
        playPoke();
      } else {
        setPulls((prev) => prev + 1);
        const charFlush = engine.getFlush(d.charId);
        playBounce(charFlush);
        let next: MoodKey;
        if (charFlush > 0.8) {
          next = 'x_dizzy';
        } else {
          const hitZone = grabFace(d.u, d.v, rig);
          rt.part = hitZone.part;
          if (hitZone.mood !== rt.lastRelease) {
            next = hitZone.mood;
          } else {
            const pool = RELEASE_FACES.filter((k) => k !== rt.lastRelease);
            next = pool[Math.floor(Math.random() * pool.length)];
          }
        }
        rt.lastRelease = next;
        showFace(d.charId, next, true);
      }
      rt.mode = 'after';
      rt.afterAt = performance.now();
    };

    const onPointerLeaveHit = () => {
      if (ring) ring.dataset.on = '';
    };

    const onTouchStart = (ev: TouchEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      const rect = canvas.getBoundingClientRect();
      const t = ev.touches[0];
      if (t && engine.pick(t.clientX - rect.left, t.clientY - rect.top)) {
        ev.preventDefault();
      }
    };

    const onWindowPointerMove = (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse') return;
      const p = getLocal(ev);
      cursorRef.current = p;
      const engine = engineRef.current;
      if (!engine) return;

      for (const char of CHARACTER_ROSTER) {
        const st = stagesRef.current[char.id];
        if (st.size > 0) {
          const lx = (p.x - (st.x + st.size * 0.5)) / (st.size * 0.8);
          const ly = (p.y - (st.y + st.size * 0.3)) / (st.size * 0.8);
          engine.setLook(char.id, lx, ly);
        }
        const rt = runtimeRef.current[char.id];
        if (rt.mode === 'neutral') {
          const next = neutralFace(char.id);
          if (next !== rt.mood) {
            showFace(char.id, next, char.id === activeCharRef.current);
          }
        }
      }
    };

    hit.addEventListener('pointerdown', onPointerDown);
    hit.addEventListener('pointermove', onPointerMoveHit);
    hit.addEventListener('pointerup', onPointerUpOrCancel);
    hit.addEventListener('pointercancel', onPointerUpOrCancel);
    hit.addEventListener('pointerleave', onPointerLeaveHit);
    hit.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('pointermove', onWindowPointerMove, { passive: true });

    return () => {
      cancelled = true;
      cancelAnimationFrame(layoutRaf);
      hit.removeEventListener('pointerdown', onPointerDown);
      hit.removeEventListener('pointermove', onPointerMoveHit);
      hit.removeEventListener('pointerup', onPointerUpOrCancel);
      hit.removeEventListener('pointercancel', onPointerUpOrCancel);
      hit.removeEventListener('pointerleave', onPointerLeaveHit);
      hit.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('pointermove', onWindowPointerMove);
      layoutObsCanvas?.disconnect();
      layoutObsStage?.disconnect();
      io?.disconnect();
      if (reportTimer !== null) window.clearInterval(reportTimer);
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, [grabFace, neutralFace, showFace, syncLayout, syncTelemetry]);

  const handleRelax = () => {
    playClick();
    engineRef.current?.relax();
    for (const char of CHARACTER_ROSTER) {
      runtimeRef.current[char.id].mode = 'neutral';
      runtimeRef.current[char.id].part = null;
      runtimeRef.current[char.id].mood = 'base';
    }
    setPatience(100);
    setTouchedPart(null);
    setMood('base');
  };

  const handleSelectCharacter = (charId: CharacterId) => {
    const engine = engineRef.current;
    activeCharRef.current = charId;
    if (engine) {
      const rig = engine.getRig(charId);
      engine.poke(charId, rig.nose.x, rig.nose.y);
      const rt = runtimeRef.current[charId];
      rt.mode = 'after';
      rt.afterAt = performance.now();
      rt.part = 'kepala';
      showFace(charId, 'l_right', true);
      playPoke();
    } else {
      setActiveChar(charId);
    }
  };

  const handleSubscribe = (ev: FormEvent) => {
    ev.preventDefault();
    const trimmed = email.trim();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    if (!valid) {
      setEmailError('Masukkan alamat email yang valid terlebih dahulu.');
      return;
    }
    setEmailError('');
    setSubscribed(true);
  };

  const activeCharMeta =
    CHARACTER_ROSTER.find((c) => c.id === activeChar) ?? CHARACTER_ROSTER[0];
  const anyNotBase =
    patience < 96 ||
    mood !== 'base' ||
    CHARACTER_ROSTER.some((c) => runtimeRef.current[c.id].mood !== 'base');

  return (
    <>
      <section
        id="hero"
        ref={heroRef}
        className="relative isolate mx-auto flex w-full max-w-[1440px] flex-col px-5 pt-6 text-center sm:px-8 sm:pt-10"
      >
        <h1
          ref={titleRef}
          className="relative z-0 mx-auto inline-block max-w-full text-balance font-display text-[17vw] leading-[0.86] font-black tracking-[-0.045em] text-[var(--ink)] md:whitespace-nowrap"
        >
          <span className="block md:inline">Halo, saya </span>
          <span className="marker-highlight">Afif</span>
        </h1>

        <div className="relative grid flex-1 grid-cols-1 items-end gap-6 text-left sm:grid-cols-2 lg:grid-cols-[minmax(230px,1fr)_auto_minmax(230px,1fr)] lg:gap-7">
          {/* Interactive Side-by-Side Three-Character Stage */}
          <div className="relative mx-auto flex w-full max-w-[480px] flex-col items-center sm:col-span-2 lg:order-2 lg:col-span-1 lg:mt-[calc(var(--mega,140px)*-0.22)] lg:w-[min(46vw,640px)] lg:max-w-none">
            <div
              ref={stageRef}
              className="relative aspect-[1.45/1] w-full"
            >
              <p
                className={`pointer-events-none absolute -top-4 right-0 z-[25] max-w-[165px] rotate-[5deg] text-right font-editorial text-sm leading-tight italic text-[var(--ink)] transition-all duration-300 md:top-[10%] md:right-[-8%] md:max-w-[195px] md:text-[18px] ${
                  pulls > 0 || touchedPart ? 'translate-y-2 opacity-0' : 'opacity-100'
                }`}
              >
                sentuh kepala, badan, tangan, kaki
                <svg
                  viewBox="0 0 60 40"
                  fill="none"
                  aria-hidden="true"
                  className="mt-1 mr-5 ml-auto block h-6 w-10 -scale-x-100"
                >
                  <path
                    d="M4 4c18 2 34 12 44 30"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M40 31l8 4 1-9"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </p>

              {webglFallback && (
                <div className="relative grid h-full w-full grid-cols-3 items-end gap-2 px-2 pb-2">
                  <div className="relative flex h-[92%] items-end justify-center">
                    <div className="absolute bottom-[6%] aspect-square w-[86%] rounded-full bg-[var(--disc)]" />
                    <img
                      src={CHARACTER_SPRITES[MOOD_TO_POSE[mood]]}
                      alt="AKASHA"
                      className="relative z-10 h-full w-full object-contain object-bottom"
                    />
                  </div>
                  <div className="relative flex h-[92%] items-end justify-center">
                    <div className="absolute bottom-[6%] aspect-square w-[86%] rounded-full bg-[var(--disc)]" />
                    <img
                      src={CHARACTER_ROSTER[1].singleImageSrc}
                      alt="Akandra"
                      className="relative z-10 h-full w-full object-contain object-bottom mix-blend-multiply"
                    />
                  </div>
                  <div className="relative flex h-[74%] items-end justify-center">
                    <div className="absolute bottom-[6%] aspect-square w-[78%] rounded-full bg-[var(--disc)]" />
                    <img
                      src={CHARACTER_ROSTER[2].singleImageSrc}
                      alt="Avindra"
                      className="relative z-10 h-full w-full object-contain object-bottom mix-blend-multiply"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Character Name Labels Directly Underneath Each Character */}
            <div className="relative z-[35] mt-1.5 h-8 w-full">
              {CHARACTER_ROSTER.map((char) => {
                const isActive = activeChar === char.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => handleSelectCharacter(char.id)}
                    style={{ left: `${char.centerXFrac * 100}%` }}
                    className={`absolute top-0 -translate-x-1/2 cursor-pointer whitespace-nowrap px-2 py-0.5 font-display text-sm tracking-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--disc)] sm:text-[15px] ${
                      isActive
                        ? 'font-extrabold text-[var(--ink)] underline decoration-[var(--accent)] decoration-2 underline-offset-4'
                        : 'font-bold text-[var(--mute)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {char.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Left Copy Column */}
          <div className="relative z-10 max-w-[360px] pb-6 lg:order-1 lg:pb-12">
            <p className="mb-3 font-display text-xl font-bold tracking-tight text-[var(--ink)]">
              {PROFILE.heroLead}
            </p>
            <p className="mb-3 text-[15px] leading-relaxed text-[var(--mute)]">
              {PROFILE.heroBio}
            </p>
            <p className="mb-6 text-[15px] leading-relaxed text-[var(--mute)]">
              {PROFILE.heroCtaPrompt}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenDiorama}
                className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-[var(--accent)] px-5 text-xs font-semibold tracking-tight text-white transition-transform duration-150 hover:brightness-95 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Diorama Bentang Alam</span>
              </button>
              <a
                href="#karya"
                className="inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[var(--ink)] px-5 text-xs font-semibold tracking-tight text-[var(--page)] transition-transform duration-150 hover:opacity-90 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--disc)]"
              >
                <span>Jelajahi Karya</span>
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#kontak"
                className="inline-flex h-11 shrink-0 items-center whitespace-nowrap px-2 text-xs font-semibold tracking-tight text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4 transition-colors hover:decoration-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--disc)]"
              >
                Diskusi Kolaborasi
              </a>
            </div>
          </div>

          {/* Right Live Telemetry & Newsletter Column */}
          <div className="relative z-10 flex flex-col gap-7 pb-6 lg:order-3 lg:items-end lg:pb-12">
            <div className="w-full max-w-[360px]" aria-live="polite">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[11px] font-semibold tracking-[0.08em] text-[var(--mute)] uppercase">
                  Karakter aktif
                </span>
                <span className="font-display text-sm font-extrabold tracking-tight text-[var(--accent-ink)]">
                  {activeCharMeta.name}
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline justify-between gap-4">
                <span className="text-[11px] font-semibold tracking-[0.08em] text-[var(--mute)] uppercase">
                  Ekspresi saat ini
                </span>
                <span className="font-display text-[15px] font-bold tracking-tight text-[var(--ink)]">
                  {MOOD_LABELS[mood].id}
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline justify-between gap-4">
                <span className="text-[11px] font-semibold tracking-[0.08em] text-[var(--mute)] uppercase">
                  Bagian disentuh
                </span>
                <span className="font-display text-xs font-bold tracking-tight text-[var(--teal-ink)]">
                  {touchedPart ? BODY_PART_LABELS[touchedPart] : 'Kepala · Badan · Tangan · Kaki'}
                </span>
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-4">
                <span className="text-[11px] font-semibold tracking-[0.08em] text-[var(--mute)] uppercase">
                  Kesabaran
                </span>
                <span className="font-mono-num text-xs font-semibold text-[var(--ink)]">
                  {patience}%
                </span>
              </div>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--line)]">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${patience}%`,
                    backgroundColor:
                      patience > 45 ? 'var(--disc)' : patience > 20 ? 'var(--accent)' : '#c93b35',
                  }}
                />
              </div>

              <div className="mt-2.5 flex items-center justify-between text-xs text-[var(--mute)]">
                <span className="font-mono-num">
                  {pulls > 0 ? `${pulls} kali ditarik` : 'Sentuh atau tarik untuk mencoba'}
                </span>
                {anyNotBase && (
                  <button
                    type="button"
                    onClick={handleRelax}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap font-semibold text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4 hover:decoration-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--disc)]"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Tenangkan</span>
                  </button>
                )}
              </div>
            </div>

            <div className="w-full max-w-[360px]">
              {subscribed ? (
                <div className="flex min-h-11 items-center justify-between gap-3 rounded-full bg-[var(--ink)] px-5 py-2.5 text-sm font-medium text-[var(--page)]">
                  <span>Terima kasih! Catatan terbaru akan dikirim ke {email}.</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSubscribed(false);
                      setEmail('');
                    }}
                    className="shrink-0 cursor-pointer whitespace-nowrap text-xs font-semibold underline underline-offset-4"
                  >
                    Ubah
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} noValidate>
                  <label
                    htmlFor="hero-email"
                    className="mb-2.5 block text-[11px] font-semibold tracking-[0.08em] text-[var(--mute)] uppercase"
                  >
                    Setiap dua minggu · satu catatan ajar
                  </label>
                  <div className="flex h-11 gap-2">
                    <input
                      id="hero-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (emailError) setEmailError('');
                      }}
                      placeholder="kamu@email.com"
                      aria-invalid={!!emailError}
                      className="min-w-0 flex-1 rounded-full border border-[var(--line)] bg-[var(--field)] px-5 text-sm text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)]"
                    />
                    <button
                      type="submit"
                      className="shrink-0 cursor-pointer whitespace-nowrap rounded-full bg-[var(--disc)] px-5 text-xs font-bold tracking-wide text-[#303841] uppercase transition-transform duration-150 hover:brightness-95 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      Langganan
                    </button>
                  </div>
                  {emailError && (
                    <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                      {emailError}
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>

        {/* WebGL2 Full-Hero Overlay Canvas & Hit Target */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        />
        <div
          ref={hitRef}
          role="img"
          aria-label="Tiga karakter interaktif: AKASHA, Akandra, dan Avindra. Sentuh atau tarik kepala, badan, tangan, dan kaki untuk melihat berbagai ekspresi."
          className="absolute z-30 touch-pan-y select-none"
        />
      </section>

      <div ref={ringRef} className="grab-ring" aria-hidden="true" />
    </>
  );
}
