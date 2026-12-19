import { Disc3, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { AMBIENT_TRACKS } from '../../data/defaults';
import { formatDuration } from '../../utils/dashboardState';

interface MediaWidgetProps {
  trackIndex: number;
  isPlaying: boolean;
  elapsedSec: number;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
}

export function MediaWidget({
  trackIndex,
  isPlaying,
  elapsedSec,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
}: MediaWidgetProps) {
  const track = AMBIENT_TRACKS[trackIndex] ?? AMBIENT_TRACKS[0];

  return (
    <article className="tv-surface rounded-2xl p-6 flex flex-col justify-between gap-5 h-full">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-white">Ambient Player</h2>
        <span className="text-xs text-slate-400 tabular-nums">
          {trackIndex + 1} / {AMBIENT_TRACKS.length}
        </span>
      </div>

      <div className="flex items-center gap-4">
        <div
          className="w-16 h-16 rounded-xl flex items-center justify-center shrink-0 border border-white/10"
          style={{
            background: `radial-gradient(circle at 30% 30%, ${track.accent}55, rgba(15,23,42,0.95))`,
          }}
          aria-hidden="true"
        >
          <Disc3
            className={`w-7 h-7 text-white/90 ${isPlaying ? 'animate-spin' : ''}`}
            style={{ animationDuration: '8s' }}
          />
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-white truncate">{track.title}</h3>
          <p className="text-xs text-slate-300 truncate mt-0.5">{track.artist}</p>
          <p className="text-xs text-slate-400 truncate mt-0.5">{track.album}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="media-progress" className="sr-only">
            Playback position
          </label>
          <input
            id="media-progress"
            type="range"
            min={0}
            max={track.durationSec}
            value={Math.min(elapsedSec, track.durationSec)}
            onChange={(e) => onSeek(Number(e.target.value))}
            className="tv-slider w-full"
          />
          <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
            <span>{formatDuration(elapsedSec)}</span>
            <span>{formatDuration(track.durationSec)}</span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous ambient track"
            className="w-10 h-10 rounded-full bg-white/[0.06] hover:bg-white/[0.14] text-slate-100 inline-flex items-center justify-center cursor-pointer tv-focusable"
          >
            <SkipBack className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause ambient audio' : 'Play ambient audio'}
            className="w-12 h-12 rounded-full bg-slate-100 hover:bg-white text-slate-950 inline-flex items-center justify-center cursor-pointer tv-focusable shadow-sm"
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-current" aria-hidden="true" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Next ambient track"
            className="w-10 h-10 rounded-full bg-white/[0.06] hover:bg-white/[0.14] text-slate-100 inline-flex items-center justify-center cursor-pointer tv-focusable"
          >
            <SkipForward className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
