import {
  AppCategory,
  DashboardPreferences,
  MotionSpeed,
  TvApp,
  WidgetConfig,
  WidgetId,
} from '../types/dashboard';
import { DEFAULT_PREFERENCES } from '../data/defaults';

export const STORAGE_KEY = 'tcl_55t6d_dashboard_v4';
export const TOTAL_TV_STORAGE_MB = 8500; // 8.5 GB usable internal shared storage
export const SYSTEM_OS_STORAGE_MB = 3200; // 3.2 GB Google TV OS & system services

export function moveItem<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function reorderWidget(
  widgets: WidgetConfig[],
  widgetId: WidgetId,
  direction: 'up' | 'down',
): WidgetConfig[] {
  const index = widgets.findIndex((w) => w.id === widgetId);
  if (index === -1) return widgets;
  const target = direction === 'up' ? index - 1 : index + 1;
  return moveItem(widgets, index, target);
}

export function toggleWidgetEnabled(widgets: WidgetConfig[], widgetId: WidgetId): WidgetConfig[] {
  return widgets.map((w) => (w.id === widgetId ? { ...w, enabled: !w.enabled } : w));
}

export function toggleWidgetSize(widgets: WidgetConfig[], widgetId: WidgetId): WidgetConfig[] {
  return widgets.map((w) =>
    w.id === widgetId ? { ...w, size: w.size === 'wide' ? 'compact' : 'wide' } : w,
  );
}

export function reorderAppById(
  apps: TvApp[],
  appId: string,
  direction: 'left' | 'right',
): TvApp[] {
  const index = apps.findIndex((a) => a.id === appId);
  if (index === -1) return apps;
  const target = direction === 'left' ? index - 1 : index + 1;
  return moveItem(apps, index, target);
}

export function toggleAppPinned(apps: TvApp[], appId: string): TvApp[] {
  return apps.map((a) => (a.id === appId ? { ...a, pinned: !a.pinned } : a));
}

export interface CustomAppDraft {
  name: string;
  category: AppCategory;
  subtitle: string;
  url: string;
  accent: string;
  pinned: boolean;
}

export function validateCustomApp(draft: CustomAppDraft): {
  valid: boolean;
  error?: string;
  normalizedUrl?: string;
} {
  const name = draft.name.trim();
  if (!name) {
    return { valid: false, error: 'Enter an app name.' };
  }
  if (name.length > 24) {
    return { valid: false, error: 'App name must be 24 characters or fewer.' };
  }

  const rawUrl = draft.url.trim();
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return { valid: false, error: 'Use a valid https:// or http:// address.' };
      }
      return { valid: true, normalizedUrl: parsed.toString() };
    } catch {
      return { valid: false, error: 'Enter a valid URL (for example https://example.com).' };
    }
  }
  return { valid: true, normalizedUrl: undefined };
}

