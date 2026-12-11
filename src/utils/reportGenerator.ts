import type { SessionLog, ExerciseSessionLog, CadenceConfig } from '../types';

/**
 * Formata a cadência como string X-X-X-X (excêntrico-pausa-baixo-pausa-topo)
 */
function formatCadence(cadence: CadenceConfig): string {
  return `${cadence.eccentricSec}-${cadence.bottomPauseSec}-${cadence.concentricSec}-${cadence.topPauseSec}`;
}

/**
 * Formata a data no padrão DD/MM/AAAA
 */
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Formata o rótulo de esforço
 */
function formatEffort(effort: 'leve' | 'no_alvo' | 'falha'): string {
  const labels: Record<'leve' | 'no_alvo' | 'falha', string> = {
    leve: 'Leve',
    no_alvo: 'No alvo',
    falha: 'Falha',
  };
  return labels[effort];
}

/**
 * Calcula o volume total de uma sessão (kg levantados)
 */
function calculateSessionVolume(exercises: ExerciseSessionLog[]): number {
  return exercises.reduce((total, exercise) => {
    return total + exercise.sets.reduce((exTotal, set) => {
      return exTotal + set.loadKg * set.repsDone;
    }, 0);
  }, 0);
}

/**
 * Gera o relatório de uma única sessão
 */
export function generateSessionReport(session: SessionLog): string {
  const lines: string[] = [];

  // Cabeçalho
  lines.push(`${session.workoutName} — ${session.durationMin} min — ${formatDate(session.startedAt)}`);
  lines.push('');

  if (session.exercises.length === 0) {
    lines.push('(sem exercícios registrados)');
    return lines.join('\n');
  }

  // Exercícios numerados
  session.exercises.forEach((exercise, exerciseIndex) => {
    const cadenceStr = formatCadence(exercise.cadence);
    lines.push(`${exerciseIndex + 1}. ${exercise.exerciseName} (${cadenceStr})`);

    exercise.sets.forEach((set) => {
      let setLine = `   Série ${set.setNumber}: ${set.loadKg} kg × ${set.repsDone}/${set.targetRepsMax} — ${formatEffort(set.effort)}`;

      if (set.stoppedEarly) {
        setLine += ` [Interrompido na rep ${set.repsDone}]`;
      }

      lines.push(setLine);

      if (set.note) {
        lines.push(`   > ${set.note}`);
      }
    });

    lines.push('');
  });

  // Remove a última linha vazia
  if (lines[lines.length - 1] === '') {
    lines.pop();
  }

  return lines.join('\n');
}

/**
 * Gera o relatório semanal consolidado
 */
export function generateWeeklyReport(sessions: SessionLog[]): string {
  const lines: string[] = [];

  if (sessions.length === 0) {
    return '(nenhuma sessão no período)';
  }

  // Ordenar sessões por data (cronológico)
  const sortedSessions = [...sessions].sort((a, b) =>
    new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
  );

  // Resumo total
  const totalSessions = sortedSessions.length;
  const totalVolume = sortedSessions.reduce((sum, session) =>
    sum + calculateSessionVolume(session.exercises), 0
  );

  lines.push(`Resumo da semana: ${totalSessions} sess${totalSessions !== 1 ? 'ões' : 'ão'} — ${totalVolume} kg total`);
  lines.push('');

  // Blocos individuais
  sortedSessions.forEach((session, index) => {
    const sessionReport = generateSessionReport(session);
    lines.push(sessionReport);

    // Adicionar separador entre sessões (exceto na última)
    if (index < sortedSessions.length - 1) {
      lines.push('');
      lines.push('─'.repeat(40));
      lines.push('');
    }
  });

  return lines.join('\n');
}