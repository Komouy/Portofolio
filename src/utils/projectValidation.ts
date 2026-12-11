import { Project } from '../types';

export const PROJECT_LIMITS = {
  TITLE_MIN: 2,
  TITLE_MAX: 80,
  DESC_MIN: 10,
  DESC_MAX: 500,
  MAX_TAGS: 8,
  TAG_MAX_LEN: 24,
  STORAGE_SOFT_LIMIT_BYTES: 4 * 1024 * 1024 // 4 MB safe budget inside 5 MB localStorage
} as const;

export interface ProjectFormInput {
  title: string;
  description: string;
  githubUrl: string;
  demoUrl: string;
  image: string;
  tags: string[];
  pendingTagInput?: string;
}

export interface ProjectFormErrors {
  title?: string;
  description?: string;
  githubUrl?: string;
  demoUrl?: string;
  image?: string;
  tags?: string;
}

export interface SanitizedProjectPayload {
  title: string;
  description: string;
  githubUrl: string;
  demoUrl: string;
  image: string;
  tags: string[];
}

/** URL Sanitizer: adds https:// if protocol is omitted */
export function sanitizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/** Check if string is a valid HTTP/HTTPS URL with a real host */
export function isValidHttpUrl(str: string): boolean {
  if (!str) return true;
  try {
    const url = new URL(str);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    const host = url.hostname.toLowerCase();
    return host === 'localhost' || (host.includes('.') && !host.startsWith('.') && !host.endsWith('.'));
  } catch {
    return false;
  }
}

/** Normalize image path so static assets, external URLs, and data URLs display cleanly */
export function normalizeImagePath(src: string): string {
  if (!src) return '';
  const s = src.trim();
  if (
    s.startsWith('http://') ||
    s.startsWith('https://') ||
    s.startsWith('data:') ||
    s.startsWith('blob:') ||
    s.startsWith('/')
  ) {
    return s;
  }
  return `/${s}`;
}

/** Validate image source string (URL, data:image/*, or local asset path) */
export function isValidImageSource(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return true;

  if (trimmed.startsWith('data:')) {
    return /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(trimmed);
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return isValidHttpUrl(trimmed);
  }
  // Local relative/root asset path (e.g. forexacademy.png or /assets/cover.webp)
  return /^[a-zA-Z0-9_./-]+\.(png|jpe?g|webp|gif|svg|avif)(\?.*)?$/i.test(trimmed);
}

