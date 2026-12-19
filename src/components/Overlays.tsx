import { Check, Cloud, ExternalLink, LogOut, Play, Plus, User as UserIcon, X } from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { TvApp, WatchItem } from '../types/dashboard';
import { formatClock } from '../utils/dashboardState';
import { AppBadge } from './AppBadge';

export function AppLaunchOverlay({
  app,
  onClose,
}: {
  app: TvApp | null;
  onClose: () => void;
}) {
  if (!app) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="launch-app-title"
    >
      <div className="flex flex-col items-center text-center gap-6 max-w-md w-full">
        <div className="shadow-2xl">
          <AppBadge app={app} size="lg" />
        </div>
        <div>
          <h2
            id="launch-app-title"
            className="text-3xl font-semibold tracking-tight text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Opening {app.name}
          </h2>
          <p className="text-sm text-slate-300 mt-1.5">
            {app.category} · {app.subtitle}
          </p>
        </div>

        <div className="w-48 h-1 rounded-full bg-white/15 overflow-hidden" aria-hidden="true">
          <div
            className="h-full w-2/3 rounded-full animate-pulse"
            style={{ backgroundColor: app.accent }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {app.url && (
            <a
              href={app.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-950 bg-slate-100 hover:bg-white rounded-lg tv-focusable"
            >
              <span>Open Web Player</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-white/12 hover:bg-white/20 border border-white/15 rounded-lg cursor-pointer tv-focusable"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function MediaPreviewModal({
  item,
  app,
  onClose,
  onLaunch,
}: {
  item: WatchItem | null;
  app?: TvApp;
  onClose: () => void;
  onLaunch: (app: TvApp) => void;
}) {
  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-modal-title"
    >
      <div className="tv-surface-strong rounded-2xl overflow-hidden max-w-xl w-full shadow-2xl">
        <div
          className="relative aspect-video w-full"
          style={{ background: item.fallbackGradient }}
        >
          <img
            src={item.imageUrl}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#10141E] via-black/30 to-transparent"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close title details"
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 hover:bg-black/85 text-white inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
          <div className="absolute left-6 right-6 bottom-4">
            <h2
              id="media-modal-title"
              className="text-2xl font-semibold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {item.title}
            </h2>
            <p className="text-xs text-slate-300 mt-1">{item.meta}</p>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-5">
          <p className="text-sm text-slate-200 leading-relaxed">{item.synopsis}</p>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
              <span>Playback progress</span>
              <span>{item.progress}% watched</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-amber-400" style={{ width: `${item.progress}%` }} />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-200 bg-white/[0.08] hover:bg-white/[0.15] rounded-lg cursor-pointer"
            >
              Close
            </button>
            {app && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLaunch(app);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-950 bg-slate-100 hover:bg-white rounded-lg cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Resume on {app.name}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AmbientModeOverlay({
  now,
  use24Hour,
  wallpaperName,
  onExit,
}: {
  now: Date;
  use24Hour: boolean;
  wallpaperName: string;
  onExit: () => void;
}) {
  const { time, period, dateLabel } = formatClock(now, use24Hour);

  return (
    <button
      type="button"
      onClick={onExit}
      aria-label="Exit ambient mode"
      className="fixed inset-0 z-40 flex flex-col items-start justify-end p-8 sm:p-14 text-left cursor-pointer focus:outline-none"
    >
      <div className="flex flex-col gap-2 drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
        <div className="flex items-baseline gap-3">
          <span
            className="text-7xl sm:text-9xl font-medium tracking-tight text-white/95 tabular-nums leading-none"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {time}
          </span>
          {period && (
            <span
              className="text-2xl sm:text-3xl font-medium text-white/75"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {period}
            </span>
          )}
        </div>
        <p className="text-base sm:text-lg text-white/85">
          {dateLabel} · {wallpaperName}
        </p>
        <p className="text-xs text-white/60 mt-2">Click anywhere or press Escape to return</p>
      </div>
    </button>
  );
}

export function AccountModal({
  open,
  greetingName,
  user,
  authBusy,
  syncStatus,
  onChangeName,
  onSignInGoogle,
  onSignOutGoogle,
  onSyncCloudNow,
  onOpenAccountsSettings,
  onClose,
}: {
  open: boolean;
  greetingName: string;
  user: FirebaseUser | null;
  authBusy: boolean;
  syncStatus: string | null;
  onChangeName: (name: string) => void;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onSyncCloudNow: () => void;
  onOpenAccountsSettings: () => void;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-start p-4 sm:p-8 pt-20 bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      onClick={onClose}
    >
      <div
        className="tv-surface-strong rounded-3xl w-full max-w-sm p-5 flex flex-col gap-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="account-modal-title" className="text-base font-semibold text-white">
              Google Account
            </h2>
            <p className="text-xs text-white/70 mt-0.5">{greetingName} Profile</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account menu"
            className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {user ? (
          <div className="rounded-2xl tv-glass-tile p-3.5 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Google Account'}
                  className="w-11 h-11 rounded-full object-cover ring-2 ring-white/35"
                />
              ) : (
                <span className="w-11 h-11 rounded-full bg-sky-400/30 inline-flex items-center justify-center shrink-0">
                  <UserIcon className="w-5 h-5 text-white" aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-white truncate">
                  {user.displayName || 'Google User'}
                </p>
                <p className="text-xs text-white/70 truncate">{user.email}</p>
                <p className="text-[11px] text-emerald-300 flex items-center gap-1 mt-0.5">
                  <Check className="w-3 h-3" aria-hidden="true" />
                  <span>{syncStatus || 'Synced'}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onSyncCloudNow}
                disabled={authBusy}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-slate-950 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sync</span>
              </button>
              <button
                type="button"
                onClick={onSignInGoogle}
                disabled={authBusy}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.12] hover:bg-white/[0.2] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Switch</span>
              </button>
              <button
                type="button"
                onClick={onSignOutGoogle}
                disabled={authBusy}
                aria-label="Sign out"
                className="inline-flex items-center justify-center px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 text-rose-100 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onSignInGoogle}
            disabled={authBusy}
            className="w-full py-2.5 px-4 rounded-xl bg-white text-slate-950 text-sm font-semibold hover:bg-slate-100 inline-flex items-center justify-center gap-2 shadow-md disabled:opacity-60 cursor-pointer"
          >
            <UserIcon className="w-4 h-4" aria-hidden="true" />
            <span>{authBusy ? 'Signing in...' : 'Add Google Account'}</span>
          </button>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="account-room-name" className="text-xs font-medium text-white/75">
            Profile / Room Name
          </label>
          <input
            id="account-room-name"
            type="text"
            maxLength={28}
            value={greetingName}
            onChange={(e) => onChangeName(e.target.value)}
            placeholder="Living Room"
            className="bg-black/30 border border-white/[0.2] rounded-xl px-3 py-2 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-white/60"
          />
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.12]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAccountsSettings();
            }}
            className="text-xs font-medium text-amber-200 hover:text-amber-100 cursor-pointer"
          >
            Accounts &amp; Profiles
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-slate-100 hover:bg-white rounded-lg cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
