import { describe, it, expect } from 'vitest';
import { generateSessionReport, generateWeeklyReport } from './reportGenerator';
import type { SessionLog, ExerciseSessionLog, SetLog, CadenceConfig } from '../types';

const createMockCadence = (): CadenceConfig => ({
  eccentricSec: 3,
  bottomPauseSec: 1,
  concentricSec: 1,
  topPauseSec: 0,
});

const createMockSetLog = (overrides: Partial<SetLog> = {}): SetLog => ({
  setNumber: 1,
  loadKg: 20,
  repsDone: 10,
  targetRepsMax: 10,
  effort: 'no_alvo',
  stoppedEarly: false,
  ...overrides,
});

const createMockExerciseSessionLog = (overrides: Partial<ExerciseSessionLog> = {}): ExerciseSessionLog => ({
  exerciseId: 'ex1',
  exerciseName: 'Supino Reto',
  cadence: createMockCadence(),
  sets: [createMockSetLog()],
  ...overrides,
});

const createMockSessionLog = (overrides: Partial<SessionLog> = {}): SessionLog => ({
  id: 'session1',
  workoutId: 'w1',
  workoutName: 'Superior A',
  startedAt: '2026-01-15T10:00:00.000Z',
  finishedAt: '2026-01-15T10:45:00.000Z',
  durationMin: 45,
  exercises: [createMockExerciseSessionLog()],
  ...overrides,
});

describe('generateSessionReport', () => {
  it('formata série completa no alvo corretamente', () => {
    const session = createMockSessionLog({
      exercises: [
        createMockExerciseSessionLog({
          exerciseName: 'Supino Reto',
          sets: [
            createMockSetLog({ setNumber: 1, loadKg: 60, repsDone: 10, targetRepsMax: 10, effort: 'no_alvo' }),
          ],
        }),
      ],
    });

    const report = generateSessionReport(session);

    expect(report).toContain('Supino Reto (3-1-1-0)');
    expect(report).toContain('Série 1: 60 kg × 10/10 — No alvo');
    expect(report).not.toContain('[Interrompido');
  });

  it('formata série com falha e stoppedEarly: true corretamente', () => {
    const session = createMockSessionLog({
      exercises: [
        createMockExerciseSessionLog({
          exerciseName: 'Agachamento Livre',
          sets: [
            createMockSetLog({
              setNumber: 2,
              loadKg: 100,
              repsDone: 6,
              targetRepsMax: 10,
              effort: 'falha',
              stoppedEarly: true
            }),
          ],
        }),
      ],
    });

    const report = generateSessionReport(session);

    expect(report).toContain('Agachamento Livre (3-1-1-0)');
    expect(report).toContain('Série 2: 100 kg × 6/10 — Falha');
    expect(report).toContain('[Interrompido na rep 6]');
  });

  it('inclui observação do exercício quando houver nota na série', () => {
    const session = createMockSessionLog({
      exercises: [
        createMockExerciseSessionLog({
          exerciseName: 'Desenvolvimento Militar',
          sets: [
            createMockSetLog({
              setNumber: 1,
              loadKg: 40,
              repsDone: 8,
              targetRepsMax: 10,
              effort: 'leve',
              note: 'Senti desconforto no ombro esquerdo'
            }),
          ],
        }),
      ],
    });

    const report = generateSessionReport(session);

    expect(report).toContain('Desenvolvimento Militar (3-1-1-0)');
    expect(report).toContain('Série 1: 40 kg × 8/10 — Leve');
    expect(report).toContain('> Senti desconforto no ombro esquerdo');
  });

  it('formata sessão sem exercícios corretamente', () => {
    const session = createMockSessionLog({
      exercises: [],
    });

    const report = generateSessionReport(session);

    expect(report).toContain('Superior A — 45 min — 15/01/2026');
    expect(report).toContain('(sem exercícios registrados)');
  });

  it('formata múltiplos exercícios e séries na ordem correta', () => {
    const session = createMockSessionLog({
      workoutName: 'Inferior A',
      durationMin: 60,
      exercises: [
        createMockExerciseSessionLog({
          exerciseId: 'ex1',
          exerciseName: 'Agachamento Livre',
          sets: [
            createMockSetLog({ setNumber: 1, loadKg: 80, repsDone: 8, targetRepsMax: 10, effort: 'no_alvo' }),
            createMockSetLog({ setNumber: 2, loadKg: 90, repsDone: 6, targetRepsMax: 8, effort: 'falha', stoppedEarly: true }),
          ],
        }),
        createMockExerciseSessionLog({
          exerciseId: 'ex2',
          exerciseName: 'Mesa Flexora',
          sets: [
            createMockSetLog({ setNumber: 1, loadKg: 50, repsDone: 12, targetRepsMax: 12, effort: 'no_alvo' }),
          ],
        }),
      ],
    });

    const report = generateSessionReport(session);

    const lines = report.split('\n');
    expect(lines[0]).toBe('Inferior A — 60 min — 15/01/2026');
    expect(lines[2]).toBe('1. Agachamento Livre (3-1-1-0)');
    expect(lines[3]).toBe('   Série 1: 80 kg × 8/10 — No alvo');
    expect(lines[4]).toBe('   Série 2: 90 kg × 6/8 — Falha [Interrompido na rep 6]');
    expect(lines[6]).toBe('2. Mesa Flexora (3-1-1-0)');
    expect(lines[7]).toBe('   Série 1: 50 kg × 12/12 — No alvo');
  });
});

