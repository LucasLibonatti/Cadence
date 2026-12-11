/**
 * Utilitários para grupos musculares
 */

import type { MuscleGroup } from '../types';

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  peito: 'Peito',
  costas: 'Costas',
  ombros: 'Ombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  antebraco: 'Antebraço',
  quadriceps: 'Quadríceps',
  posterior: 'Posterior',
  gluteos: 'Glúteos',
  panturrilha: 'Panturrilha',
  core: 'Core',
};

export const MUSCLE_GROUP_COLORS: Record<MuscleGroup, string> = {
  peito: '#F43F5E',       // Rosa/vermelho
  costas: '#3B82F6',      // Azul
  ombros: '#F59E0B',      // Âmbar
  biceps: '#EF4444',      // Vermelho
  triceps: '#EC4899',     // Rosa
  antebraco: '#F97316',   // Laranja
  quadriceps: '#22C55E',  // Verde
  posterior: '#84CC16',   // Lima
  gluteos: '#A855F7',     // Roxo
  panturrilha: '#06B6D4', // Ciano
  core: '#EAB308',        // Amarelo
};

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'peito',
  'costas',
  'ombros',
  'biceps',
  'triceps',
  'antebraco',
  'quadriceps',
  'posterior',
  'gluteos',
  'panturrilha',
  'core',
];

export function getMuscleGroupLabel(group: MuscleGroup): string {
  return MUSCLE_GROUP_LABELS[group] || group;
}

export function getMuscleGroupColor(group: MuscleGroup): string {
  return MUSCLE_GROUP_COLORS[group] || '#2DD4BF';
}