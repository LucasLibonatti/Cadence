import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Flag, Play, Square, X } from 'lucide-react';
import { YouTubePreviewModal } from '../../components/catalog';
import { RestPanel, WaveVisualizer, type RestLogDraft } from '../../components/session';
import {
  CadenceAudioEngine,
  releaseWakeLock,
  requestWakeLock,
  type EnginePhase,
} from '../../engine/audio';
import { generateId, localStore } from '../../storage/localStore';
import type {
  CadenceConfig,
  Exercise,
  ExerciseSessionLog,
  SessionLog,
  SetLog,
  Workout,
} from '../../types';
import { MUSCLE_GROUP_LABELS } from '../../utils/muscleGroups';

interface WorkoutSessionPageProps {
  workoutId: string;
  onFinish: () => void;
  onCancel: () => void;
}

type SessionMode = 'ready' | 'running' | 'resting';

interface PendingSetResult {
  repsSuggested: number;
  stoppedEarly: boolean;
}

function formatCadence(cadence: CadenceConfig): string {
  return `${cadence.eccentricSec}-${cadence.bottomPauseSec}-${cadence.concentricSec}-${cadence.topPauseSec}`;
}

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function findHistoricalLoad(logs: SessionLog[], exerciseId: string): number | null {
  for (const session of logs) {
    const match = session.exercises.find(
      (ex) => ex.exerciseId === exerciseId && ex.sets.length > 0,
    );
    if (match) {
      return match.sets[match.sets.length - 1].loadKg;
    }
  }
  return null;
}

