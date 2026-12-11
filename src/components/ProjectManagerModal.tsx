import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Project, GitHubRepo } from '../types';
import { DEFAULT_PORTFOLIO_PROJECTS } from '../constants/translations';
import {
  MAX_ATTEMPTS_BEFORE_LOCK,
  clearLockoutState,
  getFailedAttempts,
  getLockoutState,
  recordFailedAttempt,
  updateAdminPin,
  verifyPin
} from '../utils/adminAuth';
import {
  PROJECT_LIMITS,
  SanitizedProjectPayload,
  estimateProjectsStorageBytes,
  formatBytes,
  normalizeTitleKey,
  parseImportedProjectsJson
} from '../utils/projectValidation';
import {
  getCurrentFirebaseUser,
  isFirebaseConfigured,
  saveProjectsToFirebase,
  signInAdminWithGoogle,
  signOutFirebaseAdmin,
  subscribeFirebaseAuth
} from '../utils/firebaseProjects';
import { ProjectForm } from './ProjectForm';

export interface ProjectManagerModalProps {
  isAuthOpen: boolean;
  onCloseAuth: () => void;
  isManagerOpen: boolean;
  onCloseManager: () => void;
  projects: Project[];
  onUpdateProjects: (updated: Project[]) => boolean | void;
  onUnlock?: () => void;
  onLock?: () => void;
  showToast: (msg: string) => void;
}

