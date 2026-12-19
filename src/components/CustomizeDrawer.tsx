import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
} from 'lucide-react';
import { WallpaperItem, WallpaperSettings, WidgetConfig, WidgetId } from '../types/dashboard';

interface CustomizeDrawerProps {
  open: boolean;
  widgets: WidgetConfig[];
  wallpaperCatalog: WallpaperItem[];
  wallpaperSettings: WallpaperSettings;
  greetingName: string;
  onClose: () => void;
  onToggleWidget: (id: WidgetId) => void;
  onMoveWidget: (id: WidgetId, direction: 'up' | 'down') => void;
  onToggleWidgetSize: (id: WidgetId) => void;
  onSelectWallpaper: (id: string) => void;
  onUpdateWallpaper: (patch: Partial<WallpaperSettings>) => void;
  onChangeGreetingName: (name: string) => void;
  onResetDefaults: () => void;
}

export function CustomizeDrawer({
  open,
  widgets,
  wallpaperCatalog,
  wallpaperSettings,
  greetingName,
  onClose,
  onToggleWidget,
  onMoveWidget,
  onToggleWidgetSize,
  onSelectWallpaper,
  onUpdateWallpaper,
  onChangeGreetingName,
  onResetDefaults,
}: CustomizeDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="customize-title">
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative w-full max-w-md h-full tv-surface-strong border-l border-white/[0.12] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-white/[0.08]">
          <div>
            <h2 id="customize-title" className="text-lg font-semibold text-white">
              Customize Dashboard
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Changes save automatically on this TV.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customize panel"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer tv-focusable"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-7">
          {/* Room Label */}
          <div className="flex flex-col gap-2">
            <label htmlFor="greeting-name-input" className="text-xs font-semibold text-slate-200">
              Room Greeting Label
            </label>
            <input
              id="greeting-name-input"
              type="text"
              maxLength={28}
              value={greetingName}
              onChange={(e) => onChangeGreetingName(e.target.value)}
              placeholder="Living Room"
              className="bg-white/[0.06] border border-white/[0.12] rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400/70"
            />
          </div>

          {/* Live Wallpaper Quick Switcher */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-200">Live Wallpaper</h3>
              <button
                type="button"
                onClick={() => onUpdateWallpaper({ motionEnabled: !wallpaperSettings.motionEnabled })}
                className="text-xs text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                {wallpaperSettings.motionEnabled ? 'Pause motion' : 'Resume motion'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {wallpaperCatalog.slice(0, 4).map((wp) => {
                const active = wallpaperSettings.activeId === wp.id;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => onSelectWallpaper(wp.id)}
                    className={`relative h-16 rounded-xl overflow-hidden text-left p-2 flex items-end cursor-pointer border transition-all ${
                      active
                        ? 'border-amber-400 ring-1 ring-amber-400'
                        : 'border-white/10 hover:border-white/25'
                    }`}
                    style={{ background: wp.previewGradient }}
                  >
                    {wp.imageUrl && (
                      <img
                        src={wp.imageUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    )}
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
                      aria-hidden="true"
                    />
                    <span className="relative text-xs font-medium text-white truncate">
                      {wp.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="drawer-dimness" className="text-slate-300">
                  Background Dimness
                </label>
                <span className="text-white tabular-nums">{wallpaperSettings.dimness}%</span>
              </div>
              <input
                id="drawer-dimness"
                type="range"
                min={15}
                max={85}
                value={wallpaperSettings.dimness}
                onChange={(e) => onUpdateWallpaper({ dimness: Number(e.target.value) })}
                className="tv-slider w-full"
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="drawer-blur" className="text-slate-300">
                  Background Blur
                </label>
                <span className="text-white tabular-nums">{wallpaperSettings.blur}px</span>
              </div>
              <input
                id="drawer-blur"
                type="range"
                min={0}
                max={16}
                value={wallpaperSettings.blur}
                onChange={(e) => onUpdateWallpaper({ blur: Number(e.target.value) })}
                className="tv-slider w-full"
              />
            </div>
          </div>

          {/* Widget Manager */}
          <div className="flex flex-col gap-2.5">
            <h3 className="text-xs font-semibold text-slate-200">
              Widgets ({widgets.filter((w) => w.enabled).length} visible)
            </h3>
            <ul className="flex flex-col gap-2">
              {widgets.map((widget, index) => (
                <li
                  key={widget.id}
                  className="p-3 rounded-xl bg-white/[0.04] border border-white/[0.07] flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{widget.title}</p>
                      <p className="text-[11px] text-slate-400 truncate">{widget.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleWidget(widget.id)}
                      aria-label={`${widget.enabled ? 'Hide' : 'Show'} ${widget.title} widget`}
                      aria-pressed={widget.enabled}
                      className={`p-2 rounded-lg cursor-pointer shrink-0 transition-colors ${
                        widget.enabled
                          ? 'bg-amber-400/20 text-amber-200 hover:bg-amber-400/30'
                          : 'bg-white/[0.06] text-slate-400 hover:text-white'
                      }`}
                    >
                      {widget.enabled ? (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => onToggleWidgetSize(widget.id)}
                      className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
                    >
                      {widget.size === 'wide' ? (
                        <>
                          <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Wide (2 columns)</span>
                        </>
                      ) : (
                        <>
                          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Compact (1 column)</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => onMoveWidget(widget.id, 'up')}
                        aria-label={`Move ${widget.title} up`}
                        className="p-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.12] disabled:opacity-30 disabled:cursor-not-allowed text-slate-200 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={index === widgets.length - 1}
                        onClick={() => onMoveWidget(widget.id, 'down')}
                        aria-label={`Move ${widget.title} down`}
                        className="p-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.12] disabled:opacity-30 disabled:cursor-not-allowed text-slate-200 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-white/[0.08] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Layout</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-950 bg-slate-100 hover:bg-white rounded-lg cursor-pointer tv-focusable"
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
}