export function WorkoutSessionPage({
  workoutId,
  onFinish,
  onCancel,
}: WorkoutSessionPageProps) {
  const workout: Workout | undefined = useMemo(
    () => localStore.getWorkouts().find((w) => w.id === workoutId),
    [workoutId],
  );

  const exercisesMap = useMemo(() => {
    const map = new Map<string, Exercise>();
    for (const ex of localStore.getExercises()) {
      map.set(ex.id, ex);
    }
    return map;
  }, []);

  const historicalLogs = useMemo(() => localStore.getSessionLogs(), []);
  const audioSettings = useMemo(() => localStore.getAudioSettings(), []);

  const startedAtRef = useRef<Date>(new Date());
  const engineRef = useRef<CadenceAudioEngine | null>(null);
  const runTokenRef = useRef<number>(0);

  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [exerciseIdx, setExerciseIdx] = useState<number>(0);
  const [setNumber, setSetNumber] = useState<number>(1);
  const [mode, setMode] = useState<SessionMode>('ready');

  // Engine telemetry state
  const [enginePhase, setEnginePhase] = useState<EnginePhase | 'idle'>('idle');
  const [currentRep, setCurrentRep] = useState<number>(0);
  const [prepSecondsLeft, setPrepSecondsLeft] = useState<number | null>(null);
  const [setProgress, setSetProgress] = useState<number>(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  // Pending set outcome (used when transitioning to RestPanel)
  const [pendingSet, setPendingSet] = useState<PendingSetResult | null>(null);

  // Logged sets by workoutExercise.id
  const [loggedSetsMap, setLoggedSetsMap] = useState<Record<string, SetLog[]>>({});

  // Modals
  const [isPreviewOpen, setIsPreviewOpen] = useState<boolean>(false);
  const [isEndDialogOpen, setIsEndDialogOpen] = useState<boolean>(false);

  // Session wake lock & cleanup
  useEffect(() => {
    const engine = new CadenceAudioEngine();
    engineRef.current = engine;
    void requestWakeLock();

    const clock = window.setInterval(() => {
      const diff = Math.floor((Date.now() - startedAtRef.current.getTime()) / 1000);
      setElapsedSec(Math.max(0, diff));
    }, 1000);

    return () => {
      window.clearInterval(clock);
      runTokenRef.current += 1;
      engine.stop();
      engineRef.current = null;
      void releaseWakeLock();
    };
  }, []);

  const currentWorkoutExercise = workout?.exercises[exerciseIdx];
  const currentExercise = currentWorkoutExercise
    ? exercisesMap.get(currentWorkoutExercise.exerciseId) ?? null
    : null;

  const currentExerciseSets = currentWorkoutExercise
    ? loggedSetsMap[currentWorkoutExercise.id] ?? []
    : [];

  const referenceLoadKg = useMemo(() => {
    if (!currentWorkoutExercise) return 0;
    if (currentExerciseSets.length > 0) {
      return currentExerciseSets[currentExerciseSets.length - 1].loadKg;
    }
    const hist = findHistoricalLoad(historicalLogs, currentWorkoutExercise.exerciseId);
    return hist !== null ? hist : currentWorkoutExercise.defaultLoadKg;
  }, [currentWorkoutExercise, currentExerciseSets, historicalLogs]);

  const totalLoggedSets = useMemo(
    () => Object.values(loggedSetsMap).reduce((sum, sets) => sum + sets.length, 0),
    [loggedSetsMap],
  );

  const finalizeAndSaveSession = useCallback(
    (finalLogsMap: Record<string, SetLog[]>) => {
      if (!workout) {
        onCancel();
        return;
      }

      runTokenRef.current += 1;
      engineRef.current?.stop();
      void releaseWakeLock();

      const finishedAt = new Date();
      const durationMin = Math.max(
        1,
        Math.round((finishedAt.getTime() - startedAtRef.current.getTime()) / 60000),
      );

      const exercises: ExerciseSessionLog[] = [];
      for (const we of workout.exercises) {
        const sets = finalLogsMap[we.id];
        if (!sets || sets.length === 0) continue;
        const catalogEx = exercisesMap.get(we.exerciseId);
        exercises.push({
          exerciseId: we.exerciseId,
          exerciseName: catalogEx?.name ?? 'Exercício',
          cadence: { ...we.cadence },
          sets,
        });
      }

      if (exercises.length > 0) {
        const sessionLog: SessionLog = {
          id: generateId('session'),
          workoutId: workout.id,
          workoutName: workout.name,
          startedAt: startedAtRef.current.toISOString(),
          finishedAt: finishedAt.toISOString(),
          durationMin,
          exercises,
        };
        localStore.addSessionLog(sessionLog);
      }

      onFinish();
    },
    [workout, exercisesMap, onFinish, onCancel],
  );

  const handleStartSet = useCallback(() => {
    if (!currentWorkoutExercise || !engineRef.current) return;

    const token = ++runTokenRef.current;
    const totalCycles = Math.max(1, currentWorkoutExercise.audioCycles);

    setAudioError(null);
    setPendingSet(null);
    setMode('running');
    setEnginePhase(audioSettings.prepDelaySec > 0 ? 'prep' : 'concentric');
    setCurrentRep(audioSettings.prepDelaySec > 0 ? 0 : 1);
    setPrepSecondsLeft(audioSettings.prepDelaySec > 0 ? Math.ceil(audioSettings.prepDelaySec) : null);
    setSetProgress(0);

    void engineRef.current
      .start(currentWorkoutExercise.cadence, totalCycles, audioSettings, {
        onPrepTick(secondsLeft) {
          if (runTokenRef.current !== token) return;
          setPrepSecondsLeft(secondsLeft);
        },
        onPhaseChange(phase, rep, _total, progress) {
          if (runTokenRef.current !== token) return;
          setEnginePhase(phase);
          setCurrentRep(rep);
          setSetProgress(progress);
          if (phase !== 'prep') {
            setPrepSecondsLeft(null);
          }
        },
        onComplete() {
          if (runTokenRef.current !== token) return;
          runTokenRef.current += 1;
          setEnginePhase('completed');
          setSetProgress(1);
          setPendingSet({
            repsSuggested: totalCycles,
            stoppedEarly: false,
          });
          setMode('resting');
        },
        onStopped(stoppedAtRep) {
          if (runTokenRef.current !== token) return;
          runTokenRef.current += 1;
          setEnginePhase('idle');
          setPendingSet({
            repsSuggested: stoppedAtRep,
            stoppedEarly: true,
          });
          setMode('resting');
        },
      })
      .catch((err: unknown) => {
        if (runTokenRef.current !== token) return;
        runTokenRef.current += 1;
        setMode('ready');
        setEnginePhase('idle');
        setAudioError(
          err instanceof Error
            ? err.message
            : 'Não foi possível iniciar o motor de áudio.',
        );
      });
  }, [currentWorkoutExercise, audioSettings]);

  const handleStopSet = useCallback(() => {
    if (!engineRef.current || mode !== 'running') return;
    engineRef.current.stop();
  }, [mode]);

  const handleRestFinished = useCallback(() => {
    engineRef.current?.playRestEndBeeps(audioSettings);
  }, [audioSettings]);

  const handleConfirmSet = useCallback(
    (draft: RestLogDraft) => {
      if (!workout || !currentWorkoutExercise) return;

      const newSetLog: SetLog = {
        setNumber,
        loadKg: draft.loadKg,
        repsDone: draft.repsDone,
        targetRepsMax: currentWorkoutExercise.targetRepsMax,
        effort: draft.effort,
        stoppedEarly: pendingSet?.stoppedEarly ?? false,
        ...(draft.note ? { note: draft.note } : {}),
      };

      const nextLogsMap: Record<string, SetLog[]> = {
        ...loggedSetsMap,
        [currentWorkoutExercise.id]: [
          ...(loggedSetsMap[currentWorkoutExercise.id] ?? []),
          newSetLog,
        ],
      };

      setLoggedSetsMap(nextLogsMap);
      setPendingSet(null);
      setEnginePhase('idle');
      setCurrentRep(0);
      setPrepSecondsLeft(null);
      setSetProgress(0);

      const isLastSetOfExercise = setNumber >= currentWorkoutExercise.sets;
      const isLastExercise = exerciseIdx >= workout.exercises.length - 1;

      if (isLastSetOfExercise && isLastExercise) {
        finalizeAndSaveSession(nextLogsMap);
        return;
      }

      if (isLastSetOfExercise) {
        setExerciseIdx((prev) => prev + 1);
        setSetNumber(1);
      } else {
        setSetNumber((prev) => prev + 1);
      }

      setMode('ready');
    },
    [
      workout,
      currentWorkoutExercise,
      setNumber,
      pendingSet,
      loggedSetsMap,
      exerciseIdx,
      finalizeAndSaveSession,
    ],
  );

  const handleDiscardAndRetry = useCallback(() => {
    setPendingSet(null);
    setEnginePhase('idle');
    setCurrentRep(0);
    setPrepSecondsLeft(null);
    setSetProgress(0);
    setMode('ready');
  }, []);

  const handleOpenEndDialog = () => {
    if (mode === 'running') {
      engineRef.current?.stop();
    }
    setIsEndDialogOpen(true);
  };

  if (!workout || !currentWorkoutExercise) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-bg px-6 text-center text-text-primary">
        <p className="text-base font-semibold">Treino não encontrado</p>
        <p className="mt-1 text-sm text-text-secondary">
          Adicione ao menos um exercício ao treino antes de iniciar.
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="mt-5 min-h-[48px] rounded-[10px] bg-accent px-5 text-sm font-semibold text-bg hover:bg-accent-active"
        >
          Voltar para Treinos
        </button>
      </div>
    );
  }

  const isLastSetOfExercise = setNumber >= currentWorkoutExercise.sets;
  const isLastExercise = exerciseIdx >= workout.exercises.length - 1;
  const nextActionLabel =
    isLastSetOfExercise && isLastExercise
      ? 'FINALIZAR TREINO'
      : isLastSetOfExercise
        ? 'PRÓXIMO EXERCÍCIO'
        : `PRÓXIMA SÉRIE (${setNumber + 1}/${currentWorkoutExercise.sets})`;

  const nextWorkoutExercise =
    isLastSetOfExercise && !isLastExercise ? workout.exercises[exerciseIdx + 1] : null;
  const nextExerciseName = nextWorkoutExercise
    ? exercisesMap.get(nextWorkoutExercise.exerciseId)?.name
    : null;

  const muscleLabel = currentExercise
    ? MUSCLE_GROUP_LABELS[currentExercise.muscleGroup]
    : 'Exercício';

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-text-primary">
      {/* Compact Session Telemetry Header */}
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-bg/95 px-4 py-3 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold uppercase tracking-[0.14em] text-text-secondary">
              {workout.name}
            </p>
            <div className="mt-0.5 flex items-center gap-2 font-mono text-xs text-text-secondary">
              <span className="text-accent">
                EX {exerciseIdx + 1}/{workout.exercises.length}
              </span>
              <span aria-hidden="true">·</span>
              <span className="telemetry-num">{formatElapsed(elapsedSec)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenEndDialog}
            className="flex min-h-[48px] items-center gap-1.5 rounded-[10px] border border-border-subtle bg-surface px-3.5 text-xs font-semibold uppercase tracking-wider text-text-secondary transition-colors hover:border-danger hover:text-danger"
          >
            <Flag size={15} strokeWidth={1.75} aria-hidden="true" />
            Encerrar
          </button>
        </div>

        {/* Exercise sequence bar */}
        <div className="mt-2.5 flex gap-1" aria-hidden="true">
          {workout.exercises.map((we, idx) => (
            <span
              key={we.id}
              className={`h-1 flex-1 rounded-full ${
                idx < exerciseIdx
                  ? 'bg-accent'
                  : idx === exerciseIdx
                    ? 'bg-accent-active'
                    : 'bg-surface-elevated'
              }`}
            />
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-1 flex-col gap-3 px-4 pt-4 pb-6">
        {/* Active Exercise Summary Card */}
        <section
          aria-label="Exercício atual"
          className="rounded-[14px] border border-border-subtle bg-surface p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="telemetry-num rounded bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent">
                  Série {setNumber} de {currentWorkoutExercise.sets}
                </span>
                <span className="text-xs text-text-secondary">
                  {muscleLabel}
                  {currentExercise?.equipment ? ` · ${currentExercise.equipment}` : ''}
                </span>
              </div>
              <h1 className="mt-2 text-xl font-semibold leading-tight tracking-tight text-text-primary">
                {currentExercise?.name ?? 'Exercício'}
              </h1>
            </div>

            {currentExercise ? (
              <button
                type="button"
                onClick={() => setIsPreviewOpen(true)}
                className="flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-[10px] border border-border-subtle bg-surface-elevated px-3 text-xs font-medium text-text-secondary transition-colors hover:border-accent hover:text-accent-active"
                aria-label="Ver postura do exercício"
              >
                <Eye size={16} strokeWidth={1.75} aria-hidden="true" />
                Postura
              </button>
            ) : null}
          </div>

          {/* Reference Telemetry Strip */}
          <div className="mt-3.5 grid grid-cols-3 gap-2">
            <div className="rounded-[10px] border border-border-subtle bg-bg px-3 py-2">
              <p className="text-[10px] font-medium uppercase tracking-wider text-text-secondary">
                Última carga
              </p>
              <p className="telemetry-num mt-0.5 text-sm font-semibold text-text-primary">
                {referenceLoadKg} kg
              </p>
            </div>
            <div className="rounded-[10px] border border-border-subtle bg-bg px-3 py-2">
              <p className="text-[10px] font-medium uppercase tracking-wider text-text-secondary">
                Cadência
              </p>
              <p className="telemetry-num mt-0.5 text-sm font-semibold text-accent">
                {formatCadence(currentWorkoutExercise.cadence)}
              </p>
            </div>
            <div className="rounded-[10px] border border-border-subtle bg-bg px-3 py-2">
              <p className="text-[10px] font-medium uppercase tracking-wider text-text-secondary">
                Alvo
              </p>
              <p className="telemetry-num mt-0.5 text-sm font-semibold text-text-primary">
                {currentWorkoutExercise.targetRepsMin}–{currentWorkoutExercise.targetRepsMax}
              </p>
            </div>
          </div>
        </section>

        {audioError ? (
          <div
            role="alert"
            className="rounded-[10px] border border-danger bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
          >
            {audioError}
          </div>
        ) : null}

        {/* Active Execution vs Rest Mode */}
        {mode === 'resting' ? (
          <RestPanel
            key={`${currentWorkoutExercise.id}-${setNumber}`}
            restSec={currentWorkoutExercise.restSec}
            setNumber={setNumber}
            totalSets={currentWorkoutExercise.sets}
            targetRepsMax={currentWorkoutExercise.targetRepsMax}
            initialLoadKg={referenceLoadKg}
            initialRepsDone={pendingSet?.repsSuggested ?? currentWorkoutExercise.audioCycles}
            stoppedEarly={pendingSet?.stoppedEarly ?? false}
            nextActionLabel={nextActionLabel}
            onRestFinished={handleRestFinished}
            onConfirmSet={handleConfirmSet}
            onDiscardAndRetry={handleDiscardAndRetry}
          />
        ) : (
          <>
            <WaveVisualizer
              cadence={currentWorkoutExercise.cadence}
              phase={enginePhase}
              currentRep={currentRep}
              totalReps={currentWorkoutExercise.audioCycles}
              prepSecondsLeft={prepSecondsLeft}
              setProgress={setProgress}
              isActive={mode === 'running'}
            />

            {/* Compact cadence breakdown legend */}
            <div className="grid grid-cols-4 gap-1.5 text-center">
              {[
                { label: 'Subir', val: currentWorkoutExercise.cadence.concentricSec },
                { label: 'Topo', val: currentWorkoutExercise.cadence.topPauseSec },
                { label: 'Descer', val: currentWorkoutExercise.cadence.eccentricSec },
                { label: 'Base', val: currentWorkoutExercise.cadence.bottomPauseSec },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-[8px] border border-border-subtle bg-surface px-2 py-1.5"
                >
                  <p className="text-[10px] uppercase tracking-wider text-text-secondary">
                    {item.label}
                  </p>
                  <p className="telemetry-num text-xs font-semibold text-text-primary">
                    {item.val}s
                  </p>
                </div>
              ))}
            </div>

            {nextExerciseName ? (
              <p className="text-center text-xs text-text-secondary">
                A seguir: <span className="text-text-primary">{nextExerciseName}</span>
              </p>
            ) : null}

            {/* Giant One-Handed Primary Control */}
            <div className="mt-auto pt-2" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
              {mode === 'running' ? (
                <button
                  type="button"
                  onClick={handleStopSet}
                  className="flex min-h-[76px] w-full items-center justify-center gap-3 rounded-[14px] bg-danger px-6 text-xl font-bold tracking-[0.12em] text-text-primary transition-opacity active:opacity-90"
                >
                  <Square size={22} strokeWidth={2.25} fill="currentColor" aria-hidden="true" />
                  PARAR
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStartSet}
                  className="flex min-h-[72px] w-full items-center justify-center gap-3 rounded-[14px] bg-accent px-6 text-lg font-bold tracking-[0.08em] text-bg transition-colors hover:bg-accent-active active:bg-accent-active"
                >
                  <Play size={22} strokeWidth={2.25} fill="currentColor" aria-hidden="true" />
                  INICIAR SÉRIE
                </button>
              )}
            </div>
          </>
        )}
      </main>

      {/* Posture Preview Modal (reused from Catalog when youtubeId exists, or notes fallback) */}
      {currentExercise?.youtubeId ? (
        <YouTubePreviewModal
          exercise={currentExercise}
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
        />
      ) : isPreviewOpen && currentExercise ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-bg/85 p-4 backdrop-blur-sm"
          onClick={() => setIsPreviewOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="posture-notes-title"
        >
          <div
            className="w-full max-w-md rounded-[14px] border border-border-subtle bg-surface p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-border-subtle pb-3">
              <h2 id="posture-notes-title" className="text-base font-semibold text-text-primary">
                Postura: {currentExercise.name}
              </h2>
              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                aria-label="Fechar postura"
                className="flex h-12 w-12 items-center justify-center rounded-[10px] text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
              >
                <X size={20} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-text-secondary">
              {currentExercise.notes ||
                'Sem vídeo ou notas técnicas cadastradas para este exercício.'}
            </p>
          </div>
        </div>
      ) : null}

      {/* Finish / Abort Confirmation Modal */}
      {isEndDialogOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-bg/85 p-4 backdrop-blur-sm"
          onClick={() => setIsEndDialogOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="end-session-title"
        >
          <div
            className="w-full max-w-sm rounded-[14px] border border-border-subtle bg-surface p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="end-session-title" className="text-base font-semibold text-text-primary">
              Encerrar treino?
            </h2>
            <p className="mt-1.5 text-sm text-text-secondary">
              {totalLoggedSets > 0
                ? `${totalLoggedSets} série${totalLoggedSets > 1 ? 's' : ''} registrada${totalLoggedSets > 1 ? 's' : ''} até agora.`
                : 'Nenhuma série foi confirmada ainda nesta sessão.'}
            </p>

            <div className="mt-5 space-y-2.5">
              {totalLoggedSets > 0 ? (
                <button
                  type="button"
                  onClick={() => finalizeAndSaveSession(loggedSetsMap)}
                  className="flex min-h-[52px] w-full items-center justify-center rounded-[10px] bg-accent px-4 text-sm font-semibold text-bg transition-colors hover:bg-accent-active"
                >
                  Salvar e encerrar treino
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => {
                  runTokenRef.current += 1;
                  engineRef.current?.stop();
                  void releaseWakeLock();
                  onCancel();
                }}
                className="flex min-h-[48px] w-full items-center justify-center rounded-[10px] border border-danger bg-danger-soft px-4 text-sm font-semibold text-danger transition-colors hover:bg-danger hover:text-text-primary"
              >
                {totalLoggedSets > 0 ? 'Descartar sem salvar' : 'Sair do treino'}
              </button>

              <button
                type="button"
                onClick={() => setIsEndDialogOpen(false)}
                className="flex min-h-[48px] w-full items-center justify-center rounded-[10px] border border-border-subtle bg-surface-elevated px-4 text-sm font-medium text-text-primary transition-colors hover:border-accent"
              >
                Continuar treinando
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