/** Normalize title for duplicate detection */
export function normalizeTitleKey(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Parse comma-separated tag input and merge with case-insensitive deduplication */
export function mergeTagTokens(
  rawInput: string,
  currentTags: string[],
  maxTags: number = PROJECT_LIMITS.MAX_TAGS
): { tags: string[]; rejectedReason?: string } {
  const tokens = rawInput
    .split(/[,，]/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  if (tokens.length === 0) {
    return { tags: currentTags };
  }

  const merged = [...currentTags];
  const seen = new Set(currentTags.map((t) => t.toLowerCase()));
  let rejectedReason: string | undefined;

  for (const tok of tokens) {
    if (tok.length > PROJECT_LIMITS.TAG_MAX_LEN) {
      rejectedReason = `Tag "${tok.slice(0, 12)}..." melebihi ${PROJECT_LIMITS.TAG_MAX_LEN} karakter.`;
      continue;
    }
    if (merged.length >= maxTags) {
      rejectedReason = `Maksimal ${maxTags} tag per proyek.`;
      break;
    }
    const key = tok.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(tok);
    }
  }

  return { tags: merged, rejectedReason };
}

/** Validate all project form fields and return field-level errors + sanitized payload */
export function validateProjectForm(
  input: ProjectFormInput,
  existingProjects: Project[],
  editingId?: string | null
): { isValid: boolean; errors: ProjectFormErrors; sanitized: SanitizedProjectPayload } {
  const errors: ProjectFormErrors = {};

  const title = input.title.trim();
  const description = input.description.trim();
  const cleanGithub = sanitizeUrl(input.githubUrl);
  const cleanDemo = sanitizeUrl(input.demoUrl);
  const cleanImage = input.image.trim();

  // Merge any uncommitted tag text sitting in the input box on submit
  let finalTags = [...input.tags];
  if (input.pendingTagInput && input.pendingTagInput.trim()) {
    const merged = mergeTagTokens(input.pendingTagInput, finalTags);
    finalTags = merged.tags;
    if (merged.rejectedReason) {
      errors.tags = merged.rejectedReason;
    }
  }

  if (!title) {
    errors.title = 'Nama proyek wajib diisi.';
  } else if (title.length < PROJECT_LIMITS.TITLE_MIN) {
    errors.title = `Nama proyek minimal ${PROJECT_LIMITS.TITLE_MIN} karakter.`;
  } else if (title.length > PROJECT_LIMITS.TITLE_MAX) {
    errors.title = `Nama proyek maksimal ${PROJECT_LIMITS.TITLE_MAX} karakter.`;
  } else {
    const titleKey = normalizeTitleKey(title);
    const duplicate = existingProjects.find(
      (p) => p.id !== editingId && normalizeTitleKey(p.title) === titleKey
    );
    if (duplicate) {
      errors.title = `Proyek "${duplicate.title}" sudah ada di portofolio.`;
    }
  }

  if (!description) {
    errors.description = 'Deskripsi proyek wajib diisi.';
  } else if (description.length < PROJECT_LIMITS.DESC_MIN) {
    errors.description = `Deskripsi minimal ${PROJECT_LIMITS.DESC_MIN} karakter agar informatif.`;
  } else if (description.length > PROJECT_LIMITS.DESC_MAX) {
    errors.description = `Deskripsi maksimal ${PROJECT_LIMITS.DESC_MAX} karakter.`;
  }

  if (cleanGithub && !isValidHttpUrl(cleanGithub)) {
    errors.githubUrl = 'Tautan GitHub tidak valid (contoh: https://github.com/user/repo).';
  }

  if (cleanDemo && !isValidHttpUrl(cleanDemo)) {
    errors.demoUrl = 'Tautan Demo tidak valid (contoh: https://domain.com).';
  }

  if (cleanImage && !isValidImageSource(cleanImage)) {
    errors.image = 'Sumber gambar harus berupa URL https://, data:image, atau file aset (.png/.jpg/.webp).';
  }

  if (finalTags.length > PROJECT_LIMITS.MAX_TAGS) {
    errors.tags = `Maksimal ${PROJECT_LIMITS.MAX_TAGS} tag per proyek.`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      title,
      description,
      githubUrl: cleanGithub,
      demoUrl: cleanDemo,
      image: cleanImage,
      tags: finalTags.length > 0 ? finalTags : ['Project']
    }
  };
}

/** Estimate UTF-8 byte size of serialized projects array */
export function estimateProjectsStorageBytes(projects: Project[]): number {
  try {
    const json = JSON.stringify(projects);
    return new Blob([json]).size;
  } catch {
    return 0;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

/** Validate and normalize an imported JSON backup file */
export function parseImportedProjectsJson(raw: string): Project[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('File bukan JSON yang valid.');
  }

  if (!Array.isArray(parsed)) {
    throw new Error('Format backup harus berupa daftar (array) proyek.');
  }
  if (parsed.length === 0) {
    throw new Error('File backup kosong (0 proyek).');
  }

  const normalized: Project[] = [];
  for (let i = 0; i < parsed.length; i++) {
    const item = parsed[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') {
      throw new Error(`Item #${i + 1} pada file backup tidak valid.`);
    }
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    const description = typeof item.description === 'string' ? item.description.trim() : '';
    if (!title || !description) {
      throw new Error(`Item #${i + 1} wajib memiliki nama dan deskripsi.`);
    }
    normalized.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `import_${Date.now()}_${i}`,
      title,
      description,
      tags: Array.isArray(item.tags)
        ? item.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, PROJECT_LIMITS.MAX_TAGS)
        : ['Project'],
      githubUrl: typeof item.githubUrl === 'string' ? item.githubUrl.trim() : '',
      demoUrl: typeof item.demoUrl === 'string' ? item.demoUrl.trim() : '',
      image: typeof item.image === 'string' ? item.image.trim() : '',
      source: item.source === 'github' || item.source === 'static' || item.source === 'custom' ? item.source : 'custom',
      repoName: typeof item.repoName === 'string' ? item.repoName : undefined
    });
  }

  return normalized;
}
