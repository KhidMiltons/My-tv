import { TvApp } from '../types/dashboard';

interface AppBadgeProps {
  app: TvApp;
  size?: 'sm' | 'md' | 'lg';
}

export function AppBadge({ app, size = 'md' }: AppBadgeProps) {
  const sizeClass =
    size === 'sm'
      ? 'w-9 h-9 text-xs'
      : size === 'lg'
        ? 'w-14 h-14 text-lg'
        : 'w-11 h-11 text-sm';

  const renderMark = () => {
    switch (app.id) {
      case 'netflix':
        return (
          <svg viewBox="0 0 32 32" className="w-[58%] h-[58%] relative z-10" aria-hidden="true">
            <path d="M8 5h4.2l7.6 15.8V5H24v22h-4.2l-7.6-15.8V27H8V5z" fill="#fff" />
          </svg>
        );
      case 'youtube':
        return (
          <svg viewBox="0 0 32 32" className="w-[58%] h-[58%] relative z-10" aria-hidden="true">
            <path d="M13 10.5l9.5 5.5-9.5 5.5v-11z" fill="#fff" />
          </svg>
        );
      case 'prime-video':
        return (
          <svg viewBox="0 0 32 32" className="w-[58%] h-[58%] relative z-10" aria-hidden="true">
            <path
              d="M7 18.5c4.5 3.6 13.5 3.6 18 0"
              stroke="#fff"
              strokeWidth="2.6"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M22.5 16.5l3 1.7-1.6 3"
              stroke="#fff"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <circle cx="11.5" cy="12" r="2.2" fill="#fff" />
            <circle cx="20.5" cy="12" r="2.2" fill="#fff" />
          </svg>
        );
      case 'disney-plus':
        return (
          <svg viewBox="0 0 32 32" className="w-[58%] h-[58%] relative z-10" aria-hidden="true">
            <path
              d="M6.5 18.5c3-7.5 14-9.5 18.5-3.5"
              stroke="#fff"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
            <path d="M11 22h10M16 17v10" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        );
      case 'spotify':
        return (
          <svg viewBox="0 0 32 32" className="w-[58%] h-[58%] relative z-10" aria-hidden="true">
            <path
              d="M7 12.2c6.2-1.8 13-1.4 18.2 1.2M8.4 17c5-1.4 10.6-1 14.8 1.2M9.8 21.6c4-1 8.4-.7 11.6 1"
              stroke="#fff"
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        );
      case 'plex':
        return (
          <svg viewBox="0 0 32 32" className="w-[58%] h-[58%] relative z-10" aria-hidden="true">
            <path d="M11 7h5.5l6.5 9-6.5 9H11l6.5-9L11 7z" fill="#111827" />
          </svg>
        );
      case 'apple-tv':
        return (
          <svg viewBox="0 0 32 32" className="w-[58%] h-[58%] relative z-10" aria-hidden="true">
            <rect x="6" y="8" width="20" height="14" rx="2.5" stroke="#0f172a" strokeWidth="2.4" fill="none" />
            <path d="M11.5 25.5h9" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        );
      case 'twitch':
        return (
          <svg viewBox="0 0 32 32" className="w-[58%] h-[58%] relative z-10" aria-hidden="true">
            <path
              d="M8 6h17v12l-4.5 4.5H15l-3.5 3.5v-3.5H8V6z"
              stroke="#fff"
              strokeWidth="2.2"
              strokeLinejoin="round"
              fill="none"
            />
            <path d="M14.5 11v5M19.5 11v5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        );
      default:
        return (
          <span
            className="relative z-10 font-semibold tracking-tight text-white drop-shadow-xs"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {app.glyph}
          </span>
        );
    }
  };

  return (
    <span
      className={`${sizeClass} ios-squircle relative inline-flex items-center justify-center shrink-0 select-none overflow-hidden`}
      style={{
        background: `linear-gradient(165deg, ${app.accent} 0%, ${app.accent}D9 65%, rgba(0,0,0,0.45) 145%)`,
      }}
      aria-hidden="true"
    >
      <span
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 42%, rgba(0,0,0,0) 60%)',
        }}
      />
      {renderMark()}
    </span>
  );
}
