# SPEC.md — Especificação Técnica do MVP

## 1. Modelos de Dados (`src/types/index.ts`)

```ts
export type MuscleGroup =
  | 'peito'
  | 'costas'
  | 'ombros'
  | 'biceps'
  | 'triceps'
  | 'antebraco'
  | 'quadriceps'
  | 'posterior'
  | 'gluteos'
  | 'panturrilha'
  | 'core';

export interface CadenceConfig {
  eccentricSec: number;   // Descida (ex: 3)
  bottomPauseSec: number; // Pausa no alongamento (ex: 1)
  concentricSec: number;  // Subida (ex: 1)
  topPauseSec: number;    // Pausa na contração (ex: 0 ou 1)
}

export interface AudioSettings {
  baseNoteHz: number;        // Padrão: 261.63 (Dó4) ou 130.81 (Dó3)
  peakNoteHz: number;        // Padrão: 392.00 (Sol4) ou 196.00 (Sol3)
  waveform: 'sine' | 'triangle';
  prepDelaySec: number;      // Padrão: 5s antes da 1ª rep
  volume: number;            // 0.0 a 1.0
  restEndBeep: boolean;      // 3 bipes suaves ao fim do descanso
}

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: string;
  youtubeId?: string;        // ID do vídeo para preview discreto
  previewStartSec?: number;  // Início do recorte de execução
  previewEndSec?: number;    // Fim do recorte de execução
  notes?: string;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  sets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  defaultLoadKg: number;
  restSec: number;
  cadence: CadenceConfig;
  audioCycles: number;       // Quantas repetições o som vai guiar
}

export interface Workout {
  id: string;
  name: string;              // Ex: "Superior A"
  dayLabel: string;          // Ex: "Quinta-feira"
  exercises: WorkoutExercise[];
}

export type EffortLevel = 'leve' | 'no_alvo' | 'falha';

export interface SetLog {
  setNumber: number;
  loadKg: number;
  repsDone: number;
  targetRepsMax: number;
  effort: EffortLevel;
  stoppedEarly: boolean;     // True se o usuário parou o som antes do fim
  note?: string;
}

export interface ExerciseSessionLog {
  exerciseId: string;
  exerciseName: string;
  cadence: CadenceConfig;
  sets: SetLog[];
}

export interface SessionLog {
  id: string;
  workoutId: string;
  workoutName: string;
  startedAt: string;
  finishedAt: string;
  durationMin: number;
  exercises: ExerciseSessionLog[];
}