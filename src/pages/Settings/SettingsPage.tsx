import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Square, Volume2 } from 'lucide-react';
import type { AudioSettings, CadenceConfig } from '../../types';
import {
  CadenceAudioEngine,
  type EnginePhase,
} from '../../engine/audio';
import {
  DEFAULT_AUDIO_SETTINGS,
  getAudioSettings,
  saveAudioSettings,
} from '../../storage/localStore';

const OCTAVE_PRESETS = [
  {
    id: 'octave-3',
    label: 'Dó3 – Sol3',
    detail: '130.81 – 196.00 Hz',
    baseNoteHz: 130.81,
    peakNoteHz: 196.0,
  },
  {
    id: 'octave-4',
    label: 'Dó4 – Sol4',
    detail: '261.63 – 392.00 Hz',
    baseNoteHz: 261.63,
    peakNoteHz: 392.0,
  },
] as const;

const TEST_CADENCE: CadenceConfig = {
  eccentricSec: 3,
  bottomPauseSec: 1,
  concentricSec: 1,
  topPauseSec: 0,
};

const PHASE_LABELS: Record<EnginePhase, string> = {
  prep: 'Preparação',
  concentric: 'Subida',
  top_pause: 'Pausa topo',
  eccentric: 'Descida',
  bottom_pause: 'Pausa baixo',
  completed: 'Concluído',
};

