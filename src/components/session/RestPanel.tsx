import { useEffect, useRef, useState } from 'react';
import { Check, Minus, Plus, RotateCcw, SkipForward } from 'lucide-react';
import type { EffortLevel } from '../../types';

export interface RestLogDraft {
  loadKg: number;
  repsDone: number;
  effort: EffortLevel;
  note: string;
}

interface RestPanelProps {
  restSec: number;
  setNumber: number;
  totalSets: number;
  targetRepsMax: number;
  initialLoadKg: number;
  initialRepsDone: number;
  stoppedEarly: boolean;
  nextActionLabel: string;
  onRestFinished: () => void;
  onConfirmSet: (draft: RestLogDraft) => void;
  onDiscardAndRetry?: () => void;
}

const EFFORT_OPTIONS: Array<{
  value: EffortLevel;
  label: string;
  hint: string;
}> = [
  { value: 'leve', label: 'Leve', hint: 'Sobrou reserva' },
  { value: 'no_alvo', label: 'No alvo', hint: 'RIR 1–2' },
  { value: 'falha', label: 'Falha', hint: 'Limite técnico' },
];

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function RestPanel({
  restSec,
  setNumber,
  totalSets,
  targetRepsMax,
  initialLoadKg,
  initialRepsDone,
  stoppedEarly,
  nextActionLabel,
  onRestFinished,
  onConfirmSet,
  onDiscardAndRetry,
}: RestPanelProps) {
  const [loadKg, setLoadKg] = useState<number>(Math.max(0, Math.round(initialLoadKg)));
  const [repsDone, setRepsDone] = useState<number>(Math.max(0, Math.round(initialRepsDone)));
  const [effort, setEffort] = useState<EffortLevel>(stoppedEarly ? 'falha' : 'no_alvo');
  const [note, setNote] = useState<string>('');

  const safeRestSec = Math.max(0, restSec);
  const [remainingSec, setRemainingSec] = useState<number>(safeRestSec);
  const endAtRef = useRef<number>(Date.now() + safeRestSec * 1000);
  const firedBeepRef = useRef<boolean>(safeRestSec === 0);
  const onRestFinishedRef = useRef(onRestFinished);
  onRestFinishedRef.current = onRestFinished;

  useEffect(() => {
    endAtRef.current = Date.now() + safeRestSec * 1000;
    firedBeepRef.current = safeRestSec === 0;
    setRemainingSec(safeRestSec);

    if (safeRestSec === 0) return;

    const timer = window.setInterval(() => {
      const left = Math.max(0, (endAtRef.current - Date.now()) / 1000);
      setRemainingSec(left);
      if (left <= 0 && !firedBeepRef.current) {
        firedBeepRef.current = true;
        window.clearInterval(timer);
        onRestFinishedRef.current();
      }
    }, 150);

    return () => window.clearInterval(timer);
  }, [safeRestSec]);

  const restDone = remainingSec <= 0;
  const elapsedFraction =
    safeRestSec > 0 ? Math.min(1, Math.max(0, 1 - remainingSec / safeRestSec)) : 1;

  const submitCurrent = () => {
    onConfirmSet({
      loadKg,
      repsDone,
      effort,
      note: note.trim(),
    });
  };

  return (
    <div className="space-y-3">
      {/* Rest Countdown Card */}
      <div className="rounded-[14px] border border-border-subtle bg-surface p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-text-secondary">
              {restDone ? 'Descanso concluído' : 'Descanso ativo'}
            </p>
            <p
              className={`telemetry-num mt-1 text-4xl font-bold leading-none ${
                restDone ? 'text-accent-active' : 'text-text-primary'
              }`}
            >
              {formatClock(remainingSec)}
            </p>
          </div>

          <button
            type="button"
            onClick={submitCurrent}
            className="flex min-h-[48px] items-center gap-2 rounded-[10px] border border-border-subtle bg-surface-elevated px-4 text-sm font-medium text-text-primary transition-colors hover:border-accent hover:text-accent-active"
          >
            <SkipForward size={18} strokeWidth={1.75} aria-hidden="true" />
            Pular descanso
          </button>
        </div>

        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-bg">
          <div
            className={`h-full transition-[width] duration-150 ${
              restDone ? 'bg-accent-active' : 'bg-accent'
            }`}
            style={{ width: `${Math.round(elapsedFraction * 100)}%` }}
          />
        </div>
      </div>

      {/* Quick 3-Tap Log Panel */}
      <div className="rounded-[14px] border border-border-subtle bg-surface p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-text-primary">
              Registrar Série {setNumber} de {totalSets}
            </h2>
            <p className="text-xs text-text-secondary">
              Ajuste rápido durante o descanso
            </p>
          </div>
          {stoppedEarly ? (
            <span className="rounded bg-danger-soft px-2.5 py-1 text-[11px] font-medium text-danger">
              Parada antecipada
            </span>
          ) : (
            <span className="rounded bg-accent-soft px-2.5 py-1 text-[11px] font-medium text-accent">
              Ciclo completo
            </span>
          )}
        </div>

        {/* 1. Load Stepper (1 kg steps) */}
        <div className="flex items-center justify-between gap-3 rounded-[10px] border border-border-subtle bg-bg p-2.5">
          <div className="pl-1.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-text-secondary">
              Carga
            </p>
            <p className="telemetry-num text-xl font-semibold text-text-primary">
              {loadKg} <span className="text-xs font-normal text-text-secondary">kg</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLoadKg((prev) => Math.max(0, prev - 1))}
              aria-label="Diminuir carga em 1 kg"
              className="flex h-12 w-12 items-center justify-center rounded-[10px] border border-border-subtle bg-surface text-text-primary transition-colors hover:bg-surface-elevated active:border-accent"
            >
              <Minus size={20} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setLoadKg((prev) => prev + 1)}
              aria-label="Aumentar carga em 1 kg"
              className="flex h-12 w-12 items-center justify-center rounded-[10px] border border-border-subtle bg-surface text-text-primary transition-colors hover:bg-surface-elevated active:border-accent"
            >
              <Plus size={20} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 2. Reps Stepper */}
        <div className="flex items-center justify-between gap-3 rounded-[10px] border border-border-subtle bg-bg p-2.5">
          <div className="pl-1.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-text-secondary">
              Repetições feitas
            </p>
            <p className="telemetry-num text-xl font-semibold text-text-primary">
              {repsDone}{' '}
              <span className="text-xs font-normal text-text-secondary">
                / {targetRepsMax} alvo
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRepsDone((prev) => Math.max(0, prev - 1))}
              aria-label="Diminuir repetições"
              className="flex h-12 w-12 items-center justify-center rounded-[10px] border border-border-subtle bg-surface text-text-primary transition-colors hover:bg-surface-elevated active:border-accent"
            >
              <Minus size={20} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setRepsDone((prev) => prev + 1)}
              aria-label="Aumentar repetições"
              className="flex h-12 w-12 items-center justify-center rounded-[10px] border border-border-subtle bg-surface text-text-primary transition-colors hover:bg-surface-elevated active:border-accent"
            >
              <Plus size={20} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 3. Effort 3-Button Selector */}
        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-text-secondary">
            Esforço percebido
          </p>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Nível de esforço">
            {EFFORT_OPTIONS.map((option) => {
              const selected = effort === option.value;
              const isFailure = option.value === 'falha';
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setEffort(option.value)}
                  className={`flex min-h-[56px] flex-col items-center justify-center rounded-[10px] border px-2 py-2 text-center transition-colors ${
                    selected
                      ? isFailure
                        ? 'border-danger bg-danger-soft text-danger'
                        : 'border-accent bg-accent-soft text-accent-active'
                      : 'border-border-subtle bg-bg text-text-secondary hover:bg-surface-elevated hover:text-text-primary'
                  }`}
                >
                  <span className="text-sm font-semibold">{option.label}</span>
                  <span className="mt-0.5 text-[10px] opacity-80">{option.hint}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Short Note */}
        <div>
          <label
            htmlFor="set-note-input"
            className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-text-secondary"
          >
            Nota curta (opcional)
          </label>
          <input
            id="set-note-input"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={120}
            placeholder="Ex: última rep lenta, ajustar banco..."
            className="min-h-[48px] w-full rounded-[10px] border border-border-subtle bg-bg px-3.5 text-sm text-text-primary placeholder:text-text-secondary/60 focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {/* Primary Action Button */}
      <button
        type="button"
        onClick={submitCurrent}
        className="flex min-h-[60px] w-full items-center justify-center gap-2 rounded-[12px] bg-accent px-5 text-base font-semibold tracking-wide text-bg transition-colors hover:bg-accent-active"
      >
        <Check size={20} strokeWidth={2} aria-hidden="true" />
        {nextActionLabel}
      </button>

      {stoppedEarly && initialRepsDone === 0 && onDiscardAndRetry ? (
        <button
          type="button"
          onClick={onDiscardAndRetry}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] border border-border-subtle bg-surface px-4 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary"
        >
          <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
          Descartar e refazer série
        </button>
      ) : null}
    </div>
  );
}
