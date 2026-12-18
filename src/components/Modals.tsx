import { useEffect } from 'react';
import { Compass, ExternalLink, X } from 'lucide-react';
import type { EditorialNote, ProjectCaseStudy } from '../types/landing';

interface WorkModalProps {
  project: ProjectCaseStudy | null;
  onClose: () => void;
  onOpenDiorama?: () => void;
}

export function WorkModal({ project, onClose, onOpenDiorama }: WorkModalProps) {
  useEffect(() => {
    if (!project) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="work-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--page)] p-6 text-[var(--ink)] shadow-xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-5">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--mute)]">
              <span className="font-mono-num font-semibold text-[var(--ink)]">{project.index}</span>
              <span aria-hidden="true">·</span>
              <span>{project.categoryLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{project.year}</span>
            </div>
            <h3
              id="work-modal-title"
              className="text-balance font-display text-2xl font-extrabold tracking-tight sm:text-3xl"
            >
              {project.title}
            </h3>
            <p className="mt-1 text-sm text-[var(--mute)]">{project.role}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail karya"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] transition-colors hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--disc)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          <div>
            <h4 className="mb-1.5 text-xs font-semibold tracking-wide text-[var(--accent-ink)] uppercase">
              Latar Belakang Kelas
            </h4>
            <p className="text-[15px] leading-relaxed text-[var(--mute)]">{project.context}</p>
          </div>

          <div>
            <h4 className="mb-1.5 text-xs font-semibold tracking-wide text-[var(--accent-ink)] uppercase">
              Pendekatan &amp; Solusi
            </h4>
            <p className="text-[15px] leading-relaxed text-[var(--mute)]">{project.solution}</p>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
            <h4 className="mb-3 text-xs font-semibold tracking-wide text-[var(--ink)] uppercase">
              Poin Utama di Lapangan
            </h4>
            <ul className="space-y-2 text-sm text-[var(--mute)]">
              {project.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="font-mono-num font-semibold text-[var(--accent-ink)]">→</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-5 text-xs">
            <span className="font-mono-num text-[var(--mute)]">
              Perangkat: {project.tools.join(' · ')}
            </span>
            <span className="font-mono-num font-semibold text-[var(--ink)]">
              {project.outcomeMetric}
            </span>
          </div>

          {project.id === 'diorama-nusantara' && onOpenDiorama && (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onOpenDiorama}
                className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-[var(--accent)] px-5 text-xs font-semibold tracking-tight text-white transition-transform duration-150 hover:brightness-95 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Buka Diorama Bentang Alam 3D →</span>
              </button>
            </div>
          )}
          {project.externalUrl && (
            <div className="flex justify-end pt-1">
              <a
                href={project.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[var(--accent)] px-5 text-xs font-semibold tracking-tight text-white transition-transform duration-150 hover:brightness-95 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>{project.externalLabel ?? 'Buka Aplikasi'} →</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface NoteModalProps {
  note: EditorialNote | null;
  onClose: () => void;
}

export function NoteModal({ note, onClose }: NoteModalProps) {
  useEffect(() => {
    if (!note) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [note, onClose]);

  if (!note) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--page)] p-6 text-[var(--ink)] shadow-xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-5">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--mute)]">
              <span className="font-mono-num font-semibold text-[var(--ink)]">{note.index}</span>
              <span aria-hidden="true">·</span>
              <span>{note.topic}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{note.date}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{note.readTime}</span>
            </div>
            <h3
              id="note-modal-title"
              className="text-balance font-display text-2xl font-extrabold tracking-tight sm:text-3xl"
            >
              {note.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup catatan"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] transition-colors hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--disc)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 space-y-4">
          {note.paragraphs.map((p) => (
            <p key={p.slice(0, 24)} className="text-[15px] leading-[1.75] text-[var(--mute)]">
              {p}
            </p>
          ))}

          <div className="mt-6 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
            <span className="mb-1 block text-xs font-semibold tracking-wide text-[var(--accent-ink)] uppercase">
              Inti Catatan
            </span>
            <p className="font-editorial text-lg italic text-[var(--ink)]">{note.takeaway}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
