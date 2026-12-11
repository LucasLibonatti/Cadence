/**
 * App Principal - Shell de navegação mobile-first com barra inferior
 * Conecta: Hub de Treinos, Catálogo, Histórico, Ajustes
 */

import { useState, useEffect } from 'react';
import { Dumbbell, List, History, Settings, Loader2 } from 'lucide-react';
import { HubPage } from './pages/Hub';
import { CatalogPage } from './pages/Catalog';
import { cn } from './utils/cn';
import { getWorkouts } from './storage/localStore';

type Tab = 'hub' | 'catalog' | 'history' | 'settings';

export function App() {
  const [activeTab, setActiveTab] = useState<Tab>('hub');
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize data on mount
  useEffect(() => {
    const stored = getWorkouts();
    if (stored.length === 0) {
      // Seed data is already loaded in HubPage and CatalogPage
    }
    setIsInitialized(true);
  }, []);

  const handleStartWorkout = (workoutId: string) => {
    // In a full implementation, this would navigate to the workout session page
    // For now, we'll just log and could set a session state
    console.log('Starting workout:', workoutId);
    // TODO: Navigate to WorkoutSession page with workoutId
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'hub', label: 'Treinos', icon: <Dumbbell className="w-6 h-6" /> },
    { id: 'catalog', label: 'Catálogo', icon: <List className="w-6 h-6" /> },
    { id: 'history', label: 'Histórico', icon: <History className="w-6 h-6" /> },
    { id: 'settings', label: 'Ajustes', icon: <Settings className="w-6 h-6" /> },
  ];

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-accent-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col" style={{ maxWidth: '480px', margin: '0 auto' }}>
      {/* Main Content */}
      <main className="flex-1 overflow-hidden" style={{ marginBottom: '68px' }}>
        {activeTab === 'hub' && <HubPage onStartWorkout={handleStartWorkout} />}
        {activeTab === 'catalog' && <CatalogPage />}
        {activeTab === 'history' && <HistoryPlaceholder />}
        {activeTab === 'settings' && <SettingsPlaceholder />}
      </main>

      {/* Bottom Navigation Bar */}
      <nav
        className={cn(
          'fixed bottom-0 left-0 right-0 z-40 border-t border-border-subtle bg-surface/95 backdrop-blur-sm',
          'mx-auto',
          'max-w-[480px]'
        )}
        style={{ height: '68px', paddingBottom: 'env(safe-area-inset-bottom)' }}
        role="navigation"
        aria-label="Navegação principal"
      >
        <div className="flex items-center justify-around h-full">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex flex-col items-center gap-1 px-3 py-2 transition-colors min-w-[48px]',
                activeTab === tab.id
                  ? 'text-accent-primary'
                  : 'text-secondary hover:text-primary'
              )}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              aria-label={tab.label}
            >
              <span className="relative" aria-hidden="true">{tab.icon}</span>
              <span className={cn(
                'text-[10px] font-medium',
                activeTab === tab.id ? 'text-accent-primary' : 'text-secondary'
              )}>
                {tab.label}
              </span>
              {activeTab === tab.id && (
                <span
                  className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                  aria-hidden="true"
                />
              )}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

/* Placeholder pages for future phases */
function HistoryPlaceholder() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 text-center">
      <History className="w-16 h-16 text-secondary/30 mb-4" />
      <h2 className="text-lg font-medium text-primary mb-2">Histórico</h2>
      <p className="text-secondary/60 text-sm">
        Relatórios de sessões salvas aparecerão aqui na Fase 3A/4.
      </p>
    </div>
  );
}

function SettingsPlaceholder() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 text-center">
      <Settings className="w-16 h-16 text-secondary/30 mb-4" />
      <h2 className="text-lg font-medium text-primary mb-2">Ajustes</h2>
      <p className="text-secondary/60 text-sm">
        Configurações de áudio, tema e PWA na Fase 4.
      </p>
    </div>
  );
}