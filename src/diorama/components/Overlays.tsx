import { useRef } from 'react';
import type { ARMode, DisasterType, RenderOptions } from '../types';

interface LayersPanelProps {
  open: boolean;
  opts: RenderOptions;
  onToggleOpt: (key: keyof RenderOptions, checked: boolean) => void;
  onDownloadGLB: () => void;
}

export function LayersPanel({ open, opts, onToggleOpt, onDownloadGLB }: LayersPanelProps) {
  if (!open) return null;
  return (
    <div
      id="layers"
      className="box fixed top-[calc(112px+var(--safe-t))] right-[60px] z-6 flex flex-col gap-2.5 px-4 py-3.5 text-[14px] font-bold text-[#303841] max-md:top-[calc(58px+var(--safe-t))] max-md:right-2.5"
    >
      <h2 className="text-[15px] font-extrabold">Tampilan peta</h2>
      <label className="flex cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          checked={opts.label}
          onChange={(e) => onToggleOpt('label', e.target.checked)}
          className="h-5 w-5 accent-[#ff5722]"
        />
        <span>Nama bentang alam</span>
      </label>
      <label className="flex cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          checked={opts.spot}
          onChange={(e) => onToggleOpt('spot', e.target.checked)}
          className="h-5 w-5 accent-[#ff5722]"
        />
        <span>Titik kegiatan ekonomi</span>
      </label>
      <label className="flex cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          checked={opts.contour}
          onChange={(e) => onToggleOpt('contour', e.target.checked)}
          className="h-5 w-5 accent-[#ff5722]"
        />
        <span>Garis kontur</span>
      </label>
      <label className="flex cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          checked={opts.elev}
          onChange={(e) => onToggleOpt('elev', e.target.checked)}
          className="h-5 w-5 accent-[#ff5722]"
        />
        <span>Warna ketinggian</span>
      </label>
      <button type="button" onClick={onDownloadGLB} className="btn ghost">
        ⬇️ Unduh model 3D (GLB)
      </button>
    </div>
  );
}

export function ElevationLegend({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div
      id="legend"
      className="box fixed bottom-[calc(90px+var(--safe-b))] left-2.5 z-3 w-[180px] px-3.5 py-2.5 text-xs text-[#303841]"
    >
      <b>Ketinggian</b>
      <div
        className="mt-1.5 mb-0.5 h-3 rounded-lg"
        style={{
          background:
            'linear-gradient(90deg,#f2ede6,#8c5738,#d99147,#f5db73,#9ecc5c,#5ca84d,#9ed4d9,#144073)',
        }}
      />
      <div className="flex justify-between font-extrabold">
        <span>Gunung</span>
        <span>Laut dalam</span>
      </div>
      <small className="mt-1 block leading-snug text-[#56626e]">
        Skala ilustrasi. Garis kontur menghubungkan tempat yang sama tinggi.
      </small>
    </div>
  );
}

interface ARBarProps {
  arMode: ARMode;
  message: string;
  placeLabel: string;
  size: number;
  sizeLabel: string;
  onPlaceToggle: () => void;
  onAction: (action: 'smaller' | 'bigger' | 'left' | 'right' | 'up' | 'down') => void;
  onSelectSize: (size: number) => void;
  onPickPhoto: (file: File) => void;
  onTryCamera: () => void;
  onExit: () => void;
}

export function ARBar({
  arMode,
  message,
  placeLabel,
  size,
  sizeLabel,
  onPlaceToggle,
  onAction,
  onSelectSize,
  onPickPhoto,
  onTryCamera,
  onExit,
}: ARBarProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  if (!arMode) return null;
  const sizes = [
    { val: 0.35, label: 'Buku' },
    { val: 0.6, label: 'Meja' },
    { val: 1.2, label: 'Meja besar' },
    { val: 2.5, label: 'Lantai' },
  ];
  return (
    <div
      id="arbar"
      className="pointer-events-none fixed right-2 bottom-[calc(10px+var(--safe-b))] left-2 z-3 flex flex-col items-center gap-2"
    >
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPickPhoto(f);
          e.target.value = '';
        }}
      />
      <div
        id="armsg"
        className="pointer-events-auto max-w-[540px] rounded-2xl bg-[#303841]/90 px-4 py-2 text-center text-[13px] font-bold text-[#efe8dd]"
      >
        {message}
      </div>
      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
        <button id="arPlace" type="button" onClick={onPlaceToggle} className="btn xronly">
          {placeLabel}
        </button>
        {arMode !== 'xr' && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="btn alt"
            title="Ambil foto meja/ruangan atau pilih gambar latar AR"
          >
            📸 Foto Meja
          </button>
        )}
        {arMode === 'backdrop' && (
          <button
            type="button"
            onClick={onTryCamera}
            className="btn ghost"
            title="Coba aktifkan kamera langsung"
          >
            📷 Kamera
          </button>
        )}
        <button type="button" onClick={() => onAction('smaller')} aria-label="Perkecil diorama" className="ar-tool-btn">
          －
        </button>
        <button type="button" onClick={() => onAction('bigger')} aria-label="Perbesar diorama" className="ar-tool-btn">
          ＋
        </button>
        <button type="button" onClick={() => onAction('left')} aria-label="Putar kiri" className="ar-tool-btn">
          ⟲
        </button>
        <button type="button" onClick={() => onAction('right')} aria-label="Putar kanan" className="ar-tool-btn">
          ⟳
        </button>
        <button
          type="button"
          onClick={() => onAction('up')}
          aria-label="Miringkan ke atas"
          className="ar-tool-btn camonly"
        >
          ⤒
        </button>
        <button
          type="button"
          onClick={() => onAction('down')}
          aria-label="Miringkan ke bawah"
          className="ar-tool-btn camonly"
        >
          ⤓
        </button>
        <button type="button" onClick={onExit} className="btn danger">
          ✕ Keluar AR
        </button>
      </div>
      <div className="xronly pointer-events-auto flex flex-wrap items-center justify-center gap-2">
        {sizes.map((s) => (
          <button
            key={s.val}
            type="button"
            onClick={() => onSelectSize(s.val)}
            className={`h-9 rounded-full px-3 text-[13px] font-extrabold ${
              Math.abs(s.val - size) < 0.01 ? 'bg-[#ff5722] text-white' : 'bg-[#efe8dd]/95 text-[#303841]'
            }`}
          >
            {s.label}
          </button>
        ))}
        <span id="arSize" className="rounded-full bg-[#efe8dd]/95 px-3 py-1.5 text-[13px] font-extrabold text-[#303841]">
          {sizeLabel}
        </span>
      </div>
    </div>
  );
}

