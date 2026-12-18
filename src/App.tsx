import { useCallback, useEffect, useState } from 'react';
import { AboutAndNotesSection } from './components/AboutAndNotesSection';
import { ContactAndFooter } from './components/ContactAndFooter';
import { HeroStage } from './components/HeroStage';
import { NoteModal, WorkModal } from './components/Modals';
import { Navbar } from './components/Navbar';
import { PressStrip } from './components/PressStrip';
import { WorksSection } from './components/WorksSection';
import { DioramaApp } from './diorama/DioramaApp';
import type { EditorialNote, ProjectCaseStudy } from './types/landing';
import { getInitialSoundMuted, playClick, setSoundMuted } from './utils/soundEngine';

function getInitialDark(): boolean {
  try {
    const saved = localStorage.getItem('wajah-theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Ignore storage access errors
  }
  return typeof window !== 'undefined'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false;
}

export default function App() {
  const [dark, setDark] = useState<boolean>(getInitialDark);
  const [muted, setMuted] = useState<boolean>(getInitialSoundMuted);
  const [view, setView] = useState<'home' | 'diorama'>('home');
  const [activeSection, setActiveSection] = useState<string>('karya');
  const [selectedProject, setSelectedProject] = useState<ProjectCaseStudy | null>(null);
  const [selectedNote, setSelectedNote] = useState<EditorialNote | null>(null);

  useEffect(() => {
    setSoundMuted(muted);
  }, [muted]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      setSoundMuted(next);
      if (!next) playClick();
      return next;
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', dark);
    root.dataset.theme = dark ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#303841' : '#efe8dd');
    try {
      localStorage.setItem('wajah-theme', dark ? 'dark' : 'light');
    } catch {
      // Ignore storage access errors
    }
  }, [dark]);

  useEffect(() => {
    if (window.location.hash === '#diorama') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    const onPopState = (ev: PopStateEvent) => {
      const state = ev.state as { view?: string } | null;
      setView(state?.view === 'diorama' ? 'diorama' : 'home');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (view !== 'home') return;
    const sectionIds = ['karya', 'tentang', 'catatan', 'kontak'];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-35% 0px -50% 0px' }
    );

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [view]);

  const openDiorama = useCallback(() => {
    setSelectedProject(null);
    setSelectedNote(null);
    try {
      window.history.pushState({ view: 'diorama' }, '', '');
    } catch {
      // Ignore history API restrictions
    }
    setView('diorama');
  }, []);

  const closeDiorama = useCallback(() => {
    setView('home');
    try {
      if ((window.history.state as { view?: string } | null)?.view === 'diorama') {
        window.history.replaceState({ view: 'home' }, '', window.location.pathname + window.location.search);
      }
    } catch {
      // Ignore history API restrictions
    }
  }, []);

  if (view === 'diorama') {
    return <DioramaApp onBackHome={closeDiorama} muted={muted} onToggleMute={toggleMute} />;
  }

  return (
    <div className="flex min-h-svh flex-col bg-[var(--page)] text-[var(--ink)]">
      <Navbar
        dark={dark}
        onToggleTheme={() => setDark((prev) => !prev)}
        muted={muted}
        onToggleMute={toggleMute}
        activeSection={activeSection}
        onOpenDiorama={openDiorama}
      />

      <main className="flex-1">
        <HeroStage onOpenDiorama={openDiorama} />
        <PressStrip />
        <WorksSection onSelectProject={setSelectedProject} onOpenDiorama={openDiorama} />
        <AboutAndNotesSection onSelectNote={setSelectedNote} />
        <ContactAndFooter />
      </main>

      <WorkModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onOpenDiorama={openDiorama}
      />
      <NoteModal
        note={selectedNote}
        onClose={() => setSelectedNote(null)}
      />
    </div>
  );
}
