import { seedExercises, seedWorkouts } from '../data/seedExercises';
import type { AudioSettings, Exercise, SessionLog, Workout } from '../types';

export const STORAGE_KEYS = {
  exercises: 'cadence:v1:exercises',
  workouts: 'cadence:v1:workouts',
  sessionLogs: 'cadence:v1:sessionLogs',
  audioSettings: 'cadence:v1:audioSettings',
} as const;

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  baseNoteHz: 261.63, // Dó4
  peakNoteHz: 392.0,  // Sol4
  waveform: 'sine',
  prepDelaySec: 5,
  volume: 0.65,
  restEndBeep: true,
};

export interface CadenceStore {
  initialize(): void;
  reset(): void;

  getExercises(): Exercise[];
  saveExercises(exercises: Exercise[]): void;
  upsertExercise(exercise: Exercise): Exercise[];
  deleteExercise(id: string): Exercise[];

  getWorkouts(): Workout[];
  saveWorkouts(workouts: Workout[]): void;
  upsertWorkout(workout: Workout): Workout[];
  deleteWorkout(id: string): Workout[];

  getSessionLogs(): SessionLog[];
  saveSessionLogs(logs: SessionLog[]): void;
  addSessionLog(log: SessionLog): SessionLog[];
  deleteSessionLog(id: string): SessionLog[];

  getAudioSettings(): AudioSettings;
  saveAudioSettings(settings: AudioSettings): void;
  updateAudioSettings(patch: Partial<AudioSettings>): AudioSettings;
}

function clone<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

function getSafeStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