describe('generateWeeklyReport', () => {
  it('formata relatório semanal consolidado com múltiplas sessões', () => {
    const session1 = createMockSessionLog({
      id: 's1',
      workoutName: 'Superior A',
      startedAt: '2026-01-12T10:00:00.000Z', // Segunda
      durationMin: 45,
      exercises: [
        createMockExerciseSessionLog({
          exerciseName: 'Supino Reto',
          sets: [createMockSetLog({ loadKg: 60, repsDone: 10, targetRepsMax: 10 })],
        }),
      ],
    });

    const session2 = createMockSessionLog({
      id: 's2',
      workoutName: 'Inferior A',
      startedAt: '2026-01-14T10:00:00.000Z', // Quarta
      durationMin: 50,
      exercises: [
        createMockExerciseSessionLog({
          exerciseName: 'Agachamento Livre',
          sets: [createMockSetLog({ loadKg: 100, repsDone: 8, targetRepsMax: 10 })],
        }),
      ],
    });

    const session3 = createMockSessionLog({
      id: 's3',
      workoutName: 'Superior B',
      startedAt: '2026-01-16T10:00:00.000Z', // Sexta
      durationMin: 40,
      exercises: [
        createMockExerciseSessionLog({
          exerciseName: 'Barra Fixa',
          sets: [createMockSetLog({ loadKg: 0, repsDone: 8, targetRepsMax: 10 })],
        }),
      ],
    });

    const report = generateWeeklyReport([session3, session1, session2]); // Fora de ordem

    // Verifica resumo: 60*10 + 100*8 + 0*8 = 600 + 800 + 0 = 1400 kg
    expect(report).toContain('Resumo da semana: 3 sessões — 1400 kg total');

    // Verifica ordem cronológica (session1, session2, session3)
    const supinoIndex = report.indexOf('Superior A');
    const agachamentoIndex = report.indexOf('Inferior A');
    const barraIndex = report.indexOf('Superior B');

    expect(supinoIndex).toBeLessThan(agachamentoIndex);
    expect(agachamentoIndex).toBeLessThan(barraIndex);

    // Verifica separador entre sessões
    expect(report).toContain('─'.repeat(40));
  });

  it('retorna mensagem vazia para array vazio', () => {
    const report = generateWeeklyReport([]);
    expect(report).toBe('(nenhuma sessão no período)');
  });

  it('calcula volume total corretamente', () => {
    const session1 = createMockSessionLog({
      id: 's1',
      workoutName: 'Treino A',
      startedAt: '2026-01-12T10:00:00.000Z',
      exercises: [
        createMockExerciseSessionLog({
          sets: [
            createMockSetLog({ loadKg: 50, repsDone: 10 }), // 500 kg
            createMockSetLog({ loadKg: 60, repsDone: 8 }),  // 480 kg
          ],
        }),
      ],
    });

    const session2 = createMockSessionLog({
      id: 's2',
      workoutName: 'Treino B',
      startedAt: '2026-01-13T10:00:00.000Z',
      exercises: [
        createMockExerciseSessionLog({
          sets: [
            createMockSetLog({ loadKg: 100, repsDone: 5 }), // 500 kg
          ],
        }),
      ],
    });

    const report = generateWeeklyReport([session1, session2]);
    // Total: 500 + 480 + 500 = 1480 kg
    expect(report).toContain('1480 kg total');
  });

  it('formata pluralização de sessões corretamente', () => {
    const session = createMockSessionLog({
      id: 's1',
      workoutName: 'Treino A',
      startedAt: '2026-01-12T10:00:00.000Z',
    });

    const reportSingle = generateWeeklyReport([session]);
    expect(reportSingle).toContain('1 sessão');

    const reportMultiple = generateWeeklyReport([session, session]);
    expect(reportMultiple).toContain('2 sessões');
  });
});

describe('formatCadence (internal)', () => {
  // Testes indiretos via generateSessionReport
  it('formata cadência 4-0-2-1 corretamente', () => {
    const session = createMockSessionLog({
      exercises: [
        createMockExerciseSessionLog({
          cadence: { eccentricSec: 4, bottomPauseSec: 0, concentricSec: 2, topPauseSec: 1 },
        }),
      ],
    });

    const report = generateSessionReport(session);
    expect(report).toContain('(4-0-2-1)');
  });
});