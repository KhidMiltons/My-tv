import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { ChevronRight } from 'lucide-react';
import {
  AMBIENT_TRACKS,
  CONTINUE_WATCHING_ITEMS,
  WALLPAPER_CATALOG,
} from './data/defaults';
import {
  DashboardPreferences,
  DashboardTab,
  SettingsSectionId,
  TvApp,
  TvHardwareState,
  TvInputPort,
  WallpaperItem,
  WallpaperSettings,
  WatchItem,
  WidgetId,
} from './types/dashboard';
import {
  STORAGE_KEY,
  cloneDefaults,
  computeTvStorageSummary,
  formatCountdown,
  formatStorageGb,
  hydratePreferences,
  reorderAppById,
  reorderWidget,
  toggleAppPinned,
  toggleWidgetEnabled,
  toggleWidgetSize,
} from './utils/dashboardState';
import { auth, signInWithGoogleAccount, signOutGoogleAccount } from './firebase';
import { loadCloudSettings, saveCloudUserAndSettings } from './services/userCloud';
import {
  WEB_APP_PACKAGE_MAP,
  getNativeTvStatus,
  isRunningInsideTvApk,
  launchNativeTvApp,
} from './utils/tvBridge';
import { ambientAudio } from './utils/ambientAudio';
import { LiveWallpaper } from './components/LiveWallpaper';
import { TopBar } from './components/TopBar';
import { AppsView } from './components/AppsView';
import { WallpapersView } from './components/WallpapersView';
import { InputsView } from './components/InputsView';
import { FullSettingsView } from './components/FullSettingsView';
import { StatusSettingsPanel } from './components/StatusSettingsPanel';
import { CustomizeDrawer } from './components/CustomizeDrawer';
import {
  AccountModal,
  AmbientModeOverlay,
  AppLaunchOverlay,
  MediaPreviewModal,
} from './components/Overlays';
import { ClockWidget } from './components/widgets/ClockWidget';
import { WeatherWidget } from './components/widgets/WeatherWidget';
import { ContinueWatchingWidget } from './components/widgets/ContinueWatchingWidget';
import { TvControlsWidget } from './components/widgets/TvControlsWidget';
import { MediaWidget } from './components/widgets/MediaWidget';
import { InputsSmartWidget } from './components/widgets/InputsSmartWidget';
import { WatchlistWidget } from './components/widgets/WatchlistWidget';
import { SleepTimerWidget } from './components/widgets/SleepTimerWidget';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TvRemoteOverlay } from './components/TvRemoteOverlay';

