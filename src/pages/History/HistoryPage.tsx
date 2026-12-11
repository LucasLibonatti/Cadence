import { useState } from 'react';
import { Check, Copy, Trash2 } from 'lucide-react';
import { localStore } from '../../storage/localStore';
import type { SessionLog } from '../../types';
import { generateSessionReport, generateWeeklyReport } from '../../utils/reportGenerator';

function formatDatePtBr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function HistoryPage() {
  const [logs, setLogs] = useState<SessionLog[]>(() => localStore.getSessionLogs());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    const ok = await copyText(text);
    if (!ok) return;
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 2000);
  };

  const handleDelete = (id: string) => {
    const next = localStore.deleteSessionLog(id);
    setLogs(next);
  };

  return (
    <div className="flex flex-1 flex-col bg-bg">
      <header className="border-b border-border-subtle px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-semibold text-text-primary">Histórico</h1>
            <p className="text-xs text-text-secondary">
              Sessões concluídas e relatórios determinísticos
            </p>
          </div>
          {logs.length > 0 ? (
            <button
              type="button"
              onClick={() => void handleCopy('weekly', generateWeeklyReport(logs))}
              className="flex min-h-[48px] items-center gap-1.5 rounded-[10px] border border-border-subtle bg-surface px-3 text-xs font-semibold text-accent transition-colors hover:border-accent hover:bg-surface-elevated"
            >
              {copiedId === 'weekly' ? (
                <>
                  <Check size={15} strokeWidth={2} aria-hidden="true" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy size={15} strokeWidth={1.75} aria-hidden="true" />
                  Semana
                </>
              )}
            </button>
          ) : null}
        </div>
      </header>

      <section aria-label="Histórico de sessões" className="space-y-3 p-4">
        <div className="flex items-center justify-between rounded-[10px] border border-border-subtle bg-surface px-4 py-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-text-secondary">
              Sessões Registradas
            </p>
            <p className="mt-0.5 text-sm text-text-primary">
              Log determinístico de séries e cargas
            </p>
          </div>
          <span className="telemetry-num text-lg font-semibold text-accent">
            {String(logs.length).padStart(2, '0')}
          </span>
        </div>

        {logs.length === 0 ? (
          <div className="rounded-[10px] border border-border-subtle bg-surface px-4 py-6">
            <p className="text-sm font-medium text-text-primary">
              Nenhuma sessão concluída ainda
            </p>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">
              Inicie um treino na aba Treinos para registrar séries, cargas e gerar relatórios
              prontos para copiar.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {logs.map((session) => {
              const totalSets = session.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
              const isCopied = copiedId === session.id;
              return (
                <article
                  key={session.id}
                  className="rounded-[12px] border border-border-subtle bg-surface p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-text-primary">
                        {session.workoutName}
                      </h2>
                      <p className="telemetry-num mt-0.5 text-xs text-text-secondary">
                        {formatDatePtBr(session.finishedAt)} · {session.exercises.length} exerc. ·{' '}
                        {totalSets} série{totalSets !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <span className="telemetry-num rounded bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">
                      {session.durationMin} min
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 border-t border-border-subtle pt-2.5">
                    {session.exercises.map((ex) => (
                      <div
                        key={`${session.id}-${ex.exerciseId}`}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="truncate text-text-primary">{ex.exerciseName}</span>
                        <span className="telemetry-num shrink-0 text-text-secondary">
                          {ex.sets
                            .map(
                              (s) =>
                                `${s.loadKg}kg×${s.repsDone}${s.stoppedEarly ? '*' : ''}`,
                            )
                            .join(' · ')}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3.5 flex items-center gap-2 border-t border-border-subtle pt-3">
                    <button
                      type="button"
                      onClick={() => void handleCopy(session.id, generateSessionReport(session))}
                      className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-[10px] bg-accent-soft px-3 text-sm font-semibold text-accent transition-colors hover:bg-accent hover:text-bg"
                    >
                      {isCopied ? (
                        <>
                          <Check size={16} strokeWidth={2} aria-hidden="true" />
                          Relatório copiado
                        </>
                      ) : (
                        <>
                          <Copy size={16} strokeWidth={1.75} aria-hidden="true" />
                          Copiar Relatório
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(session.id)}
                      aria-label={`Excluir sessão ${session.workoutName}`}
                      className="flex h-12 w-12 items-center justify-center rounded-[10px] border border-border-subtle bg-bg text-text-secondary transition-colors hover:border-danger hover:text-danger"
                    >
                      <Trash2 size={18} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
