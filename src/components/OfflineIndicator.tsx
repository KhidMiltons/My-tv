import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-5 z-50 inline-flex items-center gap-2 rounded-xl bg-amber-500/90 backdrop-blur-md border border-amber-200/40 px-3.5 py-2 text-xs font-semibold text-white shadow-xl"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Offline Mode — Cached dashboard ready</span>
    </div>
  );
}
