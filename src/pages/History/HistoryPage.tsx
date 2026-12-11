import { localStore } from '../../storage/localStore';

export function HistoryPage() {
  const logs = localStore.getSessionLogs();

  return (
    <section aria-label="Histórico de sessões" className="space-y-3">
      <div className="flex items-center justify-between rounded-[10px] border border-border-subtle bg-surface px-4 py-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-text-secondary">
            Sessões Registradas
          </p>
          <p className="mt-0.5 text-sm text-text-primary">
            Log determinístico de séries e cargas
          </p>
        </div>
        <span className="font-mono text-lg font-semibold text-accent">
          {String(logs.length).padStart(2, '0')}
        </span>
      </div>

      <div className="rounded-[10px] border border-border-subtle bg-surface px-4 py-6">
        <p className="text-sm font-medium text-text-primary">
          Nenhuma sessão concluída ainda
        </p>
        <p className="mt-1 text-xs leading-relaxed text-text-secondary">
          Após concluir treinos na execução guiada, o histórico completo e o gerador de
          relatório determinístico ficarão disponíveis nesta tela.
        </p>
      </div>
    </section>
  );
}