export const ProjectManagerModal: React.FC<ProjectManagerModalProps> = ({
  isAuthOpen,
  onCloseAuth,
  isManagerOpen,
  onCloseManager,
  projects,
  onUpdateProjects,
  onUnlock,
  onLock,
  showToast
}) => {
  // Auth state
  const [pinInput, setPinInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [lockoutRemaining, setLockoutRemaining] = useState<number>(0);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const pinInputRef = useRef<HTMLInputElement>(null);

  // Manager navigation & inline states
  const [activeTab, setActiveTab] = useState<'active' | 'github' | 'create'>('active');
  const [editingProjId, setEditingProjId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [isFootMenuOpen, setIsFootMenuOpen] = useState(false);
  const [showCloudHelp, setShowCloudHelp] = useState(false);
  const [activeQuery, setActiveQuery] = useState('');

  // Inline Change PIN panel state
  const [isPinPanelOpen, setIsPinPanelOpen] = useState(false);
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [pinPanelError, setPinPanelError] = useState('');
  const [isUpdatingPin, setIsUpdatingPin] = useState(false);

  // GitHub import state
  const [githubRepos, setGithubRepos] = useState<GitHubRepo[]>([]);
  const [ghLoading, setGhLoading] = useState(false);
  const [ghError, setGhError] = useState('');
  const [ghQuery, setGhQuery] = useState('');
  const ghAbortRef = useRef<AbortController | null>(null);

  // Firebase Auth state (only used when Firebase is configured)
  const firebaseReady = isFirebaseConfigured();
  const [fbUserEmail, setFbUserEmail] = useState<string | null>(null);
  const [fbAuthBusy, setFbAuthBusy] = useState(false);

  useEffect(() => {
    if (!firebaseReady) return;
    return subscribeFirebaseAuth((user) => {
      setFbUserEmail(user?.email ?? null);
    });
  }, [firebaseReady]);

  const handleGoogleLogin = async () => {
    setFbAuthBusy(true);
    const res = await signInAdminWithGoogle();
    setFbAuthBusy(false);
    if (!res.ok) {
      showToast(res.error || 'Gagal login Google.');
      return;
    }
    showToast(`Login Google berhasil (${res.email || 'Admin'}).`);
    const syncRes = await saveProjectsToFirebase(projects);
    if (!syncRes.ok && syncRes.error) {
      showToast(syncRes.error);
    }
  };

  const handleGoogleLogout = async () => {
    setFbAuthBusy(true);
    await signOutFirebaseAdmin();
    setFbAuthBusy(false);
    showToast('Sesi Google Cloud Auth ditutup.');
  };

  // Storage usage estimate
  const storageBytes = useMemo(() => estimateProjectsStorageBytes(projects), [projects]);
  const storageNearLimit = storageBytes > PROJECT_LIMITS.STORAGE_SOFT_LIMIT_BYTES * 0.85;

  // Check lockout on auth modal open and setup live countdown
  useEffect(() => {
    if (!isAuthOpen) return;

    setPinInput('');
    const { isLocked, remainingSec } = getLockoutState();
    setLockoutRemaining(remainingSec);

    if (isLocked) {
      setAuthError(`AKSES DITOLAK: Terlalu banyak percobaan salah. Terkunci ${remainingSec} detik.`);
    } else {
      setAuthError('');
      setTimeout(() => pinInputRef.current?.focus(), 50);
    }

    const timer = setInterval(() => {
      const { isLocked: stillLocked, remainingSec: rem } = getLockoutState();
      setLockoutRemaining(rem);
      if (!stillLocked) {
        clearInterval(timer);
        setAuthError('');
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isAuthOpen]);

  // Reset transient UI state when manager modal closes
  useEffect(() => {
    if (!isManagerOpen) {
      setEditingProjId(null);
      setConfirmDeleteId(null);
      setConfirmReset(false);
      setIsFootMenuOpen(false);
      setIsPinPanelOpen(false);
      setPinPanelError('');
      setOldPin('');
      setNewPin('');
      setConfirmNewPin('');
      ghAbortRef.current?.abort();
    }
  }, [isManagerOpen]);

  // Inactivity Auto-Lock (10 minutes) while manager is active
  useEffect(() => {
    if (!isManagerOpen) return;
    let timer: ReturnType<typeof setTimeout>;
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        onLock?.();
        onCloseManager();
        showToast('Sesi otomatis dikunci demi keamanan (tidak ada aktivitas 10 menit).');
      }, 10 * 60 * 1000);
    };

    resetTimer();
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'] as const;
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));

    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [isManagerOpen, onLock, onCloseManager, showToast]);

  // Auth form submit with brute-force protection, lockout & crypto delay
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isVerifying) return;

    const { isLocked, remainingSec } = getLockoutState();
    if (isLocked) {
      setAuthError(`AKSES DITOLAK: Terkunci sementara (${remainingSec} detik).`);
      return;
    }

    const pin = pinInput.trim();
    if (!pin) {
      setAuthError('PIN tidak boleh kosong.');
      return;
    }

    setIsVerifying(true);
    await new Promise((resolve) => setTimeout(resolve, 400));

    const isValid = await verifyPin(pin);
    setIsVerifying(false);

    if (isValid) {
      clearLockoutState();
      setPinInput('');
      setAuthError('');
      onCloseAuth();
      onUnlock?.();

      if (firebaseReady && !getCurrentFirebaseUser()) {
        setFbAuthBusy(true);
        const ghAuthRes = await signInAdminWithGoogle();
        setFbAuthBusy(false);
        if (ghAuthRes.ok) {
          showToast(`Akses terverifikasi & Cloud Auth aktif (${ghAuthRes.email || 'Admin'}).`);
        } else {
          showToast('PIN terverifikasi. Klik "Login Google (Publish)" untuk sinkronisasi cloud.');
        }
      } else {
        showToast('Akses pemilik terverifikasi.');
      }
    } else {
      const lockedDuration = recordFailedAttempt();
      const attempts = getFailedAttempts() || 1;
      setPinInput('');

      if (lockedDuration > 0) {
        setLockoutRemaining(lockedDuration);
        setAuthError(`AKSES DITOLAK: Terlalu banyak percobaan salah. Terkunci ${lockedDuration} detik.`);
      } else {
        const remainingAttempts = Math.max(0, MAX_ATTEMPTS_BEFORE_LOCK - attempts);
        setAuthError(`AKSES DITOLAK: PIN SALAH. (${remainingAttempts} percobaan tersisa sebelum terkunci)`);
        setTimeout(() => pinInputRef.current?.focus(), 50);
      }
    }
  };

  // Fetch GitHub repos with localStorage cache (15m TTL) + rate-limit fallback
  const GH_CACHE_KEY = 'kd_gh_repos_cache_v1';
  const GH_CACHE_TTL_MS = 15 * 60 * 1000;

  const readGitHubCache = (): { repos: GitHubRepo[]; isFresh: boolean } | null => {
    try {
      const raw = localStorage.getItem(GH_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.repos) && typeof parsed.ts === 'number') {
        return {
          repos: parsed.repos,
          isFresh: Date.now() - parsed.ts < GH_CACHE_TTL_MS
        };
      }
    } catch {}
    return null;
  };

  const fetchGitHub = useCallback(async (forceRefresh = false) => {
    const cached = readGitHubCache();
    if (!forceRefresh && cached?.isFresh && cached.repos.length > 0) {
      setGithubRepos(cached.repos);
      setGhError('');
      return;
    }

    ghAbortRef.current?.abort();
    const controller = new AbortController();
    ghAbortRef.current = controller;

    setGhLoading(true);
    setGhError('');
    try {
      const res = await fetch('https://api.github.com/users/Komouy/repos?sort=pushed&per_page=40', {
        signal: controller.signal,
        headers: { Accept: 'application/vnd.github+json' }
      });

      if (res.status === 403 || res.status === 429) {
        const resetHeader = res.headers.get('x-ratelimit-reset');
        const resetTimeStr = resetHeader
          ? new Date(parseInt(resetHeader, 10) * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : null;
        const rateMsg = resetTimeStr
          ? `Limit akses GitHub API tercapai (HTTP ${res.status}). Coba lagi sekitar pukul ${resetTimeStr} atau gunakan tab "+ Tambah Manual".`
          : `Limit akses GitHub API tercapai (HTTP ${res.status}). Coba beberapa saat lagi atau gunakan tab "+ Tambah Manual".`;

        if (cached && cached.repos.length > 0) {
          setGithubRepos(cached.repos);
          showToast('Limit GitHub API tercapai — menampilkan data cache terakhir.');
          return;
        }
        throw new Error(rateMsg);
      }

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const repos = Array.isArray(data) ? data : [];
      setGithubRepos(repos);
      try {
        localStorage.setItem(GH_CACHE_KEY, JSON.stringify({ ts: Date.now(), repos }));
      } catch {}
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setGhError(err?.message || 'Gagal memuat dari GitHub.');
    } finally {
      if (!controller.signal.aborted) {
        setGhLoading(false);
      }
    }
  }, [showToast]);

  useEffect(() => {
    if (isManagerOpen && activeTab === 'github' && githubRepos.length === 0) {
      void fetchGitHub();
    }
  }, [isManagerOpen, activeTab, githubRepos.length, fetchGitHub]);

  // Safe commit helper with storage budget check
  const commitProjectsUpdate = useCallback(
    (nextProjects: Project[]): boolean => {
      const nextBytes = estimateProjectsStorageBytes(nextProjects);
      if (nextBytes > PROJECT_LIMITS.STORAGE_SOFT_LIMIT_BYTES) {
        showToast(
          `Gagal: Total data (${formatBytes(nextBytes)}) melebihi batas aman penyimpanan browser. Gunakan tautan gambar eksternal atau hapus gambar lama.`
        );
        return false;
      }
      const res = onUpdateProjects(nextProjects);
      return res !== false;
    },
    [onUpdateProjects, showToast]
  );

  // Create manual project
  const handleAddManual = useCallback(
    (payload: SanitizedProjectPayload): boolean => {
      const newProj: Project = {
        id: `custom_${Date.now()}`,
        title: payload.title,
        description: payload.description,
        githubUrl: payload.githubUrl,
        demoUrl: payload.demoUrl,
        image: payload.image,
        tags: payload.tags,
        source: 'custom'
      };

      const ok = commitProjectsUpdate([...projects, newProj]);
      if (ok) {
        showToast(`Proyek "${payload.title}" berhasil ditambahkan!`);
        setActiveTab('active');
      }
      return ok;
    },
    [projects, commitProjectsUpdate, showToast]
  );

  // Save edited project
  const handleSaveEdit = useCallback(
    (projId: string, payload: SanitizedProjectPayload): boolean => {
      const updated = projects.map((p) =>
        p.id === projId
          ? {
              ...p,
              title: payload.title,
              description: payload.description,
              githubUrl: payload.githubUrl,
              demoUrl: payload.demoUrl,
              image: payload.image,
              tags: payload.tags
            }
          : p
      );

      const ok = commitProjectsUpdate(updated);
      if (ok) {
        setEditingProjId(null);
        showToast(`Perubahan "${payload.title}" berhasil disimpan!`);
      }
      return ok;
    },
    [projects, commitProjectsUpdate, showToast]
  );

  // Reorder project
  const handleMoveProject = useCallback(
    (idx: number, direction: -1 | 1) => {
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= projects.length) return;
      const next = [...projects];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      commitProjectsUpdate(next);
    },
    [projects, commitProjectsUpdate]
  );

  // Delete project (confirmed inline)
  const handleConfirmDelete = useCallback(
    (proj: Project) => {
      const updated = projects.filter((p) => p.id !== proj.id);
      if (commitProjectsUpdate(updated)) {
        setConfirmDeleteId(null);
        if (editingProjId === proj.id) setEditingProjId(null);
        showToast(`Proyek "${proj.title}" telah dihapus.`);
      }
    },
    [projects, editingProjId, commitProjectsUpdate, showToast]
  );

  // Check if a GitHub repo is already active (exact match, no substring false-positives)
  const isRepoActive = useCallback(
    (repo: GitHubRepo) => {
      const repoLower = repo.name.toLowerCase();
      const repoUrlLower = repo.html_url.toLowerCase();
      const repoTitleKey = normalizeTitleKey(repo.name);

      return projects.some(
        (p) =>
          p.id === `gh_${repo.name}` ||
          p.repoName?.toLowerCase() === repoLower ||
          p.githubUrl?.toLowerCase().replace(/\/+$/, '') === repoUrlLower ||
          normalizeTitleKey(p.title) === repoTitleKey
      );
    },
    [projects]
  );

  // Add from GitHub with duplicate check
  const handleAddFromGitHub = useCallback(
    (repo: GitHubRepo) => {
      const formattedTitle = repo.name.replace(/[-_]/g, ' ');
      if (isRepoActive(repo)) {
        showToast(`Proyek "${formattedTitle}" sudah ada di portofolio!`);
        return;
      }

      const descText = repo.description || `Proyek repositori open-source ${repo.name} oleh Komouy.`;
      const langText = repo.language || 'Code';

      const newProj: Project = {
        id: `gh_${repo.name}`,
        repoName: repo.name,
        title: formattedTitle,
        description: descText,
        tags: [langText, ...(repo.topics || []).slice(0, 3)].filter(Boolean),
        githubUrl: repo.html_url,
        demoUrl: repo.homepage || '',
        image: `https://opengraph.githubassets.com/1/Komouy/${repo.name}`,
        source: 'github'
      };

      if (commitProjectsUpdate([...projects, newProj])) {
        showToast(`Proyek "${formattedTitle}" berhasil dimasukkan!`);
      }
    },
    [isRepoActive, projects, commitProjectsUpdate, showToast]
  );

  // Inline Change PIN submit
  const handleChangePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUpdatingPin) return;
    setIsUpdatingPin(true);
    setPinPanelError('');

    const result = await updateAdminPin(oldPin, newPin, confirmNewPin);
    setIsUpdatingPin(false);

    if (!result.ok) {
      setPinPanelError(result.error || 'Gagal memperbarui PIN.');
      return;
    }

    setOldPin('');
    setNewPin('');
    setConfirmNewPin('');
    setIsPinPanelOpen(false);
    showToast('PIN Admin berhasil diperbarui dengan enkripsi salt!');
  };

  // Reset to default projects (confirmed inline)
  const handleConfirmReset = () => {
    const cloned = JSON.parse(JSON.stringify(DEFAULT_PORTFOLIO_PROJECTS));
    if (commitProjectsUpdate(cloned)) {
      setConfirmReset(false);
      setEditingProjId(null);
      showToast('Daftar proyek dikembalikan ke bawaan!');
    }
  };

  // Copy JSON or download fallback
  const handleExportJson = () => {
    try {
      const json = JSON.stringify(projects, null, 2);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard
          .writeText(json)
          .then(() => showToast('Data JSON proyek berhasil disalin ke clipboard!'))
          .catch(() => downloadJsonFallback(json));
      } else {
        downloadJsonFallback(json);
      }
    } catch {
      showToast('Gagal mengekspor data JSON proyek.');
    }
  };

  const downloadJsonFallback = (json: string) => {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'portfolio-projects.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('File portfolio-projects.json diunduh.');
  };

  // Download backup JSON file
  const handleDownloadBackup = () => {
    try {
      const json = JSON.stringify(projects, null, 2);
      downloadJsonFallback(json);
    } catch {
      showToast('Gagal membuat file backup.');
    }
  };

  // Restore projects from uploaded JSON backup file
  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const imported = parseImportedProjectsJson(text);
      if (commitProjectsUpdate(imported)) {
        setEditingProjId(null);
        setConfirmDeleteId(null);
        showToast(`${imported.length} proyek berhasil dipulihkan dari backup!`);
      }
    } catch (err: any) {
      showToast(err?.message || 'Gagal membaca file backup.');
    }
  };

  // Memoized filtered lists
  const filteredActiveProjects = useMemo(() => {
    const q = activeQuery.trim().toLowerCase();
    if (!q) return projects.map((proj, idx) => ({ proj, idx }));
    return projects
      .map((proj, idx) => ({ proj, idx }))
      .filter(
        ({ proj }) =>
          proj.title.toLowerCase().includes(q) ||
          proj.description.toLowerCase().includes(q) ||
          proj.tags?.some((t) => t.toLowerCase().includes(q))
      );
  }, [projects, activeQuery]);

  const filteredGithubRepos = useMemo(() => {
    const q = ghQuery.trim().toLowerCase();
    return githubRepos
      .filter((r) => r.name.toLowerCase() !== 'portofolio')
      .filter((r) => {
        if (!q) return true;
        return (
          r.name.toLowerCase().includes(q) ||
          (r.description || '').toLowerCase().includes(q) ||
          (r.language || '').toLowerCase().includes(q)
        );
      });
  }, [githubRepos, ghQuery]);

  return (
    <>
      {/* 1. AUTH MODAL (SECURITY GATE) */}
      {isAuthOpen && (
        <div className="proj-manager-modal active" id="projAuthModal" role="dialog" aria-modal="true" aria-labelledby="authGateTitle">
          <div className="proj-manager-backdrop" onClick={onCloseAuth}></div>
          <div className="proj-manager-box" style={{ maxWidth: '420px' }}>
            <div className="proj-manager-head">
              <div className="proj-manager-title" id="authGateTitle">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                <span>VERIFIKASI PEMILIK</span>
              </div>
              <button type="button" className="proj-manager-close" onClick={onCloseAuth} aria-label="Tutup">
                [ X ]
              </button>
            </div>
            <div className="proj-manager-body" style={{ padding: '20px' }}>
              <p style={{ fontFamily: 'var(--px-font)', fontSize: '10px', color: 'var(--gray-600)', lineHeight: 1.6, marginBottom: '12px' }}>
                Masukkan PIN Admin untuk membuka panel pengelola proyek:
              </p>
              <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="proj-form-field">
                  <label htmlFor="projAuthPinInput">PIN ADMIN</label>
                  <input
                    ref={pinInputRef}
                    id="projAuthPinInput"
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    disabled={lockoutRemaining > 0 || isVerifying}
                    maxLength={20}
                    placeholder={lockoutRemaining > 0 ? `TERKUNCI (${lockoutRemaining}s)` : '••••••'}
                    required
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    style={{
                      fontSize: '18px',
                      letterSpacing: '4px',
                      textAlign: 'center',
                      opacity: lockoutRemaining > 0 ? 0.6 : 1,
                      cursor: lockoutRemaining > 0 ? 'not-allowed' : 'text'
                    }}
                  />
                </div>
                {authError && (
                  <div style={{ fontFamily: 'var(--px-font)', fontSize: '9px', color: '#dc2626', minHeight: '14px', textAlign: 'center', lineHeight: 1.4 }}>
                    {authError}
                  </div>
                )}
                {lockoutRemaining > 0 && (
                  <div style={{ fontFamily: 'var(--px-font)', fontSize: '8.5px', color: '#991b1b', textAlign: 'center', background: '#fee2e2', padding: '6px 8px', border: '1.5px solid #ef4444' }}>
                    Sistem keamanan terkunci sementara. Harap tunggu {lockoutRemaining} detik.
                  </div>
                )}
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '6px' }}>
                  <button type="button" className="proj-btn-action" onClick={onCloseAuth}>
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="proj-btn-action proj-btn-primary"
                    disabled={lockoutRemaining > 0 || isVerifying}
                  >
                    {isVerifying ? 'Memverifikasi...' : lockoutRemaining > 0 ? `Terkunci (${lockoutRemaining}s)` : 'Buka Akses'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* 2. PROJECT MANAGER MODAL */}
      {isManagerOpen && (
        <div className="proj-manager-modal active" id="projManagerModal" role="dialog" aria-modal="true" aria-labelledby="projManagerTitle">
          <div className="proj-manager-backdrop" onClick={onCloseManager}></div>
          <div className="proj-manager-box">
            {/* Header */}
            <div className="proj-manager-head">
              <div className="proj-manager-title" id="projManagerTitle">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                  <line x1="8" y1="21" x2="16" y2="21"></line>
                  <line x1="12" y1="17" x2="12" y2="21"></line>
                </svg>
                <span className="proj-title-long">PROJECT_MANAGER.EXE // KELOLA PROYEK</span>
                <span className="proj-title-short">PROJECT_MANAGER.EXE</span>
              </div>
              <button type="button" className="proj-manager-close" onClick={onCloseManager} aria-label="Tutup">
                [ X ]
              </button>
            </div>

            {/* Tabs */}
            <div className="proj-manager-nav">
              <button
                type="button"
                className={`proj-m-tab ${activeTab === 'active' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('active');
                  setEditingProjId(null);
                  setConfirmDeleteId(null);
                }}
              >
                Aktif ({projects.length})
              </button>
              <button
                type="button"
                className={`proj-m-tab ${activeTab === 'github' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('github');
                  setEditingProjId(null);
                }}
              >
                GitHub
              </button>
              <button
                type="button"
                className={`proj-m-tab ${activeTab === 'create' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('create');
                  setEditingProjId(null);
                }}
              >
                + Manual
              </button>
            </div>

            {/* Body */}
            <div className="proj-manager-body" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
              {/* Firebase Cloud Auth Bar */}
              {firebaseReady && (
                <div className="proj-inline-panel" style={{ marginBottom: '4px', padding: '10px 12px' }}>
                  <div className="proj-cloud-auth-row">
                    <div className="proj-cloud-auth-top">
                      <div className="proj-cloud-auth-status" style={{ color: fbUserEmail ? '#16a34a' : 'var(--orange-deep)' }}>
                        {fbUserEmail ? `CLOUD: ${fbUserEmail}` : 'CLOUD: BELUM LOGIN'}
                      </div>
                      <button
                        type="button"
                        className="proj-help-btn"
                        aria-label="Info Cloud Auth"
                        aria-expanded={showCloudHelp}
                        onClick={() => setShowCloudHelp((prev) => !prev)}
                      >
                        ?
                      </button>
                    </div>
                    {showCloudHelp && (
                      <div className="proj-help-tip">
                        Login Google mengunci penulisan data ke Firestore agar hanya akun pemilik yang dapat memublikasikan perubahan.
                      </div>
                    )}
                    {fbUserEmail ? (
                      <button
                        type="button"
                        className="proj-btn-action proj-btn-sm proj-btn-block"
                        disabled={fbAuthBusy}
                        onClick={() => void handleGoogleLogout()}
                      >
                        {fbAuthBusy ? 'Proses...' : 'Logout Google'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="proj-btn-action proj-btn-primary proj-btn-sm proj-btn-block"
                        disabled={fbAuthBusy}
                        onClick={() => void handleGoogleLogin()}
                      >
                        {fbAuthBusy ? 'Menghubungkan...' : 'Login Google (Publish)'}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Inline Change PIN Panel */}
              {isPinPanelOpen && (
                <div className="proj-inline-panel">
                  <div className="proj-inline-panel-head">
                    <span>UBAH PIN ADMIN</span>
                    <button
                      type="button"
                      className="proj-btn-action proj-btn-sm"
                      onClick={() => {
                        setIsPinPanelOpen(false);
                        setPinPanelError('');
                      }}
                    >
                      Tutup
                    </button>
                  </div>
                  <form className="proj-form-grid" onSubmit={handleChangePinSubmit}>
                    <div className="proj-form-grid-3col">
                      <div className="proj-form-field">
                        <label htmlFor="pin-old">PIN LAMA</label>
                        <input
                          id="pin-old"
                          type="password"
                          inputMode="numeric"
                          autoComplete="off"
                          value={oldPin}
                          onChange={(e) => setOldPin(e.target.value)}
                          placeholder="••••••"
                        />
                      </div>
                      <div className="proj-form-field">
                        <label htmlFor="pin-new">PIN BARU (MIN 6)</label>
                        <input
                          id="pin-new"
                          type="password"
                          inputMode="numeric"
                          autoComplete="off"
                          value={newPin}
                          onChange={(e) => setNewPin(e.target.value)}
                          placeholder="••••••"
                        />
                      </div>
                      <div className="proj-form-field">
                        <label htmlFor="pin-confirm">KONFIRMASI PIN</label>
                        <input
                          id="pin-confirm"
                          type="password"
                          inputMode="numeric"
                          autoComplete="off"
                          value={confirmNewPin}
                          onChange={(e) => setConfirmNewPin(e.target.value)}
                          placeholder="••••••"
                        />
                      </div>
                    </div>
                    {pinPanelError && (
                      <div className="proj-field-error" role="alert">
                        {pinPanelError}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button type="submit" className="proj-btn-action proj-btn-primary proj-btn-sm" disabled={isUpdatingPin}>
                        {isUpdatingPin ? 'Menyimpan...' : 'Simpan PIN Baru'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* TAB 1: ACTIVE PROJECTS */}
              {activeTab === 'active' && (
                <div>
                  <div className="proj-tab-header">
                    <div className="proj-tab-header-title">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                        <line x1="8" y1="21" x2="16" y2="21"></line>
                        <line x1="12" y1="17" x2="12" y2="21"></line>
                      </svg>
                      <span>DAFTAR PROYEK AKTIF ({projects.length})</span>
                    </div>
                    <button type="button" className="proj-btn-action proj-btn-block" onClick={() => setActiveTab('create')}>
                      + Tambah Proyek
                    </button>
                  </div>

                  {projects.length > 4 && (
                    <div className="proj-search-bar">
                      <input
                        type="search"
                        value={activeQuery}
                        onChange={(e) => setActiveQuery(e.target.value)}
                        placeholder="Cari proyek aktif berdasarkan nama, deskripsi, atau tag..."
                        aria-label="Cari proyek aktif"
                      />
                    </div>
                  )}

                  {filteredActiveProjects.length === 0 ? (
                    <div className="proj-empty-state">
                      {activeQuery.trim()
                        ? `Tidak ada proyek yang cocok dengan "${activeQuery}".`
                        : 'Belum ada proyek aktif. Klik "+ Tambah Proyek" atau impor dari GitHub.'}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {filteredActiveProjects.map(({ proj, idx }) => (
                        <div key={proj.id} className="proj-list-item">
                          {editingProjId === proj.id ? (
                            <div>
                              <div style={{ fontFamily: 'var(--px-font)', fontSize: '11px', color: 'var(--orange-deep)', marginBottom: '10px' }}>
                                [ EDIT PROYEK #{idx + 1} : {proj.title} ]
                              </div>
                              <ProjectForm
                                mode="edit"
                                initialProject={proj}
                                existingProjects={projects}
                                submitLabel="Simpan Perubahan"
                                onCancel={() => setEditingProjId(null)}
                                onSubmit={(payload) => handleSaveEdit(proj.id, payload)}
                                showToast={showToast}
                              />
                            </div>
                          ) : (
                            <div>
                              <div className="proj-list-header">
                                <div>
                                  <span className="proj-list-title">
                                    {idx + 1}. {proj.title}
                                  </span>
                                  {proj.demoUrl && (
                                    <span className="proj-list-badge badge-demo" style={{ marginLeft: '6px' }}>
                                      DEMO
                                    </span>
                                  )}
                                  {proj.githubUrl && (
                                    <span className="proj-list-badge badge-git" style={{ marginLeft: '4px' }}>
                                      GIT
                                    </span>
                                  )}
                                  {proj.source === 'github' && (
                                    <span className="proj-list-badge proj-badge-dark" style={{ marginLeft: '4px' }}>
                                      GH REPO
                                    </span>
                                  )}
                                </div>
                                <div className="proj-list-actions">
                                  {!activeQuery.trim() && (
                                    <>
                                      <button
                                        type="button"
                                        className="proj-btn-action proj-btn-sm"
                                        disabled={idx === 0}
                                        onClick={() => handleMoveProject(idx, -1)}
                                        title="Geser ke atas"
                                        aria-label={`Geser ${proj.title} ke atas`}
                                      >
                                        ▲
                                      </button>
                                      <button
                                        type="button"
                                        className="proj-btn-action proj-btn-sm"
                                        disabled={idx === projects.length - 1}
                                        onClick={() => handleMoveProject(idx, 1)}
                                        title="Geser ke bawah"
                                        aria-label={`Geser ${proj.title} ke bawah`}
                                      >
                                        ▼
                                      </button>
                                    </>
                                  )}
                                  <button
                                    type="button"
                                    className="proj-btn-action proj-btn-sm btn-edit"
                                    onClick={() => {
                                      setEditingProjId(proj.id);
                                      setConfirmDeleteId(null);
                                    }}
                                  >
                                    Edit
                                  </button>
                                  {confirmDeleteId === proj.id ? (
                                    <span className="proj-inline-confirm">
                                      <button
                                        type="button"
                                        className="proj-btn-action proj-btn-delete proj-btn-sm"
                                        onClick={() => handleConfirmDelete(proj)}
                                      >
                                        Ya, Hapus
                                      </button>
                                      <button
                                        type="button"
                                        className="proj-btn-action proj-btn-sm"
                                        onClick={() => setConfirmDeleteId(null)}
                                      >
                                        Batal
                                      </button>
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      className="proj-btn-action proj-btn-delete proj-btn-sm btn-delete"
                                      onClick={() => setConfirmDeleteId(proj.id)}
                                    >
                                      Hapus
                                    </button>
                                  )}
                                </div>
                              </div>
                              <div className="proj-list-desc">{proj.description}</div>
                              <div className="proj-list-tags-row">
                                <span className="proj-list-tags-label">TAGS:</span>
                                {proj.tags && proj.tags.length > 0 ? (
                                  proj.tags.map((t, tI) => (
                                    <span key={`${t}-${tI}`} className="proj-list-tag">
                                      {t}
                                    </span>
                                  ))
                                ) : (
                                  <span style={{ fontFamily: 'var(--px-font)', fontSize: '8px', color: 'var(--gray-400)', fontStyle: 'italic' }}>
                                    -
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: GITHUB IMPORT */}
              {activeTab === 'github' && (
                <div>
                  <div className="proj-tab-header">
                    <div className="proj-tab-header-title">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                        <path d="M12 2a10 10 0 00-3.16 19.5c.5.1.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.46-1.16-1.11-1.47-1.11-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.1.39-1.99 1.03-2.69-.1-.26-.45-1.29.1-2.68 0 0 .84-.27 2.75 1.02a9.4 9.4 0 015 0c1.91-1.3 2.75-1.02 2.75-1.02.55 1.4.2 2.42.1 2.68.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.94.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0012 2z" />
                      </svg>
                      <span>REPOSITORI PUBLIK GITHUB (@Komouy)</span>
                    </div>
                    <button type="button" className="proj-btn-action proj-btn-block" onClick={() => void fetchGitHub(true)} disabled={ghLoading}>
                      {ghLoading ? 'Memuat...' : 'Segarkan Data'}
                    </button>
                  </div>

                  {!ghLoading && !ghError && githubRepos.length > 0 && (
                    <div className="proj-search-bar">
                      <input
                        type="search"
                        value={ghQuery}
                        onChange={(e) => setGhQuery(e.target.value)}
                        placeholder="Filter repositori berdasarkan nama, bahasa, atau deskripsi..."
                        aria-label="Filter repositori GitHub"
                      />
                    </div>
                  )}

                  {ghLoading && (
                    <div style={{ textAlign: 'center', padding: '36px 16px' }}>
                      <div style={{ fontFamily: 'var(--px-font)', fontSize: '12px', color: 'var(--orange-deep)' }}>
                        MEMUAT REPOSITORI DARI GITHUB...
                      </div>
                    </div>
                  )}

                  {ghError && (
                    <div style={{ textAlign: 'center', padding: '24px 16px', color: '#dc2626' }}>
                      <div style={{ marginBottom: '8px' }}>{ghError}</div>
                      <button type="button" className="proj-btn-action proj-btn-primary" onClick={() => void fetchGitHub(true)}>
                        Coba Lagi
                      </button>
                    </div>
                  )}

                  {!ghLoading && !ghError && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {filteredGithubRepos.length === 0 ? (
                        <div className="proj-empty-state">Tidak ada repositori yang cocok dengan pencarian.</div>
                      ) : (
                        filteredGithubRepos.map((repo) => {
                          const alreadyActive = isRepoActive(repo);
                          return (
                            <div key={repo.name} className="proj-list-item">
                              <div className="proj-list-header">
                                <div>
                                  <span className="proj-list-title">{repo.name.replace(/[-_]/g, ' ')}</span>
                                  <span className="proj-list-badge proj-badge-dark" style={{ marginLeft: '6px' }}>
                                    {repo.language || 'Code'}
                                  </span>
                                  {repo.homepage && (
                                    <span className="proj-list-badge" style={{ marginLeft: '4px' }}>
                                      WEB
                                    </span>
                                  )}
                                </div>
                                <div>
                                  {alreadyActive ? (
                                    <span className="proj-list-badge badge-active">[ SUDAH AKTIF ]</span>
                                  ) : (
                                    <button
                                      type="button"
                                      className="proj-btn-action proj-btn-primary proj-btn-sm"
                                      onClick={() => handleAddFromGitHub(repo)}
                                    >
                                      + Masukkan ke Porto
                                    </button>
                                  )}
                                </div>
                              </div>
                              <div className="proj-list-desc">
                                {repo.description || `Proyek repositori open-source ${repo.name} oleh Komouy.`}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: CREATE MANUAL */}
              {activeTab === 'create' && (
                <div>
                  <div className="proj-tab-header">
                    <div className="proj-tab-header-title">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="12" y1="5" x2="12" y2="19"></line>
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                      </svg>
                      <span>TAMBAH PROYEK BARU KE PORTOFOLIO</span>
                    </div>
                  </div>
                  <ProjectForm
                    mode="create"
                    existingProjects={projects}
                    submitLabel="+ Simpan Proyek ke Portofolio"
                    onSubmit={handleAddManual}
                    showToast={showToast}
                  />
                </div>
              )}
            </div>

            {/* Collapsible Utilities Drawer */}
            {isFootMenuOpen && (
              <div className="proj-foot-drawer">
                <button
                  type="button"
                  className="proj-btn-action"
                  onClick={() => {
                    setIsPinPanelOpen((prev) => !prev);
                    setConfirmReset(false);
                    setIsFootMenuOpen(false);
                  }}
                >
                  {isPinPanelOpen ? 'Tutup Form PIN' : 'Ganti PIN'}
                </button>
                <button type="button" className="proj-btn-action" onClick={handleDownloadBackup}>
                  Unduh Backup
                </button>
                <label className="proj-btn-action" style={{ cursor: 'pointer' }}>
                  <span>Impor Backup</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleImportBackup(file);
                      e.target.value = '';
                    }}
                  />
                </label>
                <button type="button" className="proj-btn-action" onClick={handleExportJson}>
                  Salin JSON
                </button>
                {confirmReset ? (
                  <div className="proj-inline-confirm" style={{ gridColumn: '1 / -1' }}>
                    <button type="button" className="proj-btn-action proj-btn-delete" style={{ flex: 1 }} onClick={handleConfirmReset}>
                      Ya, Reset Bawaan
                    </button>
                    <button type="button" className="proj-btn-action" style={{ flex: 1 }} onClick={() => setConfirmReset(false)}>
                      Batal
                    </button>
                  </div>
                ) : (
                  <button type="button" className="proj-btn-action" onClick={() => setConfirmReset(true)}>
                    Reset Bawaan
                  </button>
                )}
              </div>
            )}

            {/* Footer */}
            <div className="proj-manager-foot">
              <div className="proj-manager-foot-status" style={{ color: storageNearLimit ? '#dc2626' : undefined }}>
                {isFirebaseConfigured() ? 'Cloud: Firebase' : 'Lokal'} · {formatBytes(storageBytes)}
              </div>
              <div className="proj-manager-foot-actions">
                <button
                  type="button"
                  className="proj-btn-action"
                  aria-expanded={isFootMenuOpen}
                  onClick={() => {
                    setIsFootMenuOpen((prev) => !prev);
                    setConfirmReset(false);
                  }}
                >
                  {isFootMenuOpen ? 'Opsi' : 'Opsi'}
                </button>
                <button
                  type="button"
                  className="proj-btn-action proj-btn-delete"
                  onClick={() => {
                    onLock?.();
                    onCloseManager();
                    showToast('Sesi ditutup & panel pengelola berhasil dikunci.');
                  }}
                  title="Kunci sesi admin sekarang"
                >
                  Kunci Sesi
                </button>
                <button type="button" className="proj-btn-action proj-btn-primary" onClick={onCloseManager}>
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
