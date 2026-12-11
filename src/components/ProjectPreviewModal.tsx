import React, { useEffect, useState } from 'react';
import { Language, Project } from '../types';
import { normalizeImagePath } from '../utils/projectValidation';

interface ProjectPreviewModalProps {
  project: Project;
  lang: Language;
  onClose: () => void;
}

export const ProjectPreviewModal: React.FC<ProjectPreviewModalProps> = ({
  project,
  lang,
  onClose
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [project.id, project.image]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const rawImage = project.image?.trim() || '';
  const hasImage = Boolean(rawImage) && !imgFailed;
  const imageSrc = hasImage ? normalizeImagePath(rawImage) : '';
  const primaryTag = project.tags?.[0] || 'PROJECT';
  const hasDemo = Boolean(project.demoUrl && project.demoUrl.trim());

  return (
    <div
      className="proj-preview-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="projPreviewTitle"
    >
      <div className="proj-preview-backdrop" onClick={onClose} />

      <article className="proj-preview-card">
        <button
          type="button"
          className="proj-preview-close"
          onClick={onClose}
          aria-label={lang === 'id' ? 'Tutup pratinjau' : 'Close preview'}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <div className="proj-preview-media">
          {hasImage ? (
            <img
              src={imageSrc}
              alt={`${project.title} Cover`}
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div className="proj-thumb-pixel-cover">
              <div className="pixel-cover-badge">{primaryTag}</div>
              <div className="pixel-cover-name">{project.title}</div>
            </div>
          )}
        </div>

        <div className="proj-preview-body">
          <h3 id="projPreviewTitle">{project.title}</h3>
          <p className="proj-preview-desc">{project.description}</p>

          {project.tags && project.tags.length > 0 && (
            <div className="proj-preview-tags">
              {project.tags.map((tag, idx) => (
                <span key={`${tag}-${idx}`}>{tag}</span>
              ))}
            </div>
          )}

          <div className="proj-preview-foot">
            <div className="proj-preview-links">
              {hasDemo ? (
                <a
                  href={project.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="proj-preview-btn proj-preview-btn-primary"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M14 3h7v7M21 3l-9 9M5 5h6v2H7v10h10v-4h2v6H5z" />
                  </svg>
                  <span>{lang === 'id' ? 'Buka Demo' : 'Live Demo'}</span>
                </a>
              ) : (
                <a
                  href="#contact"
                  onClick={onClose}
                  className="proj-preview-btn proj-preview-btn-primary"
                >
                  <span>{lang === 'id' ? 'Hubungi' : 'Inquire'}</span>
                </a>
              )}
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="proj-preview-btn"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2a10 10 0 00-3.16 19.5c.5.1.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.46-1.16-1.11-1.47-1.11-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.1.39-1.99 1.03-2.69-.1-.26-.45-1.29.1-2.68 0 0 .84-.27 2.75 1.02a9.4 9.4 0 015 0c1.91-1.3 2.75-1.02 2.75-1.02.55 1.4.2 2.42.1 2.68.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.94.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0012 2z" />
                  </svg>
                  <span>GitHub</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </article>
    </div>
  );
};
