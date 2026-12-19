import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Pin,
  PinOff,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AppCategory, TvApp } from '../types/dashboard';
import { buildCustomApp, validateCustomApp } from '../utils/dashboardState';
import { AppBadge } from './AppBadge';

interface AppsViewProps {
  apps: TvApp[];
  onLaunchApp: (app: TvApp) => void;
  onTogglePin: (appId: string) => void;
  onMoveApp: (appId: string, direction: 'left' | 'right') => void;
  onAddApp: (app: TvApp) => void;
  onDeleteApp: (appId: string) => void;
}

const CATEGORIES: ('All' | AppCategory)[] = ['All', 'Streaming', 'Music', 'Live', 'Utilities'];
const ACCENT_SWATCHES = ['#F59E0B', '#E50914', '#3B82F6', '#10B981', '#8B5CF6', '#EC4899', '#64748B'];

export function AppsView({
  apps,
  onLaunchApp,
  onTogglePin,
  onMoveApp,
  onAddApp,
  onDeleteApp,
}: AppsViewProps) {
  const [category, setCategory] = useState<'All' | AppCategory>('All');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [appCategory, setAppCategory] = useState<AppCategory>('Streaming');
  const [subtitle, setSubtitle] = useState('');
  const [url, setUrl] = useState('');
  const [accent, setAccent] = useState(ACCENT_SWATCHES[0]);
  const [pinned, setPinned] = useState(true);
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps.filter((app) => {
      if (category !== 'All' && app.category !== category) return false;
      if (q && !app.name.toLowerCase().includes(q) && !app.subtitle.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [apps, category, query]);

  const resetForm = () => {
    setName('');
    setAppCategory('Streaming');
    setSubtitle('');
    setUrl('');
    setAccent(ACCENT_SWATCHES[0]);
    setPinned(true);
    setFormError('');
  };

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validation = validateCustomApp({
      name,
      category: appCategory,
      subtitle,
      url,
      accent,
      pinned,
    });
    if (!validation.valid) {
      setFormError(validation.error ?? 'Check the app details and try again.');
      return;
    }
    const newApp = buildCustomApp({
      name,
      category: appCategory,
      subtitle,
      url: validation.normalizedUrl ?? '',
      accent,
      pinned,
    });
    onAddApp(newApp);
    resetForm();
    setModalOpen(false);
  };

  return (
    <section className="flex flex-col gap-6">
      <div className="tv-surface rounded-2xl p-6 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1
              className="text-2xl sm:text-3xl font-semibold tracking-tight text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Apps &amp; Shortcuts
            </h1>
            <p className="text-sm text-slate-300/85 mt-1">
              Pin favorites to the Home quick dock, reorder your lineup, or add custom web shortcuts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-950 bg-slate-100 hover:bg-white rounded-lg whitespace-nowrap shrink-0 cursor-pointer tv-focusable"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add App</span>
          </button>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
          <div className="flex items-center gap-1 p-1 bg-white/[0.04] rounded-lg overflow-x-auto">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active ? 'bg-white/15 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="w-4 h-4 text-white/75 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="apps-search" className="sr-only">
              Search apps
            </label>
            <input
              id="apps-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search apps..."
              className="w-full bg-black/30 border border-white/[0.2] rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder:text-white/65 focus:outline-none focus:border-amber-400/70"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="tv-surface rounded-2xl p-10 text-center flex flex-col items-center gap-3">
          <p className="text-base text-slate-200">No apps match your current search.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
            }}
            className="px-4 py-2 text-xs font-medium text-slate-950 bg-slate-100 rounded-lg hover:bg-white cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((app) => {
            const globalIndex = apps.findIndex((a) => a.id === app.id);
            const canMoveLeft = globalIndex > 0;
            const canMoveRight = globalIndex < apps.length - 1;

            return (
              <article
                key={app.id}
                className="tv-surface rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onLaunchApp(app)}
                    className="flex items-center gap-3.5 text-left min-w-0 flex-1 cursor-pointer rounded-xl tv-focusable p-1 -m-1"
                  >
                    <AppBadge app={app} size="lg" />
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-white truncate">{app.name}</h2>
                      <p className="text-xs text-slate-400 truncate mt-0.5">
                        {app.category} · {app.subtitle}
                      </p>
                    </div>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => onTogglePin(app.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer tv-focusable transition-colors ${
                      app.pinned
                        ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                        : 'bg-white/[0.05] text-slate-300 border border-transparent hover:bg-white/[0.1]'
                    }`}
                  >
                    {app.pinned ? (
                      <>
                        <PinOff className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pinned</span>
                      </>
                    ) : (
                      <>
                        <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pin</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={!canMoveLeft}
                      onClick={() => onMoveApp(app.id, 'left')}
                      aria-label={`Move ${app.name} earlier`}
                      className="p-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.12] disabled:opacity-30 disabled:cursor-not-allowed text-slate-200 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={!canMoveRight}
                      onClick={() => onMoveApp(app.id, 'right')}
                      aria-label={`Move ${app.name} later`}
                      className="p-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.12] disabled:opacity-30 disabled:cursor-not-allowed text-slate-200 cursor-pointer"
                    >
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    {app.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteApp(app.id)}
                        aria-label={`Delete custom app ${app.name}`}
                        className="p-1.5 rounded-md bg-white/[0.05] hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 cursor-pointer ml-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add App Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-app-title"
        >
          <div className="tv-surface-strong rounded-2xl w-full max-w-md p-6 flex flex-col gap-5 shadow-2xl">
            <div className="flex items-center justify-between gap-4">
              <h2 id="add-app-title" className="text-lg font-semibold text-white">
                Add Custom App
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close add app dialog"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="custom-app-name" className="text-xs font-medium text-slate-300">
                  App Name
                </label>
                <input
                  id="custom-app-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="For example: Jellyfin"
                  className="bg-white/[0.06] border border-white/[0.12] rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400/70"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="custom-app-cat" className="text-xs font-medium text-slate-300">
                    Category
                  </label>
                  <select
                    id="custom-app-cat"
                    value={appCategory}
                    onChange={(e) => setAppCategory(e.target.value as AppCategory)}
                    className="bg-slate-900 border border-white/[0.12] rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400/70"
                  >
                    <option value="Streaming">Streaming</option>
                    <option value="Music">Music</option>
                    <option value="Live">Live</option>
                    <option value="Utilities">Utilities</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="custom-app-subtitle" className="text-xs font-medium text-slate-300">
                    Short Note
                  </label>
                  <input
                    id="custom-app-subtitle"
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Home Server"
                    className="bg-white/[0.06] border border-white/[0.12] rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400/70"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="custom-app-url" className="text-xs font-medium text-slate-300">
                  Launch URL (optional)
                </label>
                <input
                  id="custom-app-url"
                  type="text"
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="https://example.com"
                  className="bg-white/[0.06] border border-white/[0.12] rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400/70"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-300">Tile Color</span>
                <div className="flex items-center gap-2">
                  {ACCENT_SWATCHES.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => setAccent(swatch)}
                      aria-label={`Select color ${swatch}`}
                      className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                        accent === swatch ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110' : ''
                      }`}
                      style={{ backgroundColor: swatch }}
                    />
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="w-4 h-4 accent-amber-400 rounded"
                />
                <span>Pin to Quick Apps dock on Home</span>
              </label>

              {formError && (
                <p role="alert" className="text-xs text-amber-300">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-200 bg-white/[0.07] hover:bg-white/[0.13] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-slate-950 bg-slate-100 hover:bg-white rounded-lg cursor-pointer"
                >
                  Save App
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
