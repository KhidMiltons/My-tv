import { useState } from 'react';
import { Cast, Check, Cable, Edit3, Usb } from 'lucide-react';
import { PictureMode, TvInputPort } from '../types/dashboard';

interface InputsViewProps {
  inputs: TvInputPort[];
  activeInputId: string;
  onSelectInput: (id: string) => void;
  onUpdateInput: (id: string, patch: Partial<TvInputPort>) => void;
}

const PICTURE_MODES: PictureMode[] = ['Cinema', 'QLED Vivid', 'Game 120Hz', 'Sports'];

export function InputsView({
  inputs,
  activeInputId,
  onSelectInput,
  onUpdateInput,
}: InputsViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

  const startEdit = (port: TvInputPort) => {
    setEditingId(port.id);
    setDraftName(port.deviceName);
  };

  const commitEdit = (id: string) => {
    const cleaned = draftName.trim();
    if (cleaned) {
      onUpdateInput(id, { deviceName: cleaned });
    }
    setEditingId(null);
  };

  const renderIcon = (kind: TvInputPort['kind']) => {
    switch (kind) {
      case 'usb':
        return <Usb className="w-5 h-5" aria-hidden="true" />;
      case 'cast':
        return <Cast className="w-5 h-5" aria-hidden="true" />;
      default:
        return <Cable className="w-5 h-5" aria-hidden="true" />;
    }
  };

  return (
    <section className="flex flex-col gap-6">
      <div className="tv-surface rounded-2xl p-6">
        <h1
          className="text-2xl sm:text-3xl font-semibold tracking-tight text-white"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Inputs &amp; HDMI Sources
        </h1>
        <p className="text-sm text-slate-300/85 mt-1">
          Switch the active source on your TCL 55T6D, rename connected devices, and pair a default picture mode.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {inputs.map((port) => {
          const isActive = port.id === activeInputId;
          const isEditing = editingId === port.id;

          return (
            <article
              key={port.id}
              className={`tv-surface rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                isActive ? 'ring-2 ring-amber-400/75 border-amber-400/40' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      isActive ? 'bg-amber-400 text-slate-950' : 'bg-white/[0.07] text-slate-200'
                    }`}
                  >
                    {renderIcon(port.kind)}
                  </span>
                  <div className="min-w-0">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          commitEdit(port.id);
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <label htmlFor={`rename-${port.id}`} className="sr-only">
                          Rename {port.portLabel}
                        </label>
                        <input
                          id={`rename-${port.id}`}
                          type="text"
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          autoFocus
                          className="w-36 bg-white/[0.09] border border-amber-400/60 rounded-md px-2 py-1 text-sm text-white focus:outline-none"
                        />
                        <button
                          type="submit"
                          aria-label="Save device name"
                          className="p-1 rounded-md bg-amber-400 text-slate-950 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </form>
                    ) : (
                      <h2 className="text-base font-semibold text-white truncate">
                        {port.deviceName}
                      </h2>
                    )}
                    <p className="text-xs text-slate-400 mt-0.5">
                      {port.portLabel} · {port.spec}
                    </p>
                  </div>
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => startEdit(port)}
                    aria-label={`Rename ${port.deviceName}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
                  >
                    <Edit3 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Auto Picture Mode</span>
                  <label htmlFor={`pic-${port.id}`} className="sr-only">
                    Default picture mode for {port.portLabel}
                  </label>
                  <select
                    id={`pic-${port.id}`}
                    value={port.recommendedPicture}
                    onChange={(e) =>
                      onUpdateInput(port.id, {
                        recommendedPicture: e.target.value as PictureMode,
                      })
                    }
                    className="bg-slate-900 border border-white/[0.12] rounded-md px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-amber-400/70"
                  >
                    {PICTURE_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => onUpdateInput(port.id, { connected: !port.connected })}
                    className="text-xs text-slate-300 hover:text-white cursor-pointer"
                  >
                    {port.connected ? 'Cable detected' : 'No signal'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectInput(port.id)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer tv-focusable whitespace-nowrap ${
                      isActive
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-100 hover:bg-white text-slate-950'
                    }`}
                  >
                    {isActive ? 'Active Input' : 'Switch Input'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
