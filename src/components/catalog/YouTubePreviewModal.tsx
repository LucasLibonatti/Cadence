/**
 * Modal minimalista de preview de execução (Postura)
 * Suporta YouTube (embed limpo com recorte) e links diretos .mp4 / .webm
 * Inclui ajuste fino de tempo inicial (-5s/+5s) para recalibração
 */

import { X, Loader2, Minus, Plus } from 'lucide-react';
import { useEffect, useState, useCallback } from 'react';
import type { Exercise } from '../../types';
import { cn } from '../../utils/cn';

interface YouTubePreviewModalProps {
  exercise: Exercise | null;
  isOpen: boolean;
  onClose: () => void;
}

const YOUTUBE_EMBED_ORIGIN = 'https://www.youtube.com';
const DIRECT_VIDEO_PATTERN = /\.(mp4|webm)(\?.*)?$/i;

function isDirectVideoUrl(value: string): boolean {
  return DIRECT_VIDEO_PATTERN.test(value.trim());
}

function buildYouTubeEmbedUrl(exercise: Exercise, startOffsetSec = 0): string {
  const youtubeId = encodeURIComponent((exercise.youtubeId ?? '').trim());
  const baseStart = exercise.previewStartSec ?? 0;
  const start = Math.max(0, baseStart + startOffsetSec);
  const end = exercise.previewEndSec ?? baseStart + 30;
  // Parâmetros para preview limpo: autoplay COM ÁUDIO, sem controles, sem overlays, loop no próprio vídeo
  return `${YOUTUBE_EMBED_ORIGIN}/embed/${youtubeId}?autoplay=1&mute=0&controls=0&disablekb=1&fs=0&modestbranding=1&rel=0&iv_load_policy=3&cc_load_policy=0&playsinline=1&loop=1&playlist=${youtubeId}&start=${start}&end=${end}`;
}

export function YouTubePreviewModal({ exercise, isOpen, onClose }: YouTubePreviewModalProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [startOffsetSec, setStartOffsetSec] = useState(0);

  const mediaSource = exercise?.youtubeId?.trim() ?? '';
  const isDirectVideo = mediaSource ? isDirectVideoUrl(mediaSource) : false;

  const adjustStartOffset = useCallback((delta: number) => {
    setStartOffsetSec((prev) => Math.max(-baseStart, prev + delta));
  }, []);

  const baseStart = exercise?.previewStartSec ?? 0;

  useEffect(() => {
    if (!isOpen || !mediaSource) {
      setIsLoading(false);
      setHasError(!mediaSource);
      return;
    }

    setIsLoading(true);
    setHasError(false);
  }, [isOpen, mediaSource, startOffsetSec]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !exercise) return null;

  const embedUrl = mediaSource && !isDirectVideo ? buildYouTubeEmbedUrl(exercise, startOffsetSec) : '';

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
            <>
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
              {/* Time adjustment controls for YouTube videos */}
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
                <button
                  type="button"
                  onClick={() => adjustStartOffset(-5)}
                  disabled={startOffsetSec <= -baseStart}
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-surface/90 backdrop-blur-sm border border-border-subtle text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2DD4BF]/50"
                  aria-label="Recuar 5 segundos"
                >
                  <Minus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <span className="px-2 py-1 text-xs font-mono tabular-nums text-text-primary bg-surface/90 backdrop-blur-sm border border-border-subtle rounded-lg min-w-[3.5rem] text-center">
                  {startOffsetSec >= 0 ? '+' : ''}{startOffsetSec}s
                </span>
                <button
                  type="button"
                  onClick={() => adjustStartOffset(5)}
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-surface/90 backdrop-blur-sm border border-border-subtle text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2DD4BF]/50"
                  aria-label="Avançar 5 segundos"
                >
                  <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