export function SettingsPage() {
  const [settings, setSettings] = useState<AudioSettings>(() =>
    getAudioSettings(),
  );
  const [isTesting, setIsTesting] = useState(false);
  const [testPhase, setTestPhase] = useState<EnginePhase | null>(null);
  const [testError, setTestError] = useState<string | null>(null);
  const engineRef = useRef<CadenceAudioEngine | null>(null);

  useEffect(() => {
    const engine = new CadenceAudioEngine();
    engineRef.current = engine;
    return () => {
      engine.stop();
      engineRef.current = null;
    };
  }, []);

  const updateSettings = (patch: Partial<AudioSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveAudioSettings(next);
      return next;
    });
  };

  const handleTestRep = async () => {
    const engine = engineRef.current;
    if (!engine) return;

    if (isTesting) {
      engine.stop();
      setIsTesting(false);
      setTestPhase(null);
      return;
    }

    setTestError(null);
    setIsTesting(true);
    setTestPhase('concentric');

    try {
      await engine.start(
        TEST_CADENCE,
        1,
        { ...settings, prepDelaySec: 0 },
        {
          onPrepTick: () => {},
          onPhaseChange: (phase) => {
            if (phase === 'completed') {
              setTestPhase(null);
              return;
            }
            setTestPhase(phase);
          },
          onComplete: () => {
            setIsTesting(false);
            setTestPhase(null);
          },
          onStopped: () => {
            setIsTesting(false);
            setTestPhase(null);
          },
        },
      );
    } catch {
      setIsTesting(false);
      setTestPhase(null);
      setTestError('Não foi possível iniciar o áudio neste dispositivo.');
    }
  };

  const handleResetDefaults = () => {
    engineRef.current?.stop();
    setIsTesting(false);
    setTestPhase(null);
    saveAudioSettings(DEFAULT_AUDIO_SETTINGS);
    setSettings(DEFAULT_AUDIO_SETTINGS);
  };

  const volumePercent = Math.round(settings.volume * 100);

  return (
    <section aria-label="Ajustes do motor sonoro" className="space-y-4 px-4 py-4">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text-primary">
            Ajustes de Áudio
          </h1>
          <p className="mt-0.5 text-xs text-text-secondary">
            Web Audio API · síntese contínua em onda
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetDefaults}
          aria-label="Restaurar padrões de áudio"
          className="flex min-h-[48px] items-center gap-1.5 rounded-[6px] border border-border-subtle bg-surface px-3 text-xs font-medium text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary"
        >
          <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
          <span>Padrão</span>
        </button>
      </header>

      {/* Oitava */}
      <div className="rounded-[10px] border border-border-subtle bg-surface p-4 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-medium text-text-primary">Oitava</h2>
          <span className="font-mono text-xs text-accent">
            {settings.baseNoteHz.toFixed(2)} – {settings.peakNoteHz.toFixed(2)} Hz
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {OCTAVE_PRESETS.map((preset) => {
            const isSelected =
              Math.abs(settings.baseNoteHz - preset.baseNoteHz) < 0.5;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  updateSettings({
                    baseNoteHz: preset.baseNoteHz,
                    peakNoteHz: preset.peakNoteHz,
                  })
                }
                aria-pressed={isSelected}
                className={`flex min-h-[52px] flex-col items-start justify-center rounded-[6px] border px-3 py-2 text-left transition-colors ${
                  isSelected
                    ? 'border-accent bg-accent-soft text-text-primary'
                    : 'border-border-subtle bg-surface-elevated text-text-secondary hover:text-text-primary'
                }`}
              >
                <span className="text-sm font-semibold">{preset.label}</span>
                <span className="font-mono text-[11px] opacity-80">
                  {preset.detail}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Formato de onda */}
      <div className="rounded-[10px] border border-border-subtle bg-surface p-4 space-y-3">
        <h2 className="text-sm font-medium text-text-primary">Formato de Onda</h2>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { value: 'sine', label: 'Senoidal', desc: 'Suave e limpa' },
              { value: 'triangle', label: 'Triangular', desc: 'Mais presença' },
            ] as const
          ).map((option) => {
            const isSelected = settings.waveform === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => updateSettings({ waveform: option.value })}
                aria-pressed={isSelected}
                className={`flex min-h-[52px] flex-col items-start justify-center rounded-[6px] border px-3 py-2 text-left transition-colors ${
                  isSelected
                    ? 'border-accent bg-accent-soft text-text-primary'
                    : 'border-border-subtle bg-surface-elevated text-text-secondary hover:text-text-primary'
                }`}
              >
                <span className="text-sm font-semibold">{option.label}</span>
                <span className="text-[11px] opacity-80">{option.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Delay inicial e Volume */}
      <div className="divide-y divide-border-subtle rounded-[10px] border border-border-subtle bg-surface">
        {/* Delay inicial */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <label
                htmlFor="prep-delay-slider"
                className="block text-sm font-medium text-text-primary"
              >
                Delay inicial
              </label>
              <span className="text-xs text-text-secondary">
                Contagem antes da 1ª repetição
              </span>
            </div>
            <span className="font-mono text-base font-semibold text-accent">
              {settings.prepDelaySec}s
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                updateSettings({
                  prepDelaySec: Math.max(0, settings.prepDelaySec - 1),
                })
              }
              disabled={settings.prepDelaySec <= 0}
              aria-label="Diminuir delay inicial"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[6px] border border-border-subtle bg-surface-elevated font-mono text-lg text-text-primary transition-colors hover:border-accent/60 disabled:opacity-40"
            >
              -
            </button>
            <input
              id="prep-delay-slider"
              type="range"
              min={0}
              max={10}
              step={1}
              value={settings.prepDelaySec}
              onChange={(e) =>
                updateSettings({ prepDelaySec: Number(e.target.value) })
              }
              className="h-12 flex-1 cursor-pointer accent-[#2DD4BF]"
            />
            <button
              type="button"
              onClick={() =>
                updateSettings({
                  prepDelaySec: Math.min(10, settings.prepDelaySec + 1),
                })
              }
              disabled={settings.prepDelaySec >= 10}
              aria-label="Aumentar delay inicial"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[6px] border border-border-subtle bg-surface-elevated font-mono text-lg text-text-primary transition-colors hover:border-accent/60 disabled:opacity-40"
            >
              +
            </button>
          </div>
        </div>

        {/* Volume */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="volume-slider"
              className="flex items-center gap-2 text-sm font-medium text-text-primary"
            >
              <Volume2
                size={16}
                strokeWidth={1.75}
                className="text-text-secondary"
                aria-hidden="true"
              />
              <span>Volume</span>
            </label>
            <span className="font-mono text-base font-semibold text-accent">
              {volumePercent}%
            </span>
          </div>
          <input
            id="volume-slider"
            type="range"
            min={0}
            max={100}
            step={5}
            value={volumePercent}
            onChange={(e) =>
              updateSettings({ volume: Number(e.target.value) / 100 })
            }
            className="h-12 w-full cursor-pointer accent-[#2DD4BF]"
          />
        </div>

        {/* Bipes de fim de descanso */}
        <div className="flex min-h-[64px] items-center justify-between gap-4 px-4 py-3">
          <div>
            <span className="block text-sm font-medium text-text-primary">
              Bipes de fim de descanso
            </span>
            <span className="block text-xs text-text-secondary">
              3 bipes suaves ao zerar o timer
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.restEndBeep}
            aria-label="Alternar bipes de fim de descanso"
            onClick={() =>
              updateSettings({ restEndBeep: !settings.restEndBeep })
            }
            className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors ${
              settings.restEndBeep
                ? 'border-accent bg-accent'
                : 'border-border-subtle bg-surface-elevated'
            }`}
          >
            <span
              className={`inline-block h-6 w-6 rounded-full transition-transform ${
                settings.restEndBeep
                  ? 'translate-x-7 bg-bg'
                  : 'translate-x-1 bg-text-secondary'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Teste de áudio */}
      <div className="rounded-[10px] border border-border-subtle bg-surface p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-medium text-text-primary">
              Calibração ao Vivo
            </h2>
            <p className="text-xs text-text-secondary">
              Cadência de teste <span className="font-mono">3-1-1-0</span> (5s)
            </p>
          </div>
          {testPhase && (
            <span className="rounded-[6px] bg-accent-soft px-2.5 py-1 font-mono text-xs font-medium text-accent">
              {PHASE_LABELS[testPhase]}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleTestRep}
          className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[6px] px-4 text-sm font-semibold transition-colors ${
            isTesting
              ? 'border border-danger bg-danger-soft text-danger'
              : 'bg-accent text-bg hover:bg-accent-active'
          }`}
        >
          {isTesting ? (
            <>
              <Square size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Parar Teste</span>
            </>
          ) : (
            <>
              <Play size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Testar 1 Repetição</span>
            </>
          )}
        </button>

        {testError && (
          <p className="text-xs text-danger" role="alert">
            {testError}
          </p>
        )}
      </div>
    </section>
  );
}
