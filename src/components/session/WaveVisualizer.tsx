import { useEffect, useMemo, useRef, useState } from 'react';
import type { EnginePhase } from '../../engine/audio';
import type { CadenceConfig } from '../../types';

interface WaveVisualizerProps {
  cadence: CadenceConfig;
  phase: EnginePhase | 'idle';
  currentRep: number;
  totalReps: number;
  prepSecondsLeft: number | null;
  setProgress: number;
  isActive: boolean;
}

const PHASE_LABELS: Record<EnginePhase | 'idle', string> = {
  idle: 'PRONTO',
  prep: 'PREPARAR',
  concentric: 'SUBIR',
  top_pause: 'SEGURAR',
  eccentric: 'DESCER',
  bottom_pause: 'SEGURAR',
  completed: 'CONCLUÍDO',
};

const SVG_WIDTH = 320;
const SVG_HEIGHT = 128;
const PAD_X = 16;
const TOP_Y = 24;
const BOTTOM_Y = 104;
const PLOT_W = SVG_WIDTH - PAD_X * 2;

interface Segment {
  phase: Exclude<EnginePhase, 'prep' | 'completed'>;
  duration: number;
  startFrac: number;
  endFrac: number;
  startY: number;
  endY: number;
}

function buildSegments(cadence: CadenceConfig): Segment[] {
  const raw: Array<{
    phase: Exclude<EnginePhase, 'prep' | 'completed'>;
    duration: number;
    startY: number;
    endY: number;
  }> = [
    { phase: 'concentric', duration: cadence.concentricSec, startY: BOTTOM_Y, endY: TOP_Y },
    { phase: 'top_pause', duration: cadence.topPauseSec, startY: TOP_Y, endY: TOP_Y },
    { phase: 'eccentric', duration: cadence.eccentricSec, startY: TOP_Y, endY: BOTTOM_Y },
    { phase: 'bottom_pause', duration: cadence.bottomPauseSec, startY: BOTTOM_Y, endY: BOTTOM_Y },
  ];

  const total = raw.reduce((acc, item) => acc + Math.max(0, item.duration), 0);
  if (total <= 0) return [];

  let elapsed = 0;
  return raw
    .filter((item) => item.duration > 0)
    .map((item) => {
      const startFrac = elapsed / total;
      elapsed += item.duration;
      const endFrac = elapsed / total;
      return { ...item, startFrac, endFrac };
    });
}

function easeSmooth(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 0.5 - Math.cos(clamped * Math.PI) / 2;
}

function sampleWavePath(segments: Segment[], upToFrac = 1): { path: string; x: number; y: number } {
  if (segments.length === 0) {
    return {
      path: `M ${PAD_X} ${BOTTOM_Y} L ${PAD_X + PLOT_W} ${BOTTOM_Y}`,
      x: PAD_X,
      y: BOTTOM_Y,
    };
  }

  const samples = 96;
  const maxFrac = Math.max(0, Math.min(1, upToFrac));
  const points: Array<[number, number]> = [];

  const getYAt = (frac: number): number => {
    const seg =
      segments.find((s) => frac >= s.startFrac && frac <= s.endFrac) ??
      segments[segments.length - 1];
    const span = seg.endFrac - seg.startFrac;
    const localT = span > 0 ? (frac - seg.startFrac) / span : 1;
    if (seg.startY === seg.endY) return seg.startY;
    return seg.startY + (seg.endY - seg.startY) * easeSmooth(localT);
  };

  for (let i = 0; i <= samples; i++) {
    const frac = (i / samples) * maxFrac;
    const x = PAD_X + frac * PLOT_W;
    const y = getYAt(frac);
    points.push([x, y]);
  }

  const path = points
    .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');
  const last = points[points.length - 1];
  return { path, x: last[0], y: last[1] };
}

function getPhaseDurationSec(phase: EnginePhase | 'idle', cadence: CadenceConfig): number {
  switch (phase) {
    case 'concentric':
      return cadence.concentricSec;
    case 'top_pause':
      return cadence.topPauseSec;
    case 'eccentric':
      return cadence.eccentricSec;
    case 'bottom_pause':
      return cadence.bottomPauseSec;
    default:
      return 0;
  }
}

