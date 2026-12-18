import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eye,
  EyeOff,
  GraduationCap,
  MapPin,
  Maximize2,
  Minimize2,
  MessageSquareQuote,
  Presentation,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import { ADAPTATION_TABLE, CHAPTERS, GLOSSARY } from '../data/curriculum';
import type { ChapterInfo } from '../types';
import { playClick } from '../../utils/soundEngine';

export interface SpotlightTarget {
  type: 'land' | 'act';
  id: string;
  label: string;
}

interface MateriDrawerProps {
  open: boolean;
  onClose: () => void;
  onSpotlight: (target: SpotlightTarget | null) => void;
  onSpeak: (text: string) => void;
  onStartTour?: () => void;
  onStartQuiz?: () => void;
}

interface SlideMeta {
  id: string;
  shortLabel: string;
  badge: string;
  title: string;
  pemantik: string;
  tipsGuru: string;
  chapter?: ChapterInfo;
}

const PRESENTER_NOTES: Record<string, { pemantik: string; tipsGuru: string }> = {
  intro: {
    pemantik:
      'Coba sebutkan makanan atau barang di rumah kalian hari ini—dari bentang alam mana bahan tersebut berasal?',
    tipsGuru:
      'Putar diorama 3D di sebelah kiri/atas sekilas agar siswa melihat puncak gunung hingga laut sebelum masuk ke Bab 1.',
  },
  bab1: {
    pemantik:
      'Mengapa udara di puncak gunung terasa sejuk berkabut, sedangkan di pantai terasa panas dan berangin?',
    tipsGuru:
      'Saat Anda mengklik setiap poin, kamera diorama otomatis mengarah ke bentuk muka bumi terkait agar siswa melihat kontur dan ketinggiannya.',
  },
  bab2: {
    pemantik:
      'Jika sayur dipetik di dataran tinggi dan ikan ditangkap di laut, bagaimana keduanya bisa bertemu di meja makan kita?',
    tipsGuru:
      'Klik tahap Produksi, Distribusi, dan Konsumsi secara berurutan; sorotan peta otomatis berpindah dari kebun teh ke pasar hingga pelabuhan.',
  },
  bab3: {
    pemantik:
      'Mengapa rumah di tepi sungai besar sering dibuat bertiang tinggi dan sawah di lereng dibuat bertingkat?',
    tipsGuru:
      'Gunakan sorotan peta sambil membandingkan alat tradisional dan teknologi modern di tiap bentang alam.',
  },
  bab4: {
    pemantik:
      'Apa akibatnya bagi warga kota dan desa jika hutan di hulu gunung gundul atau sungai tercemar limbah?',
    tipsGuru:
      'Ajak siswa mengamati area hutan, madu/rotan, dan terumbu karang pada diorama sambil merumuskan aksi pelestarian.',
  },
  tabel: {
    pemantik:
      'Pilih satu wilayah pada daftar, lalu amati posisinya di diorama dan cocokkan dengan pekerjaan warganya!',
    tipsGuru:
      'Klik tiap baris wilayah untuk langsung menerbangkan kamera 3D ke wilayah tersebut di peta.',
  },
  glosarium: {
    pemantik:
      'Siapa yang bisa menjelaskan arti "mdpl", "terasering", atau "reboisasi" sambil menunjuk contohnya di peta 3D?',
    tipsGuru:
      'Klik kartu istilah untuk menunjuk contoh nyatanya di diorama sebelum lanjut ke Tur Belajar atau Kuis.',
  },
};

const CHAPTER_SUBPOINT_TARGETS: Record<string, SpotlightTarget[]> = {
  bab1: [
    { type: 'land', id: 'gunung', label: '🌋 Gunung Cakrawala' },
    { type: 'land', id: 'dataran-rendah', label: '🌾 Dataran Rendah Makmur' },
    { type: 'land', id: 'pantai', label: '🏖️ Pantai Bahari' },
  ],
  bab2: [
    { type: 'act', id: 'teh', label: '🍵 Kebun Teh Dataran Tinggi' },
    { type: 'act', id: 'pasar', label: '🧺 Pasar Tradisional' },
    { type: 'act', id: 'pelabuhan', label: '⚓ Pelabuhan' },
  ],
  bab3: [
    { type: 'act', id: 'perahu-sungai', label: '🛶 Transportasi Perahu & Rumah Panggung' },
    { type: 'act', id: 'garam', label: '🧂 Tambak Garam' },
    { type: 'act', id: 'terasering', label: '🪜 Sawah Terasering' },
  ],
  bab4: [
    { type: 'act', id: 'madu', label: '🍯 Madu Hutan & Rotan' },
    { type: 'act', id: 'lestari', label: '🌲 Pelestarian Hutan' },
    { type: 'act', id: 'bahari', label: '🏝️ Wisata Bahari' },
  ],
};

