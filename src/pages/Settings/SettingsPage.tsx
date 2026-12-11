import { localStore } from '../../storage/localStore';

export function SettingsPage() {
  const audio = localStore.getAudioSettings();

  const rows = [
    { label: 'Nota base', value: `${audio.baseNoteHz.toFixed(2)} Hz` },
    { label: 'Nota de pico', value: `${audio.peakNoteHz.toFixed(2)} Hz` },
    {
      label: 'Forma de onda',
      value: audio.waveform === 'sine' ? 'Senoidal' : 'Triangular',
    },
    { label: 'Atraso inicial', value: `${audio.prepDelaySec}s` },
    { label: 'Volume', value: `${Math.round(audio.volume * 100)}%` },
    { label: 'Aviso fim do descanso', value: audio.restEndBeep ? 'Ativo' : 'Desativado' },
  ];

  return (
    <section aria-label="Ajustes do motor sonoro" className="space-y-3">
      <div className="rounded-[10px] border border-border-subtle bg-surface px-4 py-3">
        <p className="text-xs font-medium uppercase tracking-wider text-text-secondary">
          Parâmetros de Áudio (Padrão)
        </p>
        <p className="mt-0.5 text-sm text-text-primary">
          Web Audio API · síntese contínua em onda
        </p>
      </div>

      <div className="divide-y divide-border-subtle rounded-[10px] border border-border-subtle bg-surface">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex min-h-[48px] items-center justify-between px-4 py-3"
          >
            <span className="text-sm text-text-secondary">{row.label}</span>
            <span className="font-mono text-sm font-medium text-text-primary">
              {row.value}
            </span>
          </div>
        ))}
      </div>

      <p className="pt-2 text-xs text-text-secondary">
        Controles interativos de calibração, teste de áudio e configurações PWA serão
        liberados na Fase 4.
      </p>
    </section>
  );
}