export function WaveVisualizer({
  cadence,
  phase,
  currentRep,
  totalReps,
  prepSecondsLeft,
  setProgress,
  isActive,
}: WaveVisualizerProps) {
  const segments = useMemo(() => buildSegments(cadence), [cadence]);
  const fullWave = useMemo(() => sampleWavePath(segments, 1), [segments]);

  const [cycleFrac, setCycleFrac] = useState(0);
  const phaseStartRef = useRef<number>(0);

  useEffect(() => {
    if (!isActive || phase === 'idle' || phase === 'prep' || phase === 'completed') {
      setCycleFrac(phase === 'completed' ? 1 : 0);
      return;
    }

    const activeSeg = segments.find((s) => s.phase === phase);
    if (!activeSeg) return;

    const durationMs = Math.max(50, getPhaseDurationSec(phase, cadence) * 1000);
    phaseStartRef.current = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - phaseStartRef.current) / durationMs));
      const frac = activeSeg.startFrac + (activeSeg.endFrac - activeSeg.startFrac) * t;
      setCycleFrac(frac);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    setCycleFrac(activeSeg.startFrac);
    rafId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(rafId);
  }, [phase, currentRep, isActive, segments, cadence]);

  const activeWave = useMemo(() => {
    if (!isActive || phase === 'idle' || phase === 'prep') {
      return { path: '', x: PAD_X, y: BOTTOM_Y };
    }
    return sampleWavePath(segments, cycleFrac);
  }, [segments, cycleFrac, isActive, phase]);

  const isPrep = phase === 'prep';
  const isPeakHold = phase === 'top_pause';
  const phaseLabel = PHASE_LABELS[phase];

  const overallPercent = Math.round(Math.max(0, Math.min(1, setProgress)) * 100);

  return (
    <div className="rounded-[14px] border border-border-subtle bg-surface p-4">
      {/* Phase & Counter Row */}
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-text-secondary">
            Fase Atual
          </p>
          <div className="mt-1 flex items-center gap-2">
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                isActive
                  ? isPrep
                    ? 'bg-text-secondary'
                    : 'bg-accent-active'
                  : 'bg-border-subtle'
              }`}
              aria-hidden="true"
            />
            <span
              className={`text-lg font-semibold tracking-wide ${
                isActive && !isPrep ? 'text-accent-active' : 'text-text-primary'
              }`}
            >
              {phaseLabel}
            </span>
          </div>
        </div>

        <div className="text-right">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-text-secondary">
            {isPrep ? 'Início em' : 'Repetição'}
          </p>
          {isPrep ? (
            <p className="telemetry-num mt-0.5 text-4xl font-bold leading-none text-accent-active">
              {prepSecondsLeft !== null ? `${prepSecondsLeft}s` : '...'}
            </p>
          ) : (
            <p className="telemetry-num mt-0.5 text-4xl font-bold leading-none text-text-primary">
              <span>{currentRep}</span>
              <span className="mx-1 text-xl font-normal text-text-secondary">/</span>
              <span className="text-2xl font-medium text-text-secondary">{totalReps}</span>
            </p>
          )}
        </div>
      </div>

      {/* Precision Telemetry SVG Wave */}
      <div className="mt-4 rounded-[10px] border border-border-subtle bg-bg px-2 py-2">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="h-28 w-full overflow-visible"
          role="img"
          aria-label={`Onda de cadência na fase ${phaseLabel}`}
        >
          {/* Horizontal reference grid lines (Pico Sol / Base Dó) */}
          <line
            x1={PAD_X}
            y1={TOP_Y}
            x2={SVG_WIDTH - PAD_X}
            y2={TOP_Y}
            stroke="#242E2E"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          <line
            x1={PAD_X}
            y1={(TOP_Y + BOTTOM_Y) / 2}
            x2={SVG_WIDTH - PAD_X}
            y2={(TOP_Y + BOTTOM_Y) / 2}
            stroke="#1C2323"
            strokeWidth="1"
          />
          <line
            x1={PAD_X}
            y1={BOTTOM_Y}
            x2={SVG_WIDTH - PAD_X}
            y2={BOTTOM_Y}
            stroke="#242E2E"
            strokeWidth="1"
          />

          {/* Subtle axis tags */}
          <text
            x={PAD_X}
            y={TOP_Y - 7}
            fill="#8B9B9B"
            fontSize="9"
            fontFamily="var(--font-mono)"
            letterSpacing="0.08em"
          >
            PICO
          </text>
          <text
            x={PAD_X}
            y={BOTTOM_Y + 14}
            fill="#8B9B9B"
            fontSize="9"
            fontFamily="var(--font-mono)"
            letterSpacing="0.08em"
          >
            BASE
          </text>

          {/* Ghost full-cycle wave guide */}
          <path
            d={fullWave.path}
            fill="none"
            stroke="#242E2E"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Active traced wave */}
          {activeWave.path ? (
            <path
              d={activeWave.path}
              fill="none"
              stroke={isPeakHold ? '#00E5C4' : '#2DD4BF'}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}

          {/* Active cursor node */}
          {isActive && !isPrep ? (
            <g>
              <circle
                cx={activeWave.x}
                cy={activeWave.y}
                r="8"
                fill="rgba(45, 212, 191, 0.16)"
              />
              <circle
                cx={activeWave.x}
                cy={activeWave.y}
                r="4.5"
                fill="#00E5C4"
                stroke="#0E1111"
                strokeWidth="1.5"
              />
            </g>
          ) : (
            <circle
              cx={PAD_X}
              cy={BOTTOM_Y}
              r="3.5"
              fill={isPrep ? '#2DD4BF' : '#8B9B9B'}
            />
          )}
        </svg>
      </div>

      {/* Set progress hairline */}
      <div className="mt-3 flex items-center gap-3">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-elevated">
          <div
            className="h-full bg-accent transition-[width] duration-200 ease-out"
            style={{ width: `${overallPercent}%` }}
          />
        </div>
        <span className="telemetry-num text-[11px] font-medium text-text-secondary">
          {overallPercent}%
        </span>
      </div>
    </div>
  );
}
