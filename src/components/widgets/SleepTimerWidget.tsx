import { MoonStar, Plus, PowerOff } from 'lucide-react';
import {
  computeSleepProgress,
  formatCountdown,
  formatShutdownTime,
} from '../../utils/dashboardState';

interface SleepTimerWidgetProps {
  now: Date;
  use24Hour: boolean;
  sleepTimerMinutes: number | null;
  sleepEndsAt: number | null;
  onSetSleepTimer: (minutes: number | null) => void;
  onExtendSleepTimer: (extraMinutes: number) => void;
}

const SLEEP_PRESETS = [15, 30, 60, 90, 120];
const RING_RADIUS = 50;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function SleepTimerWidget({
  now,
  use24Hour,
  sleepTimerMinutes,
  sleepEndsAt,
  onSetSleepTimer,
  onExtendSleepTimer,
}: SleepTimerWidgetProps) {
  const { isActive, remainingMs, percentRemaining } = computeSleepProgress(
    sleepTimerMinutes,
    sleepEndsAt,
    now.getTime(),
  );

  const strokeOffset = RING_CIRCUMFERENCE * (1 - percentRemaining / 100);
  const countdownLabel = isActive ? formatCountdown(remainingMs) : 'Off';
  const shutdownLabel =
    isActive && sleepEndsAt
      ? `Auto-shutdown at ${formatShutdownTime(sleepEndsAt, use24Hour)}`
      : 'Schedule TV auto-shutdown';

  return (
    <article
      className="tv-surface rounded-2xl p-6 flex flex-col justify-between gap-4 h-full"
      aria-label="Sleep Timer Countdown widget"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 border ${
              isActive
                ? 'bg-amber-400/20 border-amber-300/45 text-amber-200'
                : 'bg-white/[0.08] border-white/[0.16] text-white/85'
            }`}
          >
            <MoonStar className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-white leading-tight truncate">
              Sleep Timer
            </h2>
            <p className="text-xs text-white/70 truncate mt-0.5">{shutdownLabel}</p>
          </div>
        </div>

        <span
          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 border ${
            isActive
              ? 'bg-amber-400/20 border-amber-300/45 text-amber-100'
              : 'bg-white/[0.06] border-white/[0.12] text-white/70'
          }`}
        >
          {isActive ? 'Scheduled' : 'Off'}
        </span>
      </div>

      {/* Circular Countdown Ring */}
      <div className="flex items-center justify-center gap-5 py-1">
        <div className="relative w-[124px] h-[124px] shrink-0 flex items-center justify-center">
          <svg
            viewBox="0 0 120 120"
            className="w-full h-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="60"
              cy="60"
              r={RING_RADIUS}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="7"
            />
            {isActive && (
              <circle
                cx="60"
                cy="60"
                r={RING_RADIUS}
                fill="none"
                stroke="#F59E0B"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={strokeOffset}
                className="transition-[stroke-dashoffset] duration-700 ease-linear"
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
            <span
              data-testid="sleep-timer-countdown"
              className="text-2xl font-semibold tracking-tight text-white tabular-nums leading-none"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {countdownLabel}
            </span>
            <span className="text-[10px] font-medium uppercase tracking-wider text-white/60 mt-1.5">
              {isActive ? 'Remaining' : 'Ready'}
            </span>
          </div>
        </div>

        {/* Active quick actions (+15m / Cancel) */}
        {isActive && (
          <div className="flex flex-col gap-2 min-w-[104px]">
            <button
              type="button"
              onClick={() => onExtendSleepTimer(15)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl tv-glass-tile text-xs font-semibold text-white cursor-pointer tv-focusable whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>15 min</span>
            </button>
            <button
              type="button"
              onClick={() => onSetSleepTimer(null)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/35 text-xs font-semibold text-rose-100 cursor-pointer tv-focusable whitespace-nowrap transition-colors"
            >
              <PowerOff className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cancel</span>
            </button>
          </div>
        )}
      </div>

      {/* Quick Presets */}
      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-medium text-white/65">Quick Schedule</span>
        <div className="grid grid-cols-5 gap-1.5 bg-black/20 border border-white/[0.08] p-1 rounded-xl">
          {SLEEP_PRESETS.map((mins) => {
            const active = isActive && sleepTimerMinutes === mins;
            return (
              <button
                key={mins}
                type="button"
                onClick={() => onSetSleepTimer(mins)}
                aria-pressed={active}
                className={`py-2 text-xs font-semibold rounded-lg cursor-pointer tv-focusable whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-white/85 hover:bg-white/[0.12] hover:text-white'
                }`}
              >
                {mins}m
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}