const GLOSSARY_TARGETS: SpotlightTarget[] = [
  { type: 'land', id: 'gunung', label: '🌋 Gunung Cakrawala' },
  { type: 'land', id: 'gunung', label: '🌋 Garis Kontur Gunung' },
  { type: 'land', id: 'dataran-tinggi', label: '🏕️ Dataran Tinggi Melati' },
  { type: 'act', id: 'pasar', label: '🧺 Pasar Tradisional' },
  { type: 'act', id: 'terasering', label: '🪜 Sawah Terasering' },
  { type: 'act', id: 'lestari', label: '🌲 Pelestarian Hutan' },
  { type: 'act', id: 'madu', label: '🍯 Madu Hutan & Rotan' },
  { type: 'act', id: 'ekowisata', label: '🦧 Ekowisata Hutan' },
];

export function MateriDrawer({
  open,
  onClose,
  onSpotlight,
  onSpeak,
  onStartTour,
  onStartQuiz,
}: MateriDrawerProps) {
  const slides: SlideMeta[] = useMemo(
    () => [
      {
        id: 'intro',
        shortLabel: '0. Pembuka',
        badge: 'Pengantar Presentasi',
        title: 'Bentang Alam & Kegiatan Ekonomi Indonesia',
        pemantik: PRESENTER_NOTES.intro.pemantik,
        tipsGuru: PRESENTER_NOTES.intro.tipsGuru,
      },
      ...CHAPTERS.map((ch, idx) => ({
        id: ch.id,
        shortLabel: `${idx + 1}. ${ch.bab}`,
        badge: `Bagian ${idx + 1} · ${ch.bab}`,
        title: ch.judul,
        pemantik: PRESENTER_NOTES[ch.id]?.pemantik ?? '',
        tipsGuru: PRESENTER_NOTES[ch.id]?.tipsGuru ?? '',
        chapter: ch,
      })),
      {
        id: 'tabel',
        shortLabel: '5. Wilayah',
        badge: 'Bagian 5 · Perbandingan Wilayah',
        title: 'Matriks Adaptasi 5 Wilayah Nusantara',
        pemantik: PRESENTER_NOTES.tabel.pemantik,
        tipsGuru: PRESENTER_NOTES.tabel.tipsGuru,
      },
      {
        id: 'glosarium',
        shortLabel: '6. Glosarium',
        badge: 'Bagian 6 · Istilah Kunci',
        title: 'Glosarium Istilah Kunci IPAS',
        pemantik: PRESENTER_NOTES.glosarium.pemantik,
        tipsGuru: PRESENTER_NOTES.glosarium.tipsGuru,
      },
    ],
    []
  );

  const [slideIdx, setSlideIdx] = useState(0);
  const [activePointIdx, setActivePointIdx] = useState(0);
  const [stepByStep, setStepByStep] = useState(false);
  const [revealedCount, setRevealedCount] = useState(1);
  const [showNotes, setShowNotes] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [activeRegionIdx, setActiveRegionIdx] = useState(0);
  const [activeTermIdx, setActiveTermIdx] = useState(0);
  const [manualTarget, setManualTarget] = useState<SpotlightTarget | null>(null);

  const currentSlide = slides[slideIdx] || slides[0];
  const totalSlides = slides.length;

  const derivedTarget: SpotlightTarget | null = useMemo(() => {
    if (manualTarget) return manualTarget;
    if (currentSlide.id === 'intro') return null;
    if (currentSlide.chapter) {
      const list = CHAPTER_SUBPOINT_TARGETS[currentSlide.chapter.id];
      return list?.[activePointIdx] ?? null;
    }
    if (currentSlide.id === 'tabel') {
      const row = ADAPTATION_TABLE[activeRegionIdx] || ADAPTATION_TABLE[0];
      return { type: 'land', id: row.targetId, label: `${row.ikon} ${row.wilayah}` };
    }
    if (currentSlide.id === 'glosarium') {
      return GLOSSARY_TARGETS[activeTermIdx] ?? null;
    }
    return null;
  }, [activePointIdx, activeRegionIdx, activeTermIdx, currentSlide, manualTarget]);

  // Automatically point diorama 3D camera + beacon to the active material section
  useEffect(() => {
    if (!open) return;
    onSpotlight(derivedTarget);
  }, [derivedTarget, onSpotlight, open]);

  const goToSlide = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(totalSlides - 1, nextIdx));
    playClick();
    setManualTarget(null);
    setSlideIdx(clamped);
    setActivePointIdx(0);
    setRevealedCount(1);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setManualTarget(null);
        setSlideIdx((prev) => {
          const next = Math.min(totalSlides - 1, prev + 1);
          if (next !== prev) {
            playClick();
            setActivePointIdx(0);
            setRevealedCount(1);
          }
          return next;
        });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setManualTarget(null);
        setSlideIdx((prev) => {
          const next = Math.max(0, prev - 1);
          if (next !== prev) {
            playClick();
            setActivePointIdx(0);
            setRevealedCount(1);
          }
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, totalSlides]);

  if (!open) return null;

  const buildSpeakText = (): string => {
    if (currentSlide.id === 'intro') {
      return `${currentSlide.title}. Presentasi ini membahas hubungan bentuk muka bumi Indonesia, rantai kegiatan ekonomi produksi distribusi konsumsi, adaptasi masyarakat, serta cara menjaga kelestarian alam.`;
    }
    if (currentSlide.chapter) {
      const ch = currentSlide.chapter;
      const activePoin = ch.poinKunci[activePointIdx];
      if (activePoin) {
        return `${ch.bab}: ${ch.judul}. Fokus bagian: ${activePoin.judul}. ${activePoin.isi}`;
      }
      return `${ch.judul}. ${ch.ringkas}`;
    }
    if (currentSlide.id === 'tabel') {
      const row = ADAPTATION_TABLE[activeRegionIdx] || ADAPTATION_TABLE[0];
      return `Wilayah ${row.wilayah}. Ketinggian ${row.ketinggian}, iklim ${row.iklim}. Sumber daya alam berupa ${row.sda}, dengan mata pencaharian ${row.mataPencaharian}. Adaptasi warga: ${row.adaptasiRumah}.`;
    }
    const term = GLOSSARY[activeTermIdx] || GLOSSARY[0];
    return `${term.istilah}. ${term.arti} Contoh: ${term.contoh}`;
  };

  const progressPct = Math.round(((slideIdx + 1) / totalSlides) * 100);
  const activeRegion = ADAPTATION_TABLE[activeRegionIdx] || ADAPTATION_TABLE[0];

  return (
    <aside
      role="region"
      aria-label="Presentasi Materi IPAS Mengambang"
      className={`box fixed z-6 flex flex-col overflow-hidden border border-[#303841]/15 text-[#303841] shadow-2xl transition-all duration-200 ${
        expanded
          ? 'right-3 left-3 top-[calc(112px+var(--safe-t))] bottom-[calc(86px+var(--safe-b))] mx-auto max-w-4xl max-md:inset-x-0 max-md:top-auto max-md:bottom-0 max-md:h-[62vh] max-md:rounded-t-[24px] max-md:rounded-b-none'
          : 'right-3 top-[calc(114px+var(--safe-t))] bottom-[calc(86px+var(--safe-b))] w-[min(450px,43vw)] max-md:inset-x-0 max-md:top-auto max-md:bottom-0 max-md:h-[52vh] max-md:w-auto max-md:rounded-t-[24px] max-md:rounded-b-none'
      }`}
    >
      {/* Floating Card Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#303841]/12 bg-[#f7f3eb] px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#303841] text-[#efe8dd]">
            <Presentation className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-wider text-[#c93a0c] uppercase">
              <span>Presentasi Materi</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#2c5e61]">
                {slideIdx + 1}/{totalSlides}
              </span>
            </div>
            <h2 className="truncate text-[13.5px] font-extrabold text-[#303841]">
              {currentSlide.badge}
            </h2>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              playClick();
              setShowNotes((prev) => !prev);
            }}
            aria-pressed={showNotes}
            className={`inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-[11.5px] font-extrabold transition-colors ${
              showNotes
                ? 'bg-[#76abae]/30 text-[#1d4c4f]'
                : 'bg-[#efe8dd] text-[#303841] hover:bg-[#76abae]/20'
            }`}
            title="Tampilkan atau sembunyikan panduan penjelasan guru"
          >
            <MessageSquareQuote className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Guru</span>
          </button>

          <button
            type="button"
            onClick={() => onSpeak(buildSpeakText())}
            className="inline-flex h-8 items-center gap-1 rounded-xl bg-[#efe8dd] px-2.5 text-[11.5px] font-extrabold text-[#303841] transition-colors hover:bg-[#76abae]/25"
            title="Bacakan bagian aktif"
          >
            <Volume2 className="h-3.5 w-3.5 text-[#c93a0c]" aria-hidden="true" />
            <span className="hidden sm:inline">Suara</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playClick();
              setExpanded((prev) => !prev);
            }}
            aria-pressed={expanded}
            aria-label={expanded ? 'Perkecil panel presentasi' : 'Perlebar panel presentasi'}
            title={expanded ? 'Mode samping ringkas' : 'Perlebar sementara'}
            className="hidden h-8 w-8 items-center justify-center rounded-xl bg-[#efe8dd] text-[#303841] transition-colors hover:bg-[#76abae]/25 md:inline-flex"
          >
            {expanded ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playClick();
              onClose();
            }}
            aria-label="Tutup presentasi materi"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#e1d9cb] text-[#303841] transition-colors hover:bg-[#d4cbbd]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1 w-full bg-[#303841]/10">
        <div
          className="h-full bg-[#ff5722] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Horizontal Section Tabs */}
      <div className="flex gap-1.5 overflow-x-auto border-b border-[#303841]/10 bg-[#efe8dd]/80 px-3 py-2">
        {slides.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => goToSlide(idx)}
            className={`shrink-0 rounded-lg px-2.5 py-1 text-[11.5px] font-extrabold whitespace-nowrap transition-colors ${
              idx === slideIdx
                ? 'bg-[#303841] text-[#efe8dd]'
                : 'bg-[#f7f3eb] text-[#303841]/80 hover:bg-[#76abae]/20'
            }`}
          >
            {s.shortLabel}
          </button>
        ))}
      </div>

      {/* Live 3D Diorama Spotlight Status Strip */}
      <div className="flex items-center justify-between gap-2 border-b border-[#303841]/10 bg-[#76abae]/18 px-3.5 py-2 text-[12px]">
        <div className="flex min-w-0 items-center gap-1.5 font-extrabold text-[#1d4c4f]">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#ff5722]" aria-hidden="true" />
          <span className="truncate">
            {derivedTarget
              ? `Menyorot di Diorama: ${derivedTarget.label}`
              : 'Menampilkan seluruh diorama Nusantara Mini'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            playClick();
            onSpotlight(derivedTarget);
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#f7f3eb] px-2 py-1 text-[11px] font-extrabold text-[#303841] shadow-xs hover:bg-white"
          title="Arahkan ulang kamera 3D ke bagian ini"
        >
          <Crosshair className="h-3 w-3 text-[#c93a0c]" aria-hidden="true" />
          <span>Fokus</span>
        </button>
      </div>

      {/* Scrollable Slide Body */}
      <div className="flex-1 overflow-y-auto overscroll-contain bg-[#f7f3eb] p-3.5 sm:p-4">
        {/* SLIDE 0: INTRO */}
        {currentSlide.id === 'intro' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-[#76abae]/40 bg-gradient-to-br from-[#efe8dd] to-[#76abae]/20 p-4">
              <h3 className="text-lg font-black tracking-tight text-[#303841]">
                {currentSlide.title}
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#56626e]">
                Penjelasan ini tetap mengambang di layar sambil menunjuk langsung bagian-bagian pada
                diorama 3D sesuai materi yang sedang dibahas. Kamu tetap bisa memutar dan memperbesar
                peta 3D di sebelah!
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {slides.slice(1).map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToSlide(idx + 1)}
                  className="group flex flex-col justify-between rounded-xl border border-[#303841]/12 bg-[#efe8dd]/75 p-3 text-left transition-all hover:border-[#ff5722] hover:bg-[#efe8dd]"
                >
                  <div>
                    <span className="text-[10.5px] font-extrabold tracking-wider text-[#c93a0c] uppercase">
                      {s.badge}
                    </span>
                    <h4 className="mt-0.5 text-[13px] font-extrabold text-[#303841]">
                      {s.title}
                    </h4>
                  </div>
                  <span className="mt-2 text-[11.5px] font-extrabold text-[#2c5e61] group-hover:text-[#ff5722]">
                    Mulai bagian ini →
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* SLIDES 1–4: CHAPTERS */}
        {currentSlide.chapter && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-[#76abae]/35 bg-[#76abae]/15 p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-extrabold text-[#2c5e61]">
                    <span>{currentSlide.chapter.ikon}</span>
                    <span>{currentSlide.chapter.bab}</span>
                  </span>
                  <h3 className="mt-0.5 text-[16.5px] leading-snug font-black text-[#303841]">
                    {currentSlide.chapter.judul}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setStepByStep((prev) => {
                      const next = !prev;
                      if (next) setRevealedCount(Math.max(1, activePointIdx + 1));
                      return next;
                    });
                  }}
                  className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-xl px-2.5 text-[11px] font-extrabold transition-colors ${
                    stepByStep
                      ? 'bg-[#ff5722] text-white'
                      : 'bg-[#f7f3eb] text-[#303841] hover:bg-[#efe8dd]'
                  }`}
                >
                  {stepByStep ? (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{stepByStep ? 'Bertahap' : 'Semua Poin'}</span>
                </button>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-[#303841]/90">
                {currentSlide.chapter.ringkas}
              </p>
            </div>

            {currentSlide.chapter.id === 'bab2' && (
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#303841]/12 bg-[#efe8dd]/70 p-2">
                {['1. Produksi', '2. Distribusi', '3. Konsumsi'].map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      playClick();
                      setManualTarget(null);
                      setActivePointIdx(i);
                      if (stepByStep && revealedCount < i + 1) setRevealedCount(i + 1);
                    }}
                    className={`rounded-lg px-2 py-1.5 text-center text-[11.5px] font-black transition-colors ${
                      activePointIdx === i
                        ? 'bg-[#303841] text-[#efe8dd]'
                        : 'bg-[#f7f3eb] text-[#303841] hover:bg-[#76abae]/20'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-extrabold tracking-wide text-[#56626e] uppercase">
                  Klik bagian untuk menunjuk ke diorama ({activePointIdx + 1}/
                  {currentSlide.chapter.poinKunci.length})
                </p>
                {stepByStep && revealedCount < currentSlide.chapter.poinKunci.length && (
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setManualTarget(null);
                      const nextCount = Math.min(
                        currentSlide.chapter!.poinKunci.length,
                        revealedCount + 1
                      );
                      setRevealedCount(nextCount);
                      setActivePointIdx(nextCount - 1);
                    }}
                    className="rounded-lg bg-[#303841] px-2 py-1 text-[11px] font-extrabold text-[#efe8dd]"
                  >
                    + Poin Berikutnya
                  </button>
                )}
              </div>

              {currentSlide.chapter.poinKunci.map((p, idx) => {
                const isHidden = stepByStep && idx >= revealedCount;
                const isFocused = activePointIdx === idx && !manualTarget;
                const target = CHAPTER_SUBPOINT_TARGETS[currentSlide.chapter!.id]?.[idx];
                if (isHidden) {
                  return (
                    <button
                      key={p.judul}
                      type="button"
                      onClick={() => {
                        playClick();
                        setManualTarget(null);
                        setRevealedCount(idx + 1);
                        setActivePointIdx(idx);
                      }}
                      className="flex w-full items-center justify-between rounded-xl border border-dashed border-[#303841]/25 bg-[#efe8dd]/50 px-3 py-2.5 text-left text-[12px] font-bold text-[#56626e] hover:border-[#ff5722]"
                    >
                      <span>Bagian {idx + 1}: klik untuk menampilkan &amp; menunjuk peta</span>
                      <span className="font-extrabold text-[#c93a0c]">Buka</span>
                    </button>
                  );
                }

                return (
                  <div
                    key={p.judul}
                    onClick={() => {
                      playClick();
                      setManualTarget(null);
                      setActivePointIdx(idx);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(ev) => {
                      if (ev.key === 'Enter' || ev.key === ' ') {
                        ev.preventDefault();
                        playClick();
                        setManualTarget(null);
                        setActivePointIdx(idx);
                      }
                    }}
                    className={`cursor-pointer rounded-xl border p-3 transition-all ${
                      isFocused
                        ? 'border-[#ff5722] bg-[#efe8dd] shadow-xs'
                        : 'border-[#303841]/12 bg-[#efe8dd]/45 hover:bg-[#efe8dd]/80'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-black ${
                          isFocused
                            ? 'bg-[#ff5722] text-white'
                            : 'bg-[#303841]/12 text-[#303841]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-[13.5px] font-extrabold text-[#303841]">{p.judul}</h4>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-[#303841]/85">
                          {p.isi}
                        </p>
                        {target && (
                          <span
                            className={`mt-1.5 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                              isFocused
                                ? 'bg-[#ff5722]/15 text-[#c93a0c]'
                                : 'bg-[#76abae]/20 text-[#2c5e61]'
                            }`}
                          >
                            <MapPin className="h-3 w-3" aria-hidden="true" />
                            <span>{target.label}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Extra diorama pins for this chapter */}
            <div className="rounded-xl border border-[#303841]/12 bg-[#efe8dd]/70 p-2.5">
              <p className="mb-1.5 text-[11px] font-extrabold text-[#56626e]">
                Sorot lokasi terkait lainnya di peta 3D:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {currentSlide.chapter.contohPeta.map((ex) => {
                  const isManualActive = manualTarget?.id === ex.id && manualTarget?.type === ex.type;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        setManualTarget({ type: ex.type, id: ex.id, label: ex.label });
                      }}
                      className={`rounded-lg px-2.5 py-1.5 text-[11.5px] font-extrabold transition-colors ${
                        isManualActive
                          ? 'bg-[#ff5722] text-white'
                          : 'bg-[#76abae]/25 text-[#303841] hover:bg-[#76abae]/45'
                      }`}
                    >
                      📍 {ex.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 5: ADAPTATION MATRIX */}
        {currentSlide.id === 'tabel' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {ADAPTATION_TABLE.map((row, idx) => (
                <button
                  key={row.wilayah}
                  type="button"
                  onClick={() => {
                    playClick();
                    setManualTarget(null);
                    setActiveRegionIdx(idx);
                  }}
                  className={`rounded-xl px-2.5 py-1.5 text-[12px] font-extrabold transition-colors ${
                    idx === activeRegionIdx
                      ? 'bg-[#ff5722] text-white'
                      : 'bg-[#efe8dd] text-[#303841] hover:bg-[#76abae]/25'
                  }`}
                >
                  {row.ikon} {row.wilayah}
                </button>
              ))}
            </div>

            <div className="space-y-2.5 rounded-2xl border border-[#ff5722]/40 bg-[#efe8dd] p-3.5">
              <div>
                <span className="text-[10.5px] font-extrabold tracking-wider text-[#c93a0c] uppercase">
                  Sorotan Wilayah ({activeRegionIdx + 1}/{ADAPTATION_TABLE.length})
                </span>
                <h3 className="text-[16px] font-black text-[#303841]">
                  {activeRegion.ikon} {activeRegion.wilayah}
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-xl bg-[#f7f3eb] p-2.5">
                  <div className="text-[10.5px] font-extrabold text-[#56626e] uppercase">
                    Ketinggian &amp; Iklim
                  </div>
                  <div className="mt-0.5 text-[12.5px] font-extrabold text-[#303841]">
                    {activeRegion.ketinggian}
                  </div>
                  <div className="text-[12px] text-[#56626e]">{activeRegion.iklim}</div>
                </div>
                <div className="rounded-xl bg-[#f7f3eb] p-2.5">
                  <div className="text-[10.5px] font-extrabold text-[#56626e] uppercase">
                    Sumber Daya Alam
                  </div>
                  <div className="mt-0.5 text-[12.5px] leading-snug text-[#303841]">
                    {activeRegion.sda}
                  </div>
                </div>
                <div className="rounded-xl bg-[#f7f3eb] p-2.5">
                  <div className="text-[10.5px] font-extrabold text-[#56626e] uppercase">
                    Mata Pencaharian
                  </div>
                  <div className="mt-0.5 text-[12.5px] leading-snug font-bold text-[#2c5e61]">
                    {activeRegion.mataPencaharian}
                  </div>
                </div>
                <div className="rounded-xl bg-[#f7f3eb] p-2.5">
                  <div className="text-[10.5px] font-extrabold text-[#56626e] uppercase">
                    Adaptasi Warga
                  </div>
                  <div className="mt-0.5 text-[12.5px] leading-snug text-[#303841]">
                    {activeRegion.adaptasiRumah}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 6: GLOSSARY */}
        {currentSlide.id === 'glosarium' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2">
              {GLOSSARY.map((g, idx) => {
                const focused = activeTermIdx === idx;
                const target = GLOSSARY_TARGETS[idx];
                return (
                  <button
                    key={g.istilah}
                    type="button"
                    onClick={() => {
                      playClick();
                      setManualTarget(null);
                      setActiveTermIdx(idx);
                    }}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      focused
                        ? 'border-[#ff5722] bg-[#efe8dd] shadow-xs'
                        : 'border-[#303841]/12 bg-[#efe8dd]/55 hover:bg-[#efe8dd]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-[13.5px] font-extrabold text-[#2c5e61]">{g.istilah}</h4>
                      {target && (
                        <span className="shrink-0 text-[11px] font-bold text-[#c93a0c]">
                          📍 {target.label}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#303841]">{g.arti}</p>
                    <p className="mt-1 rounded-md bg-[#ff5722]/10 px-2 py-0.5 text-[11.5px] font-semibold text-[#c93a0c]">
                      Contoh: {g.contoh}
                    </p>
                  </button>
                );
              })}
            </div>

            {(onStartTour || onStartQuiz) && (
              <div className="flex flex-wrap gap-2 rounded-xl border border-[#76abae]/40 bg-[#76abae]/18 p-3">
                {onStartTour && (
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      onStartTour();
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#303841] px-3 py-2 text-xs font-extrabold text-[#efe8dd]"
                  >
                    <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tur Belajar</span>
                  </button>
                )}
                {onStartQuiz && (
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      onStartQuiz();
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#ff5722] px-3 py-2 text-xs font-extrabold text-white"
                  >
                    <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mulai Kuis</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Presenter / Teacher Script */}
        {showNotes && (
          <div className="mt-3 rounded-xl border border-[#303841]/15 bg-[#efe8dd] p-3">
            <div className="mb-1 flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-wider text-[#2c5e61] uppercase">
              <MessageSquareQuote className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Catatan Penjelasan Guru</span>
            </div>
            <p className="text-[12.5px] font-bold text-[#303841]">“{currentSlide.pemantik}”</p>
            <p className="mt-1 text-[12px] leading-relaxed text-[#56626e]">{currentSlide.tipsGuru}</p>
          </div>
        )}
      </div>

      {/* Bottom Slide Stepper */}
      <div className="flex items-center justify-between gap-2 border-t border-[#303841]/12 bg-[#efe8dd] px-3.5 py-2.5">
        <button
          type="button"
          disabled={slideIdx === 0}
          onClick={() => goToSlide(slideIdx - 1)}
          className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#f7f3eb] px-3 text-xs font-extrabold text-[#303841] shadow-xs transition-colors hover:bg-[#76abae]/25 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sebelumnya</span>
        </button>

        <div className="flex items-center gap-1" aria-label="Indikator slide">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => goToSlide(idx)}
              aria-label={`Ke ${s.shortLabel}`}
              className={`h-2 rounded-full transition-all ${
                idx === slideIdx
                  ? 'w-5 bg-[#ff5722]'
                  : 'w-2 bg-[#303841]/25 hover:bg-[#303841]/50'
              }`}
            />
          ))}
        </div>

        {slideIdx < totalSlides - 1 ? (
          <button
            type="button"
            onClick={() => goToSlide(slideIdx + 1)}
            className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#303841] px-3 text-xs font-extrabold text-[#efe8dd] shadow-xs transition-colors hover:bg-[#3f4a56]"
          >
            <span>Berikutnya</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              playClick();
              onClose();
            }}
            className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#ff5722] px-3 text-xs font-extrabold text-white shadow-xs transition-colors hover:brightness-95"
          >
            <span>Selesai</span>
          </button>
        )}
      </div>
    </aside>
  );
}