export default function App() {
  const [prefs, setPrefs] = useState<DashboardPreferences>(() => {
    try {
      return hydratePreferences(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      return cloneDefaults();
    }
  });

  const [activeTab, setActiveTab] = useState<DashboardTab>('home');
  const [settingsSection, setSettingsSection] = useState<SettingsSectionId>('channels');
  const [statusOpen, setStatusOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [remoteOpen, setRemoteOpen] = useState(false);
  const [ambientMode, setAmbientMode] = useState(false);
  const [launchingApp, setLaunchingApp] = useState<TvApp | null>(null);
  const [previewItem, setPreviewItem] = useState<WatchItem | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  // Firebase Auth & Cloud Sync state
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const skipNextAutoSyncRef = useRef(true);

  // Track uploaded blob URLs so we revoke them cleanly on replacement/unmount
  const lastBlobUrlRef = useRef<string | null>(null);

  // Ambient player state
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(42);

  // Subtle transient notice for actions
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
  };

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(id);
  }, [notice]);

  useEffect(() => {
    return () => {
      if (lastBlobUrlRef.current) {
        URL.revokeObjectURL(lastBlobUrlRef.current);
      }
    };
  }, []);

  // Persist dashboard preferences cleanly to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Storage quota exceeded (e.g., very large image)
    }
  }, [prefs]);

  // Subscribe to Firebase Google Auth state & hydrate synced settings once on sign-in
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      if (!user) {
        setSyncStatus(null);
        return;
      }
      try {
        const cloud = await loadCloudSettings(user);
        if (cloud) {
          skipNextAutoSyncRef.current = true;
          setPrefs((prev) => ({
            ...prev,
            userGreetingName: cloud.greetingName ?? prev.userGreetingName,
            clock24h: cloud.clock24h ?? prev.clock24h,
            tempUnit: cloud.tempUnit ?? prev.tempUnit,
            cityId: cloud.cityId ?? prev.cityId,
            wallpaper: {
              ...prev.wallpaper,
              activeId: cloud.wallpaperId ?? prev.wallpaper.activeId,
            },
            hardware: {
              ...prev.hardware,
              pictureMode: cloud.pictureMode ?? prev.hardware.pictureMode,
              soundMode: cloud.soundMode ?? prev.hardware.soundMode,
              brightness: cloud.brightness ?? prev.hardware.brightness,
              volume: cloud.volume ?? prev.hardware.volume,
              muted: cloud.muted ?? prev.hardware.muted,
              eyeComfort: cloud.eyeComfort ?? prev.hardware.eyeComfort,
              wifiEnabled: cloud.wifiEnabled ?? prev.hardware.wifiEnabled,
              wifiNetworkName: cloud.wifiNetworkName ?? prev.hardware.wifiNetworkName,
              bluetoothEnabled: cloud.bluetoothEnabled ?? prev.hardware.bluetoothEnabled,
              bluetoothDeviceName: cloud.bluetoothDeviceName ?? prev.hardware.bluetoothDeviceName,
              highContrast: cloud.highContrast ?? prev.hardware.highContrast,
              largeText: cloud.largeText ?? prev.hardware.largeText,
              tvLanguage: cloud.tvLanguage ?? prev.hardware.tvLanguage,
              keyboardLayout: cloud.keyboardLayout ?? prev.hardware.keyboardLayout,
              powerMode: cloud.powerMode ?? prev.hardware.powerMode,
              autoStandbyMinutes: cloud.autoStandbyMinutes ?? prev.hardware.autoStandbyMinutes,
              developerOptionsEnabled:
                cloud.developerOptionsEnabled ?? prev.hardware.developerOptionsEnabled,
              vrr120HzEnabled: cloud.vrr120HzEnabled ?? prev.hardware.vrr120HzEnabled,
              earcEnabled: cloud.earcEnabled ?? prev.hardware.earcEnabled,
              privacyLocation: cloud.privacyLocation ?? prev.hardware.privacyLocation,
              privacyUsageDiagnostics:
                cloud.privacyUsageDiagnostics ?? prev.hardware.privacyUsageDiagnostics,
              privacyMicEnabled: cloud.privacyMicEnabled ?? prev.hardware.privacyMicEnabled,
              closedCaptions: cloud.closedCaptions ?? prev.hardware.closedCaptions,
              talkBackEnabled: cloud.talkBackEnabled ?? prev.hardware.talkBackEnabled,
            },
          }));
          setSyncStatus('Cloud settings loaded');
        } else {
          setSyncStatus('Ready to sync');
        }
      } catch {
        setSyncStatus('Sync paused');
      }
    });
    return unsubscribe;
  }, []);

  // Debounced cloud save when signed in (never writes on every keystroke/slider tick)
  useEffect(() => {
    if (!authReady || !currentUser || !currentUser.emailVerified) return;
    if (skipNextAutoSyncRef.current) {
      skipNextAutoSyncRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      void saveCloudUserAndSettings(currentUser, prefs)
        .then(() => setSyncStatus('Synced just now'))
        .catch(() => setSyncStatus('Sync failed'));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [authReady, currentUser, prefs]);

  // Live clock & sleep countdown tick
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Sync real Wi-Fi & Bluetooth status when running inside the Android TV launcher APK
  useEffect(() => {
    if (!isRunningInsideTvApk()) return;
    const syncNativeStatus = () => {
      const status = getNativeTvStatus();
      if (!status) return;
      setPrefs((prev) => ({
        ...prev,
        hardware: {
          ...prev.hardware,
          wifiEnabled: status.wifiEnabled,
          wifiNetworkName: status.wifiSsid ?? prev.hardware.wifiNetworkName,
          bluetoothEnabled: status.bluetoothEnabled,
        },
      }));
    };
    syncNativeStatus();
    window.addEventListener('tcl-tv-status-refresh', syncNativeStatus);
    return () => window.removeEventListener('tcl-tv-status-refresh', syncNativeStatus);
  }, []);

  // Sleep timer completion check
  useEffect(() => {
    if (!prefs.hardware.sleepEndsAt) return;
    if (now.getTime() >= prefs.hardware.sleepEndsAt) {
      setAmbientMode(true);
      setIsPlaying(false);
      ambientAudio.stop();
      setPrefs((prev) => ({
        ...prev,
        hardware: { ...prev.hardware, sleepTimerMinutes: null, sleepEndsAt: null },
      }));
      showNotice('Sleep timer ended · Entered Screen Saver');
    }
  }, [now, prefs.hardware.sleepEndsAt]);

  // Ambient media playback progress timer
  useEffect(() => {
    if (!isPlaying) return;
    const track = AMBIENT_TRACKS[trackIndex] ?? AMBIENT_TRACKS[0];
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= track.durationSec) {
          setTrackIndex((idx) => (idx + 1) % AMBIENT_TRACKS.length);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, trackIndex]);

  // Sync Web Audio synthesizer with track/play/volume state
  useEffect(() => {
    const track = AMBIENT_TRACKS[trackIndex] ?? AMBIENT_TRACKS[0];
    if (isPlaying) {
      ambientAudio.start(track.baseFreqHz, prefs.hardware.volume, prefs.hardware.muted);
    } else {
      ambientAudio.stop();
    }
    return () => {
      ambientAudio.stop();
    };
  }, [isPlaying, trackIndex]);

  useEffect(() => {
    if (isPlaying) {
      ambientAudio.updateVolume(prefs.hardware.volume, prefs.hardware.muted);
    }
  }, [prefs.hardware.volume, prefs.hardware.muted, isPlaying]);

  // Keyboard shortcuts for TV remote comfort (Escape closes overlays/panels, R toggles remote helper)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (launchingApp) setLaunchingApp(null);
        else if (previewItem) setPreviewItem(null);
        else if (accountOpen) setAccountOpen(false);
        else if (customizeOpen) setCustomizeOpen(false);
        else if (statusOpen) setStatusOpen(false);
        else if (ambientMode) setAmbientMode(false);
      } else if (!isTyping && (e.key === 'r' || e.key === 'R') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setRemoteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [launchingApp, previewItem, accountOpen, customizeOpen, statusOpen, ambientMode]);

  const activeWallpaper: WallpaperItem = useMemo(() => {
    if (prefs.wallpaper.activeId === 'custom-upload' && prefs.wallpaper.customImageUrl) {
      return {
        id: 'custom-upload',
        name: prefs.wallpaper.customName || 'Custom Wallpaper',
        subtitle:
          prefs.wallpaper.customMediaType === 'video'
            ? 'Uploaded live video wallpaper'
            : 'Uploaded background image',
        kind: 'custom',
        imageUrl: prefs.wallpaper.customImageUrl,
        previewGradient: 'linear-gradient(160deg, #090b10 0%, #151923 100%)',
      };
    }
    return (
      WALLPAPER_CATALOG.find((w) => w.id === prefs.wallpaper.activeId) ?? WALLPAPER_CATALOG[0]
    );
  }, [
    prefs.wallpaper.activeId,
    prefs.wallpaper.customImageUrl,
    prefs.wallpaper.customMediaType,
    prefs.wallpaper.customName,
  ]);

  const activeInput =
    prefs.inputs.find((i) => i.id === prefs.hardware.activeInputId) ?? prefs.inputs[0];

  const sleepRemaining = useMemo(() => {
    if (!prefs.hardware.sleepEndsAt) return null;
    const diff = prefs.hardware.sleepEndsAt - now.getTime();
    if (diff <= 0) return null;
    return formatCountdown(diff);
  }, [prefs.hardware.sleepEndsAt, now]);

  const visibleContinueWatching = useMemo(
    () => CONTINUE_WATCHING_ITEMS.filter((item) => !prefs.dismissedMediaIds.includes(item.id)),
    [prefs.dismissedMediaIds],
  );

  // Preference mutation helpers
  const updateWallpaper = (patch: Partial<WallpaperSettings>) => {
    setPrefs((prev) => ({
      ...prev,
      wallpaper: { ...prev.wallpaper, ...patch },
    }));
  };

  const updateHardware = (patch: Partial<TvHardwareState>) => {
    setPrefs((prev) => ({
      ...prev,
      hardware: { ...prev.hardware, ...patch },
    }));
  };

  const setSleepTimer = (minutes: number | null) => {
    updateHardware({
      sleepTimerMinutes: minutes,
      sleepEndsAt: minutes ? Date.now() + minutes * 60_000 : null,
    });
    showNotice(minutes ? `Sleep timer set for ${minutes} min` : 'Sleep timer cleared');
  };

  const extendSleepTimer = (extraMinutes: number) => {
    setPrefs((prev) => {
      const nowMs = Date.now();
      const baseEnd =
        prev.hardware.sleepEndsAt && prev.hardware.sleepEndsAt > nowMs
          ? prev.hardware.sleepEndsAt
          : nowMs;
      const nextEnd = baseEnd + extraMinutes * 60_000;
      const nextMinutes = Math.max(extraMinutes, Math.ceil((nextEnd - nowMs) / 60_000));
      return {
        ...prev,
        hardware: {
          ...prev.hardware,
          sleepTimerMinutes: nextMinutes,
          sleepEndsAt: nextEnd,
        },
      };
    });
    showNotice(`Extended sleep timer by +${extraMinutes} min`);
  };

  const selectInput = (inputId: string) => {
    const port = prefs.inputs.find((p) => p.id === inputId);
    if (!port) return;
    setPrefs((prev) => ({
      ...prev,
      hardware: {
        ...prev.hardware,
        activeInputId: port.id,
        pictureMode: port.recommendedPicture,
      },
    }));
    showNotice(`Switched to ${port.deviceName} (${port.portLabel})`);
  };

  const updateInputPort = (id: string, patch: Partial<TvInputPort>) => {
    setPrefs((prev) => ({
      ...prev,
      inputs: prev.inputs.map((port) => (port.id === id ? { ...port, ...patch } : port)),
    }));
  };

  const handleOpenFullSettings = (section: SettingsSectionId) => {
    setSettingsSection(section);
    setActiveTab('settings');
  };

  const handleSignInGoogle = async () => {
    setAuthBusy(true);
    try {
      const user = await signInWithGoogleAccount();
      setCurrentUser(user);
      await saveCloudUserAndSettings(user, prefs);
      setSyncStatus('Synced just now');
      showNotice(`Signed in as ${user.displayName || user.email}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sign-in cancelled';
      if (!message.includes('popup-closed-by-user')) {
        showNotice('Could not complete Google Sign-In. Check popup permissions.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOutGoogle = async () => {
    setAuthBusy(true);
    try {
      await signOutGoogleAccount();
      setCurrentUser(null);
      setSyncStatus(null);
      showNotice('Signed out of Google Account');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSyncCloudNow = async () => {
    if (!currentUser) return;
    setAuthBusy(true);
    try {
      await saveCloudUserAndSettings(currentUser, prefs);
      setSyncStatus('Synced just now');
      showNotice('Settings synced to your Google account');
    } catch {
      setSyncStatus('Sync failed');
      showNotice('Could not sync settings right now');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleClearAppCache = (appId: string) => {
    const app = prefs.apps.find((a) => a.id === appId);
    const freed = app?.cacheMb ?? 18;
    setPrefs((prev) => ({
      ...prev,
      apps: prev.apps.map((a) => (a.id === appId ? { ...a, cacheMb: 0 } : a)),
    }));
    showNotice(`Cleared ${freed} MB cache for ${app?.name ?? 'app'}`);
  };

  const handleClearAllCache = () => {
    const summary = computeTvStorageSummary(prefs.apps);
    if (summary.cacheMb === 0) return;
    setPrefs((prev) => ({
      ...prev,
      apps: prev.apps.map((a) => ({ ...a, cacheMb: 0 })),
    }));
    showNotice(`Freed ${formatStorageGb(summary.cacheMb)} cached data`);
  };

  const renderWidget = (id: WidgetId) => {
    switch (id) {
      case 'clock':
        return (
          <ClockWidget
            now={now}
            use24Hour={prefs.clock24h}
            greetingName={prefs.userGreetingName}
            wallpaperName={activeWallpaper.name}
            activeInputLabel={activeInput?.portLabel ?? 'HDMI 1'}
            pictureMode={prefs.hardware.pictureMode}
            sleepRemaining={sleepRemaining}
            onToggle24h={() => setPrefs((prev) => ({ ...prev, clock24h: !prev.clock24h }))}
          />
        );
      case 'weather':
        return (
          <WeatherWidget
            cityId={prefs.cityId}
            unit={prefs.tempUnit}
            onChangeCity={(cityId) => setPrefs((prev) => ({ ...prev, cityId }))}
            onToggleUnit={() =>
              setPrefs((prev) => ({ ...prev, tempUnit: prev.tempUnit === 'C' ? 'F' : 'C' }))
            }
          />
        );
      case 'sleep_timer':
        return (
          <SleepTimerWidget
            now={now}
            use24Hour={prefs.clock24h}
            sleepTimerMinutes={prefs.hardware.sleepTimerMinutes}
            sleepEndsAt={prefs.hardware.sleepEndsAt}
            onSetSleepTimer={setSleepTimer}
            onExtendSleepTimer={extendSleepTimer}
          />
        );
      case 'continue_watching':
        return (
          <ContinueWatchingWidget
            items={visibleContinueWatching}
            hasDismissed={prefs.dismissedMediaIds.length > 0}
            onResume={(item) => setPreviewItem(item)}
            onDismiss={(mediaId) =>
              setPrefs((prev) => ({
                ...prev,
                dismissedMediaIds: [...prev.dismissedMediaIds, mediaId],
              }))
            }
            onRestoreAll={() => setPrefs((prev) => ({ ...prev, dismissedMediaIds: [] }))}
          />
        );
      case 'tv_controls':
        return (
          <TvControlsWidget
            hardware={prefs.hardware}
            sleepRemaining={sleepRemaining}
            onUpdate={updateHardware}
            onSetSleepTimer={setSleepTimer}
          />
        );
      case 'media':
        return (
          <MediaWidget
            trackIndex={trackIndex}
            isPlaying={isPlaying}
            elapsedSec={elapsedSec}
            onTogglePlay={() => setIsPlaying((prev) => !prev)}
            onPrev={() => {
              setTrackIndex((idx) => (idx - 1 + AMBIENT_TRACKS.length) % AMBIENT_TRACKS.length);
              setElapsedSec(0);
            }}
            onNext={() => {
              setTrackIndex((idx) => (idx + 1) % AMBIENT_TRACKS.length);
              setElapsedSec(0);
            }}
            onSeek={(sec) => setElapsedSec(sec)}
          />
        );
      case 'inputs_smart':
        return (
          <InputsSmartWidget
            inputs={prefs.inputs}
            activeInputId={prefs.hardware.activeInputId}
            smartDevices={prefs.smartDevices}
            onSelectInput={selectInput}
            onToggleSmartDevice={(deviceId) =>
              setPrefs((prev) => ({
                ...prev,
                smartDevices: prev.smartDevices.map((d) =>
                  d.id === deviceId ? { ...d, active: !d.active } : d,
                ),
              }))
            }
            onManageInputs={() => setActiveTab('inputs')}
          />
        );
      case 'watchlist':
        return (
          <WatchlistWidget
            items={prefs.watchlist}
            onAdd={(text) =>
              setPrefs((prev) => ({
                ...prev,
                watchlist: [
                  { id: `wl-${Date.now()}`, text, done: false },
                  ...prev.watchlist,
                ],
              }))
            }
            onToggle={(itemId) =>
              setPrefs((prev) => ({
                ...prev,
                watchlist: prev.watchlist.map((item) =>
                  item.id === itemId ? { ...item, done: !item.done } : item,
                ),
              }))
            }
            onDelete={(itemId) =>
              setPrefs((prev) => ({
                ...prev,
                watchlist: prev.watchlist.filter((item) => item.id !== itemId),
              }))
            }
          />
        );
    }
  };

  const enabledWidgets = prefs.widgets.filter((w) => w.enabled);
  const pinnedAppsPreview = prefs.apps.filter((a) => a.pinned).slice(0, 4);
  const storageSummary = useMemo(() => computeTvStorageSummary(prefs.apps), [prefs.apps]);

  return (
    <div
      className={`relative min-h-screen flex flex-col text-[#F1F3F7] ${
        prefs.hardware.highContrast ? 'tv-high-contrast' : ''
      } ${prefs.hardware.largeText ? 'tv-large-text' : ''}`}
    >
      <LiveWallpaper
        wallpaper={activeWallpaper}
        settings={prefs.wallpaper}
        tvBrightness={prefs.hardware.brightness}
        eyeComfort={prefs.hardware.eyeComfort}
      />

      {!ambientMode && (
        <>
          <TopBar
            activeTab={activeTab}
            statusOpen={statusOpen}
            remoteOpen={remoteOpen}
            now={now}
            use24Hour={prefs.clock24h}
            wifiEnabled={prefs.hardware.wifiEnabled}
            bluetoothEnabled={prefs.hardware.bluetoothEnabled}
            userPhotoUrl={currentUser?.photoURL}
            onOpenAccount={() => setAccountOpen(true)}
            onSelectTab={setActiveTab}
            onEnterScreensaver={() => setAmbientMode(true)}
            onOpenStatusSettings={() => setStatusOpen(true)}
            onToggleRemote={() => setRemoteOpen((prev) => !prev)}
          />

          <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-6 flex flex-col gap-5">
            {activeTab === 'home' && (
              <div className="flex-1 flex flex-col justify-end gap-5 pt-16 sm:pt-32 lg:pt-44 pb-4">
                {enabledWidgets.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 items-stretch">
                    {enabledWidgets.map((widget) => (
                      <div
                        key={widget.id}
                        className={
                          widget.size === 'wide' ? 'md:col-span-2 lg:col-span-2' : 'col-span-1'
                        }
                      >
                        {renderWidget(widget.id)}
                      </div>
                    ))}
                  </div>
                )}

                {/* Decluttered single button bar to open Apps with iOS-style folder squircle */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab('apps')}
                    className="group tv-surface hover:bg-white/[0.12] rounded-2xl pl-3.5 pr-5 py-3 inline-flex items-center gap-3.5 cursor-pointer tv-focusable transition-colors"
                  >
                    <span
                      className="w-11 h-11 ios-squircle bg-white/[0.16] border border-white/[0.34] p-1.5 grid grid-cols-2 gap-1 shrink-0 backdrop-blur-md"
                      aria-hidden="true"
                    >
                      {(pinnedAppsPreview.length > 0 ? pinnedAppsPreview : prefs.apps.slice(0, 4)).map(
                        (app) => (
                          <span
                            key={app.id}
                            className="rounded-[26%] w-full h-full flex items-center justify-center relative overflow-hidden shadow-xs"
                            style={{
                              background: `linear-gradient(160deg, ${app.accent} 0%, ${app.accent}CC 100%)`,
                            }}
                          >
                            <span
                              className="absolute inset-0"
                              style={{
                                background:
                                  'linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 55%)',
                              }}
                            />
                          </span>
                        ),
                      )}
                    </span>
                    <span className="text-left">
                      <span className="block text-sm font-semibold text-white">Apps</span>
                      <span className="block text-xs text-white/75">
                        Open all {prefs.apps.length} apps &amp; shortcuts
                      </span>
                    </span>
                    <ChevronRight
                      className="w-4 h-4 text-white/80 transition-transform duration-150 group-hover:translate-x-0.5 shrink-0 ml-1"
                      aria-hidden="true"
                    />
                  </button>

                  <PWAInstallButton variant="home-tile" />
                </div>
              </div>
            )}

            {activeTab === 'apps' && (
              <AppsView
                apps={prefs.apps}
                onLaunchApp={(app) => {
                  const pkg = WEB_APP_PACKAGE_MAP[app.id];
                  if (pkg && isRunningInsideTvApk() && launchNativeTvApp(pkg)) {
                    showNotice(`Launched ${app.name}`);
                    return;
                  }
                  setLaunchingApp(app);
                }}
                onTogglePin={(appId) =>
                  setPrefs((prev) => ({ ...prev, apps: toggleAppPinned(prev.apps, appId) }))
                }
                onMoveApp={(appId, direction) =>
                  setPrefs((prev) => ({
                    ...prev,
                    apps: reorderAppById(prev.apps, appId, direction),
                  }))
                }
                onAddApp={(newApp) => {
                  setPrefs((prev) => ({ ...prev, apps: [...prev.apps, newApp] }));
                  showNotice(`Added ${newApp.name}`);
                }}
                onDeleteApp={(appId) =>
                  setPrefs((prev) => ({
                    ...prev,
                    apps: prev.apps.filter((a) => a.id !== appId),
                  }))
                }
              />
            )}

            {activeTab === 'wallpapers' && (
              <WallpapersView
                catalog={WALLPAPER_CATALOG}
                settings={prefs.wallpaper}
                onSelectWallpaper={(id) => {
                  updateWallpaper({ activeId: id });
                  const match = WALLPAPER_CATALOG.find((w) => w.id === id);
                  showNotice(`Wallpaper set to ${match?.name ?? prefs.wallpaper.customName}`);
                }}
                onUpdateSettings={updateWallpaper}
                onUploadCustom={(url, fileName, mediaType) => {
                  if (lastBlobUrlRef.current && lastBlobUrlRef.current !== url) {
                    URL.revokeObjectURL(lastBlobUrlRef.current);
                    lastBlobUrlRef.current = null;
                  }
                  if (mediaType === 'video' && url.startsWith('blob:')) {
                    lastBlobUrlRef.current = url;
                  }
                  updateWallpaper({
                    activeId: 'custom-upload',
                    customImageUrl: url,
                    customMediaType: mediaType,
                    customName: fileName || 'Custom Wallpaper',
                  });
                  showNotice(
                    mediaType === 'video'
                      ? `Live video set: ${fileName}`
                      : `Wallpaper set: ${fileName}`,
                  );
                }}
                onEnterAmbient={() => setAmbientMode(true)}
              />
            )}

            {activeTab === 'inputs' && (
              <InputsView
                inputs={prefs.inputs}
                activeInputId={prefs.hardware.activeInputId}
                onSelectInput={selectInput}
                onUpdateInput={updateInputPort}
              />
            )}

            {activeTab === 'settings' && (
              <FullSettingsView
                key={settingsSection}
                initialSection={settingsSection}
                prefs={prefs}
                user={currentUser}
                authBusy={authBusy}
                syncStatus={syncStatus}
                onBackHome={() => setActiveTab('home')}
                onUpdateHardware={updateHardware}
                onUpdatePrefs={(patch) => setPrefs((prev) => ({ ...prev, ...patch }))}
                onSelectInput={selectInput}
                onManageInputs={() => setActiveTab('inputs')}
                onManageApps={() => setActiveTab('apps')}
                onLaunchApp={(app) => setLaunchingApp(app)}
                onClearAppCache={handleClearAppCache}
                onClearAllCache={handleClearAllCache}
                onDeleteCustomApp={(appId) => {
                  setPrefs((prev) => ({
                    ...prev,
                    apps: prev.apps.filter((a) => a.id !== appId),
                  }));
                  showNotice('App uninstalled · Storage freed');
                }}
                onEnterScreensaver={() => setAmbientMode(true)}
                onOpenWallpapers={() => setActiveTab('wallpapers')}
                onOpenCustomize={() => setCustomizeOpen(true)}
                onSignInGoogle={() => void handleSignInGoogle()}
                onSignOutGoogle={() => void handleSignOutGoogle()}
                onSyncCloudNow={() => void handleSyncCloudNow()}
                onResetDefaults={() => {
                  setPrefs(cloneDefaults());
                  showNotice('Dashboard reset to defaults');
                }}
                onNotice={showNotice}
              />
            )}
          </main>
        </>
      )}

      {ambientMode && (
        <AmbientModeOverlay
          now={now}
          use24Hour={prefs.clock24h}
          wallpaperName={activeWallpaper.name}
          onExit={() => setAmbientMode(false)}
        />
      )}

      <StatusSettingsPanel
        open={statusOpen}
        now={now}
        use24Hour={prefs.clock24h}
        greetingName={prefs.userGreetingName}
        hardware={prefs.hardware}
        inputs={prefs.inputs}
        wallpaperName={activeWallpaper.name}
        motionEnabled={prefs.wallpaper.motionEnabled}
        sleepRemaining={sleepRemaining}
        enabledWidgetCount={enabledWidgets.length}
        totalWidgetCount={prefs.widgets.length}
        onClose={() => setStatusOpen(false)}
        onUpdateHardware={updateHardware}
        onSetSleepTimer={setSleepTimer}
        onToggleMotion={() => updateWallpaper({ motionEnabled: !prefs.wallpaper.motionEnabled })}
        onSelectInput={selectInput}
        onNavigateTab={setActiveTab}
        onEnterScreensaver={() => setAmbientMode(true)}
        onOpenAccount={() => setAccountOpen(true)}
        onOpenCustomize={() => setCustomizeOpen(true)}
        onOpenFullSettings={handleOpenFullSettings}
        userPhotoUrl={currentUser?.photoURL}
        storageFreeLabel={formatStorageGb(storageSummary.freeMb)}
        remoteOpen={remoteOpen}
        onToggleRemote={() => setRemoteOpen((prev) => !prev)}
        onResetDefaults={() => {
          setPrefs(cloneDefaults());
          showNotice('Dashboard reset to defaults');
        }}
      />

      <CustomizeDrawer
        open={customizeOpen}
        widgets={prefs.widgets}
        wallpaperCatalog={WALLPAPER_CATALOG}
        wallpaperSettings={prefs.wallpaper}
        greetingName={prefs.userGreetingName}
        onClose={() => setCustomizeOpen(false)}
        onToggleWidget={(id) =>
          setPrefs((prev) => ({ ...prev, widgets: toggleWidgetEnabled(prev.widgets, id) }))
        }
        onMoveWidget={(id, direction) =>
          setPrefs((prev) => ({
            ...prev,
            widgets: reorderWidget(prev.widgets, id, direction),
          }))
        }
        onToggleWidgetSize={(id) =>
          setPrefs((prev) => ({ ...prev, widgets: toggleWidgetSize(prev.widgets, id) }))
        }
        onSelectWallpaper={(id) => updateWallpaper({ activeId: id })}
        onUpdateWallpaper={updateWallpaper}
        onChangeGreetingName={(name) =>
          setPrefs((prev) => ({ ...prev, userGreetingName: name }))
        }
        onResetDefaults={() => {
          setPrefs(cloneDefaults());
          showNotice('Dashboard reset to defaults');
        }}
      />

      <AccountModal
        open={accountOpen}
        greetingName={prefs.userGreetingName}
        user={currentUser}
        authBusy={authBusy}
        syncStatus={syncStatus}
        onChangeName={(name) => setPrefs((prev) => ({ ...prev, userGreetingName: name }))}
        onSignInGoogle={() => void handleSignInGoogle()}
        onSignOutGoogle={() => void handleSignOutGoogle()}
        onSyncCloudNow={() => void handleSyncCloudNow()}
        onOpenAccountsSettings={() => handleOpenFullSettings('accounts')}
        onClose={() => setAccountOpen(false)}
      />

      <AppLaunchOverlay app={launchingApp} onClose={() => setLaunchingApp(null)} />

      <MediaPreviewModal
        item={previewItem}
        app={previewItem ? prefs.apps.find((a) => a.id === previewItem.appId) : undefined}
        onClose={() => setPreviewItem(null)}
        onLaunch={(app) => setLaunchingApp(app)}
      />

      {notice && !ambientMode && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-xl tv-surface-strong text-xs font-medium text-white shadow-xl pointer-events-none"
        >
          {notice}
        </div>
      )}

      <OfflineIndicator />

      <TvRemoteOverlay
        open={remoteOpen}
        volume={prefs.hardware.volume}
        muted={prefs.hardware.muted}
        onClose={() => setRemoteOpen(false)}
        onBack={() => {
          if (launchingApp) setLaunchingApp(null);
          else if (previewItem) setPreviewItem(null);
          else if (accountOpen) setAccountOpen(false);
          else if (customizeOpen) setCustomizeOpen(false);
          else if (statusOpen) setStatusOpen(false);
          else if (ambientMode) setAmbientMode(false);
          else if (activeTab !== 'home') setActiveTab('home');
        }}
        onHome={() => {
          setLaunchingApp(null);
          setPreviewItem(null);
          setAccountOpen(false);
          setCustomizeOpen(false);
          setStatusOpen(false);
          setAmbientMode(false);
          setActiveTab('home');
        }}
        onOpenQuickSettings={() => {
          setAmbientMode(false);
          setStatusOpen((prev) => !prev);
        }}
        onToggleScreensaver={() => {
          setStatusOpen(false);
          setAmbientMode((prev) => !prev);
        }}
        onVolumeChange={(delta) => {
          const next = Math.max(0, Math.min(100, prefs.hardware.volume + delta));
          updateHardware({ volume: next, muted: false });
          showNotice(`Volume ${next}%`);
        }}
        onToggleMute={() => {
          const nextMuted = !prefs.hardware.muted;
          updateHardware({ muted: nextMuted });
          showNotice(nextMuted ? 'Muted' : `Volume ${prefs.hardware.volume}%`);
        }}
      />
    </div>
  );
}
