/**
 * Modal minimalista de preview de execução (Postura)
 * Suporta YouTube (youtube-nocookie sem overlays) e links diretos .mp4 / .webm
 */

import { X, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Exercise } from '../../types';
import { cn } from '../../utils/cn';

interface YouTubePreviewModalProps {
  exercise: Exercise | null;
  isOpen: boolean;
  onClose: () => void;
}

const YOUTUBE_NOCOOKIE_ORIGIN = 'https://www.youtube-nocookie.com';
const DIRECT_VIDEO_PATTERN = /\.(mp4|webm)(\?.*)?$/i;

function isDirectVideoUrl(value: string): boolean {
  return DIRECT_VIDEO_PATTERN.test(value.trim());
}

function buildYouTubeEmbedUrl(exercise: Exercise): string {
  const youtubeId = encodeURIComponent((exercise.youtubeId ?? '').trim());
  const start = exercise.previewStartSec ?? 0;
  const end = exercise.previewEndSec ?? start + 30;
  return `${YOUTUBE_NOCOOKIE_ORIGIN}/embed/${youtubeId}?autoplay=1&mute=1&controls=0&disablekb=1&fs=0&modestbranding=1&rel=0&iv_load_policy=3&cc_load_policy=0&playsinline=1&loop=1&playlist=${youtubeId}&start=${start}&end=${end}`;
}

export function YouTubePreviewModal({ exercise, isOpen, onClose }: YouTubePreviewModalProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const mediaSource = exercise?.youtubeId?.trim() ?? '';
  const isDirectVideo = mediaSource ? isDirectVideoUrl(mediaSource) : false;

  useEffect(() => {
    if (!isOpen || !mediaSource) {
      setIsLoading(false);
      setHasError(!mediaSource);
      return;
    }

    setIsLoading(true);
    setHasError(false);
  }, [isOpen, mediaSource]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !exercise) return null;

  const embedUrl = mediaSource && !isDirectVideo ? buildYouTubeEmbedUrl(exercise) : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1111]/85 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-title"
    >
      <div
        className="relative w-full max-w-md rounded-xl border border-border-subtle bg-surface overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Minimalist Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-border-subtle">
          <h2 id="preview-title" className="text-sm font-semibold text-text-primary truncate">
            {exercise.name}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex-shrink-0 flex items-center justify-center min-h-[44px] min-w-[44px] -mr-2 rounded-lg text-text-secondary hover:bg-surface-elevated hover:text-text-primary transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2DD4BF]/50"
            aria-label="Fechar preview"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Clean Video Viewport */}
        <div className="relative aspect-video w-full overflow-hidden bg-[#0E1111]">
          {isLoading && !hasError && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0E1111]">
              <Loader2 className="w-7 h-7 text-accent animate-spin" strokeWidth={1.75} />
            </div>
          )}

          {hasError || !mediaSource ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 p-4 text-center">
              <p className="text-sm font-medium text-text-secondary">Preview indisponível</p>
              <p className="text-xs text-text-secondary/70">
                Este exercício não possui vídeo de referência.
              </p>
            </div>
          ) : isDirectVideo ? (
            <video
              key={mediaSource}
              src={mediaSource}
              autoPlay
              loop
              muted
              playsInline
              onLoadedData={() => setIsLoading(false)}
              onError={() => {
                setIsLoading(false);
                setHasError(true);
              }}
              className={cn(
                'h-full w-full object-cover transition-opacity duration-150',
                isLoading ? 'opacity-0' : 'opacity-100',
              )}
            />
          ) : (
            <iframe
              key={embedUrl}
              src={embedUrl}
              title={`Preview de ${exercise.name}`}
              allow="autoplay; encrypted-media; picture-in-picture"
              onLoad={() => setIsLoading(false)}
              onError={() => {
                setIsLoading(false);
                setHasError(true);
              }}
              className={cn(
                'absolute inset-0 h-full w-full border-0 pointer-events-none scale-[1.35] object-cover transition-opacity duration-150',
                isLoading ? 'opacity-0' : 'opacity-100',
              )}
            />
          )}
        </div>
      </div>
    </div>
  );
}
