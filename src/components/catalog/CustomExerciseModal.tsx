/**
 * Modal para criar/editar exercícios customizados
 */

import { X, Loader2, Check } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import type { Exercise, MuscleGroup } from '../../types';
import { MUSCLE_GROUPS, getMuscleGroupLabel, getMuscleGroupColor } from '../../utils/muscleGroups';
import { cn } from '../../utils/cn';
import { generateId } from '../../storage/localStore';

interface CustomExerciseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (exercise: Exercise) => void;
  initialData?: Partial<Exercise> | null;
  isEditing?: boolean;
}

export function CustomExerciseModal({
  isOpen,
  onClose,
  onSave,
  initialData = null,
  isEditing = false,
}: CustomExerciseModalProps) {
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>('peito');
  const [equipment, setEquipment] = useState('');
  const [youtubeId, setYoutubeId] = useState('');
  const [previewStartSec, setPreviewStartSec] = useState('');
  const [previewEndSec, setPreviewEndSec] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof Exercise, string>>>({});
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Load initial data when editing
  useEffect(() => {
    if (initialData) {
      setName(initialData.name || '');
      setMuscleGroup(initialData.muscleGroup || 'peito');
      setEquipment(initialData.equipment || '');
      setYoutubeId(initialData.youtubeId || '');
      setPreviewStartSec(initialData.previewStartSec?.toString() || '');
      setPreviewEndSec(initialData.previewEndSec?.toString() || '');
      setNotes(initialData.notes || '');
    } else {
      setName('');
      setMuscleGroup('peito');
      setEquipment('');
      setYoutubeId('');
      setPreviewStartSec('');
      setPreviewEndSec('');
      setNotes('');
    }
    setErrors({});
    setIsSubmitting(false);
  }, [isOpen, initialData, isEditing]);

  // Focus name input when modal opens
  useEffect(() => {
    if (isOpen && nameInputRef.current) {
      nameInputRef.current.focus();
    }
  }, [isOpen]);

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof Exercise, string>> = {};

    if (!name.trim()) {
      newErrors.name = 'Nome é obrigatório';
    }

    if (!equipment.trim()) {
      newErrors.equipment = 'Equipamento é obrigatório';
    }

    if (youtubeId.trim()) {
      const ytRegex = /^[a-zA-Z0-9_-]{11}$/;
      if (!ytRegex.test(youtubeId.trim())) {
        newErrors.youtubeId = 'ID do YouTube inválido (use apenas o código de 11 caracteres)';
      }
    }

    const start = previewStartSec ? parseInt(previewStartSec, 10) : 0;
    const end = previewEndSec ? parseInt(previewEndSec, 10) : 0;
    if (previewEndSec && end <= start) {
      newErrors.previewEndSec = 'Fim deve ser maior que início';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);

    const exercise: Exercise = {
      id: initialData?.id || generateId(),
      name: name.trim(),
      muscleGroup,
      equipment: equipment.trim(),
      youtubeId: youtubeId.trim() || undefined,
      previewStartSec: previewStartSec ? parseInt(previewStartSec, 10) : undefined,
      previewEndSec: previewEndSec ? parseInt(previewEndSec, 10) : undefined,
      notes: notes.trim() || undefined,
    };

    // Simulate async save
    setTimeout(() => {
      onSave(exercise);
      setIsSubmitting(false);
    }, 150);
  };

  const extractYouTubeId = (url: string): string => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
      /^([a-zA-Z0-9_-]{11})$/,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return url;
  };

  const handleYouTubeInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.trim();
    const extracted = extractYouTubeId(value);
    setYoutubeId(extracted);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-exercise-title"
    >
      <div
        className="relative w-full max-w-md bg-surface rounded-xl border border-border-subtle overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-3 border-b border-border-subtle">
          <h2 id="custom-exercise-title" className="font-medium text-primary">
            {isEditing ? 'Editar Exercício' : 'Novo Exercício Customizado'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-shrink-0 p-1.5 rounded-lg hover:bg-elevated transition-colors text-secondary hover:text-primary disabled:opacity-50"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-3 space-y-4" noValidate>
          {/* Name */}
          <div>
            <label htmlFor="exercise-name" className="block text-sm font-medium text-secondary mb-1.5">
              Nome do Exercício *
            </label>
            <input
              ref={nameInputRef}
              id="exercise-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => {
                if (name.trim() && errors.name) {
                  setErrors((prev) => ({ ...prev, name: undefined }));
                }
              }}
              className={cn(
                'w-full px-3 py-2.5 rounded-lg bg-bg-primary border text-primary placeholder-secondary/50 transition-colors',
                errors.name ? 'border-danger focus:border-danger' : 'border-border-subtle focus:border-accent-primary'
              )}
              placeholder="Ex: Supino Inclinado com Pegada Fechada"
              maxLength={80}
              disabled={isSubmitting}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? 'name-error' : undefined}
            />
            {errors.name && (
              <p id="name-error" className="mt-1 text-xs text-danger" role="alert">{errors.name}</p>
            )}
          </div>

          {/* Muscle Group */}
          <div>
            <label className="block text-sm font-medium text-secondary mb-1.5">
              Grupo Muscular *
            </label>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Grupo muscular">
              {MUSCLE_GROUPS.map((group) => (
                <button
                  key={group}
                  type="button"
                  role="radio"
                  aria-checked={muscleGroup === group}
                  onClick={() => setMuscleGroup(group)}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
                    muscleGroup === group
                      ? 'text-bg-primary shadow-lg'
                      : 'text-primary hover:bg-elevated',
                    'border border-border-subtle'
                  )}
                  style={{
                    backgroundColor: muscleGroup === group ? getMuscleGroupColor(group) : 'transparent',
                    borderColor: muscleGroup === group ? getMuscleGroupColor(group) : 'var(--border-subtle)',
                  }}
                >
                  {getMuscleGroupLabel(group)}
                </button>
              ))}
            </div>
          </div>

          {/* Equipment */}
          <div>
            <label htmlFor="exercise-equipment" className="block text-sm font-medium text-secondary mb-1.5">
              Equipamento *
            </label>
            <input
              id="exercise-equipment"
              type="text"
              value={equipment}
              onChange={(e) => setEquipment(e.target.value)}
              onBlur={() => {
                if (equipment.trim() && errors.equipment) {
                  setErrors((prev) => ({ ...prev, equipment: undefined }));
                }
              }}
              className={cn(
                'w-full px-3 py-2.5 rounded-lg bg-bg-primary border text-primary placeholder-secondary/50 transition-colors',
                errors.equipment ? 'border-danger focus:border-danger' : 'border-border-subtle focus:border-accent-primary'
              )}
              placeholder="Ex: Halteres + Bancada Inclinada"
              maxLength={60}
              disabled={isSubmitting}
              aria-invalid={!!errors.equipment}
              aria-describedby={errors.equipment ? 'equipment-error' : undefined}
            />
            {errors.equipment && (
              <p id="equipment-error" className="mt-1 text-xs text-danger" role="alert">{errors.equipment}</p>
            )}
          </div>

          {/* YouTube ID */}
          <div>
            <label htmlFor="exercise-youtube" className="block text-sm font-medium text-secondary mb-1.5">
              YouTube ID (opcional)
            </label>
            <input
              id="exercise-youtube"
              type="text"
              value={youtubeId}
              onChange={handleYouTubeInput}
              onBlur={() => {
                if (errors.youtubeId) {
                  setErrors((prev) => ({ ...prev, youtubeId: undefined }));
                }
              }}
              className={cn(
                'w-full px-3 py-2.5 rounded-lg bg-bg-primary border text-primary placeholder-secondary/50 transition-colors',
                errors.youtubeId ? 'border-danger focus:border-danger' : 'border-border-subtle focus:border-accent-primary'
              )}
              placeholder="Cole a URL ou ID do YouTube (11 chars)"
              maxLength={100}
              disabled={isSubmitting}
              aria-invalid={!!errors.youtubeId}
              aria-describedby={errors.youtubeId ? 'youtube-error' : undefined}
            />
            {errors.youtubeId && (
              <p id="youtube-error" className="mt-1 text-xs text-danger" role="alert">{errors.youtubeId}</p>
            )}
            <p className="mt-1 text-xs text-secondary/60">
              O preview será mudo e recortado automaticamente (configure abaixo)
            </p>
          </div>

          {/* Preview Time Range */}
          {(youtubeId && !errors.youtubeId) && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="preview-start" className="block text-sm font-medium text-secondary mb-1.5">
                  Início (segundos)
                </label>
                <input
                  id="preview-start"
                  type="number"
                  value={previewStartSec}
                  onChange={(e) => setPreviewStartSec(e.target.value)}
                  min="0"
                  className="w-full px-3 py-2.5 rounded-lg bg-bg-primary border border-border-subtle focus:border-accent-primary text-primary placeholder-secondary/50 transition-colors"
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <label htmlFor="preview-end" className="block text-sm font-medium text-secondary mb-1.5">
                  Fim (segundos)
                </label>
                <input
                  id="preview-end"
                  type="number"
                  value={previewEndSec}
                  onChange={(e) => setPreviewEndSec(e.target.value)}
                  min="1"
                  className="w-full px-3 py-2.5 rounded-lg bg-bg-primary border border-border-subtle focus:border-accent-primary text-primary placeholder-secondary/50 transition-colors"
                  disabled={isSubmitting}
                />
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <label htmlFor="exercise-notes" className="block text-sm font-medium text-secondary mb-1.5">
              Observações (opcional)
            </label>
            <textarea
              id="exercise-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full px-3 py-2.5 rounded-lg bg-bg-primary border border-border-subtle focus:border-accent-primary text-primary placeholder-secondary/50 transition-colors resize-none"
              placeholder="Dicas de execução, variações, etc."
              maxLength={300}
              disabled={isSubmitting}
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 px-4 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2
              bg-accent-primary text-bg-primary hover:bg-accent-active disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Salvando...
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                {isEditing ? 'Salvar Alterações' : 'Criar Exercício'}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}