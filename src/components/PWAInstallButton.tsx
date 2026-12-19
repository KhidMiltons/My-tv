import { useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, Download, MonitorSmartphone, Share, Tv, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'home-tile' | 'panel-row' | 'settings-card';
}

export function PWAInstallButton({ variant = 'home-tile' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const buttonLabel = isInstallable ? 'Install App' : isIOS ? 'Add to Home Screen' : 'Install App';
  const subLabel = isInstallable
    ? 'Run fullscreen like a native TV app'
    : isIOS
      ? 'Install via Safari Share menu'
      : 'Install on TV, phone, or desktop';

  return (
    <>
      {variant === 'home-tile' && (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="group tv-surface hover:bg-white/[0.12] rounded-2xl px-4 py-3 inline-flex items-center gap-3 cursor-pointer tv-focusable transition-colors"
        >
          <span className="w-10 h-10 rounded-xl bg-sky-400/20 border border-sky-300/35 text-sky-100 inline-flex items-center justify-center shrink-0">
            <Download className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="text-left">
            <span className="block text-sm font-semibold text-white">{buttonLabel}</span>
            <span className="block text-xs text-white/70">Standalone &amp; offline ready</span>
          </span>
        </button>
      )}

      {variant === 'panel-row' && (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="flex items-center justify-between gap-3 w-full p-4 rounded-2xl tv-glass-tile text-left cursor-pointer tv-focusable"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-emerald-400/25 text-emerald-100 inline-flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-white">{buttonLabel}</span>
              <span className="block text-xs text-white/75 truncate">{subLabel}</span>
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-white/70 shrink-0" aria-hidden="true" />
        </button>
      )}

      {variant === 'settings-card' && (
        <div className="rounded-2xl tv-glass-tile p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-sky-400/20 border border-sky-300/35 text-sky-100 inline-flex items-center justify-center shrink-0">
              <MonitorSmartphone className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-white">Install TCL 55T6D Home</h3>
              <p className="text-xs text-white/70 mt-0.5">{subLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleClick()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-slate-950 text-xs font-semibold hover:bg-slate-100 shadow-sm cursor-pointer tv-focusable shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{buttonLabel}</span>
          </button>
        </div>
      )}

      {showGuide &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-guide-title"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="relative w-full max-w-md rounded-3xl tv-surface-strong p-6 text-white shadow-2xl flex flex-col gap-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-2xl bg-white/[0.12] border border-white/[0.22] inline-flex items-center justify-center shrink-0">
                    {isIOS ? (
                      <Share className="w-4 h-4 text-sky-200" aria-hidden="true" />
                    ) : (
                      <Tv className="w-4 h-4 text-sky-200" aria-hidden="true" />
                    )}
                  </span>
                  <div>
                    <h3 id="pwa-install-guide-title" className="text-base font-semibold text-white">
                      {isIOS ? 'Install on iPhone or iPad' : 'Install TCL 55T6D Home'}
                    </h3>
                    <p className="text-xs text-white/70">Standalone app · Offline cached</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install instructions"
                  className="w-8 h-8 rounded-full hover:bg-white/15 inline-flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {isIOS ? (
                <ol className="flex flex-col gap-2.5 text-xs text-white/85 leading-relaxed list-decimal list-inside rounded-2xl bg-black/25 border border-white/[0.1] p-4">
                  <li>
                    Tap the <strong className="text-white">Share</strong> button in Safari&apos;s toolbar.
                  </li>
                  <li>
                    Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
                  </li>
                  <li>
                    Tap <strong className="text-white">Add</strong> to launch fullscreen from your home screen.
                  </li>
                </ol>
              ) : (
                <div className="flex flex-col gap-3 text-xs text-white/85 leading-relaxed">
                  <div className="rounded-2xl bg-black/25 border border-white/[0.1] p-3.5">
                    <p className="font-semibold text-white mb-1">1. Instant Browser / TV Install (PWA)</p>
                    <p>
                      Open the shared app URL directly in Chrome, Edge, or your TV browser (outside this preview frame), then click the <strong className="text-white">Install</strong> icon in the address bar or menu → <strong className="text-white">Add to Home screen</strong>.
                    </p>
                  </div>
                  <div className="rounded-2xl bg-black/25 border border-white/[0.1] p-3.5">
                    <p className="font-semibold text-white mb-1">2. Full Android TV Launcher APK</p>
                    <p>
                      To replace the TV home button natively, push this project to GitHub and download the built <strong className="text-white">TCL-55T6D-Launcher-APK</strong> from the Actions tab (see <span className="font-mono text-white/90">android-launcher/BUILD_AND_INSTALL.md</span>).
                    </p>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 rounded-xl bg-white text-slate-950 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
