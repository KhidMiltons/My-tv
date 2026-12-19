import { ChevronDown, Cloud, CloudRain, Droplets, Moon, Sun, Wind } from 'lucide-react';
import { CITY_WEATHER_LIST } from '../../data/defaults';
import { convertTemp } from '../../utils/dashboardState';

interface WeatherWidgetProps {
  cityId: string;
  unit: 'C' | 'F';
  onChangeCity: (cityId: string) => void;
  onToggleUnit: () => void;
}

function WeatherGlyph({ icon, className }: { icon: 'sun' | 'cloud' | 'rain' | 'moon'; className?: string }) {
  switch (icon) {
    case 'sun':
      return <Sun className={className} aria-hidden="true" />;
    case 'rain':
      return <CloudRain className={className} aria-hidden="true" />;
    case 'moon':
      return <Moon className={className} aria-hidden="true" />;
    default:
      return <Cloud className={className} aria-hidden="true" />;
  }
}

export function WeatherWidget({ cityId, unit, onChangeCity, onToggleUnit }: WeatherWidgetProps) {
  const weather = CITY_WEATHER_LIST.find((c) => c.id === cityId) ?? CITY_WEATHER_LIST[0];
  const currentTemp = convertTemp(weather.tempC, unit);
  const feelsLike = convertTemp(weather.feelsLikeC, unit);

  return (
    <article className="tv-surface rounded-2xl p-6 flex flex-col justify-between gap-5 h-full">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <label htmlFor="weather-city-select" className="sr-only">
            Select city for weather outlook
          </label>
          <div className="relative inline-flex items-center gap-1.5 max-w-full rounded-md pr-1 focus-within:ring-2 focus-within:ring-amber-400/70">
            <span className="text-base font-semibold text-white truncate">
              {weather.city}, {weather.region}
            </span>
            <ChevronDown
              className="w-4 h-4 text-slate-400 shrink-0"
              aria-hidden="true"
            />
            <select
              id="weather-city-select"
              value={weather.id}
              onChange={(e) => onChangeCity(e.target.value)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            >
              {CITY_WEATHER_LIST.map((item) => (
                <option key={item.id} value={item.id} className="bg-slate-900 text-white">
                  {item.city}, {item.region}
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            {weather.condition} · Feels {feelsLike}°{unit}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleUnit}
          aria-label={`Switch temperature unit to ${unit === 'C' ? 'Fahrenheit' : 'Celsius'}`}
          className="px-2.5 py-1.5 text-xs font-medium text-slate-200 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] rounded-lg cursor-pointer tv-focusable whitespace-nowrap shrink-0 tabular-nums"
        >
          °{unit}
        </button>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <WeatherGlyph
            icon={weather.hourly[0]?.icon ?? 'cloud'}
            className="w-10 h-10 text-amber-300/90 shrink-0"
          />
          <span
            className="text-5xl font-medium tracking-tight text-white tabular-nums leading-none"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {currentTemp}°
          </span>
        </div>

        <div className="flex flex-col gap-1.5 text-xs text-slate-300 tabular-nums">
          <div className="flex items-center justify-end gap-1.5">
            <Droplets className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>{weather.humidity}% humidity</span>
          </div>
          <div className="flex items-center justify-end gap-1.5">
            <Wind className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>{weather.windKmh} km/h wind</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 pt-3 border-t border-white/[0.08]">
        {weather.hourly.map((slot) => (
          <div key={slot.time} className="flex flex-col items-center gap-1.5 text-center">
            <span className="text-xs text-slate-400 tabular-nums">{slot.time}</span>
            <WeatherGlyph icon={slot.icon} className="w-4 h-4 text-slate-200" />
            <span className="text-xs font-medium text-white tabular-nums">
              {convertTemp(slot.tempC, unit)}°
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}
