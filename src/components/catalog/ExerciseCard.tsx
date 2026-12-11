/**
 * Card de exercício para o Catálogo
 */

import { Dumbbell, Play, Plus } from 'lucide-react';
import type { Exercise } from '../../types';
import { MUSCLE_GROUP_LABELS } from '../../utils/muscleGroups';

interface ExerciseCardProps {
  exercise: Exercise;
  onClick?: () => void;
  onAddToWorkout?: () => void;
  showAddButton?: boolean;
  isCustom?: boolean;
}

export function ExerciseCard({
  exercise,
  onClick,
  onAddToWorkout,
  showAddButton = false,
  isCustom = false,
}: ExerciseCardProps) {
  const muscleLabel = MUSCLE_GROUP_LABELS[exercise.muscleGroup];

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
      className="w-full flex items-start gap-3 p-3.5 bg-surface rounded-xl border border-border-subtle hover:bg-surface-elevated transition-colors text-left cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2DD4BF]/50"
      style={{ minHeight: '88px' }}
    >
      <div className="flex-shrink-0 w-11 h-11 rounded-lg flex items-center justify-center bg-[#1C2323] border border-[#242E2E] text-[#2DD4BF]">
        <Dumbbell className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1.5">
          <h3 className="font-medium text-text-primary truncate">{exercise.name}</h3>
          {isCustom && (
            <span className="flex-shrink-0 px-1.5 py-0.5 text-[10px] font-medium rounded bg-accent-soft text-accent">
              Custom
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-text-secondary text-xs mb-1.5">
          <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-accent-soft text-accent">
            {muscleLabel}
          </span>
          <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#1C2323] border border-[#242E2E] text-text-secondary">
            {exercise.equipment}
          </span>
        </div>

        {exercise.youtubeId && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClick?.();
            }}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:text-accent-active transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2DD4BF]/50 rounded px-1 -ml-1"
            aria-label="Ver preview da execução"
          >
            <Play className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            Preview
          </button>
        )}
      </div>

      {showAddButton && onAddToWorkout && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAddToWorkout();
          }}
          className="flex-shrink-0 flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg bg-accent-soft text-accent hover:bg-accent hover:text-bg transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2DD4BF]/50"
          aria-label="Adicionar ao treino"
        >
          <Plus className="w-5 h-5" strokeWidth={1.75} />
        </button>
      )}
    </div>
  );
}