interface StartModalProps {
  visible: boolean;
  ready: boolean;
  errorMsg: string | null;
  onExplore: () => void;
  onTour: () => void;
  onMateri: () => void;
  onAR: () => void;
  onBackHome: () => void;
}

export function StartModal({
  visible,
  ready,
  errorMsg,
  onExplore,
  onTour,
  onMateri,
  onAR,
  onBackHome,
}: StartModalProps) {
  if (!visible) return null;
  return (
    <div id="start" className="fixed inset-0 z-10 flex items-center justify-center bg-[#303841]/45 p-4">
      <div className="box max-h-full w-full max-w-[540px] overflow-y-auto p-6 text-center text-[#303841]">
        <div className="text-[50px]">🏝️</div>
        <h2 className="mt-1 mb-2.5 text-[21px] leading-snug font-extrabold text-[#303841]">
          Mengenal Bentang Alam dan Kegiatan Ekonomi Masyarakat Indonesia
        </h2>
        <p className="mb-3.5 text-[14.5px] leading-relaxed">
          Media belajar IPAS 3D. Putar pulau mini, ketuk bentang alam atau warga bekerja, pelajari rantai ekonomi, dan uji pemahamanmu.
        </p>
        {!ready && (
          <p className="mb-3 text-sm font-bold text-[#56626e]">
            {errorMsg ? `⚠️ ${errorMsg}` : '⏳ Sedang menyusun diorama…'}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button type="button" disabled={!ready} onClick={onExplore} className="btn">
            🧭 Mulai Jelajah
          </button>
          <button type="button" disabled={!ready} onClick={onTour} className="btn alt">
            🎓 Belajar Terpandu
          </button>
          <button type="button" disabled={!ready} onClick={onMateri} className="btn ghost">
            📚 Baca Materi
          </button>
          <button type="button" disabled={!ready} onClick={onAR} className="btn warm">
            📱 Mulai AR
          </button>
        </div>
        <button
          type="button"
          onClick={onBackHome}
          className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#56626e] transition-colors hover:text-[#303841]"
        >
          <span>←</span>
          <span>Kembali ke Beranda</span>
        </button>
      </div>
    </div>
  );
}

interface ARChoiceModalProps {
  open: boolean;
  why: string;
  cameraAvailable: boolean;
  xrSupported: boolean;
  inAppOrFramed: boolean;
  detail: string;
  onStartXR: () => void;
  onStartCamera: () => void;
  onStartBackdrop: () => void;
  onCopyLink: () => void;
  onClose: () => void;
}

export function ARChoiceModal({
  open,
  why,
  cameraAvailable,
  xrSupported,
  inAppOrFramed,
  detail,
  onStartXR,
  onStartCamera,
  onStartBackdrop,
  onCopyLink,
  onClose,
}: ARChoiceModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-[#303841]/45 p-4" onClick={onClose}>
      <div
        className="box max-h-full w-full max-w-[520px] overflow-y-auto p-6 text-center text-[#303841]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-[50px]">📱</div>
        <h2 className="mt-1 mb-2.5 text-[21px] font-extrabold text-[#303841]">Pilih cara melihat AR</h2>
        {why && <p className="mb-3 text-[14px] leading-relaxed text-[#45505b]">{why}</p>}
        <div className="flex flex-col gap-2.5">
          {xrSupported && (
            <button type="button" onClick={onStartXR} className="btn warm">
              🎯 AR Penuh: letakkan di meja/lantai
            </button>
          )}
          <button type="button" onClick={onStartCamera} className="btn">
            📷 AR Kamera Langsung
          </button>
          <small className="text-xs leading-snug text-[#56626e]">
            {cameraAvailable
              ? 'Diorama melayang di atas kamera langsung (mendukung sensor gerak ponsel). Jika kamera diblokir aplikasi, otomatis beralih ke AR Foto Meja.'
              : 'Mencoba akses kamera langsung; jika dibatasi aplikasi/perangkat, otomatis beralih ke mode AR Foto Meja.'}
          </small>
          <button type="button" onClick={onStartBackdrop} className="btn alt">
            🖼️ AR Foto Meja / Tanpa Kamera
          </button>
          <small className="text-xs leading-snug text-[#56626e]">
            Berjalan di semua browser &amp; aplikasi (WhatsApp, TikTok, Instagram, desktop). Potret meja belajarmu atau pakai latar meja virtual.
          </small>
          {inAppOrFramed && (
            <button type="button" onClick={onCopyLink} className="btn ghost">
              🔗 Salin Tautan (Buka di Chrome / Safari)
            </button>
          )}
          <button type="button" onClick={onClose} className="btn ghost">
            Kembali ke peta 3D
          </button>
          <small className="text-xs leading-snug text-[#56626e]">Pemeriksaan: {detail}</small>
        </div>
      </div>
    </div>
  );
}

interface HelpModalProps {
  open: boolean;
  onResetStars: () => void;
  onClose: () => void;
}

export function HelpModal({ open, onResetStars, onClose }: HelpModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-[#303841]/45 p-4" onClick={onClose}>
      <div
        className="box max-h-full w-full max-w-[520px] overflow-y-auto p-6 text-center text-[#303841]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-3 text-[21px] font-extrabold text-[#303841]">Cara bermain &amp; belajar</h2>
        <p className="mb-3 text-[14.5px] leading-relaxed">
          🖐️ <b>Geser satu jari</b> untuk memutar peta.
          <br />
          🤏 <b>Cubit</b> untuk memperbesar atau memperkecil.
          <br />
          ✌️ <b>Geser dua jari</b> untuk memindahkan peta.
          <br />
          👆 <b>Ketuk gambar kecil, nama, atau tanah</b> untuk membaca informasi.
          <br />
          🖱️ Di laptop: seret, gulir roda tetikus, klik kanan untuk menggeser.
        </p>
        <p className="mb-4 text-xs leading-relaxed text-[#56626e]">
          Wilayah dan nama tempat pada diorama adalah rekaan edukatif untuk belajar IPAS. Skala ketinggian dan ukuran objek diperbesar agar mudah diamati.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" onClick={onResetStars} className="btn ghost">
            Hapus bintang saya
          </button>
          <button type="button" onClick={onClose} className="btn">
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}

interface DisasterControlsProps {
  active: DisasterType | null;
  progress: number;
  visible: boolean;
  onSelect: (type: DisasterType | null) => void;
}

export function DisasterControls({ active, progress, visible, onSelect }: DisasterControlsProps) {
  if (!visible) return null;
  const items: { id: DisasterType | null; icon: string; label: string; activeBg: string }[] = [
    { id: null, icon: '☀️', label: 'Keadaan Normal', activeBg: 'bg-[#2e7d32] text-white' },
    { id: 'erupsi', icon: '🌋', label: 'Gunung Meletus', activeBg: 'bg-[#d84315] text-white' },
    { id: 'banjir', icon: '🌊', label: 'Banjir', activeBg: 'bg-[#1976d2] text-white' },
    { id: 'tsunami', icon: '🌀', label: 'Tsunami', activeBg: 'bg-[#00796b] text-white' },
  ];

  return (
    <div
      id="disaster-dock"
      aria-label="Simulasi Bencana Alam"
      className="pointer-events-auto fixed left-2.5 top-[calc(118px+var(--safe-t))] z-4 flex flex-col gap-1.5"
    >
      {items.map((item) => {
        const isActive = active === item.id;
        return (
          <button
            key={item.id ?? 'normal'}
            type="button"
            onClick={() => onSelect(item.id)}
            aria-pressed={isActive}
            title={
              item.id === null
                ? 'Kembalikan diorama ke keadaan normal'
                : isActive
                ? `Hentikan simulasi ${item.label}`
                : `Mulai simulasi ${item.label}`
            }
            className={`group flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left text-[11px] font-bold shadow-[0_6px_18px_rgba(48,56,65,0.18)] backdrop-blur-md transition-all duration-200 hover:scale-[1.03] active:scale-95 ${
              isActive
                ? `${item.activeBg} ring-2 ring-white/80`
                : 'bg-[#efe8dd]/94 text-[#303841] hover:bg-[#f8f3eb]'
            }`}
          >
            <span className="text-sm leading-none">{item.icon}</span>
            <span className="whitespace-nowrap">{item.label}</span>
            {isActive && item.id !== null && (
              <span className="ml-0.5 rounded-full bg-black/20 px-1 py-0.5 font-mono-num text-[9px] leading-none">
                {Math.round(progress * 100)}%
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
