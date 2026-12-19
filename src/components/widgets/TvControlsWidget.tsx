import { Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { PictureMode, SoundMode, TvHardwareState } from '../../types/dashboard';

interface TvControlsWidgetProps {
  hardware: TvHardwareState;
  sleepRemaining: string | null;
  onUpdate: (patch: Partial<TvHardwareState>) => void;
  onSetSleepTimer: (minutes: number | null) => void;
}

const PICTURE_MODES: PictureMode[] = ['Cinema', 'QLED Vivid', 'Game 120Hz', 'Sports'];
const SOUND_MODES: SoundMode[] = ['Dolby Atmos', 'Night', 'Clear Voice', 'Standard'];
const SLEEP_OPTIONS: { label: string; value: number | null }[] = [
  { label: 'Off', value: null },
  { label: '15m', value: 15 },
  { label: '30m', value: 30 },
  { label: '60m', value: 60 },
  { label: '90m', value: 90 },
];

export function TvControlsWidget({
  hardware,
  sleepRemaining,
  onUpdate,
  onSetSleepTimer,
}: TvControlsWidgetProps) {
  return (
    <article className="tv-surface rounded-2xl p-6 flex flex-col gap-4 h-full">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-white">Picture &amp; Sound</h2>
        <button
          type="button"
          onClick={() => onUpdate({ eyeComfort: !hardware.eyeComfort })}
          aria-pressed={hardware.eyeComfort}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer tv-focusable whitespace-nowrap shrink-0 transition-colors ${
            hardware.eyeComfort
              ? 'bg-amber-400/20 border-amber-400/50 text-amber-200'
              : 'bg-white/[0.05] border-white/[0.08] text-slate-300 hover:bg-white/[0.1]'
          }`}
        >
          <Moon className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Warm Tint</span>
        </button>
      </div>

      {/* Picture Mode */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-slate-400">Picture Mode</span>
        <div className="grid grid-cols-2 gap-1.5">
          {PICTURE_MODES.map((mode) => {
            const active = hardware.pictureMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onUpdate({ pictureMode: mode })}
                aria-pressed={active}
                className={`px-2.5 py-2 text-xs font-medium rounded-lg cursor-pointer tv-focusable whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-slate-100 text-slate-950'
                    : 'bg-white/[0.05] text-slate-200 hover:bg-white/[0.1]'
                }`}
              >
                {mode}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sound Mode */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-slate-400">Sound Mode</span>
        <div className="grid grid-cols-2 gap-1.5">
          {SOUND_MODES.map((mode) => {
            const active = hardware.soundMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onUpdate({ soundMode: mode })}
                aria-pressed={active}
                className={`px-2.5 py-2 text-xs font-medium rounded-lg cursor-pointer tv-focusable whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                    : 'bg-white/[0.05] text-slate-200 border border-transparent hover:bg-white/[0.1]'
                }`}
              >
                {mode}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sliders */}
      <div className="flex flex-col gap-3 pt-1">
        <div className="flex items-center gap-3">
          <Sun className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          <label htmlFor="tv-brightness" className="sr-only">
            Panel brightness
          </label>
          <input
            id="tv-brightness"
            type="range"
            min={15}
            max={100}
            value={hardware.brightness}
            onChange={(e) => onUpdate({ brightness: Number(e.target.value) })}
            className="tv-slider flex-1"
          />
          <span className="text-xs text-slate-200 tabular-nums w-9 text-right">
            {hardware.brightness}%
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onUpdate({ muted: !hardware.muted })}
            aria-label={hardware.muted ? 'Unmute volume' : 'Mute volume'}
            className="text-slate-300 hover:text-white cursor-pointer shrink-0 rounded-md p-0.5 tv-focusable"
          >
            {hardware.muted || hardware.volume === 0 ? (
              <VolumeX className="w-4 h-4 text-amber-300" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
          <label htmlFor="tv-volume" className="sr-only">
            Volume level
          </label>
          <input
            id="tv-volume"
            type="range"
            min={0}
            max={100}
            value={hardware.muted ? 0 : hardware.volume}
            onChange={(e) => onUpdate({ volume: Number(e.target.value), muted: false })}
            className="tv-slider flex-1"
          />
          <span className="text-xs text-slate-200 tabular-nums w-9 text-right">
            {hardware.muted ? 'Mute' : `${hardware.volume}%`}
          </span>
        </div>
      </div>

      {/* Sleep Timer */}
      <div className="flex flex-col gap-1.5 pt-2 border-t border-white/[0.08]">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Sleep Timer</span>
          {sleepRemaining && (
            <span className="text-amber-300 font-medium tabular-nums">{sleepRemaining}</span>
          )}
        </div>
        <div className="flex items-center gap-1 bg-white/[0.04] p-1 rounded-lg">
          {SLEEP_OPTIONS.map((opt) => {
            const active = hardware.sleepTimerMinutes === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => onSetSleepTimer(opt.value)}
                aria-pressed={active}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                  active ? 'bg-white/15 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}
