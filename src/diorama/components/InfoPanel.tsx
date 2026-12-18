import type { RefObject } from 'react';
import { ACTIVITIES, GROUPS, RELATED } from '../data/curriculum';
import type { SelectedItem } from '../types';

interface InfoPanelProps {
  selected: SelectedItem | null;
  isOpen: boolean;
  miniCanvasRef: RefObject<HTMLCanvasElement | null>;
  onClose: () => void;
  onSpeak: (text: string) => void;
  onOpenItem: (type: 'land' | 'act', id: string) => void;
}

export function InfoPanel({
  selected,
  isOpen,
  miniCanvasRef,
  onClose,
  onSpeak,
  onOpenItem,
}: InfoPanelProps) {
  if (!isOpen || !selected) return null;

  const { type, item } = selected;
  const g = GROUPS.find((gr) => gr.id === item.grup);

  const handleSpeak = () => {
    if (type === 'act') {
      onSpeak(
        `${item.nama}. ${item.info} Hubungan dengan alam: ${item.hubungan}. Rantai ekonomi: produksi ${item.rantaiEkonomi.produksi}, distribusi ${item.rantaiEkonomi.distribusi}, konsumsi ${item.rantaiEkonomi.konsumsi}. Tahukah kamu? ${item.fakta}`
      );
    } else {
      onSpeak(
        `${item.nama}. Ketinggian ${item.ketinggian}. ${item.info} Hubungan alam dan pekerjaan: ${item.hubungan} Adaptasi masyarakat: ${item.adaptasi}`
      );
    }
  };

  return (
    <aside
      id="panel"
      aria-live="polite"
      className="box fixed right-3 top-[calc(116px+var(--safe-t))] bottom-[calc(88px+var(--safe-b))] z-5 w-[390px] max-w-full overflow-y-auto overscroll-contain p-4 max-md:right-0 max-md:bottom-0 max-md:left-0 max-md:top-auto max-md:h-[60vh] max-md:w-auto max-md:rounded-t-[24px] max-md:rounded-b-none max-md:pb-[calc(20px+var(--safe-b))]"
    >
      <div className="mb-2.5 flex items-center gap-2.5">
        <div className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-2xl bg-[#76abae]/25 text-[30px]">
          {item.ikon}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[19px] leading-tight font-extrabold text-[#303841]">{item.nama}</h2>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {type === 'act' ? (
              <>
                <span className="rounded-full bg-[#76abae]/25 px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#303841]">
                  {g?.nama || item.grup}
                </span>
                <span className="rounded-full bg-[#ff5722]/15 px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#c93a0c]">
                  {item.jenis}
                </span>
              </>
            ) : (
              <>
                <span className="rounded-full bg-[#76abae]/25 px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#303841]">
                  {item.jenis}
                </span>
                <span className="rounded-full bg-[#ff5722]/15 px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#c93a0c]">
                  {item.ketinggian}
                </span>
              </>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panel"
          className="h-10 w-10 flex-none self-start rounded-full bg-[#e1d9cb] font-black text-[#303841] transition-colors hover:bg-[#d5ccbc]"
        >
          ✕
        </button>
      </div>

      <canvas
        id="mini"
        ref={miniCanvasRef}
        width={480}
        height={270}
        className="block aspect-video w-full rounded-2xl bg-[#76abae]/30 max-md:max-h-[20vh] max-md:object-cover"
      />
      <div className="mt-1 mb-2 text-center text-[11px] text-[#56626e]">
        Tayangan langsung 3D dari diorama
      </div>

      {type === 'act' ? (
        <div className="space-y-3 text-[14px] leading-relaxed text-[#303841]">
          <div>
            <h3 className="text-[13px] font-extrabold text-[#2c5e61]">👥 Siapa pelakunya?</h3>
            <p>{item.pelaku}</p>
          </div>
          <div>
            <h3 className="text-[13px] font-extrabold text-[#2c5e61]">🔎 Apa yang dilakukan?</h3>
            <p>{item.info}</p>
          </div>
          <div>
            <h3 className="text-[13px] font-extrabold text-[#2c5e61]">🧭 Hubungannya dengan alam</h3>
            <p>{item.hubungan}</p>
          </div>

          <div className="rounded-2xl bg-[#f7f3eb] p-3">
            <h3 className="mb-1.5 text-[13px] font-extrabold text-[#303841]">🔄 Rantai Kegiatan Ekonomi</h3>
            <ul className="space-y-1 text-[13px]">
              <li>
                <b>Produksi:</b> {item.rantaiEkonomi.produksi}
              </li>
              <li>
                <b>Distribusi:</b> {item.rantaiEkonomi.distribusi}
              </li>
              <li>
                <b>Konsumsi:</b> {item.rantaiEkonomi.konsumsi}
              </li>
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-2 rounded-2xl bg-[#76abae]/15 p-3 text-[13px]">
            <h3 className="text-[13px] font-extrabold text-[#2c5e61]">⚙️ Teknologi yang Digunakan</h3>
            <p>
              <b>Tradisional:</b> {item.teknologi.tradisional}
            </p>
            <p>
              <b>Modern:</b> {item.teknologi.modern}
            </p>
          </div>

          <div className="rounded-2xl bg-[#e5ddd0]/80 p-3 text-[13px]">
            <h3 className="mb-1 text-[13px] font-extrabold text-[#303841]">🌿 Dampak &amp; Pelestarian</h3>
            <p>{item.dampakLingkungan}</p>
          </div>

          <div className="rounded-2xl bg-[#ff5722]/12 p-3 text-[13.5px]">
            <h3 className="mb-1 text-[13px] font-extrabold text-[#c93a0c]">💡 Tahukah kamu?</h3>
            <p>{item.fakta}</p>
          </div>
        </div>
      ) : (
        <div className="space-y-3 text-[14px] leading-relaxed text-[#303841]">
          <p>{item.info}</p>
          <div className="grid grid-cols-1 gap-2 rounded-2xl bg-[#f7f3eb] p-3 text-[13px]">
            <div>
              <b>🌡️ Iklim &amp; Cuaca:</b> {item.iklim}
            </div>
            <div>
              <b>🪵 Sumber Daya Alam:</b> {item.sda.join(', ')}
            </div>
            <div>
              <b>🇮🇩 Contoh di Indonesia:</b> {item.contohIndonesia.join('; ')}
            </div>
          </div>

          <div>
            <h3 className="mb-1 text-[13px] font-extrabold text-[#2c5e61]">📌 Ciri-ciri Utama</h3>
            <ul className="list-disc space-y-1 pl-5">
              {item.ciri.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-1 text-[13px] font-extrabold text-[#2c5e61]">🧭 Hubungan Alam dan Pekerjaan</h3>
            <p>{item.hubungan}</p>
          </div>

          <div className="rounded-2xl bg-[#ff5722]/12 p-3 text-[13.5px]">
            <h3 className="mb-1 text-[13px] font-extrabold text-[#c93a0c]">🏡 Adaptasi Masyarakat</h3>
            <p>{item.adaptasi}</p>
          </div>

          <div>
            <h3 className="mb-1.5 text-[13px] font-extrabold text-[#2c5e61]">💼 Lihat Kegiatan Ekonomi di Sini</h3>
            <div className="grid grid-cols-2 gap-1.5">
              {(RELATED[item.id] || []).map((actId) => {
                const a = ACTIVITIES.find((x) => x.id === actId);
                if (!a) return null;
                return (
                  <button
                    key={actId}
                    type="button"
                    onClick={() => onOpenItem('act', actId)}
                    className="flex items-center gap-1.5 rounded-xl bg-[#f7f3eb] px-2.5 py-2 text-left text-[12.5px] font-extrabold text-[#303841] transition-colors hover:bg-[#76abae]/25"
                  >
                    <span>{a.ikon}</span>
                    <span className="truncate">{a.nama}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={handleSpeak} className="btn alt flex-1">
          🔊 Bacakan
        </button>
        {type === 'act' && (
          <button
            type="button"
            onClick={() => {
              const idx = ACTIVITIES.findIndex((a) => a.id === item.id);
              const next = ACTIVITIES[(idx + 1) % ACTIVITIES.length];
              onOpenItem('act', next.id);
            }}
            className="btn ghost flex-1"
          >
            Kegiatan berikutnya ➜
          </button>
        )}
      </div>
    </aside>
  );
}
