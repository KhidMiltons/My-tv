import { useState } from 'react';
import {
  Accessibility,
  ArrowLeft,
  Bluetooth,
  Cable,
  ChevronRight,
  Code2,
  Gamepad2,
  HelpCircle,
  Image as ImageIcon,
  LogIn,
  Moon,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Speaker,
  Sun,
  Tv,
  User,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  DashboardTab,
  PictureMode,
  SettingsSectionId,
  SoundMode,
  TvHardwareState,
  TvInputPort,
} from '../types/dashboard';
import { formatClock } from '../utils/dashboardState';
import { PWAInstallButton } from './PWAInstallButton';

interface StatusSettingsPanelProps {
  open: boolean;
  now: Date;
  use24Hour: boolean;
  greetingName: string;
  hardware: TvHardwareState;
  inputs: TvInputPort[];
  wallpaperName: string;
  motionEnabled: boolean;
  sleepRemaining: string | null;
  enabledWidgetCount: number;
  totalWidgetCount: number;
  onClose: () => void;
  onUpdateHardware: (patch: Partial<TvHardwareState>) => void;
  onSetSleepTimer: (minutes: number | null) => void;
  onToggleMotion: () => void;
  onSelectInput: (inputId: string) => void;
  onNavigateTab: (tab: DashboardTab) => void;
  onEnterScreensaver: () => void;
  onOpenAccount: () => void;
  onOpenCustomize: () => void;
  onOpenFullSettings: (section: SettingsSectionId) => void;
  userPhotoUrl?: string | null;
  storageFreeLabel: string;
  remoteOpen: boolean;
  onToggleRemote: () => void;
  onResetDefaults: () => void;
}

type PanelMode = 'tv' | 'launcher';
type TvSubView = null | 'display' | 'sound' | 'wifi' | 'bluetooth' | 'accessibility' | 'all';

const PICTURE_MODES: PictureMode[] = ['Cinema', 'QLED Vivid', 'Game 120Hz', 'Sports'];
const SOUND_MODES: SoundMode[] = ['Dolby Atmos', 'Night', 'Clear Voice', 'Standard'];
const SLEEP_OPTIONS: { label: string; value: number | null }[] = [
  { label: 'Off', value: null },
  { label: '15m', value: 15 },
  { label: '30m', value: 30 },
  { label: '60m', value: 60 },
  { label: '90m', value: 90 },
];

