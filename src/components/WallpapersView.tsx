import { ChangeEvent, useRef, useState } from 'react';
import { Check, Maximize2, Pause, Play, Sparkles, Upload } from 'lucide-react';
import { MotionSpeed, WallpaperItem, WallpaperSettings } from '../types/dashboard';

interface WallpapersViewProps {
  catalog: WallpaperItem[];
  settings: WallpaperSettings;
  onSelectWallpaper: (id: string) => void;
  onUpdateSettings: (patch: Partial<WallpaperSettings>) => void;
  onUploadCustom: (url: string, fileName: string, mediaType: 'image' | 'video') => void;
  onEnterAmbient: () => void;
}

const SPEED_OPTIONS: { id: MotionSpeed; label: string }[] = [
  { id: 'slow', label: 'Slow' },
  { id: 'normal', label: 'Normal' },
  { id: 'brisk', label: 'Brisk' },
];

export function WallpapersView({
  catalog,
  settings,
  onSelectWallpaper,
  onUpdateSettings,
  onUploadCustom,
  onEnterAmbient,
}: WallpapersViewProps) {
  const [filter, setFilter] = useState<'all' | 'live-canvas' | 'photo-motion'>('all');
  const [uploadError, setUploadError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const visible = catalog.filter((item) => (filter === 'all' ? true : item.kind === filter));

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      setUploadError('Choose a video (MP4, WebM, MOV) or image/GIF (JPG, PNG, WebP).');
      return;
    }
    if (isVideo) {
      if (file.size > 60 * 1024 * 1024) {
        setUploadError('Choose a live video clip under 60 MB for smooth playback.');
        return;
      }
      setUploadError('');
      const objectUrl = URL.createObjectURL(file);
      onUploadCustom(objectUrl, file.name.replace(/\.[^.]+$/, ''), 'video');
      e.target.value = '';
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setUploadError('Choose an image under 4 MB so it saves reliably.');
      return;
    }
    setUploadError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadCustom(reader.result, file.name.replace(/\.[^.]+$/, ''), 'image');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <section className="flex flex-col gap-6">
      {/* Studio Controls */}
      <div className="tv-surface rounded-2xl p-6 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1
              className="text-2xl sm:text-3xl font-semibold tracking-tight text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Live Wallpapers
            </h1>
            <p className="text-sm text-slate-200/85 mt-1">
              Upload your own MP4/WebM live wallpaper or image, or pick a 4K car scene below.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/mp4,video/webm,video/quicktime"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Upload live wallpaper video or image"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-100 bg-white/[0.1] hover:bg-white/[0.18] border border-white/[0.16] rounded-xl cursor-pointer tv-focusable whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload Live Wallpaper</span>
            </button>
            <button
              type="button"
              onClick={onEnterAmbient}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-950 bg-slate-100 hover:bg-white rounded-xl cursor-pointer tv-focusable whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Preview Fullscreen</span>
            </button>
          </div>
        </div>

        {uploadError && <p className="text-xs text-amber-300">{uploadError}</p>}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 pt-4 border-t border-white/[0.08]">
          {/* Motion Toggle + Speed */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300">Live Motion</span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ motionEnabled: !settings.motionEnabled })}
                aria-pressed={settings.motionEnabled}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  settings.motionEnabled
                    ? 'bg-amber-400/20 text-amber-200'
                    : 'bg-white/[0.06] text-slate-300'
                }`}
              >
                {settings.motionEnabled ? (
                  <>
                    <Pause className="w-3 h-3" aria-hidden="true" />
                    <span>Running</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" aria-hidden="true" />
                    <span>Paused</span>
                  </>
                )}
              </button>
            </div>
            <div className="flex items-center gap-1 p-1 bg-white/[0.04] rounded-lg">
              {SPEED_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ speed: opt.id })}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                    settings.speed === opt.id
                      ? 'bg-white/15 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dimness / Scrim */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="wp-dimness" className="font-medium text-slate-300">
                Background Dimness
              </label>
              <span className="text-slate-100 tabular-nums">{settings.dimness}%</span>
            </div>
            <input
              id="wp-dimness"
              type="range"
              min={15}
              max={85}
              value={settings.dimness}
              onChange={(e) => onUpdateSettings({ dimness: Number(e.target.value) })}
              className="tv-slider w-full mt-1"
            />
          </div>

          {/* Blur */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="wp-blur" className="font-medium text-slate-300">
                Ambient Blur
              </label>
              <span className="text-slate-100 tabular-nums">{settings.blur}px</span>
            </div>
            <input
              id="wp-blur"
              type="range"
              min={0}
              max={16}
              value={settings.blur}
              onChange={(e) => onUpdateSettings({ blur: Number(e.target.value) })}
              className="tv-slider w-full mt-1"
            />
          </div>

          {/* Particles */}
          <div className="flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-slate-300">Atmosphere</span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ particles: !settings.particles })}
              aria-pressed={settings.particles}
              className={`w-full inline-flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer tv-focusable transition-colors ${
                settings.particles
                  ? 'bg-amber-400/15 border-amber-400/40 text-amber-100'
                  : 'bg-white/[0.04] border-white/[0.08] text-slate-300 hover:bg-white/[0.08]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Drifting Light Motes</span>
              </span>
              <span>{settings.particles ? 'On' : 'Off'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-1 p-1 bg-black/35 backdrop-blur-md border border-white/[0.08] rounded-lg self-start">
        {(
          [
            { id: 'all', label: 'All Scenes' },
            { id: 'live-canvas', label: 'Animated Canvas' },
            { id: 'photo-motion', label: 'Cinematic Motion' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap ${
              filter === tab.id ? 'bg-white/15 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Gallery Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {visible.map((item) => {
          const isActive = settings.activeId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectWallpaper(item.id)}
              aria-pressed={isActive}
              className={`group text-left tv-surface rounded-2xl overflow-hidden flex flex-col cursor-pointer tv-focusable transition-all ${
                isActive ? 'ring-2 ring-amber-400/80 border-amber-400/50' : ''
              }`}
            >
              <div
                className="relative aspect-video w-full overflow-hidden"
                style={{ background: item.previewGradient }}
              >
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                )}
                <div
                  className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent"
                  aria-hidden="true"
                />
                {isActive && (
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-400 text-slate-950 text-xs font-semibold">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Active</span>
                  </span>
                )}
              </div>
              <div className="p-4 flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-sm font-semibold text-white">{item.name}</h2>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {item.kind === 'live-canvas' ? 'Live Canvas' : 'Motion Photo'}
                  </span>
                </div>
                <p className="text-xs text-slate-300/80">{item.subtitle}</p>
              </div>
            </button>
          );
        })}

        {settings.customImageUrl && (
          <button
            type="button"
            onClick={() => onSelectWallpaper('custom-upload')}
            aria-pressed={settings.activeId === 'custom-upload'}
            className={`group text-left tv-surface rounded-2xl overflow-hidden flex flex-col cursor-pointer tv-focusable ${
              settings.activeId === 'custom-upload'
                ? 'ring-2 ring-amber-400/80 border-amber-400/50'
                : ''
            }`}
          >
            <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
              {settings.customMediaType === 'video' ? (
                <video
                  src={settings.customImageUrl}
                  muted
                  loop
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={settings.customImageUrl}
                  alt={settings.customName}
                  className="w-full h-full object-cover"
                />
              )}
              {settings.activeId === 'custom-upload' && (
                <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-400 text-slate-950 text-xs font-semibold">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Active</span>
                </span>
              )}
            </div>
            <div className="p-4 flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold text-white truncate">{settings.customName}</h2>
                <span className="text-[11px] text-slate-300 shrink-0">
                  {settings.customMediaType === 'video' ? 'Live Video' : 'Uploaded'}
                </span>
              </div>
              <p className="text-xs text-slate-300/80">
                {settings.customMediaType === 'video'
                  ? 'Looping video clip (current session)'
                  : 'Your custom background image'}
              </p>
            </div>
          </button>
        )}
      </div>
    </section>
  );
}
