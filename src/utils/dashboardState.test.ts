import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCustomApp,
  computeScrimOpacity,
  convertTemp,
  formatClock,
  formatCountdown,
  formatDuration,
  hydratePreferences,
  moveItem,
  reorderAppById,
  reorderWidget,
  toggleAppPinned,
  toggleWidgetEnabled,
  toggleWidgetSize,
  validateCustomApp,
} from './dashboardState';
import { DEFAULT_APPS, DEFAULT_PREFERENCES, DEFAULT_WIDGETS } from '../data/defaults';

test('moveItem reorders safely and ignores invalid bounds', () => {
  assert.deepEqual(moveItem(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a']);
  assert.deepEqual(moveItem(['a', 'b', 'c'], 2, 0), ['c', 'a', 'b']);
  assert.deepEqual(moveItem(['a', 'b', 'c'], -1, 1), ['a', 'b', 'c']);
  assert.deepEqual(moveItem(['a', 'b', 'c'], 1, 9), ['a', 'b', 'c']);
});

test('reorderWidget moves widgets up and down', () => {
  const movedDown = reorderWidget(DEFAULT_WIDGETS, 'clock', 'down');
  assert.equal(movedDown[1].id, 'clock');

  const movedUp = reorderWidget(movedDown, 'clock', 'up');
  assert.equal(movedUp[0].id, 'clock');
});

test('toggleWidgetEnabled and toggleWidgetSize toggle cleanly', () => {
  const toggled = toggleWidgetEnabled(DEFAULT_WIDGETS, 'weather');
  assert.equal(toggled.find((w) => w.id === 'weather')?.enabled, false);

  const resized = toggleWidgetSize(DEFAULT_WIDGETS, 'weather');
  assert.equal(resized.find((w) => w.id === 'weather')?.size, 'wide');
});

test('app pinning and reordering update target entries', () => {
  const unpinned = toggleAppPinned(DEFAULT_APPS, 'netflix');
  assert.equal(unpinned.find((a) => a.id === 'netflix')?.pinned, false);

  const reordered = reorderAppById(DEFAULT_APPS, 'youtube', 'left');
  assert.equal(reordered[0].id, 'youtube');
});

test('validateCustomApp enforces name and URL protocol rules', () => {
  assert.equal(
    validateCustomApp({
      name: '   ',
      category: 'Utilities',
      subtitle: '',
      url: '',
      accent: '#fff',
      pinned: true,
    }).valid,
    false,
  );

  assert.equal(
    validateCustomApp({
      name: 'Bad Link',
      category: 'Utilities',
      subtitle: '',
      url: 'javascript:alert(1)',
      accent: '#fff',
      pinned: true,
    }).valid,
    false,
  );

  const valid = validateCustomApp({
    name: 'My Media Server',
    category: 'Utilities',
    subtitle: 'LAN Box',
    url: 'https://jellyfin.local/web',
    accent: '#F59E0B',
    pinned: true,
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.normalizedUrl, 'https://jellyfin.local/web');

  const app = buildCustomApp(
    {
      name: 'My Media',
      category: 'Utilities',
      subtitle: '',
      url: 'https://example.com',
      accent: '#F59E0B',
      pinned: true,
    },
    'fixed-id',
  );
  assert.equal(app.glyph, 'MM');
  assert.equal(app.id, 'fixed-id');
  assert.equal(app.isCustom, true);
});

test('formatClock handles 12-hour and 24-hour output', () => {
  const night = new Date(2026, 11, 18, 21, 5);
  const f12 = formatClock(night, false);
  assert.equal(f12.time, '9:05');
  assert.equal(f12.period, 'PM');
  assert.equal(f12.greeting, 'Good evening');

  const f24 = formatClock(night, true);
  assert.equal(f24.time, '21:05');
  assert.equal(f24.period, '');

  const morning = new Date(2026, 11, 18, 8, 30);
  assert.equal(formatClock(morning, false).greeting, 'Good morning');
});

test('temperature, duration, countdown, and scrim helpers behave accurately', () => {
  assert.equal(convertTemp(20, 'C'), 20);
  assert.equal(convertTemp(20, 'F'), 68);
  assert.equal(formatDuration(125), '2:05');
  assert.equal(formatCountdown(90_000), '1:30');
  assert.equal(formatCountdown(3_900_000), '1h 05m');
  assert.equal(computeScrimOpacity(5), 0.15);
  assert.equal(computeScrimOpacity(120), 0.85);
});

test('hydratePreferences gracefully recovers from corrupt JSON and clamps ranges', () => {
  const fallback = hydratePreferences('{not-json');
  assert.equal(fallback.wallpaper.activeId, DEFAULT_PREFERENCES.wallpaper.activeId);

  const partial = hydratePreferences(
    JSON.stringify({
      wallpaper: { activeId: 'kyoto-dusk', blur: 99, dimness: -10 },
      hardware: { brightness: 0, volume: 200 },
      widgets: [{ id: 'watchlist', title: 'Watchlist', description: '', enabled: false, size: 'compact' }],
    }),
  );
  assert.equal(partial.wallpaper.activeId, 'kyoto-dusk');
  assert.equal(partial.wallpaper.blur, 16);
  assert.equal(partial.wallpaper.dimness, 15);
  assert.equal(partial.hardware.brightness, 15);
  assert.equal(partial.hardware.volume, 100);
  // Missing default widgets should be appended safely
  assert.equal(partial.widgets.length, DEFAULT_WIDGETS.length);
  assert.equal(partial.widgets[0].id, 'watchlist');
  assert.equal(partial.widgets[0].enabled, false);

  const staleBlob = hydratePreferences(
    JSON.stringify({
      wallpaper: {
        activeId: 'custom-upload',
        customImageUrl: 'blob:http://localhost:3000/expired-id',
        customMediaType: 'video',
      },
    }),
  );
  assert.equal(staleBlob.wallpaper.activeId, 'car-supercar-night');
  assert.equal(staleBlob.wallpaper.customImageUrl, null);
  assert.equal(staleBlob.wallpaper.customMediaType, 'image');
  assert.equal(staleBlob.hardware.wifiEnabled, true);
  assert.equal(staleBlob.hardware.wifiNetworkName, 'Kasongo Must go-5G');
  assert.equal(staleBlob.hardware.keyboardLayout, 'T-IME');
  assert.equal(staleBlob.hardware.bluetoothEnabled, true);
  assert.equal(staleBlob.hardware.highContrast, false);
  assert.equal(staleBlob.hardware.largeText, false);
});

test('computeTvStorageSummary accurately totals 8.5 GB internal shared storage', async () => {
  const { computeTvStorageSummary, formatStorageGb, TOTAL_TV_STORAGE_MB } = await import('./dashboardState');
  const summary = computeTvStorageSummary(DEFAULT_APPS);
  assert.equal(summary.totalMb, TOTAL_TV_STORAGE_MB);
  assert.equal(summary.totalMb, 8500);
  assert.equal(summary.usedMb, summary.systemMb + summary.appsMb + summary.cacheMb);
  assert.equal(summary.freeMb, summary.totalMb - summary.usedMb);

  const clearedApps = DEFAULT_APPS.map((a) => ({ ...a, cacheMb: 0 }));
  const afterClear = computeTvStorageSummary(clearedApps);
  assert.equal(afterClear.cacheMb, 0);
  assert.equal(afterClear.freeMb, summary.freeMb + summary.cacheMb);
  assert.equal(formatStorageGb(8500), '8.50 GB');
  assert.equal(formatStorageGb(420), '420 MB');
});

test('computeSleepProgress and formatShutdownTime handle active and idle states', async () => {
  const { computeSleepProgress, formatShutdownTime } = await import('./dashboardState');
  const nowMs = new Date(2026, 11, 19, 22, 0, 0).getTime();

  const idle = computeSleepProgress(null, null, nowMs);
  assert.equal(idle.isActive, false);
  assert.equal(idle.remainingMs, 0);
  assert.equal(idle.percentRemaining, 0);

  const expired = computeSleepProgress(30, nowMs - 1000, nowMs);
  assert.equal(expired.isActive, false);

  const endMs = nowMs + 15 * 60_000;
  const active = computeSleepProgress(30, endMs, nowMs);
  assert.equal(active.isActive, true);
  assert.equal(active.remainingMs, 15 * 60_000);
  assert.equal(active.percentRemaining, 50);

  assert.equal(formatShutdownTime(endMs, false), '10:15 PM');
  assert.equal(formatShutdownTime(endMs, true), '22:15');
});
