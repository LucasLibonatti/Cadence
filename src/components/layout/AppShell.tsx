import type { ReactNode } from 'react';
import { BottomNav, type NavTab } from './BottomNav';

interface AppShellProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

function CadenceWaveMark() {
  return (
    <svg
      width="22"
      height="14"
      viewBox="0 0 22 14"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-accent"
    >
      <path
        d="M1 11C4.2 11 5.2 3 8.5 3C11.8 3 12.8 11 16 11C18.2 11 19.4 7 21 7"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AppShell({
  activeTab,
  onChangeTab,
  title,
  subtitle,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-dvh bg-bg text-text-primary">
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col md:border-x md:border-border-subtle">
        <header className="sticky top-0 z-30 border-b border-border-subtle bg-bg/95 px-4 py-3.5 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CadenceWaveMark />
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-text-secondary">
                Cadence
              </span>
            </div>
            <span className="rounded bg-accent-soft px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider text-accent">
              MVP · Local
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-text-primary">
              {title}
            </h1>
            {subtitle ? (
              <span className="font-mono text-xs text-text-secondary">
                {subtitle}
              </span>
            ) : null}
          </div>
        </header>

        <main className="flex-1 px-4 pt-4 pb-24">{children}</main>
      </div>

      <BottomNav activeTab={activeTab} onChangeTab={onChangeTab} />
    </div>
  );
}
