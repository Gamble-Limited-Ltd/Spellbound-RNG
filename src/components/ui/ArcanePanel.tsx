import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

export interface ArcanePanelProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  headerRibbonClass?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  onClose?: () => void;
  headerRight?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

const SIZE_CLASSES: Record<NonNullable<ArcanePanelProps['size']>, string> = {
  sm: 'max-w-md w-full max-h-[82vh]',
  md: 'max-w-2xl w-full max-h-[85vh]',
  lg: 'max-w-4xl w-full max-h-[88vh]',
  xl: 'max-w-6xl w-full max-h-[90vh]',
  full: 'max-w-[95vw] w-full h-[90vh]',
};

export function ArcanePanel({
  title,
  subtitle,
  icon,
  headerRibbonClass = 'from-[#2e2768] via-[#212554] to-[#171a35]',
  size = 'lg',
  onClose,
  headerRight,
  children,
  className = '',
  bodyClassName = '',
}: ArcanePanelProps) {
  useEffect(() => {
    if (!onClose) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
          return;
        }
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060814]/72 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && onClose) {
          onClose();
        }
      }}
    >
      <div
        className={`arcane-panel relative flex flex-col overflow-hidden rounded-3xl text-slate-100 ${SIZE_CLASSES[size]} ${className}`}
      >
        {/* Subtle corner jewel accents */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 left-2 z-10 h-2.5 w-2.5 rotate-45 border border-[#090b1c] bg-[#35B9E8]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 right-2 z-10 h-2.5 w-2.5 rotate-45 border border-[#090b1c] bg-[#35B9E8]"
        />

        {/* Arcane Ribbon Header */}
        <div
          className={`flex shrink-0 items-center justify-between gap-3 border-b-[2.5px] border-[#090b1c] bg-gradient-to-r px-5 py-3.5 ${headerRibbonClass}`}
        >
          <div className="flex min-w-0 items-center gap-3">
            {icon && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#090b1c] bg-[#121530] text-[#F2C653] shadow-[0_3px_0_#090b1c,inset_0_1px_0_rgba(255,255,255,0.2)]">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-display arcane-outline truncate text-xl font-bold tracking-wide text-white sm:text-2xl">
                {title}
              </h2>
              {subtitle && (
                <p className="truncate text-xs font-medium text-sky-200/85">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {headerRight}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="arcane-btn arcane-btn-red inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-white"
              >
                <X className="h-5 w-5 stroke-[2.75]" />
              </button>
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className={`game-scroll min-h-0 flex-1 overflow-y-auto p-4 sm:p-5 ${bodyClassName}`}>
          {children}
        </div>
      </div>
    </div>
  );
}
