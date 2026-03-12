/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useReducer, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faPlus, 
  faSearch, 
  faTrashAlt, 
  faCopy, 
  faGripVertical, 
  faEdit, 
  faCheck, 
  faSave, 
  faChevronRight, 
  faChevronLeft, 
  faTimes, 
  faStar as faStarSolid, 
  faCalendarAlt, 
  faBullseye, 
  faChartBar, 
  faDumbbell, 
  faThLarge, 
  faClock 
} from '@fortawesome/free-solid-svg-icons';
import { faStar as faStarRegular } from '@fortawesome/free-regular-svg-icons';
import { motion, AnimatePresence } from 'motion/react';
import { 
  DndContext, 
  closestCenter, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors, 
  DragEndEvent, 
  DragStartEvent, 
  DragOverEvent 
} from '@dnd-kit/core';
import { 
  arrayMove, 
  SortableContext, 
  sortableKeyboardCoordinates, 
  verticalListSortingStrategy, 
  useSortable 
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from './utils';
import { 
  MuscleGroup, 
  Difficulty, 
  Objective, 
  TrainingType, 
  Exercise, 
  ExerciseInstance, 
  DayWorkout, 
  TrainingProtocol, 
  MOCK_EXERCISES, 
  MOCK_TEMPLATES 
} from './types';

// --- Reducer for Protocol State ---
type Action = 
  | { type: 'UPDATE_METADATA', payload: Partial<TrainingProtocol> }
  | { type: 'ADD_EXERCISE', payload: { dayId: string, exercise: ExerciseInstance } }
  | { type: 'REMOVE_EXERCISE', payload: { dayId: string, instanceId: string } }
  | { type: 'UPDATE_EXERCISE', payload: { dayId: string, instanceId: string, updates: Partial<ExerciseInstance> } }
  | { type: 'REORDER_EXERCISES', payload: { dayId: string, exercises: ExerciseInstance[] } }
  | { type: 'MOVE_EXERCISE', payload: { fromDayId: string, toDayId: string, instanceId: string, newIndex?: number } }
  | { type: 'COPY_EXERCISE', payload: { fromDayId: string, toDayId: string, instanceId: string } }
  | { type: 'COPY_DAY', payload: { fromDayId: string, toDayId: string, mode: 'replace' | 'append' } }
  | { type: 'CLEAR_DAY', payload: { dayId: string } }
  | { type: 'LOAD_TEMPLATE', payload: Partial<TrainingProtocol> };

const initialProtocol: TrainingProtocol = {
  id: Math.random().toString(36).substr(2, 9),
  title: '',
  objective: 'Ipertrofia',
  expiryDate: '',
  level: 'Principiante',
  description: '',
  trainingType: 'Split',
  durationWeeks: 4,
  weeklyWorkouts: 3,
  equipmentNeeded: [],
  instructorNotes: '',
  tags: [],
  isTemplate: false,
  status: 'Bozza',
  days: [
    { id: 'mon', dayName: 'Lunedì', exercises: [] },
    { id: 'tue', dayName: 'Martedì', exercises: [] },
    { id: 'wed', dayName: 'Mercoledì', exercises: [] },
    { id: 'thu', dayName: 'Giovedì', exercises: [] },
    { id: 'fri', dayName: 'Venerdì', exercises: [] },
    { id: 'sat', dayName: 'Sabato', exercises: [] },
    { id: 'sun', dayName: 'Domenica', exercises: [] },
  ]
};

function protocolReducer(state: TrainingProtocol, action: Action): TrainingProtocol {
  switch (action.type) {
    case 'UPDATE_METADATA':
      return { ...state, ...action.payload };
    case 'ADD_EXERCISE':
      return {
        ...state,
        days: state.days.map(d => d.id === action.payload.dayId 
          ? { ...d, exercises: [...d.exercises, action.payload.exercise] } 
          : d)
      };
    case 'REMOVE_EXERCISE':
      return {
        ...state,
        days: state.days.map(d => d.id === action.payload.dayId 
          ? { ...d, exercises: d.exercises.filter(e => e.instanceId !== action.payload.instanceId) } 
          : d)
      };
    case 'UPDATE_EXERCISE':
      return {
        ...state,
        days: state.days.map(d => d.id === action.payload.dayId 
          ? { ...d, exercises: d.exercises.map(e => e.instanceId === action.payload.instanceId ? { ...e, ...action.payload.updates } : e) } 
          : d)
      };
    case 'REORDER_EXERCISES':
      return {
        ...state,
        days: state.days.map(d => d.id === action.payload.dayId 
          ? { ...d, exercises: action.payload.exercises } 
          : d)
      };
    case 'MOVE_EXERCISE': {
      const { fromDayId, toDayId, instanceId, newIndex } = action.payload;
      const fromDay = state.days.find(d => d.id === fromDayId);
      const exercise = fromDay?.exercises.find(e => e.instanceId === instanceId);
      if (!exercise) return state;

      return {
        ...state,
        days: state.days.map(d => {
          if (d.id === fromDayId) {
            return { ...d, exercises: d.exercises.filter(e => e.instanceId !== instanceId) };
          }
          if (d.id === toDayId) {
            const newExercises = [...d.exercises];
            if (newIndex !== undefined) {
              newExercises.splice(newIndex, 0, exercise);
            } else {
              newExercises.push(exercise);
            }
            return { ...d, exercises: newExercises };
          }
          return d;
        })
      };
    }
    case 'COPY_EXERCISE': {
      const { fromDayId, toDayId, instanceId } = action.payload;
      const fromDay = state.days.find(d => d.id === fromDayId);
      const exercise = fromDay?.exercises.find(e => e.instanceId === instanceId);
      if (!exercise) return state;

      const newInstance: ExerciseInstance = {
        ...exercise,
        instanceId: Math.random().toString(36).substr(2, 9)
      };

      return {
        ...state,
        days: state.days.map(d => d.id === toDayId 
          ? { ...d, exercises: [...d.exercises, newInstance] } 
          : d)
      };
    }
    case 'COPY_DAY': {
      const { fromDayId, toDayId, mode } = action.payload;
      const fromDay = state.days.find(d => d.id === fromDayId);
      if (!fromDay) return state;

      const copiedExercises = fromDay.exercises.map(e => ({
        ...e,
        instanceId: Math.random().toString(36).substr(2, 9)
      }));

      return {
        ...state,
        days: state.days.map(d => {
          if (d.id === toDayId) {
            return {
              ...d,
              exercises: mode === 'replace' ? copiedExercises : [...d.exercises, ...copiedExercises]
            };
          }
          return d;
        })
      };
    }
    case 'CLEAR_DAY':
      return {
        ...state,
        days: state.days.map(d => d.id === action.payload.dayId ? { ...d, exercises: [] } : d)
      };
    case 'LOAD_TEMPLATE':
      return { ...state, ...action.payload, id: state.id, status: 'Bozza' };
    default:
      return state;
  }
}

// --- Components ---

const Sidebar = () => (
  <div className="w-64 bg-[#1a1a1a] border-r border-white/10 h-screen sticky top-0 flex flex-col p-4 gap-2">
    <div className="flex items-center gap-2 px-2 mb-8">
      <div className="w-8 h-8 bg-red-600 rounded flex items-center justify-center">
        <FontAwesomeIcon icon={faDumbbell} className="text-white w-5 h-5" />
      </div>
      <span className="text-white font-bold text-xl tracking-tight">COACHPLUS<span className="text-red-600">.PT</span></span>
    </div>
    
    {[
      { icon: faThLarge, label: 'Home' },
      { icon: faCalendarAlt, label: 'Agenda' },
      { icon: faBullseye, label: 'Programmi', active: true },
      { icon: faDumbbell, label: 'Esercizi' },
      { icon: faChartBar, label: 'Statistiche' },
    ].map((item) => (
      <button 
        key={item.label}
        className={cn(
          "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
          item.active ? "bg-red-600 text-white" : "text-gray-400 hover:bg-white/5 hover:text-white"
        )}
      >
        <FontAwesomeIcon icon={item.icon} className="w-4 h-4" />
        {item.label}
      </button>
    ))}
  </div>
);

export default function App() {
  const [step, setStep] = useState<1 | 2>(1);
  const [protocol, dispatch] = useReducer(protocolReducer, initialProtocol);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');

  // Auto-save simulation
  useEffect(() => {
    const timer = setInterval(() => {
      setSaveStatus('saving');
      setTimeout(() => setSaveStatus('saved'), 1000);
    }, 30000);
    return () => clearInterval(timer);
  }, [protocol]);

  const handleFinalize = () => {
    // Validation
    if (!protocol.title) {
      alert('Titolo obbligatorio');
      return;
    }
    const hasExercises = protocol.days.some(d => d.exercises.length > 0);
    if (!hasExercises) {
      alert('Aggiungi almeno un esercizio');
      return;
    }
    
    dispatch({ type: 'UPDATE_METADATA', payload: { status: 'Completo' } });
    alert('Protocollo finalizzato con successo!');
  };

  return (
    <div className="flex min-h-screen bg-[#121212] text-white font-sans selection:bg-red-600/30">
      <Sidebar />
      
      <main className="flex-1 flex flex-col">
        {/* Header */}
        <header className="h-16 border-b border-white/10 bg-[#1a1a1a]/80 backdrop-blur-md sticky top-0 z-50 px-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => step === 2 && setStep(1)}
              className={cn(
                "p-2 rounded-full hover:bg-white/5 transition-colors",
                step === 1 && "opacity-0 pointer-events-none"
              )}
            >
              <FontAwesomeIcon icon={faChevronLeft} className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                {protocol.title || 'Nuovo Protocollo'}
              </h1>
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <span>Step {step} di 2</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  {saveStatus === 'saving' ? (
                    <>
                      <FontAwesomeIcon icon={faClock} className="w-3 h-3 animate-spin" />
                      Salvataggio...
                    </>
                  ) : (
                    <>
                      <FontAwesomeIcon icon={faCheck} className="w-3 h-3 text-green-500" />
                      Salvato
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => setSaveStatus('saving')}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-white/5 hover:bg-white/10 transition-colors"
            >
              <FontAwesomeIcon icon={faSave} className="w-4 h-4" />
              Salva Bozza
            </button>
            {step === 2 && (
              <button 
                onClick={handleFinalize}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-red-600 hover:bg-red-700 transition-colors shadow-lg shadow-red-600/20"
              >
                <FontAwesomeIcon icon={faCheck} className="w-4 h-4" />
                Finalizza
              </button>
            )}
          </div>
        </header>

        {/* Content */}
        <div className={cn(
          "flex-1 w-full mx-auto",
          step === 1 ? "p-8 max-w-[1200px]" : "p-6"
        )}>
          <AnimatePresence mode="wait">
            {step === 1 ? (
              <Step1Metadata 
                key="step1"
                protocol={protocol} 
                dispatch={dispatch} 
                onNext={() => setStep(2)} 
              />
            ) : (
              <Step2WorkoutBuilder 
                key="step2"
                protocol={protocol} 
                dispatch={dispatch} 
              />
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

// --- Step 1: Metadata Form ---
function Step1Metadata({ protocol, dispatch, onNext }: { protocol: TrainingProtocol, dispatch: React.Dispatch<Action>, onNext: () => void, key?: string }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="max-w-4xl mx-auto"
    >
      <div className="bg-[#1a1a1a] rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
        <div className="p-8 border-b border-white/10 bg-gradient-to-r from-red-600/10 to-transparent">
          <h2 className="text-2xl font-bold tracking-tight mb-2">Anagrafica Protocollo</h2>
          <p className="text-gray-400 text-sm">Definisci i dettagli principali del programma di allenamento.</p>
        </div>

        <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Template Selection */}
          <div className="col-span-full bg-white/5 p-4 rounded-xl border border-white/10 mb-4">
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Crea da modello esistente</label>
            <select 
              className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-red-600 transition-colors"
              onChange={(e) => {
                const template = MOCK_TEMPLATES.find(t => t.id === e.target.value);
                if (template) dispatch({ type: 'LOAD_TEMPLATE', payload: template });
              }}
            >
              <option value="">Seleziona un modello...</option>
              {MOCK_TEMPLATES.map(t => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">Titolo del protocollo *</label>
            <input 
              type="text"
              value={protocol.title}
              onChange={(e) => dispatch({ type: 'UPDATE_METADATA', payload: { title: e.target.value } })}
              placeholder="Es: Ipertrofia Avanzata - Mesociclo 1"
              className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-red-600 transition-colors"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">Obiettivo *</label>
            <select 
              value={protocol.objective}
              onChange={(e) => dispatch({ type: 'UPDATE_METADATA', payload: { objective: e.target.value as Objective } })}
              className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-red-600 transition-colors"
            >
              <option value="Ipertrofia">Ipertrofia</option>
              <option value="Forza">Forza</option>
              <option value="Definizione">Definizione</option>
              <option value="Resistenza">Resistenza</option>
              <option value="Ricomposizione corporea">Ricomposizione corporea</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">Data di scadenza *</label>
            <input 
              type="date"
              value={protocol.expiryDate}
              onChange={(e) => dispatch({ type: 'UPDATE_METADATA', payload: { expiryDate: e.target.value } })}
              className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-red-600 transition-colors [color-scheme:dark]"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">Livello *</label>
            <select 
              value={protocol.level}
              onChange={(e) => dispatch({ type: 'UPDATE_METADATA', payload: { level: e.target.value as Difficulty } })}
              className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-red-600 transition-colors"
            >
              <option value="Principiante">Principiante</option>
              <option value="Intermedio">Intermedio</option>
              <option value="Avanzato">Avanzato</option>
              <option value="Elite">Elite</option>
            </select>
          </div>

          <div className="col-span-full space-y-2">
            <label className="block text-sm font-medium text-gray-300">Descrizione del programma</label>
            <textarea 
              value={protocol.description}
              onChange={(e) => dispatch({ type: 'UPDATE_METADATA', payload: { description: e.target.value } })}
              rows={4}
              placeholder="Inserisci una descrizione dettagliata del programma..."
              className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-red-600 transition-colors resize-none"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">Tipologia di allenamento</label>
            <select 
              value={protocol.trainingType}
              onChange={(e) => dispatch({ type: 'UPDATE_METADATA', payload: { trainingType: e.target.value as TrainingType } })}
              className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-red-600 transition-colors"
            >
              <option value="Push/Pull/Legs">Push/Pull/Legs</option>
              <option value="Upper/Lower">Upper/Lower</option>
              <option value="Full Body">Full Body</option>
              <option value="Split">Split</option>
              <option value="Functional">Functional</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">Durata prevista (settimane)</label>
            <input 
              type="number"
              value={protocol.durationWeeks}
              onChange={(e) => dispatch({ type: 'UPDATE_METADATA', payload: { durationWeeks: parseInt(e.target.value) } })}
              className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-red-600 transition-colors"
            />
          </div>

          <div className="col-span-full flex items-center gap-3 p-4 bg-red-600/5 border border-red-600/20 rounded-xl">
            <input 
              type="checkbox"
              id="saveAsTemplate"
              checked={protocol.isTemplate}
              onChange={(e) => dispatch({ type: 'UPDATE_METADATA', payload: { isTemplate: e.target.checked } })}
              className="w-4 h-4 rounded border-white/10 bg-[#121212] text-red-600 focus:ring-red-600"
            />
            <label htmlFor="saveAsTemplate" className="text-sm font-medium text-gray-200">
              Salva questo protocollo come modello per creazioni future
            </label>
          </div>
        </div>

        <div className="p-8 bg-white/5 flex justify-end">
          <button 
            onClick={onNext}
            disabled={!protocol.title}
            className="flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-bold bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-red-600/20"
          >
            Avanti
            <FontAwesomeIcon icon={faChevronRight} className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// --- Step 2: Workout Builder ---
function Step2WorkoutBuilder({ protocol, dispatch }: { protocol: TrainingProtocol, dispatch: React.Dispatch<Action>, key?: string }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [searchModalOpen, setSearchModalOpen] = useState<{ open: boolean, dayId: string }>({ open: false, dayId: '' });
  const [configPanelOpen, setConfigPanelOpen] = useState<{ open: boolean, dayId: string, exercise: ExerciseInstance | null }>({ open: false, dayId: '', exercise: null });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeDay = protocol.days.find(d => d.exercises.some(e => e.instanceId === activeId));
    const overDay = protocol.days.find(d => d.id === overId || d.exercises.some(e => e.instanceId === overId));

    if (!activeDay || !overDay || activeDay.id === overDay.id) return;

    // Moving between columns
    const overIndex = overDay.exercises.findIndex(e => e.instanceId === overId);
    dispatch({ 
      type: 'MOVE_EXERCISE', 
      payload: { 
        fromDayId: activeDay.id, 
        toDayId: overDay.id, 
        instanceId: activeId,
        newIndex: overIndex >= 0 ? overIndex : undefined
      } 
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) {
      setActiveId(null);
      return;
    }

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeDay = protocol.days.find(d => d.exercises.some(e => e.instanceId === activeId));
    const overDay = protocol.days.find(d => d.id === overId || d.exercises.some(e => e.instanceId === overId));

    if (activeDay && overDay && activeDay.id === overDay.id && activeId !== overId) {
      const oldIndex = activeDay.exercises.findIndex(e => e.instanceId === activeId);
      const newIndex = activeDay.exercises.findIndex(e => e.instanceId === overId);
      const newExercises = arrayMove(activeDay.exercises, oldIndex, newIndex);
      dispatch({ type: 'REORDER_EXERCISES', payload: { dayId: activeDay.id, exercises: newExercises } });
    }

    setActiveId(null);
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      <DndContext 
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4 flex-1">
          {protocol.days.map((day) => (
            <DayColumn 
              key={day.id} 
              day={day} 
              onAddExercise={() => setSearchModalOpen({ open: true, dayId: day.id })}
              onEditExercise={(ex) => setConfigPanelOpen({ open: true, dayId: day.id, exercise: ex })}
              onCopyExercise={(exId, targetDayId) => dispatch({ type: 'COPY_EXERCISE', payload: { fromDayId: day.id, toDayId: targetDayId, instanceId: exId } })}
              onRemoveExercise={(exId) => dispatch({ type: 'REMOVE_EXERCISE', payload: { dayId: day.id, instanceId: exId } })}
              onClearDay={() => dispatch({ type: 'CLEAR_DAY', payload: { dayId: day.id } })}
              onCopyDay={(targetDayId, mode) => dispatch({ type: 'COPY_DAY', payload: { fromDayId: day.id, toDayId: targetDayId, mode } })}
            />
          ))}
        </div>
      </DndContext>

      {/* Modals */}
      <ExerciseSearchModal 
        isOpen={searchModalOpen.open} 
        onClose={() => setSearchModalOpen({ open: false, dayId: '' })}
        onSelect={(ex) => {
          const instance: ExerciseInstance = {
            ...ex,
            instanceId: Math.random().toString(36).substr(2, 9),
            series: '3',
            reps: '10',
            rest: '90s'
          };
          dispatch({ type: 'ADD_EXERCISE', payload: { dayId: searchModalOpen.dayId, exercise: instance } });
          setSearchModalOpen({ open: false, dayId: '' });
          setConfigPanelOpen({ open: true, dayId: searchModalOpen.dayId, exercise: instance });
        }}
      />

      <ExerciseConfigPanel 
        isOpen={configPanelOpen.open}
        exercise={configPanelOpen.exercise}
        onClose={() => setConfigPanelOpen({ open: false, dayId: '', exercise: null })}
        onSave={(updates) => {
          if (configPanelOpen.exercise) {
            dispatch({ 
              type: 'UPDATE_EXERCISE', 
              payload: { 
                dayId: configPanelOpen.dayId, 
                instanceId: configPanelOpen.exercise.instanceId, 
                updates 
              } 
            });
          }
          setConfigPanelOpen({ open: false, dayId: '', exercise: null });
        }}
      />
    </div>
  );
}

// --- Day Column Component ---
function DayColumn({ day, onAddExercise, onEditExercise, onCopyExercise, onRemoveExercise, onClearDay, onCopyDay }: { 
  day: DayWorkout, 
  onAddExercise: () => void,
  onEditExercise: (ex: ExerciseInstance) => void,
  onCopyExercise: (exId: string, targetDayId: string) => void,
  onRemoveExercise: (exId: string) => void,
  onClearDay: () => void,
  onCopyDay: (targetDayId: string, mode: 'replace' | 'append') => void,
  key?: string
}) {
  const [showCopyMenu, setShowCopyMenu] = useState(false);

  return (
    <div className="flex flex-col gap-4 h-full min-w-0">
      <div className="bg-[#1a1a1a] rounded-xl border border-white/10 flex flex-col h-full min-h-[600px]">
        <div className="p-4 border-b border-white/10 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm uppercase tracking-wider">{day.dayName}</h3>
              <span className="bg-white/10 text-[10px] font-bold px-1.5 py-0.5 rounded-full text-gray-400">
                {day.exercises.length}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button 
                onClick={() => setShowCopyMenu(!showCopyMenu)}
                className="p-1.5 rounded-lg hover:bg-white/5 text-gray-400 transition-colors"
                title="Copia giorno"
              >
                <FontAwesomeIcon icon={faCopy} className="w-3.5 h-3.5" />
              </button>
              <button 
                onClick={() => confirm('Svuotare il giorno?') && onClearDay()}
                className="p-1.5 rounded-lg hover:bg-red-600/10 text-gray-400 hover:text-red-500 transition-colors"
                title="Svuota giorno"
              >
                <FontAwesomeIcon icon={faTrashAlt} className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <button 
            onClick={onAddExercise}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-dashed border-white/20 hover:border-red-600/50 hover:bg-red-600/5 text-xs font-medium text-gray-400 hover:text-red-500 transition-all"
          >
            <FontAwesomeIcon icon={faPlus} className="w-3.5 h-3.5" />
            Aggiungi esercizio
          </button>
        </div>

        <div className="flex-1 p-2 space-y-2 overflow-y-auto max-h-[600px] scrollbar-hide">
          <SortableContext items={day.exercises.map(e => e.instanceId)} strategy={verticalListSortingStrategy}>
            {day.exercises.map((ex) => (
              <SortableExerciseCard 
                key={ex.instanceId} 
                exercise={ex} 
                onEdit={() => onEditExercise(ex)}
                onRemove={() => onRemoveExercise(ex.instanceId)}
                onCopy={(targetId) => onCopyExercise(ex.instanceId, targetId)}
              />
            ))}
          </SortableContext>
          {day.exercises.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-gray-600 py-12">
              <FontAwesomeIcon icon={faDumbbell} className="w-8 h-8 opacity-20 mb-2" />
              <span className="text-[10px] font-medium uppercase tracking-widest">Nessun esercizio</span>
            </div>
          )}
        </div>
      </div>

      {showCopyMenu && (
        <div className="absolute z-50 mt-12 bg-[#252525] border border-white/10 rounded-xl shadow-2xl p-2 min-w-[180px]">
          <div className="px-2 py-1 text-[10px] font-bold text-gray-500 uppercase tracking-wider">Copia in...</div>
          {['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].filter(id => id !== day.id).map(id => (
            <button 
              key={id}
              onClick={() => {
                onCopyDay(id, 'append');
                setShowCopyMenu(false);
              }}
              className="w-full text-left px-2 py-1.5 rounded-lg text-xs hover:bg-white/5 transition-colors"
            >
              {id === 'mon' ? 'Lunedì' : id === 'tue' ? 'Martedì' : id === 'wed' ? 'Mercoledì' : id === 'thu' ? 'Giovedì' : id === 'fri' ? 'Venerdì' : id === 'sat' ? 'Sabato' : 'Domenica'}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// --- Sortable Exercise Card ---
function SortableExerciseCard({ exercise, onEdit, onRemove, onCopy }: { 
  exercise: ExerciseInstance, 
  onEdit: () => void, 
  onRemove: () => void,
  onCopy: (targetId: string) => void,
  key?: string
}) {
  const [showCopyMenu, setShowCopyMenu] = useState(false);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: exercise.instanceId });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 100 : 1
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style}
      className="group relative bg-white rounded-xl p-3 border border-transparent hover:border-red-600/30 shadow-sm transition-all"
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-gray-300 hover:text-gray-500">
            <FontAwesomeIcon icon={faGripVertical} className="w-4 h-4" />
          </div>
          <h4 className="text-sm font-bold text-gray-900 leading-tight">{exercise.name}</h4>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button 
            onClick={() => setShowCopyMenu(!showCopyMenu)} 
            className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
            title="Copia in un altro giorno"
          >
            <FontAwesomeIcon icon={faCopy} className="w-3 h-3" />
          </button>
          <button onClick={onEdit} className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"><FontAwesomeIcon icon={faEdit} className="w-3 h-3" /></button>
          <button onClick={onRemove} className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500"><FontAwesomeIcon icon={faTrashAlt} className="w-3 h-3" /></button>
        </div>
      </div>

      {showCopyMenu && (
        <div className="absolute right-0 top-8 z-50 bg-[#252525] border border-white/10 rounded-xl shadow-2xl p-2 min-w-[150px]">
          <div className="px-2 py-1 text-[9px] font-bold text-gray-500 uppercase tracking-wider flex justify-between items-center">
            Copia in...
            <button onClick={() => setShowCopyMenu(false)} className="hover:text-white"><FontAwesomeIcon icon={faTimes} className="w-2 h-2" /></button>
          </div>
          {['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map(id => (
            <button 
              key={id}
              onClick={() => {
                onCopy(id);
                setShowCopyMenu(false);
              }}
              className="w-full text-left px-2 py-1.5 rounded-lg text-[11px] text-gray-300 hover:bg-white/5 hover:text-white transition-colors"
            >
              {id === 'mon' ? 'Lunedì' : id === 'tue' ? 'Martedì' : id === 'wed' ? 'Mercoledì' : id === 'thu' ? 'Giovedì' : id === 'fri' ? 'Venerdì' : id === 'sat' ? 'Sabato' : 'Domenica'}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <div className="text-[11px] font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
          {exercise.series} x {exercise.reps}
        </div>
        {exercise.rest && (
          <div className="text-[10px] font-medium text-gray-400 flex items-center gap-1">
            <FontAwesomeIcon icon={faClock} className="w-3 h-3" />
            {exercise.rest}
          </div>
        )}
        {exercise.load && (
          <div className="text-[10px] font-medium text-red-600 bg-red-50 px-1.5 py-0.5 rounded">
            {exercise.load}
          </div>
        )}
      </div>
    </div>
  );
}

// --- Exercise Search Modal ---
function ExerciseSearchModal({ isOpen, onClose, onSelect }: { isOpen: boolean, onClose: () => void, onSelect: (ex: Exercise) => void }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'Tutti' | 'Preferiti' | 'Personali'>('Tutti');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'All'>('All');

  const filteredExercises = MOCK_EXERCISES.filter(ex => {
    const matchesSearch = ex.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesMuscle = selectedMuscle === 'All' || ex.muscleGroup === selectedMuscle;
    const matchesTab = activeTab === 'Tutti' || (activeTab === 'Preferiti' && ex.isFavorite) || (activeTab === 'Personali' && ex.isPersonal);
    return matchesSearch && matchesMuscle && matchesTab;
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl w-full max-w-3xl max-h-[80vh] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">Aggiungi Esercizio</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 text-gray-400 transition-colors">
            <FontAwesomeIcon icon={faTimes} className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-gray-100">
          {['Tutti', 'Preferiti', 'Personali'].map((tab) => (
            <button 
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={cn(
                "flex-1 py-3 text-sm font-bold transition-all border-b-2",
                activeTab === tab ? "border-red-600 text-red-600" : "border-transparent text-gray-400 hover:text-gray-600"
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-4">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <FontAwesomeIcon icon={faSearch} className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                type="text"
                placeholder="Cerca esercizio..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-600/20 focus:border-red-600 transition-all"
              />
            </div>
            <select 
              value={selectedMuscle}
              onChange={(e) => setSelectedMuscle(e.target.value as any)}
              className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-red-600 transition-all"
            >
              <option value="All">Tutti i muscoli</option>
              <option value="Petto">Petto</option>
              <option value="Dorso">Dorso</option>
              <option value="Gambe">Gambe</option>
              <option value="Spalle">Spalle</option>
              <option value="Braccia">Braccia</option>
              <option value="Core/Addome">Core/Addome</option>
            </select>
          </div>

          <div className="overflow-y-auto max-h-[400px] space-y-2 pr-2 scrollbar-thin scrollbar-thumb-gray-200">
            {filteredExercises.map((ex) => (
              <div key={ex.id} className="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:border-red-600/20 hover:bg-red-50/30 transition-all group">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">
                    <FontAwesomeIcon icon={faDumbbell} className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-sm">{ex.name}</h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{ex.muscleGroup}</span>
                      <span className="text-[10px] text-gray-300">•</span>
                      <span className="text-[10px] font-medium text-gray-400">{ex.equipment.join(', ')}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button className="text-gray-300 hover:text-yellow-400 transition-colors">
                    <FontAwesomeIcon icon={ex.isFavorite ? faStarSolid : faStarRegular} className={cn("w-4 h-4", ex.isFavorite && "text-yellow-400")} />
                  </button>
                  <button 
                    onClick={() => onSelect(ex)}
                    className="px-4 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition-colors shadow-md shadow-red-600/10"
                  >
                    Aggiungi
                  </button>
                </div>
              </div>
            ))}
            {filteredExercises.length === 0 && (
              <div className="py-12 text-center text-gray-400">
                <FontAwesomeIcon icon={faSearch} className="w-8 h-8 mx-auto mb-2 opacity-20" />
                <p className="text-sm font-medium">Nessun esercizio trovato</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// --- Exercise Config Panel ---
function ExerciseConfigPanel({ isOpen, exercise, onClose, onSave }: { 
  isOpen: boolean, 
  exercise: ExerciseInstance | null, 
  onClose: () => void, 
  onSave: (updates: Partial<ExerciseInstance>) => void 
}) {
  const [formData, setFormData] = useState<Partial<ExerciseInstance>>({});

  useEffect(() => {
    if (exercise) setFormData(exercise);
  }, [exercise]);

  if (!isOpen || !exercise) return null;

  return (
    <div className="fixed inset-0 z-[110] flex justify-end">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
      />
      <motion.div 
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col"
      >
        <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50">
          <div>
            <h2 className="text-lg font-bold text-gray-900">{exercise.name}</h2>
            <p className="text-xs text-gray-500 uppercase tracking-wider font-bold">{exercise.muscleGroup}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-200 text-gray-400 transition-colors">
            <FontAwesomeIcon icon={faTimes} className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Serie *</label>
              <input 
                type="number"
                value={formData.series}
                onChange={(e) => setFormData({ ...formData, series: e.target.value })}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-red-600 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Ripetizioni *</label>
              <input 
                type="text"
                value={formData.reps}
                onChange={(e) => setFormData({ ...formData, reps: e.target.value })}
                placeholder="Es: 8-10 o AMRAP"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-red-600 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Recupero</label>
              <input 
                type="text"
                value={formData.rest}
                onChange={(e) => setFormData({ ...formData, rest: e.target.value })}
                placeholder="Es: 90s"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-red-600 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Carico</label>
              <input 
                type="text"
                value={formData.load}
                onChange={(e) => setFormData({ ...formData, load: e.target.value })}
                placeholder="Es: 70kg"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-red-600 transition-all"
              />
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-gray-100">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Note esercizio</label>
              <textarea 
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
                placeholder="Aggiungi note tecniche..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-red-600 transition-all resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">RPE (1-10)</label>
                <input 
                  type="number"
                  min="1"
                  max="10"
                  value={formData.rpe}
                  onChange={(e) => setFormData({ ...formData, rpe: parseInt(e.target.value) })}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-red-600 transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">RIR (0-5)</label>
                <input 
                  type="number"
                  min="0"
                  max="5"
                  value={formData.rir}
                  onChange={(e) => setFormData({ ...formData, rir: parseInt(e.target.value) })}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-red-600 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tecnica Speciale</label>
              <select 
                value={formData.specialTechnique}
                onChange={(e) => setFormData({ ...formData, specialTechnique: e.target.value })}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-red-600 transition-all"
              >
                <option value="">Nessuna</option>
                <option value="Drop set">Drop set</option>
                <option value="Super set">Super set</option>
                <option value="Rest-pause">Rest-pause</option>
                <option value="Stripping">Stripping</option>
              </select>
            </div>
          </div>
        </div>

        <div className="p-6 bg-gray-50 border-t border-gray-100 flex gap-3">
          <button 
            onClick={onClose}
            className="flex-1 py-3 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-200 transition-colors"
          >
            Annulla
          </button>
          <button 
            onClick={() => onSave(formData)}
            className="flex-1 py-3 rounded-xl text-sm font-bold bg-red-600 text-white hover:bg-red-700 transition-colors shadow-lg shadow-red-600/20"
          >
            Salva
          </button>
        </div>
      </motion.div>
    </div>
  );
}
