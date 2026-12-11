/**
 * Modal discreto de preview de execução (YouTube mudo recortado)
 */

import { X, Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Exercise } from '../../types';
import { cn } from '../../utils/cn';

interface YouTubePreviewModalProps {
  exercise: Exercise | null;
  isOpen: boolean;
  onClose: () => void;
}

const YOUTUBE_ORIGIN = 'https://www.youtube.com';

export function YouTubePreviewModal({ exercise, isOpen, onClose }: YouTubePreviewModalProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!isOpen || !exercise?.youtubeId) {
      setIsLoading(true);
      setHasError(false);
      return;
    }

    setIsLoading(true);
    setHasError(false);

    const iframe = iframeRef.current;
    if (iframe) {
      const start = exercise.previewStartSec || 0;
      const end = exercise.previewEndSec || start + 30;
      iframe.src = `${YOUTUBE_ORIGIN}/embed/${exercise.youtubeId}?autoplay=1&mute=1&controls=0&start=${start}&end=${end}&rel=0&modestbranding=1&iv_load_policy=3`;
    }
  }, [isOpen, exercise]);

  const handleLoad = () => {
    setIsLoading(false);
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  if (!isOpen || !exercise) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-title"
    >
      <div
        className="relative w-full max-w-md bg-surface rounded-xl border border-border-subtle overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-3 border-b border-border-subtle">
          <h2 id="preview-title" className="font-medium text-primary truncate pr-4">
            Preview: {exercise.name}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex-shrink-0 p-1.5 rounded-lg hover:bg-elevated transition-colors text-secondary hover:text-primary"
            aria-label="Fechar preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Area */}
        <div className="relative aspect-video bg-bg-primary overflow-hidden">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-accent-primary animate-spin" />
            </div>
          )}

          {hasError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
              <svg className="w-12 h-12 text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
                <line x1="7" y1="2" x2="7" y2="22" />
                <path d="M2 12h20" />
                <path d="M2 7h20" />
                <path d="M2 17h20" />
              </svg>
              <p className="text-secondary text-sm">Preview não disponível</p>
              <p className="text-secondary/60 text-xs">Este exercício não possui vídeo de referência</p>
            </div>
          )}

          <iframe
            ref={iframeRef}
            className={cn(
              'absolute inset-0 w-full h-full border-0',
              isLoading || hasError ? 'opacity-0 pointer-events-none' : 'opacity-100'
            )}
            title={`Preview de ${exercise.name}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            onLoad={handleLoad}
            onError={handleError}
            src=""
          />
        </div>

        {/* Footer info */}
        <div className="px-3 py-2 border-t border-border-subtle bg-elevated/50">
          <p className="text-xs text-secondary text-center">
            Vídeo mudo • Recorte automático • Toque fora para fechar
          </p>
        </div>
      </div>
    </div>
  );
}