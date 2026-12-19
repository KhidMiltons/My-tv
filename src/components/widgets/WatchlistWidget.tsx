import { FormEvent, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { WatchlistNote } from '../../types/dashboard';

interface WatchlistWidgetProps {
  items: WatchlistNote[];
  onAdd: (text: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export function WatchlistWidget({ items, onAdd, onToggle, onDelete }: WatchlistWidgetProps) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) {
      setError('Enter a movie, show, or reminder.');
      return;
    }
    setError('');
    onAdd(cleaned);
    setDraft('');
  };

  const pendingCount = items.filter((i) => !i.done).length;

  return (
    <article className="tv-surface rounded-2xl p-6 flex flex-col gap-4 h-full">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-white">Watchlist</h2>
        <span className="text-xs text-slate-400 tabular-nums">{pendingCount} remaining</span>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <label htmlFor="watchlist-input" className="sr-only">
            Add item to watchlist
          </label>
          <input
            id="watchlist-input"
            type="text"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (error) setError('');
            }}
            placeholder="Add a film or note..."
            className="flex-1 min-w-0 bg-white/[0.06] border border-white/[0.1] rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400/70"
          />
          <button
            type="submit"
            aria-label="Add watchlist item"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-slate-100 hover:bg-white text-slate-950 shrink-0 cursor-pointer tv-focusable"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        {error && <p className="text-xs text-amber-300">{error}</p>}
      </form>

      {items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-6 px-4 rounded-xl bg-white/[0.03] border border-dashed border-white/10 text-sm text-slate-400 text-center">
          Your watchlist is empty. Add something to watch tonight.
        </div>
      ) : (
        <ul className="flex flex-col gap-2 overflow-y-auto max-h-[210px] pr-1">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2.5 py-2 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] transition-colors"
            >
              <button
                type="button"
                onClick={() => onToggle(item.id)}
                className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                aria-label={`${item.done ? 'Mark incomplete' : 'Mark complete'}: ${item.text}`}
              >
                <span
                  className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
                    item.done
                      ? 'bg-amber-400 border-amber-400 text-slate-950'
                      : 'border-white/25 text-transparent'
                  }`}
                >
                  <Check className="w-3 h-3" aria-hidden="true" />
                </span>
                <span
                  className={`text-sm truncate ${
                    item.done ? 'line-through text-slate-400' : 'text-slate-100'
                  }`}
                >
                  {item.text}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                aria-label={`Delete '${item.text}'`}
                className="p-1.5 text-slate-400 hover:text-rose-300 cursor-pointer rounded-md shrink-0 tv-focusable"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
