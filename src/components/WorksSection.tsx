import { useState } from 'react';
import { ArrowUpRight, Compass, ExternalLink } from 'lucide-react';
import { PROJECTS } from '../data/landingContent';
import type { ProjectCaseStudy, WorkCategory } from '../types/landing';
import { playClick } from '../utils/soundEngine';

interface WorksSectionProps {
  onSelectProject: (project: ProjectCaseStudy) => void;
  onOpenDiorama: () => void;
}

const FILTER_TABS: { id: WorkCategory; label: string }[] = [
  { id: 'semua', label: 'Semua Karya' },
  { id: 'media-ajar', label: 'Media Ajar' },
  { id: 'eksperimen-web', label: 'Eksperimen Web' },
];

export function WorksSection({ onSelectProject, onOpenDiorama }: WorksSectionProps) {
  const [filter, setFilter] = useState<WorkCategory>('semua');

  const visibleProjects =
    filter === 'semua' ? PROJECTS : PROJECTS.filter((p) => p.category === filter);

  return (
    <section
      id="karya"
      className="mx-auto w-full max-w-[1440px] px-5 py-16 sm:px-8 sm:py-24"
    >
      <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="mb-2 text-xs font-semibold tracking-wide text-[var(--accent-ink)]">
            Karya &amp; Eksperimen Pilihan
          </p>
          <h2 className="text-balance font-display text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl">
            Perangkat ajar yang lahir dari rasa ingin tahu di ruang kelas
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Filter kategori karya"
          className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-[var(--line)] bg-[var(--surface)] p-1 md:self-auto"
        >
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  playClick();
                  setFilter(tab.id);
                }}
                className={`h-9 shrink-0 cursor-pointer whitespace-nowrap rounded-md px-3.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--disc)] ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--page)]'
                    : 'text-[var(--mute)] hover:text-[var(--ink)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visibleProjects.map((project, idx) => {
          const isWide = filter === 'semua' && project.featured && idx === 0;
          return (
            <article
              key={project.id}
              className={`group flex flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 transition-transform duration-200 hover:-translate-y-0.5 ${
                isWide ? 'md:col-span-2' : ''
              }`}
            >
              <div>
                <div className="mb-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--mute)]">
                  <span className="font-mono-num font-semibold text-[var(--ink)]">
                    {project.index}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{project.categoryLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{project.year}</span>
                </div>

                <div
                  className="mb-5 flex h-28 items-end justify-between rounded-xl border border-[var(--line)] p-4"
                  style={{
                    background: `radial-gradient(circle at 88% 24%, ${project.accentColor}26, transparent 58%), var(--field)`,
                  }}
                >
                  <span className="font-mono-num text-xs font-medium text-[var(--mute)]">
                    {project.tools.join(' · ')}
                  </span>
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: project.accentColor }}
                    aria-hidden="true"
                  />
                </div>

                <h3 className="text-balance font-display text-xl font-bold tracking-tight text-[var(--ink)] sm:text-2xl">
                  {project.title}
                </h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--mute)]">
                  {project.summary}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
                <span className="font-mono-num text-xs font-medium text-[var(--ink)]">
                  {project.outcomeMetric}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {project.id === 'diorama-nusantara' && (
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        onOpenDiorama();
                      }}
                      className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-4 text-xs font-semibold text-white transition-transform duration-150 hover:brightness-95 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Buka Diorama 3D</span>
                    </button>
                  )}
                  {project.externalUrl && (
                    <a
                      href={project.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => playClick()}
                      className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent)] px-4 text-xs font-semibold text-white transition-transform duration-150 hover:brightness-95 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{project.externalLabel ?? 'Buka Aplikasi'}</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      onSelectProject(project);
                    }}
                    className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold text-[var(--teal-ink)] transition-colors hover:bg-[var(--line)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--disc)]"
                  >
                    <span>Detail Karya</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
