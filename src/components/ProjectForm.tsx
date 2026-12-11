import React, { useState, useEffect, useId } from 'react';
import { Project } from '../types';
import {
  PROJECT_LIMITS,
  ProjectFormErrors,
  SanitizedProjectPayload,
  mergeTagTokens,
  normalizeImagePath,
  validateProjectForm,
  formatBytes
} from '../utils/projectValidation';
import { compressImageFile } from '../utils/imageCompression';

interface ProjectFormProps {
  mode: 'create' | 'edit';
  initialProject?: Project | null;
  existingProjects: Project[];
  submitLabel: string;
  onCancel?: () => void;
  onSubmit: (payload: SanitizedProjectPayload) => boolean;
  showToast: (msg: string) => void;
}

export const ProjectForm: React.FC<ProjectFormProps> = ({
  mode,
  initialProject,
  existingProjects,
  submitLabel,
  onCancel,
  onSubmit,
  showToast
}) => {
  const formId = useId();
  const [title, setTitle] = useState(initialProject?.title ?? '');
  const [description, setDescription] = useState(initialProject?.description ?? '');
  const [githubUrl, setGithubUrl] = useState(initialProject?.githubUrl ?? '');
  const [demoUrl, setDemoUrl] = useState(initialProject?.demoUrl ?? '');
  const [image, setImage] = useState(initialProject?.image ?? '');
  const [tags, setTags] = useState<string[]>(
    Array.isArray(initialProject?.tags) ? [...initialProject.tags] : []
  );
  const [tagInput, setTagInput] = useState('');

  const [errors, setErrors] = useState<ProjectFormErrors>({});
  const [isCompressing, setIsCompressing] = useState(false);
  const [imageMeta, setImageMeta] = useState<string | null>(null);
  const [previewStatus, setPreviewStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');

  // Sync if editing a different project
  useEffect(() => {
    if (mode === 'edit' && initialProject) {
      setTitle(initialProject.title);
      setDescription(initialProject.description);
      setGithubUrl(initialProject.githubUrl || '');
      setDemoUrl(initialProject.demoUrl || '');
      setImage(initialProject.image || '');
      setTags(Array.isArray(initialProject.tags) ? [...initialProject.tags] : []);
      setTagInput('');
      setErrors({});
      setImageMeta(null);
    }
  }, [mode, initialProject?.id]);

  // Track image preview load status
  useEffect(() => {
    const trimmed = image.trim();
    if (!trimmed) {
      setPreviewStatus('idle');
      return;
    }
    setPreviewStatus('loading');
  }, [image]);

  const clearFieldError = (field: keyof ProjectFormErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const commitTagInput = (raw: string) => {
    if (!raw.trim()) return;
    const { tags: merged, rejectedReason } = mergeTagTokens(raw, tags);
    setTags(merged);
    setTagInput('');
    if (rejectedReason) {
      setErrors((prev) => ({ ...prev, tags: rejectedReason }));
    } else {
      clearFieldError('tags');
    }
  };

  const handleTagInputChange = (val: string) => {
    if (val.includes(',') || val.includes('，')) {
      const parts = val.split(/[,，]/);
      const trailing = parts.pop() ?? '';
      const toCommit = parts.join(',');
      if (toCommit.trim()) {
        const { tags: merged, rejectedReason } = mergeTagTokens(toCommit, tags);
        setTags(merged);
        if (rejectedReason) {
          setErrors((prev) => ({ ...prev, tags: rejectedReason }));
        } else {
          clearFieldError('tags');
        }
      }
      setTagInput(trailing);
      return;
    }
    setTagInput(val);
    clearFieldError('tags');
  };

  const handleFileUpload = async (file: File) => {
    setIsCompressing(true);
    clearFieldError('image');
    try {
      const result = await compressImageFile(file);
      setImage(result.dataUrl);
      setImageMeta(`${result.format.toUpperCase()} · ${result.width}x${result.height} · ${formatBytes(result.byteSize)}`);
      showToast(`Gambar dikompresi (${formatBytes(result.byteSize)}).`);
    } catch (err: any) {
      const msg = err?.message || 'Gagal memproses gambar.';
      setErrors((prev) => ({ ...prev, image: msg }));
      showToast(msg);
    } finally {
      setIsCompressing(false);
    }
  };

  const handleResetForm = () => {
    setTitle('');
    setDescription('');
    setGithubUrl('');
    setDemoUrl('');
    setImage('');
    setTags([]);
    setTagInput('');
    setErrors({});
    setImageMeta(null);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isCompressing) {
      showToast('Tunggu proses kompresi gambar selesai.');
      return;
    }

    const { isValid, errors: nextErrors, sanitized } = validateProjectForm(
      {
        title,
        description,
        githubUrl,
        demoUrl,
        image,
        tags,
        pendingTagInput: tagInput
      },
      existingProjects,
      mode === 'edit' ? initialProject?.id : null
    );

    if (!isValid) {
      setErrors(nextErrors);
      const firstError = Object.values(nextErrors)[0];
      if (firstError) showToast(firstError);
      return;
    }

    // Sync any auto-committed pending tags
    setTags(sanitized.tags);
    setTagInput('');
    setErrors({});

    const saved = onSubmit(sanitized);
    if (saved && mode === 'create') {
      handleResetForm();
    }
  };

  const descLen = description.trim().length;
  const titleLen = title.trim().length;

  return (
    <form className="proj-form-grid" onSubmit={handleFormSubmit} noValidate>
      <div className="proj-form-field">
        <div className="proj-field-label-row">
          <label htmlFor={`${formId}-title`}>NAMA PROYEK *</label>
          <span className={`proj-char-counter ${titleLen > PROJECT_LIMITS.TITLE_MAX ? 'over' : ''}`}>
            {titleLen}/{PROJECT_LIMITS.TITLE_MAX}
          </span>
        </div>
        <input
          id={`${formId}-title`}
          type="text"
          maxLength={PROJECT_LIMITS.TITLE_MAX + 10}
          placeholder="Contoh: KadalApi Trading Terminal"
          value={title}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? `${formId}-title-err` : undefined}
          className={errors.title ? 'proj-input-error' : undefined}
          onChange={(e) => {
            setTitle(e.target.value);
            clearFieldError('title');
          }}
        />
        {errors.title && (
          <div id={`${formId}-title-err`} className="proj-field-error" role="alert">
            {errors.title}
          </div>
        )}
      </div>

      <div className="proj-form-field">
        <div className="proj-field-label-row">
          <label htmlFor={`${formId}-desc`}>DESKRIPSI PROYEK *</label>
          <span className={`proj-char-counter ${descLen > PROJECT_LIMITS.DESC_MAX ? 'over' : ''}`}>
            {descLen}/{PROJECT_LIMITS.DESC_MAX}
          </span>
        </div>
        <textarea
          id={`${formId}-desc`}
          rows={3}
          maxLength={PROJECT_LIMITS.DESC_MAX + 20}
          placeholder="Jelaskan fitur utama, masalah yang diselesaikan, dan teknologi inti..."
          value={description}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? `${formId}-desc-err` : undefined}
          className={errors.description ? 'proj-input-error' : undefined}
          onChange={(e) => {
            setDescription(e.target.value);
            clearFieldError('description');
          }}
        />
        {errors.description && (
          <div id={`${formId}-desc-err`} className="proj-field-error" role="alert">
            {errors.description}
          </div>
        )}
      </div>

      <div className="proj-form-grid-2col">
        <div className="proj-form-field">
          <label htmlFor={`${formId}-github`}>TAUTAN GITHUB (OPSIONAL)</label>
          <input
            id={`${formId}-github`}
            type="url"
            inputMode="url"
            placeholder="https://github.com/username/repo"
            value={githubUrl}
            aria-invalid={Boolean(errors.githubUrl)}
            aria-describedby={errors.githubUrl ? `${formId}-github-err` : undefined}
            className={errors.githubUrl ? 'proj-input-error' : undefined}
            onChange={(e) => {
              setGithubUrl(e.target.value);
              clearFieldError('githubUrl');
            }}
          />
          {errors.githubUrl && (
            <div id={`${formId}-github-err`} className="proj-field-error" role="alert">
              {errors.githubUrl}
            </div>
          )}
        </div>

        <div className="proj-form-field">
          <label htmlFor={`${formId}-demo`}>TAUTAN DEMO / WEBSITE (OPSIONAL)</label>
          <input
            id={`${formId}-demo`}
            type="url"
            inputMode="url"
            placeholder="https://demo.domain.com"
            value={demoUrl}
            aria-invalid={Boolean(errors.demoUrl)}
            aria-describedby={errors.demoUrl ? `${formId}-demo-err` : undefined}
            className={errors.demoUrl ? 'proj-input-error' : undefined}
            onChange={(e) => {
              setDemoUrl(e.target.value);
              clearFieldError('demoUrl');
            }}
          />
          {errors.demoUrl && (
            <div id={`${formId}-demo-err`} className="proj-field-error" role="alert">
              {errors.demoUrl}
            </div>
          )}
        </div>
      </div>

      <div className="proj-form-field">
        <div className="proj-field-label-row">
          <label htmlFor={`${formId}-tag`}>TAG TEKNOLOGI</label>
          <span className="proj-char-counter">
            {tags.length}/{PROJECT_LIMITS.MAX_TAGS}
          </span>
        </div>
        <div className={`proj-tags-manager ${errors.tags ? 'proj-input-error' : ''}`}>
          <div className="proj-tags-chips-list">
            {tags.length === 0 ? (
              <span className="proj-tag-empty-hint">Belum ada tag. Ketik di bawah lalu tekan Enter atau koma.</span>
            ) : (
              tags.map((t, tIdx) => (
                <span key={`${t}-${tIdx}`} className="proj-tag-chip">
                  <span className="proj-tag-text">{t}</span>
                  <button
                    type="button"
                    className="proj-tag-del-btn"
                    onClick={() => {
                      setTags(tags.filter((_, i) => i !== tIdx));
                      clearFieldError('tags');
                    }}
                    aria-label={`Hapus tag ${t}`}
                  >
                    &times;
                  </button>
                </span>
              ))
            )}
          </div>
          <div className="proj-tag-input-row">
            <input
              id={`${formId}-tag`}
              type="text"
              className="proj-tag-new-input"
              placeholder="React, TypeScript, Vite..."
              value={tagInput}
              disabled={tags.length >= PROJECT_LIMITS.MAX_TAGS}
              onChange={(e) => handleTagInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitTagInput(tagInput);
                }
              }}
            />
            <button
              type="button"
              className="proj-btn-action proj-btn-primary proj-btn-add-tag"
              disabled={!tagInput.trim() || tags.length >= PROJECT_LIMITS.MAX_TAGS}
              onClick={() => commitTagInput(tagInput)}
            >
              + Tambah
            </button>
          </div>
        </div>
        {errors.tags && (
          <div className="proj-field-error" role="alert">
            {errors.tags}
          </div>
        )}
      </div>

      <div className="proj-form-field">
        <label htmlFor={`${formId}-image`}>COVER / PREVIEW PROYEK (OPSIONAL)</label>
        <div className="proj-upload-row">
          <input
            id={`${formId}-image`}
            type="text"
            placeholder="URL gambar (https://...) atau nama file aset"
            value={image}
            aria-invalid={Boolean(errors.image)}
            className={errors.image ? 'proj-input-error' : undefined}
            onChange={(e) => {
              setImage(e.target.value);
              setImageMeta(null);
              clearFieldError('image');
            }}
          />
          <label className={`proj-btn-upload ${isCompressing ? 'disabled' : ''}`}>
            <span>{isCompressing ? 'Memproses...' : 'Pilih File'}</span>
            <input
              type="file"
              accept="image/*"
              disabled={isCompressing}
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFileUpload(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>
        {errors.image && (
          <div className="proj-field-error" role="alert">
            {errors.image}
          </div>
        )}
        {image.trim() && (
          <div className="proj-upload-preview-bar">
            <div className="proj-upload-thumb">
              <img
                src={normalizeImagePath(image)}
                alt="Preview Cover"
                onLoad={() => setPreviewStatus('loaded')}
                onError={(e) => {
                  setPreviewStatus('error');
                  (e.currentTarget as HTMLImageElement).style.opacity = '0.35';
                }}
                style={{ opacity: previewStatus === 'error' ? 0.35 : 1 }}
              />
            </div>
            <div className="proj-upload-info">
              <span className="proj-upload-filename">
                {previewStatus === 'error'
                  ? 'Gambar gagal dimuat — periksa tautan atau unggah file baru'
                  : imageMeta
                    ? `Siap (${imageMeta})`
                    : previewStatus === 'loading'
                      ? 'Memuat pratinjau gambar...'
                      : 'Gambar aktif terpasang'}
              </span>
              <button
                type="button"
                className="proj-btn-action proj-btn-delete proj-btn-sm"
                onClick={() => {
                  setImage('');
                  setImageMeta(null);
                  clearFieldError('image');
                }}
              >
                Hapus Gambar
              </button>
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '8px', marginTop: '4px', flexWrap: 'wrap', width: '100%' }}>
        <button
          type="submit"
          className="proj-btn-action proj-btn-primary"
          style={{ flex: '1 1 220px', width: '100%' }}
          disabled={isCompressing}
        >
          {isCompressing ? 'Memproses Gambar...' : submitLabel}
        </button>
        {mode === 'create' && (title || description || githubUrl || demoUrl || image || tags.length > 0) && (
          <button type="button" className="proj-btn-action" onClick={handleResetForm}>
            Bersihkan Form
          </button>
        )}
        {onCancel && (
          <button type="button" className="proj-btn-action" onClick={onCancel}>
            Batal
          </button>
        )}
      </div>
    </form>
  );
};
