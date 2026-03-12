/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type MuscleGroup = 'Petto' | 'Dorso' | 'Spalle' | 'Braccia' | 'Gambe' | 'Core/Addome' | 'Full Body' | 'Cardio';

export type Equipment = 'Corpo libero' | 'Manubri' | 'Bilanciere' | 'Macchine' | 'TRX' | 'Elastici' | 'Kettlebell';

export type Difficulty = 'Principiante' | 'Intermedio' | 'Avanzato' | 'Elite';

export type Objective = 'Ipertrofia' | 'Forza' | 'Definizione' | 'Resistenza' | 'Ricomposizione corporea';

export type TrainingType = 'Push/Pull/Legs' | 'Upper/Lower' | 'Full Body' | 'Split' | 'Functional';

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  secondaryMuscleGroup?: string;
  equipment: Equipment[];
  difficulty: 'Facile' | 'Medio' | 'Difficile';
  movementType: 'Compound' | 'Isolation';
  imageUrl?: string;
  isFavorite?: boolean;
  isPersonal?: boolean;
}

export interface ExerciseInstance extends Exercise {
  instanceId: string;
  series: string;
  reps: string;
  rest?: string;
  load?: string;
  tut?: string;
  tempo?: string;
  rpe?: number;
  rir?: number;
  specialTechnique?: string;
  notes?: string;
  videoUrl?: string;
}

export interface DayWorkout {
  id: string;
  dayName: string;
  exercises: ExerciseInstance[];
}

export interface TrainingProtocol {
  id: string;
  title: string;
  objective: Objective;
  expiryDate: string;
  level: Difficulty;
  description?: string;
  trainingType?: TrainingType;
  durationWeeks?: number;
  weeklyWorkouts?: number;
  recommendedFrequency?: string;
  equipmentNeeded: Equipment[];
  instructorNotes?: string;
  tags: string[];
  isTemplate: boolean;
  status: 'Bozza' | 'Completo' | 'Modello' | 'Assegnato';
  days: DayWorkout[];
}

export const MOCK_EXERCISES: Exercise[] = [
  { id: '1', name: 'Panca Piana Bilanciere', muscleGroup: 'Petto', equipment: ['Bilanciere'], difficulty: 'Medio', movementType: 'Compound', isFavorite: true },
  { id: '2', name: 'Squat con Bilanciere', muscleGroup: 'Gambe', equipment: ['Bilanciere'], difficulty: 'Difficile', movementType: 'Compound' },
  { id: '3', name: 'Lat Machine Presa Supina', muscleGroup: 'Dorso', equipment: ['Macchine'], difficulty: 'Facile', movementType: 'Isolation' },
  { id: '4', name: 'Spinte con Manubri su Panca Piana', muscleGroup: 'Petto', equipment: ['Manubri'], difficulty: 'Medio', movementType: 'Compound' },
  { id: '5', name: 'Rematore Manubri su Panca Inclinata', muscleGroup: 'Dorso', equipment: ['Manubri'], difficulty: 'Medio', movementType: 'Compound' },
  { id: '6', name: 'Leg Extension', muscleGroup: 'Gambe', equipment: ['Macchine'], difficulty: 'Facile', movementType: 'Isolation' },
  { id: '7', name: 'Leg Curl Seduto', muscleGroup: 'Gambe', equipment: ['Macchine'], difficulty: 'Facile', movementType: 'Isolation' },
  { id: '8', name: 'Shoulder Press', muscleGroup: 'Spalle', equipment: ['Manubri', 'Macchine'], difficulty: 'Medio', movementType: 'Compound' },
  { id: '9', name: 'Crunch ai cavi', muscleGroup: 'Core/Addome', equipment: ['Macchine'], difficulty: 'Facile', movementType: 'Isolation' },
  { id: '10', name: 'Stacco da Terra', muscleGroup: 'Dorso', equipment: ['Bilanciere'], difficulty: 'Difficile', movementType: 'Compound' },
];

export const MOCK_TEMPLATES: Partial<TrainingProtocol>[] = [
  {
    id: 't1',
    title: 'Ipertrofia Base 4 Settimane',
    objective: 'Ipertrofia',
    level: 'Principiante',
    durationWeeks: 4,
    weeklyWorkouts: 3,
    trainingType: 'Full Body',
    isTemplate: true,
    status: 'Modello'
  },
  {
    id: 't2',
    title: 'Forza Massima Upper/Lower',
    objective: 'Forza',
    level: 'Avanzato',
    durationWeeks: 8,
    weeklyWorkouts: 4,
    trainingType: 'Upper/Lower',
    isTemplate: true,
    status: 'Modello'
  }
];
