import { Tv, Lightbulb } from 'lucide-react';
import { SmartSceneItem, TvInputPort } from '../../types/dashboard';

interface InputsSmartWidgetProps {
  inputs: TvInputPort[];
  activeInputId: string;
  smartDevices: SmartSceneItem[];
  onSelectInput: (inputId: string) => void;
  onToggleSmartDevice: (id: string) => void;
  onManageInputs: () => void;
}

export function InputsSmartWidget({
  inputs,
  activeInputId,
  smartDevices,
  onSelectInput,
  onToggleSmartDevice,
  onManageInputs,
}: InputsSmartWidgetProps) {
  const quickInputs = inputs.slice(0, 4);

  return (
    <article className="tv-surface rounded-2xl p-6 flex flex-col justify-between gap-5 h-full">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-white">Inputs &amp; Room</h2>
        <button
          type="button"
          onClick={onManageInputs}
          className="text-xs font-medium text-slate-300 hover:text-white cursor-pointer tv-focusable rounded-md px-2 py-1 whitespace-nowrap"
        >
          All Inputs
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {quickInputs.map((port) => {
          const isActive = port.id === activeInputId;
          return (
            <button
              key={port.id}
              type="button"
              onClick={() => onSelectInput(port.id)}
              aria-pressed={isActive}
              className={`text-left px-3 py-2.5 rounded-xl border cursor-pointer tv-focusable transition-colors min-w-0 ${
                isActive
                  ? 'bg-amber-400/15 border-amber-400/45 text-white'
                  : 'bg-white/[0.04] border-white/[0.06] text-slate-200 hover:bg-white/[0.09]'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold truncate">
                <Tv className="w-3.5 h-3.5 shrink-0 text-amber-300/90" aria-hidden="true" />
                <span className="truncate">{port.deviceName}</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">{port.portLabel}</p>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2 pt-3 border-t border-white/[0.08]">
        <span className="text-xs text-slate-400">Living Room Scenes</span>
        <div className="grid grid-cols-2 gap-2">
          {smartDevices.map((dev) => (
            <button
              key={dev.id}
              type="button"
              onClick={() => onToggleSmartDevice(dev.id)}
              aria-pressed={dev.active}
              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs cursor-pointer tv-focusable transition-colors ${
                dev.active
                  ? 'bg-white/14 text-white border border-white/20'
                  : 'bg-white/[0.03] text-slate-400 border border-white/[0.06] hover:bg-white/[0.08]'
              }`}
            >
              <span className="truncate font-medium">{dev.label}</span>
              <Lightbulb
                className={`w-3.5 h-3.5 shrink-0 ${dev.active ? 'text-amber-300' : 'text-slate-500'}`}
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}
