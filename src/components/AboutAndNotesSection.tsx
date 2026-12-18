import { ArrowUpRight } from 'lucide-react';
import { CAPABILITIES, NOTES, PROOF_METRICS } from '../data/landingContent';
import type { EditorialNote } from '../types/landing';

interface AboutAndNotesSectionProps {
  onSelectNote: (note: EditorialNote) => void;
}

export function AboutAndNotesSection({ onSelectNote }: AboutAndNotesSectionProps) {
  return (
    <>
      {/* About & Proof Section */}
      <section
        id="tentang"
        className="border-t border-[var(--line)] bg-[var(--surface)]/65"
      >
        <div className="mx-auto w-full max-w-[1440px] px-5 py-16 sm:px-8 sm:py-24">
          {/* 4-column quantitative proof strip */}
          <div className="mb-16 grid grid-cols-1 gap-6 border-b border-[var(--line)] pb-14 sm:grid-cols-2 lg:grid-cols-4">
            {PROOF_METRICS.map((metric) => (
              <div key={metric.label} className="flex flex-col gap-1.5">
                <span className="font-mono-num text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
                  {metric.value}
                </span>
                <span className="font-display text-sm font-bold text-[var(--ink)]">
                  {metric.label}
                </span>
                <p className="mt-1 text-sm leading-relaxed text-[var(--mute)]">
                  {metric.context}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="mb-2 text-xs font-semibold tracking-wide text-[var(--accent-ink)]">
                Tentang &amp; Pendekatan
              </p>
              <h2 className="text-balance font-display text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl">
                Menggabungkan pedagogi kelas dengan eksperimen antarmuka web
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-[var(--mute)]">
                Sebagai seorang pendidik bergelar Sarjana Pendidikan (S.Pd), saya percaya media
                belajar terbaik bukan yang paling ramai animasinya, melainkan yang langsung
                menjawab rasa ingin tahu anak saat mereka menyentuh layar.
              </p>
              <p className="mt-3 text-[15px] leading-relaxed text-[var(--mute)]">
                Dari halaman perkenalan interaktif seperti{' '}
                <span className="font-editorial italic text-[var(--ink)]">tarik wajahku</span>{' '}
                hingga diorama bentang alam 3D, setiap karya dirancang ringan agar nyaman dibuka di
                ponsel siswa maupun proyektor kelas.
              </p>
            </div>

            <div className="divide-y divide-[var(--line)] border-y border-[var(--line)] lg:col-span-7">
              {CAPABILITIES.map((cap) => (
                <div
                  key={cap.index}
                  className="grid grid-cols-1 gap-3 py-6 sm:grid-cols-[56px_1fr]"
                >
                  <span className="font-mono-num text-sm font-semibold text-[var(--teal-ink)]">
                    {cap.index}.
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-bold tracking-tight text-[var(--ink)]">
                      {cap.title}
                    </h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--mute)]">
                      {cap.description}
                    </p>
                    <p className="mt-2 font-mono-num text-xs text-[var(--ink)]/80">
                      {cap.deliverable}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Notes / Editorial Writing Section */}
      <section
        id="catatan"
        className="mx-auto w-full max-w-[1440px] border-t border-[var(--line)] px-5 py-16 sm:px-8 sm:py-24"
      >
        <div className="mb-10 max-w-2xl">
          <p className="mb-2 text-xs font-semibold tracking-wide text-[var(--accent-ink)]">
            Catatan Lapangan
          </p>
          <h2 className="text-balance font-display text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl">
            Tulisan seputar belajar aktif, kode kreatif, dan keseharian mengajar
          </h2>
        </div>

        <div className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {NOTES.map((note) => (
            <div
              key={note.id}
              className="group flex flex-col justify-between gap-4 py-6 md:flex-row md:items-center md:gap-8"
            >
              <div className="min-w-0 flex-1">
                <div className="mb-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--mute)]">
                  <span className="font-mono-num font-semibold text-[var(--ink)]">
                    {note.index}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{note.topic}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{note.date}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{note.readTime}</span>
                </div>
                <h3 className="text-balance font-display text-lg font-bold tracking-tight text-[var(--ink)] sm:text-xl">
                  {note.title}
                </h3>
                <p className="mt-1.5 max-w-3xl text-[15px] leading-relaxed text-[var(--mute)]">
                  {note.excerpt}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onSelectNote(note)}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 self-start whitespace-nowrap rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--ink)] transition-colors duration-150 hover:border-[var(--ink)] md:self-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--disc)]"
              >
                <span>Baca Catatan</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
