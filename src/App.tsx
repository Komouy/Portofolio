import React, { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { Language, Theme, Project } from './types';
import { DEFAULT_PORTFOLIO_PROJECTS } from './constants/translations';
import { Loader } from './components/Loader';
import { CursorAndCanvas } from './components/CursorAndCanvas';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { About } from './components/About';
import { Skills } from './components/Skills';
import { Projects } from './components/Projects';
import { Experience } from './components/Experience';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { BackToTop } from './components/BackToTop';
import { FoxRunnerModal } from './components/FoxRunnerModal';
import { ScrollCompanionFox3D } from './components/ScrollCompanionFox3D';
import {
  isFirebaseConfigured,
  fetchProjectsFromFirebase,
  saveProjectsToFirebase
} from './utils/firebaseProjects';

const ProjectManagerModal = React.lazy(() =>
  import('./components/ProjectManagerModal').then((m) => ({ default: m.ProjectManagerModal }))
);

const PROJ_STORAGE_KEY = 'portfolio_custom_projects_v1';

export const App: React.FC = () => {
  // Theme state
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem('portfolio_theme') as Theme;
      if (saved === 'dark' || saved === 'light') return saved;
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch (e) {}
    return 'light';
  });

  // Language state
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('portfolio_lang') as Language;
      if (saved === 'id' || saved === 'en') return saved;
    } catch (e) {}
    return 'id';
  });

  // Projects state
  const [projects, setProjects] = useState<Project[]>(() => {
    try {
      const stored = localStorage.getItem(PROJ_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length) {
          return parsed.map((p: Project) => {
            if (!p.image || !p.image.trim()) {
              const def = DEFAULT_PORTFOLIO_PROJECTS.find((d) => d.id === p.id);
              if (def) return { ...p, image: def.image };
            }
            return p;
          });
        }
      }
    } catch (e) {}
    return DEFAULT_PORTFOLIO_PROJECTS;
  });

  // Modals state
  const [isArcadeOpen, setIsArcadeOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isManagerOpen, setIsManagerOpen] = useState(false);
  const [isManagerUnlocked, setIsManagerUnlocked] = useState(false);

  // Toast state with ref-tracked timer to prevent overlapping toast races
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Sync theme to documentElement
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('portfolio_theme', theme);
    } catch (e) {}
  }, [theme]);

  // Sync lang to documentElement
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('portfolio_lang', lang);
    } catch (e) {}
  }, [lang]);

  // Sync projects from Firebase Firestore (if configured) or /api/projects on mount
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const loadRemoteProjects = async () => {
      if (isFirebaseConfigured()) {
        try {
          const remote = await fetchProjectsFromFirebase();
          if (!cancelled && Array.isArray(remote) && remote.length > 0) {
            setProjects(remote);
            try {
              localStorage.setItem(PROJ_STORAGE_KEY, JSON.stringify(remote));
            } catch {}
            return;
          }
        } catch (err) {
          console.warn('Gagal memuat proyek dari Firebase:', err);
        }
      }

      try {
        const res = await fetch('/api/projects', { signal: controller.signal });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data && Array.isArray(data.projects) && data.projects.length > 0) {
          setProjects(data.projects);
          try {
            localStorage.setItem(PROJ_STORAGE_KEY, JSON.stringify(data.projects));
          } catch {}
        }
      } catch {
        // Static/offline mode fallback: keep localStorage / default projects
      }
    };

    void loadRemoteProjects();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  // Save projects to localStorage atomically + sync to Firebase / server
  const handleUpdateProjects = useCallback(
    (newProjects: Project[]): boolean => {
      try {
        localStorage.setItem(PROJ_STORAGE_KEY, JSON.stringify(newProjects));
        setProjects(newProjects);
      } catch (e: any) {
        console.warn('Gagal menyimpan proyek ke localStorage:', e);
        if (e?.name === 'QuotaExceededError' || e?.code === 22) {
          showToast('Peringatan: Kapasitas penyimpanan browser penuh! Kurangi ukuran gambar.');
        } else {
          showToast('Gagal menyimpan perubahan proyek ke penyimpanan browser.');
        }
        return false;
      }

      if (isFirebaseConfigured()) {
        void saveProjectsToFirebase(newProjects).then((res) => {
          if (!res.ok && res.error) {
            showToast(`Cloud Sync Gagal: ${res.error}`);
          }
        });
      } else {
        fetch('/api/projects', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ projects: newProjects })
        }).catch(() => {
          // Ignore when running static-only without Express server
        });
      }

      return true;
    },
    [showToast]
  );

  // Keyboard shortcut listeners: Alt+P, Ctrl+Alt+P, G for arcade
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isInput = ['INPUT', 'TEXTAREA'].includes((document.activeElement?.tagName || ''));

      if (e.key === 'Escape') {
        if (isAuthOpen) setIsAuthOpen(false);
        if (isManagerOpen) setIsManagerOpen(false);
        if (isArcadeOpen) setIsArcadeOpen(false);
      } else if (
        (e.altKey && (e.key === 'p' || e.key === 'P')) ||
        (e.ctrlKey && e.shiftKey && (e.key === 'p' || e.key === 'P')) ||
        (e.ctrlKey && e.altKey && (e.key === 'p' || e.key === 'P'))
      ) {
        e.preventDefault();
        if (isManagerOpen) {
          setIsManagerOpen(false);
        } else if (isAuthOpen) {
          setIsAuthOpen(false);
        } else if (isManagerUnlocked) {
          setIsManagerOpen(true);
        } else {
          setIsAuthOpen(true);
        }
      } else if ((e.key === 'g' || e.key === 'G') && !isInput && !isAuthOpen && !isManagerOpen) {
        e.preventDefault();
        setIsArcadeOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthOpen, isManagerOpen, isArcadeOpen, isManagerUnlocked]);

  // Expose global openFoxGame if external triggers call it
  useEffect(() => {
    (window as any).openFoxGame = () => setIsArcadeOpen(true);
    return () => {
      delete (window as any).openFoxGame;
    };
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <>
      <Loader lang={lang} />
      <CursorAndCanvas />

      <Navbar
        lang={lang}
        onLanguageChange={setLang}
        theme={theme}
        onThemeToggle={toggleTheme}
      />

      <main>
        <Hero lang={lang} onOpenArcade={() => setIsArcadeOpen(true)} />
        <About lang={lang} />
        <Skills lang={lang} />
        <Projects
          lang={lang}
          projects={projects}
        />
        <Experience lang={lang} />
        <Contact lang={lang} />
      </main>

      <Footer
        lang={lang}
        onSecretTrigger={() => (isManagerUnlocked ? setIsManagerOpen(true) : setIsAuthOpen(true))}
      />
      <BackToTop />

      {/* Scroll-Following 3D Walking Fox Companion */}
      <ScrollCompanionFox3D
        lang={lang}
        onOpenArcade={() => setIsArcadeOpen(true)}
        isModalOpen={isArcadeOpen || isAuthOpen || isManagerOpen}
      />

      {/* Arcade Game Modal */}
      <FoxRunnerModal
        isOpen={isArcadeOpen}
        onClose={() => setIsArcadeOpen(false)}
        lang={lang}
      />

      {/* Project Manager & PIN Modal (Lazy-loaded on demand) */}
      {(isAuthOpen || isManagerOpen) && (
        <Suspense fallback={null}>
          <ProjectManagerModal
            isAuthOpen={isAuthOpen}
            onCloseAuth={() => setIsAuthOpen(false)}
            isManagerOpen={isManagerOpen}
            onCloseManager={() => {
              setIsManagerOpen(false);
              setIsManagerUnlocked(false);
            }}
            onLock={() => {
              setIsManagerUnlocked(false);
              setIsManagerOpen(false);
              setIsAuthOpen(false);
            }}
            projects={projects}
            onUpdateProjects={handleUpdateProjects}
            onUnlock={() => {
              setIsManagerUnlocked(true);
              setIsManagerOpen(true);
            }}
            showToast={showToast}
          />
        </Suspense>
      )}

      {/* Toast Notification */}
      <div className={`proj-toast ${toastMessage ? 'show' : ''}`} id="projToast">
        {toastMessage}
      </div>
    </>
  );
};
