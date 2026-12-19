import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  GripHorizontal,
  Home,
  Moon,
  SlidersHorizontal,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DpadDirection,
  collectFocusableElements,
  findInitialCandidate,
  findNextFocusable,
  getAccessibleLabel,
} from '../utils/dpadNavigation';

interface TvRemoteOverlayProps {
  open: boolean;
  volume: number;
  muted: boolean;
  onClose: () => void;
  onBack: () => void;
  onHome: () => void;
  onOpenQuickSettings: () => void;
  onToggleScreensaver: () => void;
  onVolumeChange: (delta: number) => void;
  onToggleMute: () => void;
}

const REMOTE_WIDTH = 228;
const REMOTE_HEIGHT_EST = 420;

export function TvRemoteOverlay({
  open,
  volume,
  muted,
  onClose,
  onBack,
  onHome,
  onOpenQuickSettings,
  onToggleScreensaver,
  onVolumeChange,
  onToggleMute,
}: TvRemoteOverlayProps) {
  const focusedElRef = useRef<HTMLElement | null>(null);
  const [focusLabel, setFocusLabel] = useState<string>('Press D-pad to start');
  const [lastKey, setLastKey] = useState<string | null>(null);

  // Draggable viewport position
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const h = typeof window !== 'undefined' ? window.innerHeight : 720;
    return {
      x: Math.max(16, w - REMOTE_WIDTH - 32),
      y: Math.max(76, Math.min(92, h - REMOTE_HEIGHT_EST - 24)),
    };
  });
  const dragStateRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null,
  );

  const flashKey = useCallback((name: string) => {
    setLastKey(name);
    window.setTimeout(() => {
      setLastKey((prev) => (prev === name ? null : prev));
    }, 180);
  }, []);

  const clearHighlight = useCallback(() => {
    if (focusedElRef.current) {
      focusedElRef.current.removeAttribute('data-tv-focused');
      focusedElRef.current = null;
    }
    setFocusLabel('Press D-pad to start');
  }, []);

  const applyFocus = useCallback((el: HTMLElement | null) => {
    if (focusedElRef.current && focusedElRef.current !== el) {
      focusedElRef.current.removeAttribute('data-tv-focused');
    }
    focusedElRef.current = el;
    if (!el) {
      setFocusLabel('No focus target');
      return;
    }
    el.setAttribute('data-tv-focused', 'true');
    el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    setFocusLabel(getAccessibleLabel(el));
  }, []);

  const moveFocus = useCallback(
    (direction: DpadDirection) => {
      flashKey(direction);
      const elements = collectFocusableElements(document);
      if (elements.length === 0) {
        applyFocus(null);
        return;
      }

      const candidates = elements.map((el, id) => ({
        id,
        rect: el.getBoundingClientRect(),
      }));

      const currentEl = focusedElRef.current;
      const currentIdx = currentEl ? elements.indexOf(currentEl) : -1;

      if (currentIdx === -1) {
        const initId = findInitialCandidate(candidates);
        applyFocus(initId !== null ? elements[initId] : elements[0]);
        return;
      }

      const currentRect = elements[currentIdx].getBoundingClientRect();
      const nextId = findNextFocusable(currentRect, candidates, direction);
      if (nextId !== null) {
        applyFocus(elements[nextId]);
      } else {
        // Keep focus steady on boundary and gently show edge feedback
        setFocusLabel(`${getAccessibleLabel(elements[currentIdx])} · Edge`);
      }
    },
    [applyFocus, flashKey],
  );

  const pressOk = useCallback(() => {
    flashKey('ok');
    const currentEl = focusedElRef.current;
    if (!currentEl || !document.contains(currentEl)) {
      const elements = collectFocusableElements(document);
      if (elements.length > 0) {
        applyFocus(elements[0]);
      }
      return;
    }
    currentEl.click();
    // Re-sync focus highlight if click opened a dialog or changed views
    window.requestAnimationFrame(() => {
      if (focusedElRef.current && !document.contains(focusedElRef.current)) {
        const elements = collectFocusableElements(document);
        if (elements.length > 0) {
          const initId = findInitialCandidate(
            elements.map((el, id) => ({ id, rect: el.getBoundingClientRect() })),
          );
          applyFocus(initId !== null ? elements[initId] : elements[0]);
        } else {
          applyFocus(null);
        }
      } else if (focusedElRef.current) {
        const elements = collectFocusableElements(document);
        if (elements.length > 0 && !elements.includes(focusedElRef.current)) {
          const initId = findInitialCandidate(
            elements.map((el, id) => ({ id, rect: el.getBoundingClientRect() })),
          );
          applyFocus(initId !== null ? elements[initId] : elements[0]);
        } else {
          setFocusLabel(getAccessibleLabel(focusedElRef.current));
        }
      }
    });
  }, [applyFocus, flashKey]);

  const handleBackPress = useCallback(() => {
    flashKey('back');
    onBack();
    window.requestAnimationFrame(() => {
      const elements = collectFocusableElements(document);
      if (elements.length > 0 && (!focusedElRef.current || !elements.includes(focusedElRef.current))) {
        const initId = findInitialCandidate(
          elements.map((el, id) => ({ id, rect: el.getBoundingClientRect() })),
        );
        applyFocus(initId !== null ? elements[initId] : elements[0]);
      }
    });
  }, [applyFocus, flashKey, onBack]);

  // Clear highlight when closing
  useEffect(() => {
    if (!open) {
      clearHighlight();
    }
  }, [open, clearHighlight]);

  // Clean up attribute on unmount
  useEffect(() => {
    return () => {
      if (focusedElRef.current) {
        focusedElRef.current.removeAttribute('data-tv-focused');
      }
    };
  }, []);

  // Clamp remote inside viewport on resize
  useEffect(() => {
    const onResize = () => {
      setPos((prev) => ({
        x: Math.max(12, Math.min(window.innerWidth - REMOTE_WIDTH - 12, prev.x)),
        y: Math.max(12, Math.min(window.innerHeight - REMOTE_HEIGHT_EST - 12, prev.y)),
      }));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Physical keyboard Arrow / Enter support while remote helper is active
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTyping) return;

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        moveFocus('up');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        moveFocus('down');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        moveFocus('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        moveFocus('right');
      } else if (e.key === 'Enter' && focusedElRef.current) {
        e.preventDefault();
        pressOk();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, moveFocus, pressOk]);

  // Pointer drag handlers
  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    setPos({
      x: Math.max(12, Math.min(window.innerWidth - REMOTE_WIDTH - 12, dragStateRef.current.origX + dx)),
      y: Math.max(12, Math.min(window.innerHeight - 160, dragStateRef.current.origY + dy)),
    });
  };

  const handleDragEnd = () => {
    dragStateRef.current = null;
  };

  if (!open) return null;

  return createPortal(
    <aside
      data-remote-overlay="true"
      aria-label="On-screen TV remote controller helper"
      style={{ left: `${pos.x}px`, top: `${pos.y}px`, width: `${REMOTE_WIDTH}px` }}
      className="fixed z-[90] rounded-[28px] tv-surface-strong text-white shadow-2xl select-none flex flex-col gap-3 p-3.5"
    >
      {/* Draggable Header */}
      <div
        onPointerDown={handleDragStart}
        onPointerMove={handleDragMove}
        onPointerUp={handleDragEnd}
        onPointerCancel={handleDragEnd}
        className="flex items-center justify-between gap-2 px-1 cursor-grab active:cursor-grabbing"
      >
        <div className="flex items-center gap-1.5 text-white/85">
          <GripHorizontal className="w-4 h-4 text-white/55" aria-hidden="true" />
          <span className="text-xs font-semibold tracking-wide">TV Remote</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close remote helper"
          className="w-7 h-7 rounded-full hover:bg-white/15 inline-flex items-center justify-center text-white/75 hover:text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Live Focus Readout */}
      <div
        data-testid="remote-focus-readout"
        className="rounded-xl bg-black/35 border border-white/[0.12] px-2.5 py-2 text-[11px] text-white/85 truncate"
        title={focusLabel}
      >
        <span className="text-amber-300 font-semibold mr-1">Focus:</span>
        <span>{focusLabel}</span>
      </div>

      {/* Utility Row: Back / Home / Quick Settings / Screensaver */}
      <div className="grid grid-cols-4 gap-1.5">
        <button
          type="button"
          onClick={handleBackPress}
          aria-label="Remote Back"
          title="Back"
          className={`h-10 rounded-xl tv-glass-tile inline-flex items-center justify-center cursor-pointer transition-transform ${
            lastKey === 'back' ? 'scale-90 bg-white/30' : ''
          }`}
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => {
            flashKey('home');
            onHome();
          }}
          aria-label="Remote Home"
          title="Home"
          className={`h-10 rounded-xl tv-glass-tile inline-flex items-center justify-center cursor-pointer transition-transform ${
            lastKey === 'home' ? 'scale-90 bg-white/30' : ''
          }`}
        >
          <Home className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => {
            flashKey('quick');
            onOpenQuickSettings();
          }}
          aria-label="Remote Quick Settings"
          title="Quick Settings"
          className={`h-10 rounded-xl tv-glass-tile inline-flex items-center justify-center cursor-pointer transition-transform ${
            lastKey === 'quick' ? 'scale-90 bg-white/30' : ''
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => {
            flashKey('saver');
            onToggleScreensaver();
          }}
          aria-label="Remote Screen Saver"
          title="Screen Saver"
          className={`h-10 rounded-xl tv-glass-tile inline-flex items-center justify-center cursor-pointer transition-transform ${
            lastKey === 'saver' ? 'scale-90 bg-white/30' : ''
          }`}
        >
          <Moon className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Circular Liquid-Glass D-Pad */}
      <div className="relative mx-auto w-[168px] h-[168px] rounded-full bg-white/[0.08] border border-white/[0.22] shadow-[inset_0_1px_1px_rgba(255,255,255,0.32),0_10px_28px_rgba(0,0,0,0.35)] flex items-center justify-center">
        <button
          type="button"
          onClick={() => moveFocus('up')}
          aria-label="D-pad Up"
          className={`absolute top-1.5 left-1/2 -translate-x-1/2 w-12 h-11 rounded-xl inline-flex items-center justify-center text-white/90 hover:text-white hover:bg-white/[0.14] cursor-pointer transition-all ${
            lastKey === 'up' ? 'bg-amber-400/35 text-amber-100 scale-95' : ''
          }`}
        >
          <ChevronUp className="w-6 h-6" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => moveFocus('down')}
          aria-label="D-pad Down"
          className={`absolute bottom-1.5 left-1/2 -translate-x-1/2 w-12 h-11 rounded-xl inline-flex items-center justify-center text-white/90 hover:text-white hover:bg-white/[0.14] cursor-pointer transition-all ${
            lastKey === 'down' ? 'bg-amber-400/35 text-amber-100 scale-95' : ''
          }`}
        >
          <ChevronDown className="w-6 h-6" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => moveFocus('left')}
          aria-label="D-pad Left"
          className={`absolute left-1.5 top-1/2 -translate-y-1/2 w-11 h-12 rounded-xl inline-flex items-center justify-center text-white/90 hover:text-white hover:bg-white/[0.14] cursor-pointer transition-all ${
            lastKey === 'left' ? 'bg-amber-400/35 text-amber-100 scale-95' : ''
          }`}
        >
          <ChevronLeft className="w-6 h-6" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => moveFocus('right')}
          aria-label="D-pad Right"
          className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-11 h-12 rounded-xl inline-flex items-center justify-center text-white/90 hover:text-white hover:bg-white/[0.14] cursor-pointer transition-all ${
            lastKey === 'right' ? 'bg-amber-400/35 text-amber-100 scale-95' : ''
          }`}
        >
          <ChevronRight className="w-6 h-6" aria-hidden="true" />
        </button>

        {/* Center OK Button */}
        <button
          type="button"
          onClick={pressOk}
          aria-label="D-pad OK Select"
          className={`w-16 h-16 rounded-full bg-white text-slate-950 font-bold text-sm tracking-wide shadow-[0_6px_18px_rgba(0,0,0,0.35)] hover:bg-slate-100 inline-flex items-center justify-center cursor-pointer transition-transform ${
            lastKey === 'ok' ? 'scale-90 bg-amber-200' : ''
          }`}
        >
          OK
        </button>
      </div>

      {/* Volume & Mute Rocker */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => {
            flashKey('voldown');
            onVolumeChange(-5);
          }}
          aria-label="Volume down"
          className={`h-9 rounded-xl tv-glass-tile inline-flex items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer transition-transform ${
            lastKey === 'voldown' ? 'scale-95 bg-white/30' : ''
          }`}
        >
          <Volume1 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>−</span>
        </button>
        <button
          type="button"
          onClick={() => {
            flashKey('mute');
            onToggleMute();
          }}
          aria-label={muted ? 'Unmute TV' : 'Mute TV'}
          aria-pressed={muted}
          className={`h-9 rounded-xl inline-flex items-center justify-center text-[11px] font-semibold cursor-pointer transition-transform border ${
            muted
              ? 'bg-amber-400/25 border-amber-300/50 text-amber-100'
              : 'tv-glass-tile text-white'
          } ${lastKey === 'mute' ? 'scale-95' : ''}`}
        >
          {muted ? (
            <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <span className="tabular-nums">{volume}%</span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            flashKey('volup');
            onVolumeChange(5);
          }}
          aria-label="Volume up"
          className={`h-9 rounded-xl tv-glass-tile inline-flex items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer transition-transform ${
            lastKey === 'volup' ? 'scale-95 bg-white/30' : ''
          }`}
        >
          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>+</span>
        </button>
      </div>

      {/* Tiny Footer Tip */}
      <div className="flex items-center justify-between px-1 text-[10px] text-white/55">
        <span>Arrows · Enter · Esc</span>
        <button
          type="button"
          onClick={clearHighlight}
          className="hover:text-white/90 cursor-pointer"
        >
          Clear ring
        </button>
      </div>
    </aside>,
    document.body,
  );
}
