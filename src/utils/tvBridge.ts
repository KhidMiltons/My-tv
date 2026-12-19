export type AndroidSettingsTarget =
  | 'all'
  | 'wifi'
  | 'bluetooth'
  | 'display'
  | 'sound'
  | 'storage'
  | 'apps'
  | 'accounts'
  | 'privacy'
  | 'accessibility'
  | 'language'
  | 'datetime'
  | 'keyboard'
  | 'about'
  | 'inputs';

export interface NativeTvStatus {
  wifiEnabled: boolean;
  wifiSsid?: string;
  bluetoothEnabled: boolean;
  totalStorageMb: number;
  freeStorageMb: number;
  deviceModel?: string;
}

export interface NativeTvApp {
  packageName: string;
  label: string;
}

interface TclTvBridgeApi {
  getDeviceStatus?: () => string;
  openSystemSettings?: (target: string) => boolean;
  launchApp?: (packageName: string) => boolean;
  getInstalledApps?: () => string;
  openUrlInSystemBrowser?: (url: string) => boolean;
}

declare global {
  interface Window {
    TclTvBridge?: TclTvBridgeApi;
  }
}

export function isRunningInsideTvApk(): boolean {
  return typeof window !== 'undefined' && Boolean(window.TclTvBridge);
}

export function getNativeTvStatus(): NativeTvStatus | null {
  try {
    const raw = window.TclTvBridge?.getDeviceStatus?.();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<NativeTvStatus>;
    if (typeof parsed.wifiEnabled !== 'boolean' || typeof parsed.bluetoothEnabled !== 'boolean') {
      return null;
    }
    return {
      wifiEnabled: parsed.wifiEnabled,
      wifiSsid: typeof parsed.wifiSsid === 'string' && parsed.wifiSsid ? parsed.wifiSsid : undefined,
      bluetoothEnabled: parsed.bluetoothEnabled,
      totalStorageMb:
        typeof parsed.totalStorageMb === 'number' && parsed.totalStorageMb > 0
          ? parsed.totalStorageMb
          : 8500,
      freeStorageMb:
        typeof parsed.freeStorageMb === 'number' && parsed.freeStorageMb >= 0
          ? parsed.freeStorageMb
          : 0,
      deviceModel: typeof parsed.deviceModel === 'string' ? parsed.deviceModel : undefined,
    };
  } catch {
    return null;
  }
}

export function openNativeSystemSettings(target: AndroidSettingsTarget): boolean {
  try {
    return Boolean(window.TclTvBridge?.openSystemSettings?.(target));
  } catch {
    return false;
  }
}

export function launchNativeTvApp(packageName: string): boolean {
  try {
    return Boolean(window.TclTvBridge?.launchApp?.(packageName));
  } catch {
    return false;
  }
}

export function getNativeInstalledApps(): NativeTvApp[] {
  try {
    const raw = window.TclTvBridge?.getInstalledApps?.();
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is NativeTvApp =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as NativeTvApp).packageName === 'string' &&
        typeof (item as NativeTvApp).label === 'string',
    );
  } catch {
    return [];
  }
}

export const WEB_APP_PACKAGE_MAP: Record<string, string> = {
  netflix: 'com.netflix.ninja',
  youtube: 'com.google.android.youtube.tv',
  'prime-video': 'com.amazon.amazonvideo.livingroom',
  'disney-plus': 'com.disney.disneyplus',
  spotify: 'com.spotify.tv.android',
  plex: 'com.plexapp.android',
  'apple-tv': 'com.apple.atve.androidtv.appletv',
  twitch: 'tv.twitch.android.app',
  max: 'com.wbd.stream',
  'youtube-music': 'com.google.android.youtube.tvmusic',
  browser: 'com.tcl.browser',
};
