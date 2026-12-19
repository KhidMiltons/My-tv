import { Plus } from 'lucide-react';
import { TvApp } from '../types/dashboard';
import { AppBadge } from './AppBadge';

interface AppDockProps {
  apps: TvApp[];
  onLaunchApp: (app: TvApp) => void;
  onOpenAppsLibrary: () => void;
}

export function AppDock({ apps, onLaunchApp, onOpenAppsLibrary }: AppDockProps) {
  const pinnedApps = apps.filter((a) => a.pinned);

  return (
    <section aria-label="Quick app access" className="tv-surface rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-4 mb-3.5">
        <div className="flex items-baseline gap-3 min-w-0">
          <h2 className="text-sm font-semibold text-white whitespace-nowrap">Quick Apps</h2>
          <span className="text-xs text-slate-400 truncate hidden sm:inline">
            {pinnedApps.length} pinned · Press Enter to launch
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenAppsLibrary}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap shrink-0 cursor-pointer tv-focusable rounded-md px-2 py-1"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Manage Apps</span>
        </button>
      </div>

      {pinnedApps.length === 0 ? (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 py-4 px-4 rounded-xl bg-white/[0.03] border border-dashed border-white/10">
          <p className="text-sm text-slate-300">No apps are pinned to your quick dock yet.</p>
          <button
            type="button"
            onClick={onOpenAppsLibrary}
            className="px-3.5 py-2 text-xs font-medium text-slate-950 bg-slate-100 rounded-lg hover:bg-white cursor-pointer whitespace-nowrap shrink-0"
          >
            Browse Apps
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:flex sm:items-stretch sm:overflow-x-auto gap-2.5 sm:gap-3 pb-1">
          {pinnedApps.map((app) => (
            <button
              key={app.id}
              type="button"
              data-tv-tile="true"
              onClick={() => onLaunchApp(app)}
              className="group sm:flex-1 sm:min-w-[118px] flex flex-col items-center justify-center gap-2.5 px-3 py-3.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.11] border border-white/[0.06] hover:border-white/[0.18] tv-focusable cursor-pointer min-h-[96px]"
            >
              <span className="transition-transform duration-150 group-hover:scale-105">
                <AppBadge app={app} size="md" />
              </span>
              <span className="text-xs font-medium text-slate-100 truncate max-w-full">
                {app.name}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