function readJson<T>(key: string, fallback: () => T): T {
  const storage = getSafeStorage();
  if (!storage) {
    return fallback();
  }

  try {
    const raw = storage.getItem(key);
    if (raw === null) {
      const initial = fallback();
      storage.setItem(key, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as T;
  } catch {
    const initial = fallback();
    try {
      storage.setItem(key, JSON.stringify(initial));
    } catch {
      // Ignora erro de cota/privacidade em ambientes restritos
    }
    return initial;
  }
}

function writeJson<T>(key: string, value: T): void {
  const storage = getSafeStorage();
  if (!storage) {
    return;
  }
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignora erro de cota/privacidade em ambientes restritos
  }
}

export const localStore: CadenceStore = {
  initialize(): void {
    readJson<Exercise[]>(STORAGE_KEYS.exercises, () => clone(seedExercises));
    readJson<Workout[]>(STORAGE_KEYS.workouts, () => clone(seedWorkouts));
    readJson<SessionLog[]>(STORAGE_KEYS.sessionLogs, () => []);
    readJson<AudioSettings>(STORAGE_KEYS.audioSettings, () => clone(DEFAULT_AUDIO_SETTINGS));
  },

  reset(): void {
    writeJson(STORAGE_KEYS.exercises, clone(seedExercises));
    writeJson(STORAGE_KEYS.workouts, clone(seedWorkouts));
    writeJson(STORAGE_KEYS.sessionLogs, []);
    writeJson(STORAGE_KEYS.audioSettings, clone(DEFAULT_AUDIO_SETTINGS));
  },

  getExercises(): Exercise[] {
    return readJson<Exercise[]>(STORAGE_KEYS.exercises, () => clone(seedExercises));
  },

  saveExercises(exercises: Exercise[]): void {
    writeJson(STORAGE_KEYS.exercises, exercises);
  },

  upsertExercise(exercise: Exercise): Exercise[] {
    const current = this.getExercises();
    const index = current.findIndex((item) => item.id === exercise.id);
    const next =
      index >= 0
        ? current.map((item, idx) => (idx === index ? exercise : item))
        : [...current, exercise];
    this.saveExercises(next);
    return next;
  },

  deleteExercise(id: string): Exercise[] {
    const next = this.getExercises().filter((item) => item.id !== id);
    this.saveExercises(next);
    return next;
  },

  getWorkouts(): Workout[] {
    return readJson<Workout[]>(STORAGE_KEYS.workouts, () => clone(seedWorkouts));
  },

  saveWorkouts(workouts: Workout[]): void {
    writeJson(STORAGE_KEYS.workouts, workouts);
  },

  upsertWorkout(workout: Workout): Workout[] {
    const current = this.getWorkouts();
    const index = current.findIndex((item) => item.id === workout.id);
    const next =
      index >= 0
        ? current.map((item, idx) => (idx === index ? workout : item))
        : [...current, workout];
    this.saveWorkouts(next);
    return next;
  },

  deleteWorkout(id: string): Workout[] {
    const next = this.getWorkouts().filter((item) => item.id !== id);
    this.saveWorkouts(next);
    return next;
  },

  getSessionLogs(): SessionLog[] {
    return readJson<SessionLog[]>(STORAGE_KEYS.sessionLogs, () => []);
  },

  saveSessionLogs(logs: SessionLog[]): void {
    writeJson(STORAGE_KEYS.sessionLogs, logs);
  },

  addSessionLog(log: SessionLog): SessionLog[] {
    const next = [log, ...this.getSessionLogs()];
    this.saveSessionLogs(next);
    return next;
  },

  deleteSessionLog(id: string): SessionLog[] {
    const next = this.getSessionLogs().filter((item) => item.id !== id);
    this.saveSessionLogs(next);
    return next;
  },

  getAudioSettings(): AudioSettings {
    const stored = readJson<Partial<AudioSettings>>(STORAGE_KEYS.audioSettings, () =>
      clone(DEFAULT_AUDIO_SETTINGS),
    );
    return {
      ...DEFAULT_AUDIO_SETTINGS,
      ...stored,
    };
  },

  saveAudioSettings(settings: AudioSettings): void {
    writeJson(STORAGE_KEYS.audioSettings, settings);
  },

  updateAudioSettings(patch: Partial<AudioSettings>): AudioSettings {
    const next: AudioSettings = {
      ...this.getAudioSettings(),
      ...patch,
    };
    this.saveAudioSettings(next);
    return next;
  },
};

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// Exports funcionais nomeados (delegam para localStore)
export const initializeStore = (): void => localStore.initialize();
export const resetStore = (): void => localStore.reset();

export const getExercises = (): Exercise[] => localStore.getExercises();
export const saveExercises = (exercises: Exercise[]): void => localStore.saveExercises(exercises);
export const upsertExercise = (exercise: Exercise): Exercise[] => localStore.upsertExercise(exercise);
export const addExercise = (exercise: Exercise): Exercise[] => localStore.upsertExercise(exercise);
export const deleteExercise = (id: string): Exercise[] => localStore.deleteExercise(id);

export const getWorkouts = (): Workout[] => localStore.getWorkouts();
export const saveWorkouts = (workouts: Workout[]): void => localStore.saveWorkouts(workouts);
export const upsertWorkout = (workout: Workout): Workout[] => localStore.upsertWorkout(workout);
export const addWorkout = (workout: Workout): Workout[] => localStore.upsertWorkout(workout);
export const deleteWorkout = (id: string): Workout[] => localStore.deleteWorkout(id);

export const getSessionLogs = (): SessionLog[] => localStore.getSessionLogs();
export const saveSessionLogs = (logs: SessionLog[]): void => localStore.saveSessionLogs(logs);
export const addSessionLog = (log: SessionLog): SessionLog[] => localStore.addSessionLog(log);
export const deleteSessionLog = (id: string): SessionLog[] => localStore.deleteSessionLog(id);

export const getAudioSettings = (): AudioSettings => localStore.getAudioSettings();
export const saveAudioSettings = (settings: AudioSettings): void => localStore.saveAudioSettings(settings);
export const updateAudioSettings = (patch: Partial<AudioSettings>): AudioSettings =>
  localStore.updateAudioSettings(patch);

// Inicializa os valores padrão no localStorage assim que o módulo é carregado no browser
localStore.initialize();

// Aliases para compatibilidade com o código existente
export const updateWorkout = upsertWorkout;
export const addExerciseToWorkout = (workoutId: string, workoutExercise: import('../types').WorkoutExercise) => {
  const workouts = getWorkouts().map((w) =>
    w.id === workoutId ? { ...w, exercises: [...w.exercises, workoutExercise] } : w
  );
  saveWorkouts(workouts);
};
export const removeExerciseFromWorkout = (workoutId: string, workoutExerciseId: string) => {
  const workouts = getWorkouts().map((w) =>
    w.id === workoutId ? { ...w, exercises: w.exercises.filter((e) => e.id !== workoutExerciseId) } : w
  );
  saveWorkouts(workouts);
};
export const updateWorkoutExercise = (workoutId: string, workoutExerciseId: string, updates: Partial<import('../types').WorkoutExercise>) => {
  const workouts = getWorkouts().map((w) =>
    w.id === workoutId
      ? { ...w, exercises: w.exercises.map((e) => (e.id === workoutExerciseId ? { ...e, ...updates } : e)) }
      : w
  );
  saveWorkouts(workouts);
};
export const reorderWorkoutExercises = (workoutId: string, exercises: import('../types').WorkoutExercise[]) => {
  const workouts = getWorkouts().map((w) => (w.id === workoutId ? { ...w, exercises } : w));
  saveWorkouts(workouts);
};
export const updateExercise = upsertExercise;