export function StatusSettingsPanel({
  open,
  now,
  use24Hour,
  greetingName,
  hardware,
  inputs,
  wallpaperName,
  motionEnabled,
  sleepRemaining,
  enabledWidgetCount,
  totalWidgetCount,
  onClose,
  onUpdateHardware,
  onSetSleepTimer,
  onToggleMotion,
  onSelectInput,
  onNavigateTab,
  onEnterScreensaver,
  onOpenAccount,
  onOpenCustomize,
  onOpenFullSettings,
  userPhotoUrl,
  storageFreeLabel,
  remoteOpen,
  onToggleRemote,
  onResetDefaults,
}: StatusSettingsPanelProps) {
  const [panelMode, setPanelMode] = useState<PanelMode>('tv');
  const [subView, setSubView] = useState<TvSubView>(null);
  const [showHelp, setShowHelp] = useState(false);

  if (!open) return null;

  const { time } = formatClock(now, use24Hour);
  const shortDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(now);

  const activeInput = inputs.find((p) => p.id === hardware.activeInputId) ?? inputs[0];

  const handleClose = () => {
    setSubView(null);
    setShowHelp(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-panel-title"
    >
      <div
        className="absolute inset-0 bg-black/28"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Floating rounded Liquid Clear Glass panel matching the Google TV reference */}
      <aside className="relative w-full max-w-[390px] max-h-full rounded-[28px] tv-surface-strong flex flex-col overflow-hidden text-white">
        {/* Top Row: Date & Time + All Settings gear + Profile icon */}
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
          <div>
            <p className="text-xs font-medium text-white/80">{shortDate}</p>
            <h2
              id="status-panel-title"
              className="text-2xl font-semibold tracking-tight text-white tabular-nums mt-0.5 leading-none"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {time}
            </h2>
          </div>

          <div className="flex items-start gap-2">
            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onOpenFullSettings('channels');
                }}
                aria-label="Open all TV settings"
                className="w-10 h-10 rounded-full bg-white text-slate-950 hover:bg-slate-100 inline-flex items-center justify-center shadow-md cursor-pointer tv-focusable"
              >
                <Settings className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onOpenFullSettings('channels');
                }}
                className="text-[11px] font-medium text-white/90 hover:text-white cursor-pointer whitespace-nowrap"
              >
                All settings
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                handleClose();
                onOpenAccount();
              }}
              aria-label={`Open ${greetingName} account profile`}
              className="w-10 h-10 rounded-full tv-glass-tile text-white inline-flex items-center justify-center cursor-pointer tv-focusable overflow-hidden"
            >
              {userPhotoUrl ? (
                <img src={userPhotoUrl} alt={greetingName} className="w-full h-full object-cover" />
              ) : (
                <User className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close panel"
              className="w-8 h-10 rounded-full hover:bg-white/15 text-white/80 hover:text-white inline-flex items-center justify-center cursor-pointer tv-focusable"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Segmented Switcher: TV Settings | Launcher Settings */}
        <div className="px-6 pb-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-white/[0.08] border border-white/[0.16]">
            <button
              type="button"
              onClick={() => {
                setPanelMode('tv');
                setSubView(null);
              }}
              aria-pressed={panelMode === 'tv'}
              className={`py-2 text-xs font-semibold rounded-xl cursor-pointer transition-colors whitespace-nowrap ${
                panelMode === 'tv'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              TV Settings
            </button>
            <button
              type="button"
              onClick={() => {
                setPanelMode('launcher');
                setSubView(null);
              }}
              aria-pressed={panelMode === 'launcher'}
              className={`py-2 text-xs font-semibold rounded-xl cursor-pointer transition-colors whitespace-nowrap ${
                panelMode === 'launcher'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              Launcher Settings
            </button>
          </div>
        </div>

        {/* Panel Body */}
        <div className="flex-1 overflow-y-auto px-6 pb-4 flex flex-col gap-3">
          {panelMode === 'tv' && !subView && (
            <>
              {/* 2-Column Google TV style liquid clear glass tile grid */}
              <div className="grid grid-cols-2 gap-2.5">
                {/* Screensaver tile with subtle crescent moon & mountain ridge art */}
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onEnterScreensaver();
                  }}
                  className="relative overflow-hidden h-[70px] rounded-2xl tv-glass-tile flex items-center justify-center px-4 cursor-pointer tv-focusable"
                >
                  <svg
                    viewBox="0 0 180 56"
                    className="absolute inset-x-0 bottom-0 w-full h-9 opacity-65 pointer-events-none"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <circle cx="22" cy="18" r="10" fill="rgba(255,255,255,0.65)" />
                    <path
                      d="M0 44 L28 30 L58 40 L94 26 L132 38 L160 28 L180 38 L180 56 L0 56 Z"
                      fill="rgba(255,255,255,0.28)"
                    />
                    <path
                      d="M0 49 L40 38 L78 46 L118 33 L154 44 L180 36 L180 56 L0 56 Z"
                      fill="rgba(16,24,38,0.45)"
                    />
                  </svg>
                  <span className="relative z-10 text-sm font-semibold text-white drop-shadow-xs">
                    Screensaver
                  </span>
                </button>

                {/* Inputs */}
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onNavigateTab('inputs');
                  }}
                  className="h-[70px] rounded-2xl tv-glass-tile flex items-center gap-3 px-4 text-left cursor-pointer tv-focusable"
                >
                  <LogIn className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-white">Inputs</span>
                    <span className="block text-[11px] text-white/70 truncate">
                      {activeInput?.portLabel ?? 'HDMI'}
                    </span>
                  </span>
                </button>

                {/* Display */}
                <button
                  type="button"
                  onClick={() => setSubView('display')}
                  className="h-[70px] rounded-2xl tv-glass-tile flex items-center gap-3 px-4 text-left cursor-pointer tv-focusable"
                >
                  <Tv className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-white">Display</span>
                    <span className="block text-[11px] text-white/70 truncate">
                      {hardware.pictureMode}
                    </span>
                  </span>
                </button>

                {/* Sound */}
                <button
                  type="button"
                  onClick={() => setSubView('sound')}
                  className="h-[70px] rounded-2xl tv-glass-tile flex items-center gap-3 px-4 text-left cursor-pointer tv-focusable"
                >
                  <Speaker className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-white">Sound</span>
                    <span className="block text-[11px] text-white/70 truncate">
                      {hardware.muted ? 'Muted' : `${hardware.volume}% · ${hardware.soundMode}`}
                    </span>
                  </span>
                </button>

                {/* Wi-Fi */}
                <button
                  type="button"
                  onClick={() => onUpdateHardware({ wifiEnabled: !hardware.wifiEnabled })}
                  aria-pressed={hardware.wifiEnabled}
                  className={`h-[70px] rounded-2xl flex items-center gap-3 px-4 text-left cursor-pointer tv-focusable border transition-colors ${
                    hardware.wifiEnabled
                      ? 'tv-glass-tile'
                      : 'bg-white/[0.04] border-white/[0.12] opacity-75'
                  }`}
                >
                  {hardware.wifiEnabled ? (
                    <Wifi className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
                  ) : (
                    <WifiOff className="w-4 h-4 text-white/65 shrink-0" aria-hidden="true" />
                  )}
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-white">Wi-Fi</span>
                    <span className="block text-[11px] text-white/75 truncate">
                      {hardware.wifiEnabled ? hardware.wifiNetworkName : 'Off'}
                    </span>
                  </span>
                </button>

                {/* Bluetooth */}
                <button
                  type="button"
                  onClick={() =>
                    onUpdateHardware({ bluetoothEnabled: !hardware.bluetoothEnabled })
                  }
                  aria-pressed={hardware.bluetoothEnabled}
                  className={`h-[70px] rounded-2xl flex items-center gap-3 px-4 text-left cursor-pointer tv-focusable border transition-colors ${
                    hardware.bluetoothEnabled
                      ? 'bg-sky-400/20 border-sky-300/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]'
                      : 'bg-white/[0.04] border-white/[0.12] opacity-75'
                  }`}
                >
                  <Bluetooth
                    className={`w-4 h-4 shrink-0 ${
                      hardware.bluetoothEnabled ? 'text-sky-200' : 'text-white/65'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-white">Bluetooth</span>
                    <span className="block text-[11px] text-white/75 truncate">
                      {hardware.bluetoothEnabled ? 'On · Visible' : 'Off'}
                    </span>
                  </span>
                </button>

                {/* Accessibility */}
                <button
                  type="button"
                  onClick={() => setSubView('accessibility')}
                  className="h-[66px] rounded-2xl tv-glass-tile flex items-center gap-3 px-4 text-left cursor-pointer tv-focusable"
                >
                  <Accessibility className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
                  <span className="text-sm font-semibold text-white">Accessibility</span>
                </button>

                {/* Manage Wi-Fi / Bluetooth pairing shortcut */}
                <button
                  type="button"
                  onClick={() => setSubView('bluetooth')}
                  className="h-[66px] rounded-2xl tv-glass-tile flex items-center gap-3 px-4 text-left cursor-pointer tv-focusable"
                >
                  <Settings className="w-4 h-4 text-white/85 shrink-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-white">Devices</span>
                    <span className="block text-[11px] text-white/70 truncate">
                      Remotes &amp; audio
                    </span>
                  </span>
                </button>
              </div>

              {/* Developer options notice card (matches reference) */}
              {hardware.developerOptionsEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onOpenFullSettings('system');
                  }}
                  className="mt-1 rounded-2xl tv-glass-tile px-4 py-3.5 flex items-center gap-3.5 text-left cursor-pointer tv-focusable"
                >
                  <span className="w-9 h-9 rounded-full bg-white/[0.12] inline-flex items-center justify-center shrink-0">
                    <Code2 className="w-4 h-4 text-white" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-white">
                      Developer options enabled
                    </span>
                    <span className="block text-[11px] text-white/70">
                      System · {storageFreeLabel} free of 8.50 GB
                    </span>
                  </span>
                </button>
              )}
            </>
          )}

          {/* TV Sub-views: Display, Sound, Bluetooth, Accessibility, All Settings */}
          {panelMode === 'tv' && subView && (
            <div className="flex flex-col gap-4">
              <button
                type="button"
                onClick={() => setSubView(null)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/85 hover:text-white self-start cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back to Quick Settings</span>
              </button>

              {(subView === 'display' || subView === 'all') && (
                <div className="rounded-2xl tv-glass-tile p-4 flex flex-col gap-3">
                  <h3 className="text-xs font-semibold text-white">Display &amp; Picture</h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PICTURE_MODES.map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onUpdateHardware({ pictureMode: mode })}
                        aria-pressed={hardware.pictureMode === mode}
                        className={`py-2 text-xs font-medium rounded-xl cursor-pointer transition-colors ${
                          hardware.pictureMode === mode
                            ? 'bg-white text-slate-950'
                            : 'bg-white/[0.08] text-white hover:bg-white/[0.16]'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 pt-1">
                    <Sun className="w-4 h-4 text-white/80 shrink-0" aria-hidden="true" />
                    <label htmlFor="qs-brightness" className="sr-only">
                      Panel brightness
                    </label>
                    <input
                      id="qs-brightness"
                      type="range"
                      min={15}
                      max={100}
                      value={hardware.brightness}
                      onChange={(e) => onUpdateHardware({ brightness: Number(e.target.value) })}
                      className="tv-slider flex-1"
                    />
                    <span className="text-xs text-white tabular-nums w-9 text-right">
                      {hardware.brightness}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-white/80">Warm Eye Comfort Tint</span>
                    <button
                      type="button"
                      onClick={() => onUpdateHardware({ eyeComfort: !hardware.eyeComfort })}
                      aria-pressed={hardware.eyeComfort}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                        hardware.eyeComfort
                          ? 'bg-amber-400/25 text-amber-100 border border-amber-300/50'
                          : 'bg-white/[0.1] text-white'
                      }`}
                    >
                      <Moon className="w-3 h-3" aria-hidden="true" />
                      <span>{hardware.eyeComfort ? 'On' : 'Off'}</span>
                    </button>
                  </div>
                </div>
              )}

              {(subView === 'sound' || subView === 'all') && (
                <div className="rounded-2xl tv-glass-tile p-4 flex flex-col gap-3">
                  <h3 className="text-xs font-semibold text-white">Sound &amp; Volume</h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    {SOUND_MODES.map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onUpdateHardware({ soundMode: mode })}
                        aria-pressed={hardware.soundMode === mode}
                        className={`py-2 text-xs font-medium rounded-xl cursor-pointer transition-colors ${
                          hardware.soundMode === mode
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
                      onClick={() => onUpdateHardware({ muted: !hardware.muted })}
                      aria-label={hardware.muted ? 'Unmute volume' : 'Mute volume'}
                      className="text-white cursor-pointer shrink-0"
                    >
                      {hardware.muted || hardware.volume === 0 ? (
                        <VolumeX className="w-4 h-4 text-amber-200" aria-hidden="true" />
                      ) : (
                        <Volume2 className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                    <label htmlFor="qs-volume" className="sr-only">
                      Volume level
                    </label>
                    <input
                      id="qs-volume"
                      type="range"
                      min={0}
                      max={100}
                      value={hardware.muted ? 0 : hardware.volume}
                      onChange={(e) =>
                        onUpdateHardware({ volume: Number(e.target.value), muted: false })
                      }
                      className="tv-slider flex-1"
                    />
                    <span className="text-xs text-white tabular-nums w-9 text-right">
                      {hardware.muted ? 'Mute' : `${hardware.volume}%`}
                    </span>
                  </div>
                </div>
              )}

              {(subView === 'bluetooth' || subView === 'all') && (
                <div className="rounded-2xl tv-glass-tile p-4 flex flex-col gap-3">
                  <h3 className="text-xs font-semibold text-white">Network &amp; Bluetooth</h3>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-white/85">Wi-Fi · {hardware.wifiNetworkName}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateHardware({ wifiEnabled: !hardware.wifiEnabled })}
                      className={`px-3 py-1 rounded-lg font-medium cursor-pointer ${
                        hardware.wifiEnabled ? 'bg-white text-slate-950' : 'bg-white/10 text-white'
                      }`}
                    >
                      {hardware.wifiEnabled ? 'On' : 'Off'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-white/85">
                      Bluetooth · {hardware.bluetoothDeviceName}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateHardware({ bluetoothEnabled: !hardware.bluetoothEnabled })
                      }
                      className={`px-3 py-1 rounded-lg font-medium cursor-pointer ${
                        hardware.bluetoothEnabled
                          ? 'bg-sky-300 text-slate-950'
                          : 'bg-white/10 text-white'
                      }`}
                    >
                      {hardware.bluetoothEnabled ? 'On' : 'Off'}
                    </button>
                  </div>
                </div>
              )}

              {(subView === 'accessibility' || subView === 'all') && (
                <div className="rounded-2xl tv-glass-tile p-4 flex flex-col gap-3">
                  <h3 className="text-xs font-semibold text-white">Accessibility</h3>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-white/85">High Contrast Glass</span>
                    <button
                      type="button"
                      onClick={() => onUpdateHardware({ highContrast: !hardware.highContrast })}
                      className={`px-3 py-1 rounded-lg font-medium cursor-pointer ${
                        hardware.highContrast ? 'bg-white text-slate-950' : 'bg-white/10 text-white'
                      }`}
                    >
                      {hardware.highContrast ? 'On' : 'Off'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-white/85">Larger Interface Text</span>
                    <button
                      type="button"
                      onClick={() => onUpdateHardware({ largeText: !hardware.largeText })}
                      className={`px-3 py-1 rounded-lg font-medium cursor-pointer ${
                        hardware.largeText ? 'bg-white text-slate-950' : 'bg-white/10 text-white'
                      }`}
                    >
                      {hardware.largeText ? 'On' : 'Off'}
                    </button>
                  </div>
                </div>
              )}

              {subView === 'all' && (
                <>
                  <div className="rounded-2xl tv-glass-tile p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">Sleep Timer</span>
                      {sleepRemaining && (
                        <span className="text-amber-200 font-medium tabular-nums">
                          {sleepRemaining}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-white/[0.06] rounded-xl">
                      {SLEEP_OPTIONS.map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => onSetSleepTimer(opt.value)}
                          className={`flex-1 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                            hardware.sleepTimerMinutes === opt.value
                              ? 'bg-white text-slate-950'
                              : 'text-white/80 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl tv-glass-tile p-4 flex flex-col gap-2">
                    <span className="text-xs font-semibold text-white">HDMI Input</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {inputs.slice(0, 4).map((port) => (
                        <button
                          key={port.id}
                          type="button"
                          onClick={() => onSelectInput(port.id)}
                          className={`text-left px-3 py-2 rounded-xl text-xs cursor-pointer ${
                            port.id === hardware.activeInputId
                              ? 'bg-white text-slate-950 font-semibold'
                              : 'bg-white/[0.08] text-white hover:bg-white/[0.16]'
                          }`}
                        >
                          <span className="block truncate">{port.deviceName}</span>
                          <span className="block text-[10px] opacity-75 truncate">
                            {port.portLabel}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Launcher Settings View */}
          {panelMode === 'launcher' && (
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onNavigateTab('wallpapers');
                }}
                className="flex items-center justify-between gap-3 w-full p-4 rounded-2xl tv-glass-tile text-left cursor-pointer tv-focusable"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-amber-300/25 text-amber-100 inline-flex items-center justify-center shrink-0">
                    <ImageIcon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-white">Wallpapers</span>
                    <span className="block text-xs text-white/75 truncate">
                      {wallpaperName} · 4K &amp; live video
                    </span>
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-white/70 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onOpenCustomize();
                }}
                className="flex items-center justify-between gap-3 w-full p-4 rounded-2xl tv-glass-tile text-left cursor-pointer tv-focusable"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-sky-300/25 text-sky-100 inline-flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-white">Customize</span>
                    <span className="block text-xs text-white/75 truncate">
                      {enabledWidgetCount} of {totalWidgetCount} Home widgets visible
                    </span>
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-white/70 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onToggleMotion}
                className="flex items-center justify-between gap-3 w-full p-4 rounded-2xl tv-glass-tile text-left cursor-pointer tv-focusable"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-white">Live Wallpaper Motion</span>
                  <span className="block text-xs text-white/75">
                    {motionEnabled ? 'Slow cinematic drift enabled' : 'Paused on current frame'}
                  </span>
                </span>
                <span
                  className={`px-3 py-1 rounded-lg text-xs font-semibold shrink-0 ${
                    motionEnabled ? 'bg-white text-slate-950' : 'bg-white/10 text-white'
                  }`}
                >
                  {motionEnabled ? 'On' : 'Off'}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onNavigateTab('inputs');
                  }}
                  className="p-3.5 rounded-2xl tv-glass-tile flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer tv-focusable"
                >
                  <Cable className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>All Inputs</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetDefaults();
                  }}
                  className="p-3.5 rounded-2xl tv-glass-tile flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer tv-focusable"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Reset Layout</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onToggleRemote();
                }}
                aria-pressed={remoteOpen}
                className="flex items-center justify-between gap-3 w-full p-4 rounded-2xl tv-glass-tile text-left cursor-pointer tv-focusable"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-amber-300/20 text-amber-100 inline-flex items-center justify-center shrink-0">
                    <Gamepad2 className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-white">On-screen TV Remote</span>
                    <span className="block text-xs text-white/75 truncate">
                      D-pad helper for 10-foot navigation (R)
                    </span>
                  </span>
                </span>
                <span
                  className={`px-3 py-1 rounded-lg text-xs font-semibold shrink-0 ${
                    remoteOpen ? 'bg-amber-300 text-slate-950' : 'bg-white/10 text-white'
                  }`}
                >
                  {remoteOpen ? 'On' : 'Off'}
                </span>
              </button>

              <PWAInstallButton variant="panel-row" />
            </div>
          )}

          {showHelp && (
            <div className="rounded-2xl bg-black/35 border border-white/15 p-3.5 text-xs text-white/85 leading-relaxed">
              Use the top bar to jump Home, start Screen Saver, or open Quick Settings. Press Escape to close panels or exit Screen Saver.
            </div>
          )}
        </div>

        {/* Footer matching reference photo */}
        <div className="px-6 py-4 flex items-center justify-between border-t border-white/[0.1]">
          <span className="text-xs font-semibold tracking-tight text-white/85">Google TV</span>
          <button
            type="button"
            onClick={() => setShowHelp((prev) => !prev)}
            aria-label="Toggle quick help"
            className="w-7 h-7 rounded-full hover:bg-white/15 text-white/80 hover:text-white inline-flex items-center justify-center cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </aside>
    </div>
  );
}
