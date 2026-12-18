import { Compass, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { PROFILE } from '../data/landingContent';
import { playClick } from '../utils/soundEngine';

interface NavbarProps {
  dark: boolean;
  onToggleTheme: () => void;
  muted: boolean;
  onToggleMute: () => void;
  activeSection: string;
  onOpenDiorama: () => void;
}

const NAV_ITEMS = [
  { id: 'karya', label: 'Karya' },
  { id: 'tentang', label: 'Tentang' },
  { id: 'catatan', label: 'Catatan' },
  { id: 'kontak', label: 'Kontak' },
] as const;

export function Navbar({
  dark,
  onToggleTheme,
  muted,
  onToggleMute,
  activeSection,
  onOpenDiorama,
}: NavbarProps) {
  return (
    <header className="relative z-40 mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-5 pt-4 sm:gap-8 sm:px-8 sm:pt-6">
      <a
        href="#hero"
        className="flex shrink-0 items-center gap-2.5 whitespace-nowrap font-display text-[15px] font-bold tracking-tight text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--disc)]"
      >
        <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-[var(--disc)]">
          <img
            src="/assets/character/avatar-head.png"
            alt="Potret mini Muhamad Afif Nuruddin"
            className="h-full w-full object-cover object-top scale-110 select-none"
          />
        </span>
        <span>{PROFILE.handle}</span>
      </a>

      <nav
        aria-label="Navigasi utama"
        className="hidden items-center gap-7 md:flex"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={() => playClick()}
              className={`shrink-0 whitespace-nowrap py-2 text-[13px] font-semibold tracking-tight transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--disc)] ${
                isActive
                  ? 'text-[var(--ink)] underline decoration-[var(--sun)] decoration-2 underline-offset-6'
                  : 'text-[var(--mute)] hover:text-[var(--ink)] hover:underline hover:decoration-[var(--line)] hover:underline-offset-6'
              }`}
            >
              {item.label}
            </a>
          );
        })}
      </nav>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => {
            playClick();
            onOpenDiorama();
          }}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 text-xs font-bold tracking-tight text-[var(--ink)] transition-colors hover:border-[var(--ink)] md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <Compass className="h-3.5 w-3.5 text-[var(--accent-ink)]" aria-hidden="true" />
          <span>Diorama 3D</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-pressed={muted}
          aria-label={muted ? 'Aktifkan suara dan musik latar' : 'Bisukan suara dan musik latar'}
          title={muted ? 'Suara dibisukan — klik untuk menyalakan' : 'Suara aktif — klik untuk membisukan'}
          className={`inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-xs font-bold tracking-tight transition-colors duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--disc)] ${
            muted
              ? 'border-[var(--line)] bg-[var(--surface)] text-[var(--mute)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
              : 'border-[var(--disc)]/50 bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)]'
          }`}
        >
          {muted ? (
            <VolumeX className="h-3.5 w-3.5 text-[var(--accent-ink)]" aria-hidden="true" />
          ) : (
            <Volume2 className="h-3.5 w-3.5 text-[var(--teal-ink)]" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{muted ? 'Bisu' : 'Suara'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playClick();
            onToggleTheme();
          }}
          aria-pressed={dark}
          aria-label={dark ? 'Ubah ke mode terang' : 'Ubah ke mode gelap'}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[var(--line)] bg-[var(--sun)] px-3.5 text-xs font-bold tracking-tight text-[#303841] transition-transform duration-150 hover:brightness-95 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          {dark ? <Sun className="h-3.5 w-3.5" aria-hidden="true" /> : <Moon className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>{dark ? 'Terang' : 'Gelap'}</span>
        </button>
      </div>
    </header>
  );
}
