import { Bluetooth, Gamepad2, Home, Monitor, Settings, User, Wifi, WifiOff } from 'lucide-react';
import { DashboardTab } from '../types/dashboard';
import { formatClock } from '../utils/dashboardState';

interface TopBarProps {
  activeTab: DashboardTab;
  statusOpen: boolean;
  remoteOpen: boolean;
  now: Date;
  use24Hour: boolean;
  wifiEnabled: boolean;
  bluetoothEnabled: boolean;
  userPhotoUrl?: string | null;
  onOpenAccount: () => void;
  onSelectTab: (tab: DashboardTab) => void;
  onEnterScreensaver: () => void;
  onOpenStatusSettings: () => void;
  onToggleRemote: () => void;
}

export function TopBar({
  activeTab,
  statusOpen,
  remoteOpen,
  now,
  use24Hour,
  wifiEnabled,
  bluetoothEnabled,
  userPhotoUrl,
  onOpenAccount,
  onSelectTab,
  onEnterScreensaver,
  onOpenStatusSettings,
  onToggleRemote,
}: TopBarProps) {
  const isHome = activeTab === 'home';
  const { time, period } = formatClock(now, use24Hour);

  return (
    <header className="relative z-20 flex items-center justify-between gap-3 px-4 sm:px-8 lg:px-10 py-4">
      {/* Left liquid clear glass navigation pill */}
      <nav
        aria-label="Primary controls"
        className="flex items-center gap-1 sm:gap-1.5 p-1.5 rounded-2xl tv-surface"
      >
        <button
          type="button"
          onClick={onOpenAccount}
          aria-label="Account profile"
          className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/[0.14] hover:bg-white/[0.24] text-white cursor-pointer tv-focusable shrink-0 overflow-hidden"
        >
          {userPhotoUrl ? (
            <img
              src={userPhotoUrl}
              alt="Google account"
              className="w-full h-full object-cover"
            />
          ) : (
            <User className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        <span className="w-px h-5 bg-white/[0.2] mx-0.5 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={() => onSelectTab('home')}
          aria-current={isHome ? 'page' : undefined}
          className={`inline-flex items-center gap-2 px-3 sm:px-3.5 h-10 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer tv-focusable transition-colors ${
            isHome
              ? 'bg-white/95 text-slate-950 shadow-sm'
              : 'text-white/90 hover:bg-white/[0.16]'
          }`}
        >
          <Home className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">Home</span>
        </button>

        <button
          type="button"
          onClick={onEnterScreensaver}
          aria-label="Start screen saver"
          className="inline-flex items-center gap-2 px-3 sm:px-3.5 h-10 rounded-xl text-sm font-medium text-white/90 hover:bg-white/[0.16] whitespace-nowrap shrink-0 cursor-pointer tv-focusable transition-colors"
        >
          <Monitor className="w-4 h-4" aria-hidden="true" />
          <span className="hidden md:inline">Screen Saver</span>
        </button>

        <button
          type="button"
          onClick={onOpenStatusSettings}
          aria-label="Open quick settings and status panel"
          aria-expanded={statusOpen}
          className={`inline-flex items-center justify-center w-10 h-10 rounded-xl cursor-pointer tv-focusable shrink-0 transition-colors ${
            statusOpen
              ? 'bg-white text-slate-950 shadow-sm'
              : 'text-white/90 hover:bg-white/[0.16]'
          }`}
        >
          <Settings className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onToggleRemote}
          aria-label={remoteOpen ? 'Hide on-screen TV remote' : 'Show on-screen TV remote'}
          aria-pressed={remoteOpen}
          title="On-screen TV Remote (R)"
          className={`inline-flex items-center justify-center w-10 h-10 rounded-xl cursor-pointer tv-focusable shrink-0 transition-colors ${
            remoteOpen
              ? 'bg-amber-300 text-slate-950 shadow-sm'
              : 'text-white/90 hover:bg-white/[0.16]'
          }`}
        >
          <Gamepad2 className="w-4 h-4" aria-hidden="true" />
        </button>
      </nav>

      {/* Right liquid clear glass status pill: Bluetooth (when open) + Wi-Fi + Time */}
      <button
        type="button"
        onClick={onOpenStatusSettings}
        aria-label={`Status: ${bluetoothEnabled ? 'Bluetooth on, ' : ''}${
          wifiEnabled ? 'Wi-Fi connected' : 'Wi-Fi off'
        }, ${time}${period ? ' ' + period : ''}. Open quick settings.`}
        className="flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 h-[52px] rounded-2xl tv-surface hover:bg-white/[0.14] text-white cursor-pointer tv-focusable shrink-0"
      >
        <span className="flex items-center gap-2" data-testid="top-status-icons">
          {bluetoothEnabled && (
            <Bluetooth
              data-testid="status-bluetooth-icon"
              className="w-4 h-4 text-sky-200 drop-shadow-xs shrink-0"
              aria-hidden="true"
            />
          )}
          {wifiEnabled ? (
            <Wifi
              data-testid="status-wifi-icon"
              className="w-4 h-4 text-white drop-shadow-xs shrink-0"
              aria-hidden="true"
            />
          ) : (
            <WifiOff
              data-testid="status-wifi-icon"
              className="w-4 h-4 text-white/50 shrink-0"
              aria-hidden="true"
            />
          )}
        </span>

        <span className="w-px h-4 bg-white/[0.24] shrink-0" aria-hidden="true" />

        <span
          className="text-sm sm:text-[15px] font-semibold tracking-tight tabular-nums whitespace-nowrap"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {time}
          {period && (
            <span className="text-xs font-medium text-white/75 ml-1 hidden sm:inline">
              {period}
            </span>
          )}
        </span>
      </button>
    </header>
  );
}
