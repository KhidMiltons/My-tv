export type DashboardTab = 'home' | 'apps' | 'wallpapers' | 'inputs' | 'settings';

export type SettingsSectionId =
  | 'channels'
  | 'display_sound'
  | 'network'
  | 'accounts'
  | 'privacy'
  | 'apps'
  | 'system'
  | 'accessibility'
  | 'remotes'
  | 'help';

export type WidgetId =
  | 'clock'
  | 'weather'
  | 'sleep_timer'
  | 'media'
  | 'tv_controls'
  | 'continue_watching'
  | 'inputs_smart'
  | 'watchlist';

export type WidgetSize = 'compact' | 'wide';

export interface WidgetConfig {
  id: WidgetId;
  title: string;
  description: string;
  enabled: boolean;
  size: WidgetSize;
}

export type AppCategory = 'Streaming' | 'Music' | 'Live' | 'Utilities';

export interface TvApp {
  id: string;
  name: string;
  category: AppCategory;
  subtitle: string;
  accent: string;
  glyph: string;
  url?: string;
  pinned: boolean;
  isCustom?: boolean;
  storageMb?: number;
  cacheMb?: number;
}

export type WallpaperKind = 'live-canvas' | 'photo-motion' | 'custom';

export type LiveCanvasStyle = 'aurora' | 'rain-bokeh' | 'nebula' | 'ember-waves';

export interface WallpaperItem {
  id: string;
  name: string;
  subtitle: string;
  kind: WallpaperKind;
  canvasStyle?: LiveCanvasStyle;
  imageUrl?: string;
  previewGradient: string;
}

export type MotionSpeed = 'slow' | 'normal' | 'brisk';

export interface WallpaperSettings {
  activeId: string;
  motionEnabled: boolean;
  speed: MotionSpeed;
  blur: number; // 0 to 16 px
  dimness: number; // 15 to 85 %
  particles: boolean;
  customImageUrl: string | null;
  customMediaType: 'image' | 'video';
  customName: string;
}

export type PictureMode = 'Cinema' | 'QLED Vivid' | 'Game 120Hz' | 'Sports';
export type SoundMode = 'Dolby Atmos' | 'Night' | 'Clear Voice' | 'Standard';
export type PowerMode = 'Low' | 'Moderate' | 'High';

export interface WifiNetworkItem {
  ssid: string;
  band: '5 GHz' | '2.4 GHz';
  secured: boolean;
  signalStrength: 'Excellent' | 'Strong' | 'Fair';
}

export interface TvChannelItem {
  id: string;
  number: string;
  name: string;
  type: 'Digital' | 'Free Stream';
  signal: 'HD' | '4K';
}

export interface TvHardwareState {
  pictureMode: PictureMode;
  soundMode: SoundMode;
  brightness: number;
  volume: number;
  muted: boolean;
  eyeComfort: boolean;
  wifiEnabled: boolean;
  wifiNetworkName: string;
  savedWifiNetworks: WifiNetworkItem[];
  bluetoothEnabled: boolean;
  bluetoothDeviceName: string;
  highContrast: boolean;
  largeText: boolean;
  closedCaptions: boolean;
  talkBackEnabled: boolean;
  developerOptionsEnabled: boolean;
  vrr120HzEnabled: boolean;
  earcEnabled: boolean;
  privacyLocation: boolean;
  privacyUsageDiagnostics: boolean;
  privacyMicEnabled: boolean;
  kidsModeEnabled: boolean;
  tvLanguage: string;
  keyboardLayout: string;
  powerMode: PowerMode;
  autoStandbyMinutes: number;
  autoDateTime: boolean;
  timezone: string;
  ambientTimeoutMinutes: number;
  sleepTimerMinutes: number | null; // selected duration
  sleepEndsAt: number | null; // epoch ms
  activeInputId: string;
}

export interface TvInputPort {
  id: string;
  portLabel: string;
  deviceName: string;
  spec: string;
  connected: boolean;
  recommendedPicture: PictureMode;
  kind: 'hdmi' | 'usb' | 'cast' | 'bluetooth';
}

export interface SmartSceneItem {
  id: string;
  label: string;
  detail: string;
  active: boolean;
}

export interface WatchItem {
  id: string;
  title: string;
  meta: string;
  appId: string;
  progress: number; // 0..100
  imageUrl: string;
  fallbackGradient: string;
  synopsis: string;
  dismissed?: boolean;
}

export interface WatchlistNote {
  id: string;
  text: string;
  done: boolean;
}

export interface CityWeather {
  id: string;
  city: string;
  region: string;
  tempC: number;
  feelsLikeC: number;
  condition: 'Clear' | 'Partly Cloudy' | 'Light Rain' | 'Misty' | 'Overcast';
  humidity: number;
  windKmh: number;
  hourly: { time: string; tempC: number; icon: 'sun' | 'cloud' | 'rain' | 'moon' }[];
}

export interface AmbientTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  baseFreqHz: number;
  accent: string;
}

export interface DashboardPreferences {
  widgets: WidgetConfig[];
  apps: TvApp[];
  wallpaper: WallpaperSettings;
  hardware: TvHardwareState;
  inputs: TvInputPort[];
  smartDevices: SmartSceneItem[];
  watchlist: WatchlistNote[];
  channels: TvChannelItem[];
  clock24h: boolean;
  tempUnit: 'C' | 'F';
  cityId: string;
  userGreetingName: string;
  dismissedMediaIds: string[];
}
