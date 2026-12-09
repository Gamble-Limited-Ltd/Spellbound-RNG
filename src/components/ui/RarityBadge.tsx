import { RARITY_CONFIGS } from '../../shared/rarities';
import type { RarityTier } from '../../shared/types';

export interface RarityBadgeProps {
  rarity: RarityTier;
  oneInText?: string;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

export function RarityBadge({
  rarity,
  oneInText,
  size = 'sm',
  className = '',
}: RarityBadgeProps) {
  const cfg = RARITY_CONFIGS[rarity];
  const sizeClass =
    size === 'xs'
      ? 'px-2 py-0.5 text-[10px]'
      : size === 'md'
        ? 'px-3 py-1 text-xs'
        : 'px-2.5 py-0.5 text-[11px]';

  return (
    <span
      className={`font-display inline-flex shrink-0 items-center gap-1.5 rounded-md border-[1.5px] font-bold tracking-wider whitespace-nowrap uppercase shadow-[0_2px_0_#090b1c] ${sizeClass} ${cfg.textClass} ${className}`}
      style={{
        backgroundColor: '#0e1127',
        borderColor: cfg.color,
        boxShadow: `0 2px 0 #090b1c, 0 0 10px ${cfg.glowColor}`,
      }}
    >
      <span
        aria-hidden="true"
        className="inline-block h-1.5 w-1.5 shrink-0 rotate-45"
        style={{ backgroundColor: cfg.color }}
      />
      <span>{rarity}</span>
      {oneInText && (
        <span className="font-mono-num text-[10px] font-bold opacity-85">({oneInText})</span>
      )}
    </span>
  );
}
