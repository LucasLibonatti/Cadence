import type { ComponentType } from 'react';
import {
  Activity,
  Dumbbell,
  Library,
  SlidersHorizontal,
  type LucideProps,
} from 'lucide-react';

export type NavTab = 'workouts' | 'catalog' | 'history' | 'settings';

interface NavItem {
  id: NavTab;
  label: string;
  icon: ComponentType<LucideProps>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'workouts', label: 'Treinos', icon: Dumbbell },
  { id: 'catalog', label: 'Catálogo', icon: Library },
  { id: 'history', label: 'Histórico', icon: Activity },
  { id: 'settings', label: 'Ajustes', icon: SlidersHorizontal },
];

interface BottomNavProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
}

export function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-bg/95 backdrop-blur-sm"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto grid max-w-lg grid-cols-4">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[60px] min-w-[48px] flex-col items-center justify-center gap-1 px-2 py-2 transition-colors ${
                isActive
                  ? 'text-accent-active'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute inset-x-4 top-0 h-[2px] transition-opacity ${
                  isActive ? 'bg-accent-active opacity-100' : 'opacity-0'
                }`}
              />
              <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
              <span className="text-[11px] font-medium tracking-wide">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
