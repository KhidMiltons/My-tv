import { useState } from 'react';
import { Play, RotateCcw, X } from 'lucide-react';
import { WatchItem } from '../../types/dashboard';

interface ContinueWatchingWidgetProps {
  items: WatchItem[];
  hasDismissed: boolean;
  onResume: (item: WatchItem) => void;
  onDismiss: (id: string) => void;
  onRestoreAll: () => void;
}

function WatchThumbnail({ item }: { item: WatchItem }) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-900"
      style={{ background: item.fallbackGradient }}
    >
      {!failed && (
        <img
          src={item.imageUrl}
          alt={item.title}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      )}
      <div
        className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent"
        aria-hidden="true"
      />
      <span
        className="absolute left-3 bottom-3 inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/90 text-slate-950 shadow-sm transition-transform duration-150 group-hover:scale-105"
        aria-hidden="true"
      >
        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
      </span>
      <div
        className="absolute inset-x-0 bottom-0 h-1 bg-white/20"
        aria-label={`${item.progress}% watched`}
      >
        <div
          className="h-full bg-amber-400"
          style={{ width: `${item.progress}%` }}
        />
      </div>
    </div>
  );
}

export function ContinueWatchingWidget({
  items,
  hasDismissed,
  onResume,
  onDismiss,
  onRestoreAll,
}: ContinueWatchingWidgetProps) {
  return (
    <article className="tv-surface rounded-2xl p-6 flex flex-col gap-4 h-full">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h2 className="text-base font-semibold text-white whitespace-nowrap">Continue Watching</h2>
          <span className="text-xs text-slate-400 truncate hidden sm:inline">
            {items.length} title{items.length === 1 ? '' : 's'} queued
          </span>
        </div>
        {hasDismissed && (
          <button
            type="button"
            onClick={onRestoreAll}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer tv-focusable rounded-md px-2 py-1 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restore hidden</span>
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 py-8 px-5 rounded-xl bg-white/[0.03] border border-dashed border-white/10">
          <p className="text-sm text-slate-300">All caught up. Restore hidden titles to pick back up.</p>
          <button
            type="button"
            onClick={onRestoreAll}
            className="px-3.5 py-2 text-xs font-medium text-slate-950 bg-slate-100 hover:bg-white rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            Restore Titles
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {items.map((item) => (
            <div key={item.id} className="relative group flex flex-col gap-2.5 min-w-0">
              <button
                type="button"
                data-tv-tile="true"
                onClick={() => onResume(item)}
                className="text-left flex flex-col gap-2.5 rounded-xl tv-focusable cursor-pointer"
              >
                <WatchThumbnail item={item} />
                <div className="min-w-0 px-0.5 flex flex-col gap-1">
                  <h3 className="text-sm font-semibold text-white truncate">{item.title}</h3>
                  <p className="text-xs text-slate-400 truncate">{item.meta}</p>
                  <p className="text-xs text-slate-300/75 line-clamp-2 leading-relaxed mt-1">
                    {item.synopsis}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => onDismiss(item.id)}
                aria-label={`Hide ${item.title} from Continue Watching`}
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/65 hover:bg-black/90 text-slate-200 inline-flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
