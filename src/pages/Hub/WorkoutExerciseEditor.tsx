/**
 * Editor de exercício dentro do treino (inline)
 */

import { ChevronUp, ChevronDown, Trash2, GripVertical, Dumbbell, RotateCcw as RefreshIcon } from 'lucide-react';
import { useState, useRef, useEffect, useMemo } from 'react';
import type { WorkoutExercise, Exercise } from '../../types';
import { getMuscleGroupLabel, getMuscleGroupColor } from '../../utils/muscleGroups';

interface WorkoutExerciseEditorProps {
  workoutExercise: WorkoutExercise;
  exercise: Exercise | undefined;
  allExercises: Exercise[];
  index: number;
  total: number;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onDelete: () => void;
  onUpdate: (workoutExerciseId: string, updates: Partial<WorkoutExercise>) => void;
}

// Smart step calculation: 2.5kg when < 25kg, 5kg when >= 25kg
function getSmartStep(loadKg: number): number {
  return loadKg < 25 ? 2.5 : 5;
}

function roundToStep(value: number, step: number): number {
  return Math.round(value / step) * step;
}

export function WorkoutExerciseEditor({
  workoutExercise,
  exercise,
  allExercises,
  index,
  total,
  onReorder,
  onDelete,
  onUpdate,
}: WorkoutExerciseEditorProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isEditingExercise, setIsEditingExercise] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showExerciseSelector, setShowExerciseSelector] = useState(false);
  const [useSmartStep, setUseSmartStep] = useState(true);
  const [isEditingLoad, setIsEditingLoad] = useState(false);
  const [editLoadValue, setEditLoadValue] = useState('');
  const selectorRef = useRef<HTMLDivElement>(null);

  const smartStep = useMemo(() => getSmartStep(workoutExercise.defaultLoadKg), [workoutExercise.defaultLoadKg]);

  // Close selector when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (selectorRef.current && !selectorRef.current.contains(event.target as Node)) {
        setShowExerciseSelector(false);
      }
    }
    if (showExerciseSelector) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showExerciseSelector]);

  const filteredExercises = allExercises.filter((ex) =>
    ex.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    getMuscleGroupLabel(ex.muscleGroup).toLowerCase().includes(searchQuery.toLowerCase()) ||
    ex.equipment.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleExerciseSelect = (ex: Exercise) => {
    onUpdate(workoutExercise.id, {
      exerciseId: ex.id,
      // Reset to sensible defaults when changing exercise
      sets: 3,
      targetRepsMin: 8,
      targetRepsMax: 12,
      defaultLoadKg: 0,
      restSec: 120,
      cadence: { eccentricSec: 3, bottomPauseSec: 1, concentricSec: 1, topPauseSec: 0 },
      audioCycles: 10,
    });
    setShowExerciseSelector(false);
    setSearchQuery('');
  };

  const handleNumberChange = (field: keyof WorkoutExercise, value: string | number) => {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (!isNaN(num)) {
      onUpdate(workoutExercise.id, { [field]: num } as Partial<WorkoutExercise>);
    }
  };

  const handleCadenceChange = (field: keyof WorkoutExercise['cadence'], value: string | number) => {
    const num = typeof value === 'string' ? parseInt(value, 10) : value;
    if (!isNaN(num) && num >= 0) {
      onUpdate(workoutExercise.id, {
        cadence: { ...workoutExercise.cadence, [field]: num },
      });
    }
  };

  const handleLoadChange = (delta: number) => {
    const step = useSmartStep ? getSmartStep(workoutExercise.defaultLoadKg) : 1;
    const next = Math.max(0, Math.min(500, roundToStep(workoutExercise.defaultLoadKg + delta * step, step)));
    onUpdate(workoutExercise.id, { defaultLoadKg: next });
  };

  const handleLoadInputFocus = () => {
    setEditLoadValue(workoutExercise.defaultLoadKg.toString());
    setIsEditingLoad(true);
  };

  const handleLoadInputBlur = () => {
    const parsed = parseFloat(editLoadValue);
    if (!isNaN(parsed) && parsed >= 0 && parsed <= 500) {
      const step = useSmartStep ? getSmartStep(parsed) : 0.5;
      onUpdate(workoutExercise.id, { defaultLoadKg: roundToStep(parsed, step) });
    }
    setIsEditingLoad(false);
  };

  const handleLoadInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditLoadValue(e.target.value);
  };

  const handleLoadInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      setEditLoadValue(workoutExercise.defaultLoadKg.toString());
      e.currentTarget.blur();
    }
  };

  const muscleColor = exercise ? getMuscleGroupColor(exercise.muscleGroup) : '#2DD4BF';
  const muscleLabel = exercise ? getMuscleGroupLabel(exercise.muscleGroup) : '—';

  return (
    <div
      className="bg-surface rounded-xl border border-border-subtle overflow-hidden"
      style={{ borderLeft: `4px solid ${muscleColor}` }}
    >
      {/* Header */}
      <div className="flex items-center gap-3 p-3 border-b border-border-subtle bg-elevated/50">
        {/* Drag handle */}
        <button
          type="button"
          className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-bg-primary transition-colors"
          aria-label="Reordenar exercício"
        >
          <GripVertical className="w-5 h-5" />
        </button>

        {/* Exercise selector / name */}
        <div className="flex-1 min-w-0">
          {isEditingExercise ? (
            <div className="relative" ref={selectorRef}>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setShowExerciseSelector(true)}
                placeholder="Buscar exercício..."
                className="w-full px-3 py-2 rounded-lg bg-bg-primary border border-accent-primary text-primary placeholder-secondary/50 text-sm"
                autoComplete="off"
                aria-label="Buscar exercício"
              />
              {showExerciseSelector && filteredExercises.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-surface border border-border-subtle rounded-lg shadow-lg max-h-60 overflow-y-auto z-10">
                  {filteredExercises.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => handleExerciseSelect(ex)}
                      className="w-full px-3 py-2 text-left text-sm hover:bg-elevated transition-colors flex items-center gap-2 border-b border-border-subtle last:border-0"
                    >
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: getMuscleGroupColor(ex.muscleGroup) }}>
                        <Dumbbell className="w-4 h-4" style={{ color: '#0E1111' }} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-primary truncate">{ex.name}</p>
                        <p className="text-xs text-secondary">{getMuscleGroupLabel(ex.muscleGroup)} • {ex.equipment}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {showExerciseSelector && filteredExercises.length === 0 && searchQuery && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-surface border border-border-subtle rounded-lg shadow-lg p-3 z-10 text-center text-secondary text-sm">
                  Nenhum exercício encontrado
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditingExercise(true)}
              className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-elevated transition-colors text-left"
            >
              <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${muscleColor}33` }}>
                <Dumbbell className="w-5 h-5" style={{ color: muscleColor }} />
              </div>
              <div className="min-w-0">
                <p className="font-medium text-primary truncate">{exercise?.name || 'Selecione um exercício'}</p>
                <p className="text-xs text-secondary flex items-center gap-1">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-medium" style={{ backgroundColor: `${muscleColor}33`, color: muscleColor }}>
                    {muscleLabel}
                  </span>
                  {exercise && ` • ${exercise.equipment}`}
                </p>
              </div>
            </button>
          )}
        </div>

        {/* Expand/Collapse */}
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-bg-primary transition-colors"
          aria-label={isExpanded ? 'Recolher' : 'Expandir'}
          aria-expanded={isExpanded}
        >
          {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </button>

        {/* Delete */}
        <button
          type="button"
          onClick={onDelete}
          className="p-1.5 rounded-lg text-secondary hover:text-danger hover:bg-danger-soft transition-colors"
          aria-label="Remover exercício"
        >
          <Trash2 className="w-5 h-5" />
        </button>
      </div>

      {/* Expanded Fields */}
      {isExpanded && (
        <div className="p-3 space-y-3 animate-in slide-in-from-top-2 duration-150">
          {/* Row 1: Sets, Reps Min/Max */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-secondary mb-1">Séries</label>
              <input
                type="number"
                value={workoutExercise.sets}
                onChange={(e) => handleNumberChange('sets', e.target.value)}
                min="1"
                max="20"
                className="w-full px-3 py-2 rounded-lg bg-bg-primary border border-border-subtle focus:border-accent-primary text-primary text-sm text-center font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-secondary mb-1">Reps Mín</label>
              <input
                type="number"
                value={workoutExercise.targetRepsMin}
                onChange={(e) => handleNumberChange('targetRepsMin', e.target.value)}
                min="1"
                max="100"
                className="w-full px-3 py-2 rounded-lg bg-bg-primary border border-border-subtle focus:border-accent-primary text-primary text-sm text-center font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-secondary mb-1">Reps Máx</label>
              <input
                type="number"
                value={workoutExercise.targetRepsMax}
                onChange={(e) => handleNumberChange('targetRepsMax', e.target.value)}
                min="1"
                max="100"
                className="w-full px-3 py-2 rounded-lg bg-bg-primary border border-border-subtle focus:border-accent-primary text-primary text-sm text-center font-mono tabular-nums"
              />
            </div>
          </div>

          {/* Row 2: Load, Rest, Audio Cycles */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-secondary mb-1">Carga (kg)</label>
              <div className="relative">
                {isEditingLoad ? (
                  <input
                    type="number"
                    value={editLoadValue}
                    onChange={handleLoadInputChange}
                    onBlur={handleLoadInputBlur}
                    onKeyDown={handleLoadInputKeyDown}
                    onFocus={(e) => e.target.select()}
                    min="0"
                    max="500"
                    step="0.5"
                    inputMode="decimal"
                    className="w-full px-3 py-2 rounded-lg bg-bg-primary border border-accent-primary text-primary text-sm text-center font-mono tabular-nums focus:outline-none"
                    ref={(el) => el?.focus()}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={handleLoadInputFocus}
                    className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-primary text-sm font-mono tabular-nums text-center hover:bg-surface-elevated transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2DD4BF]/50"
                  >
                    {workoutExercise.defaultLoadKg}
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs text-secondary mb-1">Descanso (s)</label>
              <input
                type="number"
                value={workoutExercise.restSec}
                onChange={(e) => handleNumberChange('restSec', e.target.value)}
                min="0"
                max="600"
                step="5"
                className="w-full px-3 py-2 rounded-lg bg-bg-primary border border-border-subtle focus:border-accent-primary text-primary text-sm text-center font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-secondary mb-1">Ciclos Áudio</label>
              <input
                type="number"
                value={workoutExercise.audioCycles}
                onChange={(e) => handleNumberChange('audioCycles', e.target.value)}
                min="1"
                max="50"
                className="w-full px-3 py-2 rounded-lg bg-bg-primary border border-border-subtle focus:border-accent-primary text-primary text-sm text-center font-mono tabular-nums"
              />
            </div>
          </div>

          {/* Smart Step Toggle for Load */}
          <div className="flex items-center justify-start gap-2">
            <button
              type="button"
              onClick={() => handleLoadChange(-1)}
              disabled={isEditingLoad}
              aria-label={`Diminuir carga em ${useSmartStep ? smartStep : 1} kg`}
              className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-border-subtle bg-surface text-text-primary transition-colors hover:bg-surface-elevated active:border-accent disabled:opacity-40"
            >
              <ChevronDown className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleLoadChange(1)}
              disabled={isEditingLoad}
              aria-label={`Aumentar carga em ${useSmartStep ? smartStep : 1} kg`}
              className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-border-subtle bg-surface text-text-primary transition-colors hover:bg-surface-elevated active:border-accent disabled:opacity-40"
            >
              <ChevronUp className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setUseSmartStep(!useSmartStep)}
              disabled={isEditingLoad}
              className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-border-subtle bg-surface text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary disabled:opacity-40"
              aria-label={useSmartStep ? 'Passo fixo 1kg' : `Passo inteligente (${smartStep}kg)`}
              title={useSmartStep ? 'Passo: Auto (2.5/5kg)' : 'Passo: 1kg'}
            >
              <RefreshIcon size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <span className="text-xs text-text-secondary px-2">
              {useSmartStep ? `Auto (${smartStep}kg)` : '1kg'}
            </span>
          </div>

          {/* Row 3: Cadence Config */}
          <div className="pt-2 border-t border-border-subtle">
            <label className="block text-xs text-secondary mb-2 flex items-center gap-1">
              Cadência (s)
              <span className="text-xs px-1.5 py-0.5 rounded bg-accent-soft text-accent-primary">
                Excêntrica • Along. • Concêntrica • Contração
              </span>
            </label>
            <div className="grid grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-secondary mb-1">Excêntrica</label>
                <input
                  type="number"
                  value={workoutExercise.cadence.eccentricSec}
                  onChange={(e) => handleCadenceChange('eccentricSec', e.target.value)}
                  min="0"
                  max="10"
                  className="w-full px-3 py-2 rounded-lg bg-bg-primary border border-border-subtle focus:border-accent-primary text-primary text-sm text-center font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-secondary mb-1">Alongamento</label>
                <input
                  type="number"
                  value={workoutExercise.cadence.bottomPauseSec}
                  onChange={(e) => handleCadenceChange('bottomPauseSec', e.target.value)}
                  min="0"
                  max="10"
                  className="w-full px-3 py-2 rounded-lg bg-bg-primary border border-border-subtle focus:border-accent-primary text-primary text-sm text-center font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-secondary mb-1">Concêntrica</label>
                <input
                  type="number"
                  value={workoutExercise.cadence.concentricSec}
                  onChange={(e) => handleCadenceChange('concentricSec', e.target.value)}
                  min="0"
                  max="10"
                  className="w-full px-3 py-2 rounded-lg bg-bg-primary border border-border-subtle focus:border-accent-primary text-primary text-sm text-center font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-secondary mb-1">Contração</label>
                <input
                  type="number"
                  value={workoutExercise.cadence.topPauseSec}
                  onChange={(e) => handleCadenceChange('topPauseSec', e.target.value)}
                  min="0"
                  max="10"
                  className="w-full px-3 py-2 rounded-lg bg-bg-primary border border-border-subtle focus:border-accent-primary text-primary text-sm text-center font-mono tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Move Up/Down Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-subtle">
            {index > 0 && (
              <button
                type="button"
                onClick={() => onReorder(index, index - 1)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-secondary hover:text-primary hover:bg-elevated transition-colors flex items-center gap-1"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                Subir
              </button>
            )}
            {index < total - 1 && (
              <button
                type="button"
                onClick={() => onReorder(index, index + 1)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-secondary hover:text-primary hover:bg-elevated transition-colors flex items-center gap-1"
              >
                <ChevronDown className="w-3.5 h-3.5" />
                Descer
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}