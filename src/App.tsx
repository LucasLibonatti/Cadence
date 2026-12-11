/**
 * App Principal - Shell de navegação mobile-first com barra inferior
 * Conecta: Hub de Treinos, Catálogo, Histórico, Ajustes
 */

import { useState, useEffect } from 'react';
import { Dumbbell, List, History, Settings, Loader2 } from 'lucide-react';
import { HubPage } from './pages/Hub';
import { CatalogPage } from './pages/Catalog';
import { HistoryPage } from './pages/History';
import { SettingsPage } from './pages/Settings';
import { WorkoutSessionPage } from './pages/WorkoutSession';
import { cn } from './utils/cn';
import { getWorkouts } from './storage/localStore';

type Tab = 'hub' | 'catalog' | 'history' | 'settings';

export function App() {
  const [activeTab, setActiveTab] = useState<Tab>('hub');
  const [activeWorkoutId, setActiveWorkoutId] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize data on mount
  useEffect(() => {
    getWorkouts();
    setIsInitialized(true);
  }, []);

  const handleStartWorkout = (workoutId: string) => {
    setActiveWorkoutId(workoutId);
  };

  const handleFinishSession = () => {
    setActiveWorkoutId(null);
    setActiveTab('history');
  };

  const handleCancelSession = () => {
    setActiveWorkoutId(null);
    setActiveTab('hub');
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'hub',
      label: 'Treinos',
      icon: <Dumbbell className="h-5 w-5" strokeWidth={1.75} />,
    },
    {
      id: 'catalog',
      label: 'Catálogo',
      icon: <List className="h-5 w-5" strokeWidth={1.75} />,
    },
    {
      id: 'history',
      label: 'Histórico',
      icon: <History className="h-5 w-5" strokeWidth={1.75} />,
    },
    {
      id: 'settings',
      label: 'Ajustes',
      icon: <Settings className="h-5 w-5" strokeWidth={1.75} />,
    },
  ];

  if (!isInitialized) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg">
        <Loader2 className="h-10 w-10 animate-spin text-accent" strokeWidth={1.75} />
      </div>
    );
  }

  if (activeWorkoutId) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-bg md:border-x md:border-border-subtle">
        <WorkoutSessionPage
          workoutId={activeWorkoutId}
          onFinish={handleFinishSession}
          onCancel={handleCancelSession}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-bg md:border-x md:border-border-subtle">
      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden pb-[76px]">
        {activeTab === 'hub' && <HubPage onStartWorkout={handleStartWorkout} />}
        {activeTab === 'catalog' && <CatalogPage />}
        {activeTab === 'history' && <HistoryPage />}
        {activeTab === 'settings' && <SettingsPage />}
      </main>

      {/* Bottom Navigation Bar */}
      <nav
        className={cn(
          'fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-[480px] border-t border-border-subtle bg-surface/95 backdrop-blur-sm',
        )}
        style={{ height: '68px', paddingBottom: 'env(safe-area-inset-bottom)' }}
        role="navigation"
        aria-label="Navegação principal"
      >
        <div className="grid h-full grid-cols-4">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'relative flex min-h-[48px] min-w-[48px] flex-col items-center justify-center gap-1 px-2 py-2 transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2DD4BF]/50',
                  isActive
                    ? 'text-accent'
                    : 'text-text-secondary hover:text-text-primary',
                )}
                aria-current={isActive ? 'page' : undefined}
                aria-label={tab.label}
              >
                <span aria-hidden="true">{tab.icon}</span>
                <span
                  className={cn(
                    'text-[11px] font-medium',
                    isActive ? 'text-accent' : 'text-text-secondary',
                  )}
                >
                  {tab.label}
                </span>
                {isActive && (
                  <span
                    className="absolute top-0 left-1/2 h-[2px] w-8 -translate-x-1/2 rounded-full bg-accent"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