export function buildCustomApp(draft: CustomAppDraft, existingId?: string): TvApp {
  const name = draft.name.trim();
  const words = name.split(/\s+/).filter(Boolean);
  const glyph =
    words.length >= 2
      ? (words[0][0] + words[1][0]).toUpperCase()
      : name.slice(0, 2).toUpperCase();

  return {
    id: existingId ?? `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    category: draft.category,
    subtitle: draft.subtitle.trim() || `${draft.category} Shortcut`,
    accent: draft.accent || '#F59E0B',
    glyph,
    url: draft.url.trim() || undefined,
    pinned: draft.pinned,
    isCustom: true,
    storageMb: 48,
    cacheMb: 12,
  };
}

export interface TvStorageSummary {
  totalMb: number;
  systemMb: number;
  appsMb: number;
  cacheMb: number;
  usedMb: number;
  freeMb: number;
  usedPercent: number;
  isLowStorage: boolean;
}

export function computeTvStorageSummary(
  apps: TvApp[],
  totalMb: number = TOTAL_TV_STORAGE_MB,
  systemMb: number = SYSTEM_OS_STORAGE_MB,
): TvStorageSummary {
  const appsMb = apps.reduce((sum, app) => sum + Math.max(0, app.storageMb ?? 85), 0);
  const cacheMb = apps.reduce((sum, app) => sum + Math.max(0, app.cacheMb ?? 18), 0);
  const rawUsed = systemMb + appsMb + cacheMb;
  const usedMb = Math.min(totalMb, rawUsed);
  const freeMb = Math.max(0, totalMb - usedMb);
  const usedPercent = Math.min(100, Math.round((usedMb / totalMb) * 100));
  return {
    totalMb,
    systemMb,
    appsMb,
    cacheMb,
    usedMb,
    freeMb,
    usedPercent,
    isLowStorage: freeMb < 1000,
  };
}

export function formatStorageGb(mb: number): string {
  if (mb >= 1000) {
    return `${(mb / 1000).toFixed(2)} GB`;
  }
  return `${Math.round(mb)} MB`;
}

export function formatClock(
  date: Date,
  use24Hour: boolean,
): { time: string; period: string; dateLabel: string; greeting: string } {
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const displayHour = use24Hour ? String(hours).padStart(2, '0') : String(hours % 12 || 12);
  const period = use24Hour ? '' : hours >= 12 ? 'PM' : 'AM';

  let greeting = 'Good evening';
  if (hours >= 5 && hours < 12) greeting = 'Good morning';
  else if (hours >= 12 && hours < 17) greeting = 'Good afternoon';

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(date);

  return {
    time: `${displayHour}:${minutes}`,
    period,
    dateLabel,
    greeting,
  };
}

export function convertTemp(tempC: number, unit: 'C' | 'F'): number {
  if (unit === 'F') {
    return Math.round((tempC * 9) / 5 + 32);
  }
  return Math.round(tempC);
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}h ${String(remMins).padStart(2, '0')}m`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function computeSleepProgress(
  sleepTimerMinutes: number | null,
  sleepEndsAt: number | null,
  nowMs: number,
): { isActive: boolean; remainingMs: number; percentRemaining: number } {
  if (!sleepEndsAt || sleepEndsAt <= nowMs) {
    return { isActive: false, remainingMs: 0, percentRemaining: 0 };
  }
  const remainingMs = sleepEndsAt - nowMs;
  const totalMs =
    sleepTimerMinutes && sleepTimerMinutes > 0
      ? Math.max(sleepTimerMinutes * 60_000, remainingMs)
      : remainingMs;
  const percentRemaining = clampNumber((remainingMs / totalMs) * 100, 0, 100);
  return { isActive: true, remainingMs, percentRemaining };
}

export function formatShutdownTime(sleepEndsAt: number, use24Hour: boolean): string {
  const { time, period } = formatClock(new Date(sleepEndsAt), use24Hour);
  return period ? `${time} ${period}` : time;
}

export function getSpeedMultiplier(speed: MotionSpeed): number {
  switch (speed) {
    case 'slow':
      return 0.5;
    case 'brisk':
      return 1.75;
    case 'normal':
    default:
      return 1;
  }
}

export function computePhotoAnimationSeconds(speed: MotionSpeed): number {
  switch (speed) {
    case 'slow':
      return 48;
    case 'brisk':
      return 18;
    case 'normal':
    default:
      return 30;
  }
}

export function clampNumber(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function computeScrimOpacity(dimnessPercent: number): number {
  return clampNumber(dimnessPercent, 15, 85) / 100;
}

export function hydratePreferences(raw: string | null): DashboardPreferences {
  if (!raw) return cloneDefaults();
  try {
    const parsed = JSON.parse(raw) as Partial<DashboardPreferences>;
    if (!parsed || typeof parsed !== 'object') return cloneDefaults();

    // Keep any default widgets that might be missing while honoring user order/state
    const knownWidgetIds = new Set(DEFAULT_PREFERENCES.widgets.map((w) => w.id));
    const savedWidgets = Array.isArray(parsed.widgets)
      ? parsed.widgets.filter((w) => w && knownWidgetIds.has(w.id))
      : [];
    const seenIds = new Set(savedWidgets.map((w) => w.id));
    const mergedWidgets = [
      ...savedWidgets,
      ...DEFAULT_PREFERENCES.widgets.filter((w) => !seenIds.has(w.id)),
    ];

    const mergedApps =
      Array.isArray(parsed.apps) && parsed.apps.length > 0
        ? parsed.apps
        : DEFAULT_PREFERENCES.apps;

    const mergedWallpaper = {
      ...DEFAULT_PREFERENCES.wallpaper,
      ...(parsed.wallpaper ?? {}),
    };
    mergedWallpaper.blur = clampNumber(mergedWallpaper.blur, 0, 16);
    mergedWallpaper.dimness = clampNumber(mergedWallpaper.dimness, 15, 85);
    mergedWallpaper.customMediaType =
      mergedWallpaper.customMediaType === 'video' ? 'video' : 'image';
    // Object URLs from session video uploads cannot survive a full page reload
    if (mergedWallpaper.customImageUrl?.startsWith('blob:')) {
      mergedWallpaper.customImageUrl = null;
      mergedWallpaper.customMediaType = 'image';
      if (mergedWallpaper.activeId === 'custom-upload') {
        mergedWallpaper.activeId = DEFAULT_PREFERENCES.wallpaper.activeId;
      }
    }

    const mergedHardware = {
      ...DEFAULT_PREFERENCES.hardware,
      ...(parsed.hardware ?? {}),
    };
    mergedHardware.brightness = clampNumber(mergedHardware.brightness, 15, 100);
    mergedHardware.volume = clampNumber(mergedHardware.volume, 0, 100);
    mergedHardware.autoStandbyMinutes = clampNumber(mergedHardware.autoStandbyMinutes, 0, 480);
    mergedHardware.savedWifiNetworks =
      Array.isArray(mergedHardware.savedWifiNetworks) &&
      mergedHardware.savedWifiNetworks.length > 0
        ? mergedHardware.savedWifiNetworks
        : DEFAULT_PREFERENCES.hardware.savedWifiNetworks;

    return {
      widgets: mergedWidgets,
      apps: mergedApps,
      wallpaper: mergedWallpaper,
      hardware: mergedHardware,
      inputs:
        Array.isArray(parsed.inputs) && parsed.inputs.length > 0
          ? parsed.inputs
          : DEFAULT_PREFERENCES.inputs,
      smartDevices:
        Array.isArray(parsed.smartDevices) && parsed.smartDevices.length > 0
          ? parsed.smartDevices
          : DEFAULT_PREFERENCES.smartDevices,
      watchlist: Array.isArray(parsed.watchlist)
        ? parsed.watchlist
        : DEFAULT_PREFERENCES.watchlist,
      channels:
        Array.isArray(parsed.channels) && parsed.channels.length > 0
          ? parsed.channels
          : DEFAULT_PREFERENCES.channels,
      clock24h: Boolean(parsed.clock24h),
      tempUnit: parsed.tempUnit === 'F' ? 'F' : 'C',
      cityId: typeof parsed.cityId === 'string' ? parsed.cityId : DEFAULT_PREFERENCES.cityId,
      userGreetingName:
        typeof parsed.userGreetingName === 'string' && parsed.userGreetingName.trim()
          ? parsed.userGreetingName.trim()
          : DEFAULT_PREFERENCES.userGreetingName,
      dismissedMediaIds: Array.isArray(parsed.dismissedMediaIds)
        ? parsed.dismissedMediaIds
        : [],
    };
  } catch {
    return cloneDefaults();
  }
}

export function cloneDefaults(): DashboardPreferences {
  return JSON.parse(JSON.stringify(DEFAULT_PREFERENCES)) as DashboardPreferences;
}
