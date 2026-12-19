import { formatClock } from '../../utils/dashboardState';

interface ClockWidgetProps {
  now: Date;
  use24Hour: boolean;
  greetingName: string;
  wallpaperName: string;
  activeInputLabel: string;
  pictureMode: string;
  sleepRemaining: string | null;
  onToggle24h: () => void;
}

export function ClockWidget({
  now,
  use24Hour,
  greetingName,
  wallpaperName,
  activeInputLabel,
  pictureMode,
  sleepRemaining,
  onToggle24h,
}: ClockWidgetProps) {
  const { time, period, dateLabel, greeting } = formatClock(now, use24Hour);

  return (
    <article className="tv-surface rounded-2xl p-6 flex flex-col justify-between gap-5 h-full">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-amber-300/90">
            {greeting}, {greetingName}
          </p>
          <p className="text-sm text-slate-200/85 mt-1">{dateLabel}</p>
        </div>

        <button
          type="button"
          onClick={onToggle24h}
          aria-label={use24Hour ? 'Switch to 12-hour clock' : 'Switch to 24-hour clock'}
          className="px-3 py-1.5 text-xs font-medium text-slate-100 bg-white/[0.08] hover:bg-white/[0.16] border border-white/[0.12] rounded-lg cursor-pointer tv-focusable whitespace-nowrap shrink-0"
        >
          {use24Hour ? '24h' : '12h'}
        </button>
      </div>

      <div className="flex flex-wrap items-baseline gap-3">
        <div
          className="text-6xl sm:text-7xl font-medium tracking-tight text-white tabular-nums leading-none"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {time}
        </div>
        {period && (
          <span
            className="text-xl sm:text-2xl font-medium text-slate-300/85 tabular-nums"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {period}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-300/85 pt-3 border-t border-white/[0.08]">
        <span>{activeInputLabel}</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span>{pictureMode}</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span>Live wallpaper: {wallpaperName}</span>
        {sleepRemaining && (
          <>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="text-amber-300 tabular-nums">Sleep in {sleepRemaining}</span>
          </>
        )}
      </div>
    </article>
  );
}
