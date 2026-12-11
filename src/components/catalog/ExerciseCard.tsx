/**
 * Card de exercício para o Catálogo
 */

import { Dumbbell, Play, Plus } from 'lucide-react';
import type { Exercise } from '../../types';
import { MUSCLE_GROUP_LABELS, MUSCLE_GROUP_COLORS } from '../../utils/muscleGroups';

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
  const muscleColor = MUSCLE_GROUP_COLORS[exercise.muscleGroup];

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-start gap-3 p-3 bg-surface rounded-lg border border-border-subtle hover:bg-elevated transition-colors text-left"
      style={{ minHeight: '88px' }}
    >
      <div className="flex-shrink-0 w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: muscleColor }}>
        <Dumbbell className="w-6 h-6" style={{ color: '#0E1111' }} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <h3 className="font-medium text-primary truncate">{exercise.name}</h3>
          {isCustom && (
            <span className="flex-shrink-0 px-1.5 py-0.5 text-[10px] font-medium rounded bg-accent-soft text-accent-primary">
              Custom
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-secondary text-sm mb-1">
          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium" style={{ backgroundColor: `${muscleColor}33`, color: muscleColor }}>
            {muscleLabel}
          </span>
          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-elevated">
            <Dumbbell className="w-3 h-3" />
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
            className="flex items-center gap-1 text-[12px] text-accent-primary hover:text-accent-active transition-colors"
            aria-label="Ver preview da execução"
          >
            <Play className="w-3.5 h-3.5" />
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
          className="flex-shrink-0 p-2 rounded-lg bg-accent-soft text-accent-primary hover:bg-accent-primary hover:text-bg-primary transition-colors"
          aria-label="Adicionar ao treino"
        >
          <Plus className="w-5 h-5" />
        </button>
      )}
    </button>
  );
}