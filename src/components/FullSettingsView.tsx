import { FormEvent, useEffect, useRef, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Accessibility,
  ArrowLeft,
  Bluetooth,
  CalendarClock,
  Check,
  ChevronRight,
  Cloud,
  Globe,
  HardDrive,
  HelpCircle,
  Info,
  Keyboard,
  LayoutGrid,
  Leaf,
  Lock,
  LogIn,
  LogOut,
  Mic,
  Monitor,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Speaker,
  Trash2,
  Tv,
  User as UserIcon,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import {
  DashboardPreferences,
  PictureMode,
  PowerMode,
  SettingsSectionId,
  SoundMode,
  TvApp,
  TvHardwareState,
} from '../types/dashboard';
import {
  SYSTEM_OS_STORAGE_MB,
  TOTAL_TV_STORAGE_MB,
  computeTvStorageSummary,
  formatStorageGb,
} from '../utils/dashboardState';
import {
  AndroidSettingsTarget,
  isRunningInsideTvApk,
  openNativeSystemSettings,
} from '../utils/tvBridge';
import { AppBadge } from './AppBadge';
import { PWAInstallButton } from './PWAInstallButton';

interface FullSettingsViewProps {
  initialSection: SettingsSectionId;
  prefs: DashboardPreferences;
  user: FirebaseUser | null;
  authBusy: boolean;
  syncStatus: string | null;
  onBackHome: () => void;
  onUpdateHardware: (patch: Partial<TvHardwareState>) => void;
  onUpdatePrefs: (patch: Partial<DashboardPreferences>) => void;
  onSelectInput: (inputId: string) => void;
  onManageInputs: () => void;
  onManageApps: () => void;
  onLaunchApp: (app: TvApp) => void;
  onClearAppCache: (appId: string) => void;
  onClearAllCache: () => void;
  onDeleteCustomApp: (appId: string) => void;
  onEnterScreensaver: () => void;
  onOpenWallpapers: () => void;
  onOpenCustomize: () => void;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onSyncCloudNow: () => void;
  onResetDefaults: () => void;
  onNotice: (msg: string) => void;
}

const PICTURE_MODES: PictureMode[] = ['Cinema', 'QLED Vivid', 'Game 120Hz', 'Sports'];
const SOUND_MODES: SoundMode[] = ['Dolby Atmos', 'Night', 'Clear Voice', 'Standard'];
const POWER_MODES: PowerMode[] = ['Low', 'Moderate', 'High'];
const LANGUAGES = [
  'English (US)',
  'English (UK)',
  'Kiswahili',
  'Français',
  'Español',
  'Deutsch',
];
const KEYBOARDS = ['T-IME', 'Gboard TV', 'Voice Keyboard'];
const TIMEZONES = [
  'Africa/Nairobi',
  'Europe/London',
  'America/New_York',
  'America/Los_Angeles',
  'Asia/Tokyo',
];

type SystemSubPane =
  | null
  | 'screensaver'
  | 'power'
  | 'about'
  | 'datetime'
  | 'language'
  | 'keyboard'
  | 'storage';

function TogglePill({
  enabled,
  onClick,
  label,
}: {
  enabled: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={enabled}
      aria-label={label}
      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
        enabled ? 'bg-white text-slate-950 shadow-sm' : 'bg-white/[0.12] text-white/85 hover:bg-white/[0.2]'
      }`}
    >
      {enabled ? 'On' : 'Off'}
    </button>
  );
}

export function FullSettingsView({
  initialSection,
  prefs,
  user,
  authBusy,
  syncStatus,
  onBackHome,
  onUpdateHardware,
  onUpdatePrefs,
  onSelectInput,
  onManageInputs,
  onManageApps,
  onLaunchApp,
  onClearAppCache,
  onClearAllCache,
  onDeleteCustomApp,
  onEnterScreensaver,
  onOpenWallpapers,
  onOpenCustomize,
  onSignInGoogle,
  onSignOutGoogle,
  onSyncCloudNow,
  onResetDefaults,
  onNotice,
}: FullSettingsViewProps) {
  const [section, setSection] = useState<SettingsSectionId>(initialSection);
  const [systemPane, setSystemPane] = useState<SystemSubPane>(null);
  const [scanningChannels, setScanningChannels] = useState(false);
  const [pairingDevice, setPairingDevice] = useState(false);
  const [newWifiSsid, setNewWifiSsid] = useState('');
  const [showAddWifi, setShowAddWifi] = useState(false);
  const detailScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (detailScrollRef.current && detailScrollRef.current.scrollTop !== 0) {
      detailScrollRef.current.scrollTop = 0;
    }
  }, [section, systemPane]);

  const hw = prefs.hardware;
  const storage = computeTvStorageSummary(prefs.apps, TOTAL_TV_STORAGE_MB, SYSTEM_OS_STORAGE_MB);
  const activeInput = prefs.inputs.find((p) => p.id === hw.activeInputId) ?? prefs.inputs[0];

  const systemPct = Math.round((storage.systemMb / storage.totalMb) * 100);
  const appsPct = Math.round((storage.appsMb / storage.totalMb) * 100);
  const cachePct = Math.round((storage.cacheMb / storage.totalMb) * 100);

  const navItems: {
    id: SettingsSectionId;
    label: string;
    subtitle?: string;
    icon: typeof Tv;
  }[] = [
    { id: 'channels', label: 'Channels & Inputs', icon: LogIn },
    { id: 'display_sound', label: 'Display & Sound', icon: Tv },
    {
      id: 'network',
      label: 'Network & Internet',
      subtitle: hw.wifiEnabled ? hw.wifiNetworkName : 'Wi-Fi turned off',
      icon: hw.wifiEnabled ? Wifi : WifiOff,
    },
    {
      id: 'accounts',
      label: 'Accounts & Profiles',
      subtitle: user?.email || 'Not signed in',
      icon: UserIcon,
    },
    { id: 'privacy', label: 'Privacy', icon: Shield },
    {
      id: 'apps',
      label: 'Apps',
      subtitle: `${prefs.apps.length} installed · ${formatStorageGb(storage.appsMb)}`,
      icon: LayoutGrid,
    },
    {
      id: 'system',
      label: 'System',
      subtitle: `${formatStorageGb(storage.freeMb)} free of 8.5 GB`,
      icon: Monitor,
    },
    { id: 'accessibility', label: 'Accessibility', icon: Accessibility },
    {
      id: 'remotes',
      label: 'Remotes & Accessories',
      subtitle: hw.bluetoothEnabled ? 'Bluetooth On' : 'Bluetooth Off',
      icon: Bluetooth,
    },
    { id: 'help', label: 'Help & Feedback', icon: HelpCircle },
  ];

  const handleSelectSection = (id: SettingsSectionId) => {
    setSection(id);
    setSystemPane(null);
  };

  const handleScanChannels = () => {
    setScanningChannels(true);
    window.setTimeout(() => {
      setScanningChannels(false);
      onNotice(`Channel scan complete · ${prefs.channels.length} channels tuned`);
    }, 1100);
  };

  const handlePairAccessory = () => {
    setPairingDevice(true);
    window.setTimeout(() => {
      setPairingDevice(false);
      onNotice('No new Bluetooth accessories found nearby');
    }, 1200);
  };

  const handleAddWifi = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newWifiSsid.trim();
    if (!trimmed) return;
    const exists = hw.savedWifiNetworks.some(
      (n) => n.ssid.toLowerCase() === trimmed.toLowerCase(),
    );
    const updated = exists
      ? hw.savedWifiNetworks
      : [
          { ssid: trimmed, band: '5 GHz' as const, secured: true, signalStrength: 'Strong' as const },
          ...hw.savedWifiNetworks,
        ];
    onUpdateHardware({
      wifiEnabled: true,
      wifiNetworkName: trimmed,
      savedWifiNetworks: updated,
    });
    setNewWifiSsid('');
    setShowAddWifi(false);
    onNotice(`Connected to ${trimmed}`);
  };

  const currentNav = navItems.find((n) => n.id === section) ?? navItems[0];
  const insideApk = isRunningInsideTvApk();

  const sectionToNativeTarget = (id: SettingsSectionId): AndroidSettingsTarget => {
    switch (id) {
      case 'network':
        return 'wifi';
      case 'remotes':
        return 'bluetooth';
      case 'display_sound':
        return 'display';
      case 'accounts':
        return 'accounts';
      case 'privacy':
        return 'privacy';
      case 'apps':
        return 'apps';
      case 'accessibility':
        return 'accessibility';
      case 'channels':
        return 'inputs';
      case 'system':
        return systemPane === 'storage'
          ? 'storage'
          : systemPane === 'datetime'
            ? 'datetime'
            : systemPane === 'language'
              ? 'language'
              : systemPane === 'keyboard'
                ? 'keyboard'
                : systemPane === 'about'
                  ? 'about'
                  : 'all';
      default:
        return 'all';
    }
  };

  return (
    <section
      className="flex-1 tv-surface-strong rounded-[28px] p-5 sm:p-8 flex flex-col gap-6 min-h-[72vh]"
      aria-label="Google TV Full Settings"
    >
      {/* Top breadcrumb bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="Back to Home"
            className="w-10 h-10 rounded-full tv-glass-tile inline-flex items-center justify-center text-white cursor-pointer tv-focusable"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <div>
            <h1
              className="text-2xl sm:text-3xl font-semibold tracking-tight text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Settings
            </h1>
            <p className="text-xs text-white/65">
              TCL 55T6D · Google TV · {formatStorageGb(storage.freeMb)} available of 8.50 GB
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {insideApk && (
            <button
              type="button"
              onClick={() => openNativeSystemSettings(sectionToNativeTarget(section))}
              className="px-3.5 py-2 rounded-full bg-white text-slate-950 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
            >
              Open Android TV Setting
            </button>
          )}
          {user && (
            <button
              type="button"
              onClick={() => handleSelectSection('accounts')}
              className="hidden sm:inline-flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-full tv-glass-tile text-xs font-medium text-white cursor-pointer tv-focusable"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Google Account'}
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <span className="w-7 h-7 rounded-full bg-sky-400/30 inline-flex items-center justify-center">
                  <UserIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              )}
              <span className="max-w-[160px] truncate">{user.displayName || user.email}</span>
            </button>
          )}
        </div>
      </div>

      {/* Two-Column Google TV Settings Layout matching reference photos */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[330px_1fr] gap-6 lg:gap-10 min-h-0">
        {/* Left column: GENERAL SETTINGS */}
        <nav
          aria-label="Settings categories"
          className="flex flex-col gap-1 lg:pr-4 lg:border-r lg:border-white/[0.12] overflow-y-auto max-h-[70vh] pb-2"
        >
          <span className="text-[11px] font-semibold tracking-wider uppercase text-white/60 px-4 pb-1">
            General Settings
          </span>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.id === section;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSection(item.id)}
                aria-current={active ? 'true' : undefined}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-left cursor-pointer transition-colors ${
                  active
                    ? 'bg-white text-slate-950 shadow-xl'
                    : 'text-white/90 hover:bg-white/[0.1]'
                }`}
              >
                <span
                  className={`w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 ${
                    active ? 'bg-slate-950/10 text-slate-900' : 'bg-white/[0.12] text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold truncate">{item.label}</span>
                  {item.subtitle && (
                    <span
                      className={`block text-[11px] truncate ${
                        active ? 'text-slate-600' : 'text-white/65'
                      }`}
                    >
                      {item.subtitle}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right column: Pinned header + scrollable detail pane */}
        <div className="flex flex-col gap-4 min-h-0 max-h-[70vh]">
          <div className="shrink-0">
            {section === 'system' && systemPane && (
              <button
                type="button"
                onClick={() => setSystemPane(null)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white mb-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back to System</span>
              </button>
            )}
            <h2
              className="text-2xl sm:text-3xl font-semibold tracking-tight text-white/95"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {section === 'system' && systemPane === 'storage'
                ? 'Storage (8.50 GB)'
                : section === 'system' && systemPane === 'power'
                  ? 'Power & Energy'
                  : section === 'system' && systemPane === 'about'
                    ? 'About TCL 55T6D'
                    : section === 'system' && systemPane === 'datetime'
                      ? 'Date & Time'
                      : section === 'system' && systemPane === 'language'
                        ? 'Language'
                        : section === 'system' && systemPane === 'keyboard'
                          ? 'Keyboard'
                          : section === 'system' && systemPane === 'screensaver'
                            ? 'Ambient Screensaver'
                            : currentNav.label}
            </h2>
          </div>

          <div
            ref={detailScrollRef}
            className="flex-1 flex flex-col gap-4 overflow-y-auto pr-1 pb-2"
          >

          {/* 1. CHANNELS & INPUTS */}
          {section === 'channels' && (
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl tv-glass-tile p-5 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <span className="w-10 h-10 rounded-full bg-white/[0.12] inline-flex items-center justify-center shrink-0">
                    <Radio className="w-4 h-4 text-white" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-white">Channels</h3>
                    <p className="text-xs text-white/70 mt-0.5">
                      Adjust your channel settings and scan for channels ({prefs.channels.length} found).
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleScanChannels}
                  disabled={scanningChannels}
                  className="px-4 py-2 rounded-xl bg-white text-slate-950 text-xs font-semibold hover:bg-slate-100 disabled:opacity-60 cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${scanningChannels ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{scanningChannels ? 'Scanning...' : 'Scan Channels'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {prefs.channels.map((ch) => (
                  <div
                    key={ch.id}
                    className="rounded-2xl bg-white/[0.06] border border-white/[0.12] px-4 py-3 flex items-center justify-between"
                  >
                    <div>
                      <span className="text-xs font-mono text-white/60 mr-2">{ch.number}</span>
                      <span className="text-sm font-medium text-white">{ch.name}</span>
                    </div>
                    <span className="text-[11px] text-white/70">
                      {ch.type} · {ch.signal}
                    </span>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl tv-glass-tile p-5 flex items-center justify-between gap-4 mt-1">
                <div className="flex items-start gap-3.5">
                  <span className="w-10 h-10 rounded-full bg-white/[0.12] inline-flex items-center justify-center shrink-0">
                    <LogIn className="w-4 h-4 text-white" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-white">External Inputs</h3>
                    <p className="text-xs text-white/70 mt-0.5">
                      Active: {activeInput?.deviceName} ({activeInput?.portLabel}). Adjust HDMI &amp; CEC input settings.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onManageInputs}
                  className="px-4 py-2 rounded-xl bg-white/[0.14] hover:bg-white/[0.22] text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  Manage Inputs
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {prefs.inputs.slice(0, 6).map((port) => (
                  <button
                    key={port.id}
                    type="button"
                    onClick={() => onSelectInput(port.id)}
                    className={`rounded-xl px-3.5 py-2.5 text-left text-xs cursor-pointer transition-colors ${
                      port.id === hw.activeInputId
                        ? 'bg-white text-slate-950 font-semibold'
                        : 'bg-white/[0.08] text-white hover:bg-white/[0.16]'
                    }`}
                  >
                    <span className="block truncate">{port.deviceName}</span>
                    <span className="block text-[11px] opacity-75 truncate">{port.portLabel}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 2. DISPLAY & SOUND */}
          {section === 'display_sound' && (
            <div className="flex flex-col gap-4">
              <div className="rounded-2xl tv-glass-tile p-5 flex flex-col gap-3.5">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Tv className="w-4 h-4" aria-hidden="true" />
                  <span>Picture</span>
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PICTURE_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onUpdateHardware({ pictureMode: mode })}
                      aria-pressed={hw.pictureMode === mode}
                      className={`py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                        hw.pictureMode === mode
                          ? 'bg-white text-slate-950'
                          : 'bg-white/[0.08] text-white hover:bg-white/[0.16]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <span className="text-xs text-white/75 w-24">Brightness</span>
                  <input
                    type="range"
                    aria-label="Brightness level"
                    min={15}
                    max={100}
                    value={hw.brightness}
                    onChange={(e) => onUpdateHardware({ brightness: Number(e.target.value) })}
                    className="tv-slider flex-1"
                  />
                  <span className="text-xs tabular-nums text-white w-10 text-right">
                    {hw.brightness}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-white/85">Warm Eye Comfort Tint</span>
                  <TogglePill
                    enabled={hw.eyeComfort}
                    label="Toggle eye comfort"
                    onClick={() => onUpdateHardware({ eyeComfort: !hw.eyeComfort })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-white/85">120Hz VRR &amp; ALLM (HDMI 2.1)</span>
                  <TogglePill
                    enabled={hw.vrr120HzEnabled}
                    label="Toggle 120Hz VRR"
                    onClick={() => onUpdateHardware({ vrr120HzEnabled: !hw.vrr120HzEnabled })}
                  />
                </div>
              </div>

              <div className="rounded-2xl tv-glass-tile p-5 flex flex-col gap-3.5">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Speaker className="w-4 h-4" aria-hidden="true" />
                  <span>Sound</span>
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SOUND_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onUpdateHardware({ soundMode: mode })}
                      aria-pressed={hw.soundMode === mode}
                      className={`py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                        hw.soundMode === mode
                          ? 'bg-white text-slate-950'
                          : 'bg-white/[0.08] text-white hover:bg-white/[0.16]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onUpdateHardware({ muted: !hw.muted })}
                    aria-label={hw.muted ? 'Unmute' : 'Mute'}
                    className="text-white cursor-pointer"
                  >
                    {hw.muted || hw.volume === 0 ? (
                      <VolumeX className="w-4 h-4 text-amber-200" aria-hidden="true" />
                    ) : (
                      <Volume2 className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                  <input
                    type="range"
                    aria-label="Volume level"
                    min={0}
                    max={100}
                    value={hw.muted ? 0 : hw.volume}
                    onChange={(e) =>
                      onUpdateHardware({ volume: Number(e.target.value), muted: false })
                    }
                    className="tv-slider flex-1"
                  />
                  <span className="text-xs tabular-nums text-white w-10 text-right">
                    {hw.muted ? 'Mute' : `${hw.volume}%`}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-white/85">HDMI eARC Audio Output</span>
                  <TogglePill
                    enabled={hw.earcEnabled}
                    label="Toggle HDMI eARC"
                    onClick={() => onUpdateHardware({ earcEnabled: !hw.earcEnabled })}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 3. NETWORK & INTERNET */}
          {section === 'network' && (
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl tv-glass-tile p-5 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">Wi-Fi</h3>
                  <p className="text-xs text-white/70 mt-0.5">
                    {hw.wifiEnabled
                      ? `Connected to ${hw.wifiNetworkName}`
                      : 'Turn on Wi-Fi to browse available networks'}
                  </p>
                </div>
                <TogglePill
                  enabled={hw.wifiEnabled}
                  label="Toggle Wi-Fi"
                  onClick={() => onUpdateHardware({ wifiEnabled: !hw.wifiEnabled })}
                />
              </div>

              {hw.wifiEnabled && (
                <>
                  <div className="flex flex-col gap-2">
                    <span className="text-[11px] uppercase tracking-wider font-semibold text-white/60 px-1">
                      Available Networks
                    </span>
                    {hw.savedWifiNetworks.map((net) => {
                      const connected = net.ssid === hw.wifiNetworkName;
                      return (
                        <button
                          key={net.ssid}
                          type="button"
                          onClick={() => {
                            onUpdateHardware({ wifiNetworkName: net.ssid });
                            onNotice(`Connected to ${net.ssid}`);
                          }}
                          className={`rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                            connected
                              ? 'bg-white/[0.16] border border-white/[0.38]'
                              : 'tv-glass-tile'
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <Wifi className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold text-white truncate">
                                {net.ssid}
                              </span>
                              <span className="block text-xs text-white/70">
                                {connected ? 'Connected' : net.signalStrength} · {net.band}
                              </span>
                            </span>
                          </span>
                          <span className="flex items-center gap-2 shrink-0">
                            {net.secured && (
                              <Lock className="w-3.5 h-3.5 text-white/60" aria-hidden="true" />
                            )}
                            {connected && (
                              <Check className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {showAddWifi ? (
                    <form onSubmit={handleAddWifi} className="rounded-2xl tv-glass-tile p-4 flex gap-2">
                      <input
                        type="text"
                        value={newWifiSsid}
                        onChange={(e) => setNewWifiSsid(e.target.value)}
                        placeholder="Enter network name (SSID)"
                        className="flex-1 bg-black/30 border border-white/[0.2] rounded-xl px-3.5 py-2 text-sm text-white placeholder:text-white/60 focus:outline-none focus:border-white/60"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-white text-slate-950 text-xs font-semibold cursor-pointer"
                      >
                        Connect
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowAddWifi(true)}
                      className="self-start inline-flex items-center gap-2 px-4 py-2.5 rounded-xl tv-glass-tile text-xs font-semibold text-white cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Add new network</span>
                    </button>
                  )}
                </>
              )}
            </div>
          )}

          {/* 4. ACCOUNTS & PROFILES (Real Google Sign-In via Firebase Auth) */}
          {section === 'accounts' && (
            <div className="flex flex-col gap-4">
              {user ? (
                <div className="rounded-2xl tv-glass-tile p-5 flex flex-col gap-4">
                  <div className="flex items-center gap-4">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'Google profile'}
                        className="w-14 h-14 rounded-full object-cover ring-2 ring-white/40"
                      />
                    ) : (
                      <span className="w-14 h-14 rounded-full bg-sky-400/30 inline-flex items-center justify-center">
                        <UserIcon className="w-6 h-6 text-white" aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-semibold text-white truncate">
                        {user.displayName || 'Google Account'}
                      </h3>
                      <p className="text-xs text-white/75 truncate">{user.email}</p>
                      <p className="text-[11px] text-emerald-300 mt-1 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Signed in with Google · {syncStatus || 'Synced'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2.5 pt-2 border-t border-white/[0.12]">
                    <button
                      type="button"
                      onClick={onSyncCloudNow}
                      disabled={authBusy}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-slate-950 text-xs font-semibold hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
                    >
                      <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sync Settings Now</span>
                    </button>
                    <button
                      type="button"
                      onClick={onSignInGoogle}
                      disabled={authBusy}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.12] hover:bg-white/[0.2] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add / Switch Google Account</span>
                    </button>
                    <button
                      type="button"
                      onClick={onSignOutGoogle}
                      disabled={authBusy}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-rose-100 text-xs font-semibold disabled:opacity-60 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl tv-glass-tile p-6 flex flex-col gap-4 items-start">
                  <div>
                    <h3 className="text-base font-semibold text-white">Add a Google Account</h3>
                    <p className="text-xs text-white/75 mt-1 max-w-md leading-relaxed">
                      Sign in with your Google account to personalize your profile and keep your TCL 55T6D picture, sound, Wi-Fi, and launcher settings synced.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onSignInGoogle}
                    disabled={authBusy}
                    data-testid="google-signin-settings-btn"
                    className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-white text-slate-950 text-sm font-semibold hover:bg-slate-100 shadow-lg disabled:opacity-60 cursor-pointer tv-focusable"
                  >
                    <UserIcon className="w-4 h-4" aria-hidden="true" />
                    <span>{authBusy ? 'Opening Google Sign-In...' : 'Sign in with Google'}</span>
                  </button>
                </div>
              )}

              <div className="rounded-2xl tv-glass-tile p-5 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">Living Room Greeting Name</h3>
                  <p className="text-xs text-white/70 mt-0.5">Shown on your Home clock widget.</p>
                </div>
                <input
                  type="text"
                  aria-label="Greeting name"
                  value={prefs.userGreetingName}
                  onChange={(e) => onUpdatePrefs({ userGreetingName: e.target.value.slice(0, 40) })}
                  className="w-44 bg-black/30 border border-white/[0.2] rounded-xl px-3 py-1.5 text-sm text-white focus:outline-none focus:border-white/60"
                />
              </div>

              <div className="rounded-2xl tv-glass-tile p-5 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">Kids Profile Guard</h3>
                  <p className="text-xs text-white/70 mt-0.5">
                    Restrict mature apps and require confirmation before changing settings.
                  </p>
                </div>
                <TogglePill
                  enabled={hw.kidsModeEnabled}
                  label="Toggle kids profile guard"
                  onClick={() => onUpdateHardware({ kidsModeEnabled: !hw.kidsModeEnabled })}
                />
              </div>
            </div>
          )}

          {/* 5. PRIVACY */}
          {section === 'privacy' && (
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl tv-glass-tile p-5 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">Location</h3>
                  <p className="text-xs text-white/70 mt-0.5">Allow apps to use approximate TV location for weather and local channels.</p>
                </div>
                <TogglePill
                  enabled={hw.privacyLocation}
                  label="Toggle location access"
                  onClick={() => onUpdateHardware({ privacyLocation: !hw.privacyLocation })}
                />
              </div>
              <div className="rounded-2xl tv-glass-tile p-5 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">Usage &amp; Diagnostics</h3>
                  <p className="text-xs text-white/70 mt-0.5">Send anonymous crash and performance reports to improve Google TV.</p>
                </div>
                <TogglePill
                  enabled={hw.privacyUsageDiagnostics}
                  label="Toggle usage diagnostics"
                  onClick={() =>
                    onUpdateHardware({ privacyUsageDiagnostics: !hw.privacyUsageDiagnostics })
                  }
                />
              </div>
              <div className="rounded-2xl tv-glass-tile p-5 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Mic className="w-4 h-4 text-white mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <h3 className="text-sm font-semibold text-white">Microphone Access</h3>
                    <p className="text-xs text-white/70 mt-0.5">Allow voice search using the TCL remote microphone.</p>
                  </div>
                </div>
                <TogglePill
                  enabled={hw.privacyMicEnabled}
                  label="Toggle microphone access"
                  onClick={() => onUpdateHardware({ privacyMicEnabled: !hw.privacyMicEnabled })}
                />
              </div>
              <button
                type="button"
                onClick={() => onNotice('Advertising ID reset')}
                className="self-start px-4 py-2.5 rounded-xl tv-glass-tile text-xs font-semibold text-white cursor-pointer"
              >
                Reset advertising ID
              </button>
            </div>
          )}

          {/* 6. APPS & PER-APP STORAGE (linked to 8.5 GB total) */}
          {section === 'apps' && (
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl tv-glass-tile p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-white">
                    {prefs.apps.length} installed apps · {formatStorageGb(storage.appsMb)} apps +{' '}
                    {formatStorageGb(storage.cacheMb)} cache
                  </p>
                  <p className="text-xs text-white/70">
                    {formatStorageGb(storage.freeMb)} free of 8.50 GB internal shared storage
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClearAllCache}
                    className="px-3.5 py-2 rounded-xl bg-white/[0.14] hover:bg-white/[0.22] text-white text-xs font-semibold cursor-pointer"
                  >
                    Clear All Cache
                  </button>
                  <button
                    type="button"
                    onClick={onManageApps}
                    className="px-3.5 py-2 rounded-xl bg-white text-slate-950 text-xs font-semibold cursor-pointer"
                  >
                    Open Apps Grid
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {prefs.apps.map((app) => {
                  const appSize = app.storageMb ?? 85;
                  const cacheSize = app.cacheMb ?? 18;
                  return (
                    <div
                      key={app.id}
                      className="rounded-2xl bg-white/[0.06] border border-white/[0.12] p-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onLaunchApp(app)}
                        className="flex items-center gap-3 text-left cursor-pointer min-w-0"
                      >
                        <AppBadge app={app} size="sm" />
                        <div className="min-w-0">
                          <span className="block text-sm font-semibold text-white truncate">
                            {app.name}
                          </span>
                          <span className="block text-xs text-white/65 tabular-nums">
                            {appSize} MB app · {cacheSize} MB cache
                          </span>
                        </div>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={cacheSize === 0}
                          onClick={() => onClearAppCache(app.id)}
                          className="px-3 py-1.5 rounded-lg bg-white/[0.1] hover:bg-white/[0.18] disabled:opacity-35 text-xs font-medium text-white cursor-pointer"
                        >
                          Clear Cache
                        </button>
                        {app.isCustom && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomApp(app.id)}
                            aria-label={`Uninstall ${app.name}`}
                            className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-100 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 7. SYSTEM (matches Photo 2 verbatim!) */}
          {section === 'system' && !systemPane && (
            <div className="flex flex-col gap-2">
              {[
                {
                  id: 'screensaver' as const,
                  label: 'Ambient Screensaver',
                  subtitle: `Starts after ${hw.ambientTimeoutMinutes} min idle · Open now`,
                  icon: Tv,
                },
                {
                  id: 'power' as const,
                  label: 'Power & Energy',
                  subtitle: `${hw.powerMode} energy mode · Standby ${hw.autoStandbyMinutes}m`,
                  icon: Leaf,
                },
                {
                  id: 'about' as const,
                  label: 'About',
                  subtitle: 'TCL 55T6D · Google TV OS 14',
                  icon: Info,
                },
                {
                  id: 'datetime' as const,
                  label: 'Date & Time',
                  subtitle: `${prefs.clock24h ? '24-hour' : '12-hour'} · ${hw.timezone}`,
                  icon: CalendarClock,
                },
                {
                  id: 'language' as const,
                  label: 'Language',
                  subtitle: hw.tvLanguage,
                  icon: Globe,
                },
                {
                  id: 'keyboard' as const,
                  label: 'Keyboard',
                  subtitle: hw.keyboardLayout,
                  icon: Keyboard,
                },
                {
                  id: 'storage' as const,
                  label: 'Storage',
                  subtitle: `${formatStorageGb(storage.usedMb)} used of 8.50 GB (${formatStorageGb(storage.freeMb)} free)`,
                  icon: HardDrive,
                },
              ].map((row) => {
                const Icon = row.icon;
                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => setSystemPane(row.id)}
                    className="rounded-2xl bg-white/[0.08] hover:bg-white/[0.16] border border-white/[0.16] px-4 py-2.5 flex items-center justify-between gap-4 text-left cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-3.5 min-w-0">
                      <span className="w-9 h-9 rounded-full bg-white/[0.12] inline-flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-white" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-white">{row.label}</span>
                        <span className="block text-xs text-white/70 truncate">{row.subtitle}</span>
                      </span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-white/60 shrink-0" aria-hidden="true" />
                  </button>
                );
              })}

              <button
                type="button"
                onClick={onOpenWallpapers}
                className="rounded-2xl bg-white/[0.06] border border-white/[0.12] hover:bg-white/[0.12] px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer mt-1"
              >
                <span className="flex items-center gap-3 text-xs font-semibold text-white">
                  <SlidersHorizontal className="w-4 h-4 text-amber-200" aria-hidden="true" />
                  <span>Launcher Wallpapers &amp; Live Video Uploads</span>
                </span>
                <ChevronRight className="w-4 h-4 text-white/60" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* System -> Storage (8.5 GB interactive breakdown) */}
          {section === 'system' && systemPane === 'storage' && (
            <div className="flex flex-col gap-4">
              <div className="rounded-2xl tv-glass-tile p-5 flex flex-col gap-4">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-white/70 uppercase tracking-wider">
                      Internal Shared Storage
                    </p>
                    <p
                      className="text-3xl font-semibold text-white tabular-nums mt-1"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {formatStorageGb(storage.freeMb)} free
                    </p>
                    <p className="text-xs text-white/75 mt-0.5 tabular-nums">
                      {formatStorageGb(storage.usedMb)} used of 8.50 GB total ({storage.usedPercent}%)
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={storage.cacheMb === 0}
                    onClick={onClearAllCache}
                    className="px-4 py-2.5 rounded-xl bg-white text-slate-950 text-xs font-semibold hover:bg-slate-100 disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    Clear cached data
                  </button>
                </div>

                {/* Multi-segment visual capacity bar */}
                <div
                  className="h-3.5 w-full rounded-full bg-white/[0.12] overflow-hidden flex"
                  role="img"
                  aria-label={`Storage usage: System ${systemPct}%, Apps ${appsPct}%, Cache ${cachePct}%`}
                >
                  <div
                    className="bg-slate-400/90 h-full transition-all duration-300"
                    style={{ width: `${systemPct}%` }}
                  />
                  <div
                    className="bg-sky-400 h-full transition-all duration-300"
                    style={{ width: `${appsPct}%` }}
                  />
                  <div
                    className="bg-amber-300 h-full transition-all duration-300"
                    style={{ width: `${cachePct}%` }}
                  />
                </div>

                {storage.isLowStorage && (
                  <p className="text-xs text-amber-200 bg-amber-400/15 border border-amber-300/30 rounded-xl px-3.5 py-2.5">
                    Storage is running low (under 1.00 GB free). Clear cached data or uninstall unused custom apps to keep your Google TV responsive.
                  </p>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div className="rounded-xl bg-black/25 p-3">
                    <span className="flex items-center gap-1.5 text-[11px] text-white/70">
                      <span className="w-2.5 h-2.5 rounded-sm bg-slate-400/90" />
                      System OS
                    </span>
                    <p className="text-sm font-semibold text-white tabular-nums mt-1">
                      {formatStorageGb(storage.systemMb)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-black/25 p-3">
                    <span className="flex items-center gap-1.5 text-[11px] text-white/70">
                      <span className="w-2.5 h-2.5 rounded-sm bg-sky-400" />
                      Apps ({prefs.apps.length})
                    </span>
                    <p className="text-sm font-semibold text-white tabular-nums mt-1">
                      {formatStorageGb(storage.appsMb)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-black/25 p-3">
                    <span className="flex items-center gap-1.5 text-[11px] text-white/70">
                      <span className="w-2.5 h-2.5 rounded-sm bg-amber-300" />
                      Cached data
                    </span>
                    <p className="text-sm font-semibold text-white tabular-nums mt-1">
                      {formatStorageGb(storage.cacheMb)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-black/25 p-3">
                    <span className="flex items-center gap-1.5 text-[11px] text-white/70">
                      <span className="w-2.5 h-2.5 rounded-sm bg-white/25" />
                      Available
                    </span>
                    <p className="text-sm font-semibold text-emerald-300 tabular-nums mt-1">
                      {formatStorageGb(storage.freeMb)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-white/60 px-1">
                  Largest Apps
                </span>
                {[...prefs.apps]
                  .sort(
                    (a, b) =>
                      (b.storageMb ?? 85) + (b.cacheMb ?? 18) - ((a.storageMb ?? 85) + (a.cacheMb ?? 18)),
                  )
                  .slice(0, 5)
                  .map((app) => (
                    <div
                      key={app.id}
                      className="rounded-2xl bg-white/[0.06] border border-white/[0.12] px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <AppBadge app={app} size="sm" />
                        <div>
                          <p className="text-sm font-semibold text-white">{app.name}</p>
                          <p className="text-xs text-white/65 tabular-nums">
                            {app.storageMb ?? 85} MB · {app.cacheMb ?? 18} MB cache
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={(app.cacheMb ?? 18) === 0}
                        onClick={() => onClearAppCache(app.id)}
                        className="px-3 py-1.5 rounded-lg bg-white/[0.12] hover:bg-white/[0.2] disabled:opacity-35 text-xs font-medium text-white cursor-pointer"
                      >
                        Clear Cache
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {section === 'system' && systemPane === 'screensaver' && (
            <div className="rounded-2xl tv-glass-tile p-5 flex flex-col gap-4">
              <p className="text-xs text-white/75">
                Start the Ambient Screensaver immediately or adjust idle timeout and wallpaper background.
              </p>
              <div className="flex flex-wrap gap-2">
                {[5, 10, 15, 30].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onUpdateHardware({ ambientTimeoutMinutes: mins })}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                      hw.ambientTimeoutMinutes === mins
                        ? 'bg-white text-slate-950'
                        : 'bg-white/[0.1] text-white'
                    }`}
                  >
                    {mins} min idle
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onEnterScreensaver}
                  className="px-4 py-2.5 rounded-xl bg-white text-slate-950 text-xs font-semibold cursor-pointer"
                >
                  Start Screensaver Now
                </button>
                <button
                  type="button"
                  onClick={onOpenWallpapers}
                  className="px-4 py-2.5 rounded-xl bg-white/[0.14] text-white text-xs font-semibold cursor-pointer"
                >
                  Change Live Wallpaper
                </button>
              </div>
            </div>
          )}

          {section === 'system' && systemPane === 'power' && (
            <div className="rounded-2xl tv-glass-tile p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Zap className="w-4 h-4 text-amber-200" aria-hidden="true" />
                <span>Energy Mode</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {POWER_MODES.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateHardware({ powerMode: mode })}
                    className={`py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      hw.powerMode === mode
                        ? 'bg-white text-slate-950'
                        : 'bg-white/[0.1] text-white'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-white/85">Auto-standby when inactive</span>
                <select
                  aria-label="Auto standby duration"
                  value={hw.autoStandbyMinutes}
                  onChange={(e) => onUpdateHardware({ autoStandbyMinutes: Number(e.target.value) })}
                  className="bg-slate-900 border border-white/[0.2] rounded-xl px-3 py-1.5 text-xs text-white"
                >
                  <option value={0}>Never</option>
                  <option value={30}>30 minutes</option>
                  <option value={60}>1 hour</option>
                  <option value={120}>2 hours</option>
                  <option value={240}>4 hours</option>
                </select>
              </div>
            </div>
          )}

          {section === 'system' && systemPane === 'about' && (
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl tv-glass-tile p-5 flex flex-col gap-3 text-sm">
                {[
                  ['Device name', 'TCL 55T6D'],
                  ['Model', '55T6D 4K QLED Google TV'],
                  ['Android TV OS version', '14 (Google TV)'],
                  ['Internal shared storage', `8.50 GB (${formatStorageGb(storage.freeMb)} free)`],
                  ['Active Wi-Fi', hw.wifiEnabled ? hw.wifiNetworkName : 'Disconnected'],
                  ['Active Keyboard', hw.keyboardLayout],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-2.5 last:border-0 last:pb-0">
                    <span className="text-white/65 text-xs">{label}</span>
                    <span className="text-white font-medium text-xs text-right">{value}</span>
                  </div>
                ))}
              </div>
              <PWAInstallButton variant="settings-card" />
            </div>
          )}

          {section === 'system' && systemPane === 'datetime' && (
            <div className="rounded-2xl tv-glass-tile p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-white/85">Automatic date &amp; time (network)</span>
                <TogglePill
                  enabled={hw.autoDateTime}
                  label="Toggle automatic date and time"
                  onClick={() => onUpdateHardware({ autoDateTime: !hw.autoDateTime })}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-white/85">Use 24-hour format</span>
                <TogglePill
                  enabled={prefs.clock24h}
                  label="Toggle 24-hour format"
                  onClick={() => onUpdatePrefs({ clock24h: !prefs.clock24h })}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-white/85">Time zone</span>
                <select
                  aria-label="Time zone"
                  value={hw.timezone}
                  onChange={(e) => onUpdateHardware({ timezone: e.target.value })}
                  className="bg-slate-900 border border-white/[0.2] rounded-xl px-3 py-1.5 text-xs text-white"
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {section === 'system' && systemPane === 'language' && (
            <div className="flex flex-col gap-2">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    onUpdateHardware({ tvLanguage: lang });
                    onNotice(`TV language set to ${lang}`);
                  }}
                  className="rounded-2xl tv-glass-tile px-4 py-3.5 flex items-center justify-between text-left text-sm text-white cursor-pointer"
                >
                  <span>{lang}</span>
                  {hw.tvLanguage === lang && <Check className="w-4 h-4 text-emerald-300" aria-hidden="true" />}
                </button>
              ))}
            </div>
          )}

          {section === 'system' && systemPane === 'keyboard' && (
            <div className="flex flex-col gap-2">
              {KEYBOARDS.map((kb) => (
                <button
                  key={kb}
                  type="button"
                  onClick={() => {
                    onUpdateHardware({ keyboardLayout: kb });
                    onNotice(`Current keyboard set to ${kb}`);
                  }}
                  className="rounded-2xl tv-glass-tile px-4 py-3.5 flex items-center justify-between text-left text-sm text-white cursor-pointer"
                >
                  <span>{kb}</span>
                  {hw.keyboardLayout === kb && <Check className="w-4 h-4 text-emerald-300" aria-hidden="true" />}
                </button>
              ))}
            </div>
          )}

          {/* 8. ACCESSIBILITY */}
          {section === 'accessibility' && (
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl tv-glass-tile p-5 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">High Contrast Glass</h3>
                  <p className="text-xs text-white/70 mt-0.5">Darken glass cards for stronger text readability.</p>
                </div>
                <TogglePill
                  enabled={hw.highContrast}
                  label="Toggle high contrast"
                  onClick={() => onUpdateHardware({ highContrast: !hw.highContrast })}
                />
              </div>
              <div className="rounded-2xl tv-glass-tile p-5 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">Larger Interface Text</h3>
                  <p className="text-xs text-white/70 mt-0.5">Increase UI scale for comfortable 10-foot viewing.</p>
                </div>
                <TogglePill
                  enabled={hw.largeText}
                  label="Toggle larger text"
                  onClick={() => onUpdateHardware({ largeText: !hw.largeText })}
                />
              </div>
              <div className="rounded-2xl tv-glass-tile p-5 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">Closed Captions</h3>
                  <p className="text-xs text-white/70 mt-0.5">Prefer subtitles across supported streaming apps.</p>
                </div>
                <TogglePill
                  enabled={hw.closedCaptions}
                  label="Toggle closed captions"
                  onClick={() => onUpdateHardware({ closedCaptions: !hw.closedCaptions })}
                />
              </div>
              <div className="rounded-2xl tv-glass-tile p-5 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">TalkBack Screen Reader</h3>
                  <p className="text-xs text-white/70 mt-0.5">Spoken navigation feedback for menus and controls.</p>
                </div>
                <TogglePill
                  enabled={hw.talkBackEnabled}
                  label="Toggle TalkBack"
                  onClick={() => onUpdateHardware({ talkBackEnabled: !hw.talkBackEnabled })}
                />
              </div>
            </div>
          )}

          {/* 9. REMOTES & ACCESSORIES */}
          {section === 'remotes' && (
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl tv-glass-tile p-5 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">Bluetooth</h3>
                  <p className="text-xs text-white/70 mt-0.5">
                    {hw.bluetoothEnabled
                      ? 'Visible on top-right status bar · Connected to Living Room Sound'
                      : 'Bluetooth turned off · Icon hidden from status bar'}
                  </p>
                </div>
                <TogglePill
                  enabled={hw.bluetoothEnabled}
                  label="Toggle Bluetooth"
                  onClick={() => onUpdateHardware({ bluetoothEnabled: !hw.bluetoothEnabled })}
                />
              </div>

              <div className="rounded-2xl bg-white/[0.06] border border-white/[0.12] px-4 py-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">TCL Voice Remote</p>
                  <p className="text-xs text-white/65">Connected · Battery 84%</p>
                </div>
                <span className="text-xs text-emerald-300 font-medium">Paired</span>
              </div>
              <div className="rounded-2xl bg-white/[0.06] border border-white/[0.12] px-4 py-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">{hw.bluetoothDeviceName}</p>
                  <p className="text-xs text-white/65">Audio Output</p>
                </div>
                <span className="text-xs text-white/75 font-medium">
                  {hw.bluetoothEnabled ? 'Connected' : 'Disconnected'}
                </span>
              </div>
              <button
                type="button"
                onClick={handlePairAccessory}
                disabled={pairingDevice || !hw.bluetoothEnabled}
                className="self-start inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-950 text-xs font-semibold disabled:opacity-45 cursor-pointer"
              >
                <Bluetooth className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{pairingDevice ? 'Searching...' : 'Pair accessory'}</span>
              </button>
            </div>
          )}

          {/* 10. HELP & FEEDBACK */}
          {section === 'help' && (
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl tv-glass-tile p-5 flex flex-col gap-2 text-xs text-white/80 leading-relaxed">
                <p className="text-sm font-semibold text-white">Google TV Quick Guide</p>
                <p>• Use the top-left bar to open your Google account, jump Home, launch Screen Saver, or open Quick Settings.</p>
                <p>• Toggle Bluetooth inside Quick Settings or Remotes &amp; Accessories to show/hide the Bluetooth icon beside Wi-Fi.</p>
                <p>• Keep at least 1.00 GB free of your 8.50 GB storage by clearing app cache under System → Storage.</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={onOpenCustomize}
                  className="px-4 py-2.5 rounded-xl tv-glass-tile text-xs font-semibold text-white cursor-pointer"
                >
                  Customize Home Widgets
                </button>
                <button
                  type="button"
                  onClick={onResetDefaults}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.12] hover:bg-white/[0.2] text-xs font-semibold text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Launcher Layout</span>
                </button>
              </div>
            </div>
          )}
          </div>
        </div>
      </div>
    </section>
  );
}
