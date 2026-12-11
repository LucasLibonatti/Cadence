/**
 * Página do Catálogo de Exercícios
 * - Barra de pesquisa instantânea (nome, grupo muscular, equipamento)
 * - Chips de filtro por grupo muscular
 * - Criação de exercícios customizados
 * - Modal discreto de preview YouTube
 */

import { useState, useMemo, useEffect } from 'react';
import { Search, Filter, Plus, X, Dumbbell } from 'lucide-react';
import type { Exercise, MuscleGroup } from '../../types';
import { getExercises, saveExercises } from '../../storage/localStore';
import { seedExercises } from '../../data/seedExercises';
import { MUSCLE_GROUPS, getMuscleGroupLabel, getMuscleGroupColor } from '../../utils/muscleGroups';
import { ExerciseCard, YouTubePreviewModal, CustomExerciseModal } from '../../components/catalog';
import { cn } from '../../utils/cn';

const STORAGE_INITIALIZED_KEY = 'cadence:catalogInitialized';

export function CatalogPage() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscleGroups, setSelectedMuscleGroups] = useState<MuscleGroup[]>([]);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize exercises from localStorage or seed
  useEffect(() => {
    const stored = getExercises();
    if (stored.length === 0) {
      saveExercises(seedExercises);
      setExercises(seedExercises);
      localStorage.setItem(STORAGE_INITIALIZED_KEY, 'true');
    } else {
      setExercises(stored);
    }
    setIsInitialized(true);
  }, []);

  // Filter exercises based on search and muscle group filters
  const filteredExercises = useMemo(() => {
    return exercises.filter((exercise) => {
      // Search query filter (name, muscle group, equipment)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const muscleLabel = getMuscleGroupLabel(exercise.muscleGroup).toLowerCase();
        const matchesName = exercise.name.toLowerCase().includes(query);
        const matchesMuscle = muscleLabel.includes(query);
        const matchesEquipment = exercise.equipment.toLowerCase().includes(query);
        if (!matchesName && !matchesMuscle && !matchesEquipment) {
          return false;
        }
      }

      // Muscle group filter
      if (selectedMuscleGroups.length > 0) {
        if (!selectedMuscleGroups.includes(exercise.muscleGroup)) {
          return false;
        }
      }

      return true;
    });
  }, [exercises, searchQuery, selectedMuscleGroups]);

  // Separate custom and default exercises
  const customExercises = useMemo(() =>
    filteredExercises.filter((e) => e.id.startsWith('ex-custom-') || e.id.startsWith('ex-') && !seedExercises.some(se => se.id === e.id)),
    [filteredExercises]
  );

  const defaultExercises = useMemo(() =>
    filteredExercises.filter((e) => !e.id.startsWith('ex-custom-') && seedExercises.some(se => se.id === e.id)),
    [filteredExercises]
  );

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
  };

  const toggleMuscleGroup = (group: MuscleGroup) => {
    setSelectedMuscleGroups((prev) =>
      prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group]
    );
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedMuscleGroups([]);
  };

  const handleCreateCustom = () => {
    setEditingExercise(null);
    setShowCustomModal(true);
  };

  const handleSaveCustom = (exercise: Exercise) => {
    if (editingExercise) {
      // Update existing custom exercise
      const updated = exercises.map((e) =>
        e.id === editingExercise.id ? exercise : e
      );
      setExercises(updated);
      saveExercises(updated);
    } else {
      // Create new custom exercise
      const newExercise = { ...exercise, id: `ex-custom-${Date.now()}` };
      const updated = [...exercises, newExercise];
      setExercises(updated);
      saveExercises(updated);
    }
    setShowCustomModal(false);
    setEditingExercise(null);
  };

  const handlePreview = (exercise: Exercise) => {
    if (exercise.youtubeId) {
      setPreviewExercise(exercise);
    }
  };

  const hasActiveFilters = searchQuery.trim() || selectedMuscleGroups.length > 0;

  if (!isInitialized) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-accent-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-bg-primary">
      {/* Header */}
      <header className="flex-shrink-0 px-4 py-3 border-b border-border-subtle">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-primary">Catálogo</h1>
          <button
            type="button"
            onClick={handleCreateCustom}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-accent-primary text-bg-primary font-medium text-sm hover:bg-accent-active transition-colors"
            aria-label="Criar exercício customizado"
          >
            <Plus className="w-4 h-4" />
            Novo
          </button>
        </div>
      </header>

      {/* Search & Filters */}
      <div className="flex-shrink-0 px-4 py-3 border-b border-border-subtle space-y-3">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Buscar por nome, músculo ou equipamento..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-surface border border-border-subtle focus:border-accent-primary text-primary placeholder-secondary/50 transition-colors"
            aria-label="Buscar exercícios"
          />
        </div>

        {/* Muscle Group Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
          <Filter className="w-4 h-4 text-secondary/60 flex-shrink-0" aria-hidden="true" />
          {MUSCLE_GROUPS.map((group) => {
            const isSelected = selectedMuscleGroups.includes(group);
            const color = getMuscleGroupColor(group);
            return (
              <button
                key={group}
                type="button"
                onClick={() => toggleMuscleGroup(group)}
                className={cn(
                  'flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-all whitespace-nowrap',
                  isSelected
                    ? 'text-bg-primary shadow-lg'
                    : 'text-primary hover:bg-elevated',
                  'border'
                )}
                style={{
                  backgroundColor: isSelected ? color : 'transparent',
                  borderColor: isSelected ? color : 'var(--border-subtle)',
                }}
                aria-pressed={isSelected}
                aria-label={getMuscleGroupLabel(group)}
              >
                {getMuscleGroupLabel(group)}
              </button>
            );
          })}
        </div>

        {/* Active Filters Indicator */}
        {hasActiveFilters && (
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>Filtros ativos</span>
            <button
              type="button"
              onClick={clearFilters}
              className="text-accent-primary hover:text-accent-active flex items-center gap-1"
            >
              Limpar
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Exercise List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {customExercises.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-primary flex items-center gap-2">
                <Dumbbell className="w-4 h-4 text-accent-primary" />
                Meus Exercícios ({customExercises.length})
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {customExercises.map((exercise) => (
                <ExerciseCard
                  key={exercise.id}
                  exercise={exercise}
                  isCustom={true}
                  onClick={() => handlePreview(exercise)}
                  onAddToWorkout={() => {}}
                  showAddButton={false}
                />
              ))}
            </div>
          </section>
        )}

        {defaultExercises.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-secondary mb-3 flex items-center gap-2">
              Catálogo Padrão ({defaultExercises.length})
            </h2>
            <div className="grid grid-cols-1 gap-3">
              {defaultExercises.map((exercise) => (
                <ExerciseCard
                  key={exercise.id}
                  exercise={exercise}
                  isCustom={false}
                  onClick={() => handlePreview(exercise)}
                  onAddToWorkout={() => {}}
                  showAddButton={false}
                />
              ))}
            </div>
          </section>
        )}

        {filteredExercises.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <Dumbbell className="w-12 h-12 text-secondary/30 mb-3" />
            <p className="text-secondary">Nenhum exercício encontrado</p>
            <p className="text-secondary/60 text-sm mt-1">
              {hasActiveFilters ? 'Tente ajustar os filtros ou limpar a busca' : 'Crie seu primeiro exercício customizado'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-3 px-4 py-2 rounded-lg bg-accent-primary text-bg-primary font-medium text-sm hover:bg-accent-active transition-colors"
              >
                Limpar filtros
              </button>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      <YouTubePreviewModal
        exercise={previewExercise}
        isOpen={!!previewExercise}
        onClose={() => setPreviewExercise(null)}
      />

      <CustomExerciseModal
        isOpen={showCustomModal}
        onClose={() => {
          setShowCustomModal(false);
          setEditingExercise(null);
        }}
        onSave={handleSaveCustom}
        initialData={editingExercise}
        isEditing={!!editingExercise}
      />
    </div>
  );
}