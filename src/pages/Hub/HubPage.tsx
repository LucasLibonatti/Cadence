/**
 * Página Hub de Treinos
 * - Lista dos treinos da semana
 * - Visualização dos exercícios de cada treino
 * - Botão "Iniciar Treino"
 * - Editor completo do treino (add/remove/reordenar, configurar todos campos)
 */

import { useState, useEffect, useMemo } from 'react';
import { Plus, Play, ChevronDown, ChevronUp, Trash2, Edit, Save, X, Dumbbell, Loader2 } from 'lucide-react';
import type { Workout, WorkoutExercise, Exercise } from '../../types';
import { getWorkouts, getExercises, addWorkout, upsertWorkout, deleteWorkout, addExerciseToWorkout, removeExerciseFromWorkout, reorderWorkoutExercises, updateWorkoutExercise, generateId } from '../../storage/localStore';
import { seedWorkouts } from '../../data/seedExercises';
import { WorkoutExerciseEditor } from './WorkoutExerciseEditor';
import { cn } from '../../utils/cn';

const STORAGE_INITIALIZED_KEY = 'cadence:hubInitialized';

export function HubPage({ onStartWorkout }: { onStartWorkout: (workoutId: string) => void }) {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [editingWorkoutId, setEditingWorkoutId] = useState<string | null>(null);
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [showNewWorkoutModal, setShowNewWorkoutModal] = useState(false);
  const [newWorkoutName, setNewWorkoutName] = useState('');
  const [newWorkoutDay, setNewWorkoutDay] = useState('Segunda-feira');
  const [isSaving, setIsSaving] = useState(false);

  const daysOfWeek = [
    'Segunda-feira',
    'Terça-feira',
    'Quarta-feira',
    'Quinta-feira',
    'Sexta-feira',
    'Sábado',
    'Domingo',
  ];

  // Initialize workouts and exercises
  useEffect(() => {
    const storedWorkouts = getWorkouts();
    const storedExercises = getExercises();

    if (storedWorkouts.length === 0) {
      // Save seed workouts
      seedWorkouts.forEach((wk) => addWorkout(wk));
      setWorkouts(seedWorkouts);
      localStorage.setItem(STORAGE_INITIALIZED_KEY, 'true');
    } else {
      setWorkouts(storedWorkouts);
    }

    setExercises(storedExercises);
    setIsInitialized(true);
  }, []);

  // Sort workouts by day order
  const sortedWorkouts = useMemo(() => {
    return [...workouts].sort((a, b) => {
      const dayA = daysOfWeek.indexOf(a.dayLabel);
      const dayB = daysOfWeek.indexOf(b.dayLabel);
      return dayA - dayB;
    });
  }, [workouts]);

  const handleToggleExpand = (workoutId: string) => {
    setExpandedWorkoutId((prev) => (prev === workoutId ? null : workoutId));
  };

  const handleStartEditing = (workout: Workout) => {
    setEditingWorkoutId(workout.id);
    // Also expand when editing
    setExpandedWorkoutId(workout.id);
  };

  const handleSaveWorkout = (_workoutId: string) => {
    setIsSaving(true);
    setTimeout(() => {
      setEditingWorkoutId(null);
      setIsSaving(false);
    }, 150);
  };

  const handleCancelEditing = () => {
    setEditingWorkoutId(null);
  };

  const handleAddExercise = (workoutId: string) => {
    const newExercise: WorkoutExercise = {
      id: generateId(),
      exerciseId: exercises[0]?.id || '',
      sets: 3,
      targetRepsMin: 8,
      targetRepsMax: 12,
      defaultLoadKg: 0,
      restSec: 120,
      cadence: { eccentricSec: 3, bottomPauseSec: 1, concentricSec: 1, topPauseSec: 0 },
      audioCycles: 10,
    };
    addExerciseToWorkout(workoutId, newExercise);
    setWorkouts(getWorkouts());
  };

  const handleRemoveExercise = (workoutId: string, workoutExerciseId: string) => {
    removeExerciseFromWorkout(workoutId, workoutExerciseId);
    setWorkouts(getWorkouts());
  };

  const handleReorderExercises = (workoutId: string, fromIndex: number, toIndex: number) => {
    const workout = workouts.find((w) => w.id === workoutId);
    if (!workout) return;

    const newExercises = [...workout.exercises];
    const [removed] = newExercises.splice(fromIndex, 1);
    newExercises.splice(toIndex, 0, removed);

    reorderWorkoutExercises(workoutId, newExercises);
    setWorkouts(getWorkouts());
  };

  const handleUpdateWorkoutExercise = (workoutId: string, workoutExerciseId: string, updates: Partial<WorkoutExercise>) => {
    updateWorkoutExercise(workoutId, workoutExerciseId, updates);
    setWorkouts(getWorkouts());
  };

  const handleCreateWorkout = () => {
    if (!newWorkoutName.trim()) return;

    const newWorkout: Workout = {
      id: generateId(),
      name: newWorkoutName.trim(),
      dayLabel: newWorkoutDay,
      exercises: [],
    };

    addWorkout(newWorkout);
    setWorkouts(getWorkouts());
    setShowNewWorkoutModal(false);
    setNewWorkoutName('');
    setNewWorkoutDay('Segunda-feira');
  };

  const handleDeleteWorkout = (workoutId: string) => {
    if (window.confirm('Excluir este treino permanentemente?')) {
      deleteWorkout(workoutId);
      setWorkouts(getWorkouts());
      if (editingWorkoutId === workoutId) setEditingWorkoutId(null);
      if (expandedWorkoutId === workoutId) setExpandedWorkoutId(null);
    }
  };

  const handleUpdateWorkoutMeta = (workoutId: string, updates: Partial<Workout>) => {
    upsertWorkout({ ...getWorkouts().find(w => w.id === workoutId)!, ...updates });
    setWorkouts(getWorkouts());
  };

  if (!isInitialized) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-accent-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-bg-primary">
      {/* Header */}
      <header className="flex-shrink-0 px-4 py-3 border-b border-border-subtle">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-primary">Treinos</h1>
          <button
            type="button"
            onClick={() => setShowNewWorkoutModal(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-accent-primary text-bg-primary font-medium text-sm hover:bg-accent-active transition-colors"
          >
            <Plus className="w-4 h-4" />
            Novo Treino
          </button>
        </div>
      </header>

      {/* Workout List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {sortedWorkouts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <Dumbbell className="w-12 h-12 text-secondary/30 mb-3" />
            <p className="text-secondary">Nenhum treino cadastrado</p>
            <p className="text-secondary/60 text-sm mt-1">Crie seu primeiro treino da semana</p>
            <button
              type="button"
              onClick={() => setShowNewWorkoutModal(true)}
              className="mt-3 px-4 py-2 rounded-lg bg-accent-primary text-bg-primary font-medium text-sm hover:bg-accent-active transition-colors"
            >
              Criar Treino
            </button>
          </div>
        ) : (
          sortedWorkouts.map((workout) => {
            const isEditing = editingWorkoutId === workout.id;
            const isExpanded = expandedWorkoutId === workout.id;
            const totalSets = workout.exercises.reduce((sum, ex) => sum + ex.sets, 0);
            const totalExercises = workout.exercises.length;

            return (
              <div
                key={workout.id}
                className="bg-surface rounded-xl border border-border-subtle overflow-hidden"
              >
                {/* Workout Header: Top (Title + Day) and Bottom (Actions) */}
                <div className="p-3.5 border-b border-border-subtle bg-surface-elevated/40">
                  {/* Top Row: Icon + Full Title + Day Badge */}
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 bg-[#1C2323] border border-[#242E2E] text-[#2DD4BF]">
                      <Dumbbell className="w-5 h-5" strokeWidth={1.75} />
                    </div>

                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <div className="flex flex-col gap-2">
                          <input
                            type="text"
                            value={workout.name}
                            onChange={(e) => handleUpdateWorkoutMeta(workout.id, { name: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg bg-bg border border-accent text-text-primary text-sm font-medium focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2DD4BF]/50"
                            autoFocus
                          />
                          <select
                            value={workout.dayLabel}
                            onChange={(e) => handleUpdateWorkoutMeta(workout.id, { dayLabel: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg bg-bg border border-border-subtle text-text-primary text-sm focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2DD4BF]/50"
                          >
                            {daysOfWeek.map((day) => (
                              <option key={day} value={day}>{day}</option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-base font-semibold text-text-primary leading-snug">
                              {workout.name}
                            </h2>
                            <span className="flex-shrink-0 px-2.5 py-0.5 text-[11px] font-medium rounded-full bg-[#1C2323] border border-[#242E2E] text-text-secondary whitespace-nowrap">
                              {workout.dayLabel}
                            </span>
                          </div>
                          <p className="font-mono text-xs text-text-secondary mt-1">
                            {totalExercises} exercício{totalExercises !== 1 ? 's' : ''} · {totalSets} série{totalSets !== 1 ? 's' : ''}
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Bottom Row: Action Buttons (>= 44px touch targets) */}
                  <div className="mt-3 pt-2.5 border-t border-border-subtle/70 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {!isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleExpand(workout.id)}
                            className="flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg border border-border-subtle bg-bg text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2DD4BF]/50"
                            aria-label={isExpanded ? 'Recolher' : 'Expandir'}
                            aria-expanded={isExpanded}
                          >
                            {isExpanded ? <ChevronUp className="w-5 h-5" strokeWidth={1.75} /> : <ChevronDown className="w-5 h-5" strokeWidth={1.75} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartEditing(workout)}
                            className="flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg border border-border-subtle bg-bg text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2DD4BF]/50"
                            aria-label="Editar treino"
                          >
                            <Edit className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteWorkout(workout.id)}
                            className="flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg border border-border-subtle bg-bg text-text-secondary hover:text-danger hover:border-danger/50 hover:bg-danger-soft transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2DD4BF]/50"
                            aria-label="Excluir treino"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSaveWorkout(workout.id)}
                            disabled={isSaving}
                            className="flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-lg bg-accent text-bg font-semibold text-sm hover:bg-accent-active transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2DD4BF]/50"
                            aria-label="Salvar treino"
                          >
                            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" strokeWidth={1.75} />}
                            Salvar
                          </button>
                          <button
                            type="button"
                            onClick={handleCancelEditing}
                            className="flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg border border-border-subtle bg-bg text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2DD4BF]/50"
                            aria-label="Cancelar"
                          >
                            <X className="w-5 h-5" strokeWidth={1.75} />
                          </button>
                        </>
                      )}
                    </div>

                    {/* Start Workout Button - only show when not editing */}
                    {!isEditing && workout.exercises.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onStartWorkout(workout.id)}
                        className="min-h-[44px] px-4 rounded-lg bg-accent text-bg font-semibold text-sm hover:bg-accent-active transition-colors flex items-center gap-1.5 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2DD4BF]/50"
                      >
                        <Play className="w-4 h-4" strokeWidth={2} fill="currentColor" />
                        Iniciar
                      </button>
                    )}
                  </div>
                </div>

                {/* Expanded Exercise List / Editor */}
                {(isExpanded || isEditing) && (
                  <div className={cn(
                    'animate-in slide-in-from-top-2 duration-150',
                    isEditing ? 'p-3 space-y-3' : 'px-3 pb-3 space-y-3'
                  )}>
                    {workout.exercises.length === 0 ? (
                      <div className="text-center py-6 text-secondary/60 text-sm border-2 border-dashed border-border-subtle rounded-lg">
                        <p className="mb-2">Nenhum exercício neste treino</p>
                        {isEditing && (
                          <button
                            type="button"
                            onClick={() => handleAddExercise(workout.id)}
                            className="px-3 py-1.5 rounded-lg bg-accent-primary text-bg-primary text-sm font-medium hover:bg-accent-active transition-colors"
                          >
                            <Plus className="w-4 h-4 mr-1" />
                            Adicionar Exercício
                          </button>
                        )}
                      </div>
                    ) : (
                      <>
                        {workout.exercises.map((we, index) => {
                          const exercise = exercises.find((e) => e.id === we.exerciseId);
                          return (
                            <WorkoutExerciseEditor
                              key={we.id}
                              workoutExercise={we}
                              exercise={exercise}
                              allExercises={exercises}
                              index={index}
                              total={workout.exercises.length}
                              onReorder={(from, to) => handleReorderExercises(workout.id, from, to)}
                              onDelete={() => handleRemoveExercise(workout.id, we.id)}
                              onUpdate={(workoutExerciseId, updates) => handleUpdateWorkoutExercise(workout.id, workoutExerciseId, updates)}
                            />
                          );
                        })}

                        {isEditing && (
                          <button
                            type="button"
                            onClick={() => handleAddExercise(workout.id)}
                            className="w-full py-2.5 rounded-lg border-2 border-dashed border-border-subtle hover:border-accent-primary hover:bg-accent-soft text-secondary hover:text-accent-primary font-medium text-sm transition-colors flex items-center justify-center gap-2"
                          >
                            <Plus className="w-4 h-4" />
                            Adicionar Exercício
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* New Workout Modal */}
      {showNewWorkoutModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setShowNewWorkoutModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-workout-title"
        >
          <div
            className="relative w-full max-w-md bg-surface rounded-xl border border-border-subtle p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="new-workout-title" className="text-lg font-semibold text-primary mb-4">Novo Treino</h2>

            <div className="space-y-4">
              <div>
                <label htmlFor="workout-name" className="block text-sm font-medium text-secondary mb-1.5">
                  Nome do Treino *
                </label>
                <input
                  id="workout-name"
                  type="text"
                  value={newWorkoutName}
                  onChange={(e) => setNewWorkoutName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-bg-primary border border-border-subtle focus:border-accent-primary text-primary placeholder-secondary/50"
                  placeholder="Ex: Superior A"
                  maxLength={40}
                  autoFocus
                />
              </div>

              <div>
                <label htmlFor="workout-day" className="block text-sm font-medium text-secondary mb-1.5">
                  Dia da Semana
                </label>
                <select
                  id="workout-day"
                  value={newWorkoutDay}
                  onChange={(e) => setNewWorkoutDay(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-bg-primary border border-border-subtle focus:border-accent-primary text-primary"
                >
                  {daysOfWeek.map((day) => (
                    <option key={day} value={day}>{day}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={() => setShowNewWorkoutModal(false)}
                className="flex-1 py-2.5 rounded-lg border border-border-subtle text-secondary hover:text-primary hover:bg-elevated font-medium text-sm transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleCreateWorkout}
                disabled={!newWorkoutName.trim()}
                className="flex-1 py-2.5 rounded-lg bg-accent-primary text-bg-primary font-medium text-sm hover:bg-accent-active transition-colors disabled:opacity-50"
              >
                Criar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}