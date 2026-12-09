import { useId } from 'react';
import {
  CircleDot,
  Crosshair,
  Eye,
  Flame,
  Heart,
  Orbit,
  RotateCcw,
  Shield,
  Sparkles,
  Wind,
  Zap,
} from 'lucide-react';
import { RARITY_CONFIGS } from '../shared/rarities';
import type { SpellCastType, SpellDefinition, SpellElement } from '../shared/types';

export interface SpellEmblemProps {
  spell: SpellDefinition;
  silhouette?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showCastGlyph?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<SpellEmblemProps['size']>, string> = {
  sm: 'h-9 w-9 rounded-lg',
  md: 'h-12 w-12 rounded-xl',
  lg: 'h-16 w-16 rounded-2xl',
  xl: 'h-24 w-24 rounded-2xl',
};

const ICON_SVG_PADDING: Record<NonNullable<SpellEmblemProps['size']>, string> = {
  sm: 'p-1',
  md: 'p-1.5',
  lg: 'p-2',
  xl: 'p-2.5',
};

function ElementVector({
  element,
  primary,
  secondary,
  gradId,
  dimmed = false,
}: {
  element: SpellElement;
  primary: string;
  secondary: string;
  gradId: string;
  dimmed?: boolean;
}) {
  const fillUrl = `url(#${gradId})`;

  switch (element) {
    case 'Fire':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={secondary} />
              <stop offset="100%" stopColor={primary} />
            </linearGradient>
          </defs>
          <path
            d="M34 6c2 10-8 14-8 23 0 4 3 7 6 7 4 0 7-4 6-10 8 5 14 14 14 23 0 11-9 19-20 19S12 60 12 49c0-11 8-19 14-27 4-5 6-10 8-16z"
            fill={dimmed ? '#475569' : fillUrl}
            stroke="#090b1c"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {!dimmed && (
            <path
              d="M32 32c-4 5-6 9-6 14 0 4 3 8 7 8s7-3 7-8c0-6-4-10-8-14z"
              fill="#fef3c7"
              opacity="0.88"
            />
          )}
        </svg>
      );

    case 'Ice':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="50%" stopColor={primary} />
              <stop offset="100%" stopColor={secondary} />
            </linearGradient>
          </defs>
          <polygon
            points="32,5 38,20 55,14 44,29 59,36 44,41 52,55 36,46 32,60 28,46 12,55 20,41 5,36 20,29 9,14 26,20"
            fill={dimmed ? '#475569' : fillUrl}
            stroke="#090b1c"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {!dimmed && <circle cx="32" cy="33" r="6" fill="#ffffff" opacity="0.85" />}
        </svg>
      );

    case 'Lightning':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="55%" stopColor={primary} />
              <stop offset="100%" stopColor={secondary} />
            </linearGradient>
          </defs>
          <polygon
            points="37,5 13,35 30,35 23,59 51,27 34,27"
            fill={dimmed ? '#475569' : fillUrl}
            stroke="#090b1c"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {!dimmed && (
            <polyline
              points="35,12 22,31 32,31"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.7"
            />
          )}
        </svg>
      );

    case 'Earth':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={secondary} />
              <stop offset="100%" stopColor={primary} />
            </linearGradient>
          </defs>
          <polygon
            points="32,7 51,19 56,41 39,56 17,53 8,33 17,15"
            fill={dimmed ? '#475569' : fillUrl}
            stroke="#090b1c"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {!dimmed && (
            <path
              d="M21 20l11 11 14-6M32 31l-4 17"
              stroke="#fef3c7"
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
              opacity="0.82"
            />
          )}
        </svg>
      );

    case 'Wind':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ecfeff" />
              <stop offset="100%" stopColor={primary} />
            </linearGradient>
          </defs>
          <path
            d="M10 25h29c6 0 10-4 10-9s-4-8-9-8c-4 0-7 2-8 6M10 35h37c6 0 10 4 10 9s-4 8-9 8c-4 0-7-2-8-6M14 45h19"
            fill="none"
            stroke={dimmed ? '#475569' : fillUrl}
            strokeWidth="6"
            strokeLinecap="round"
          />
          {!dimmed && (
            <path
              d="M10 25h29c6 0 10-4 10-9M10 35h37c6 0 10 4 10 9"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.7"
            />
          )}
        </svg>
      );

    case 'Water':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#bae6fd" />
              <stop offset="50%" stopColor={primary} />
              <stop offset="100%" stopColor={secondary} />
            </linearGradient>
          </defs>
          <path
            d="M32 7c9 14 19 24 19 35 0 10-8.5 17-19 17S13 52 13 42c0-11 10-21 19-35z"
            fill={dimmed ? '#475569' : fillUrl}
            stroke="#090b1c"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {!dimmed && (
            <path
              d="M23 41c0 6 4 10 9 10"
              fill="none"
              stroke="#ffffff"
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.82"
            />
          )}
        </svg>
      );

    case 'Shadow':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id={gradId} cx="42%" cy="40%" r="60%">
              <stop offset="0%" stopColor={secondary} />
              <stop offset="65%" stopColor={primary} />
              <stop offset="100%" stopColor="#090b1c" />
            </radialGradient>
          </defs>
          <path
            d="M42 10c-13 0-24 10-24 23s11 23 24 23c4 0 8-1 11-3-8-2-14-10-14-20s6-18 14-20c-3-2-7-3-11-3z"
            fill={dimmed ? '#475569' : fillUrl}
            stroke="#090b1c"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {!dimmed && (
            <>
              <circle cx="45" cy="24" r="3" fill="#f17dbb" />
              <circle cx="51" cy="35" r="2" fill="#c084fc" />
            </>
          )}
        </svg>
      );

    case 'Light':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id={gradId} cx="50%" cy="50%" r="52%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor={primary} />
              <stop offset="100%" stopColor={secondary} />
            </radialGradient>
          </defs>
          <polygon
            points="32,4 38,24 59,32 38,40 32,60 26,40 5,32 26,24"
            fill={dimmed ? '#475569' : fillUrl}
            stroke="#090b1c"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {!dimmed && <circle cx="32" cy="32" r="7" fill="#ffffff" opacity="0.9" />}
        </svg>
      );

    default:
      // Arcane
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={secondary} />
              <stop offset="50%" stopColor={primary} />
              <stop offset="100%" stopColor="#35B9E8" />
            </linearGradient>
          </defs>
          <circle
            cx="32"
            cy="32"
            r="22"
            fill="none"
            stroke={dimmed ? '#475569' : primary}
            strokeWidth="3"
            strokeDasharray="6 4"
          />
          <polygon
            points="32,11 49,32 32,53 15,32"
            fill={dimmed ? '#475569' : fillUrl}
            stroke="#090b1c"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {!dimmed && <circle cx="32" cy="32" r="5" fill="#fef08a" />}
        </svg>
      );
  }
}

function getCastTypeCornerGlyph(castType: SpellCastType) {
  switch (castType) {
    case 'heal':
      return Heart;
    case 'shield':
      return Shield;
    case 'orbit':
    case 'vortex':
      return Orbit;
    case 'dash':
      return Wind;
    case 'chain':
      return Zap;
    case 'boomerang':
      return RotateCcw;
    case 'meteor':
      return Flame;
    case 'summon':
      return Eye;
    case 'aoe':
    case 'nova':
      return CircleDot;
    case 'volley':
    case 'projectile':
      return Crosshair;
    default:
      return Sparkles;
  }
}

export function SpellEmblem({
  spell,
  silhouette = false,
  size = 'md',
  showCastGlyph = true,
}: SpellEmblemProps) {
  const gradId = useId();
  const cfg = RARITY_CONFIGS[spell.rarity];
  const CastGlyph = getCastTypeCornerGlyph(spell.castType);

  if (silhouette) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} relative flex shrink-0 items-center justify-center overflow-hidden border-[2.5px] border-[#090b1c] bg-[#0b0e1e] text-slate-500 shadow-[inset_0_2px_0_rgba(255,255,255,0.05)]`}
        aria-hidden="true"
      >
        <div className={`${ICON_SVG_PADDING[size]} h-full w-full opacity-25 grayscale`}>
          <ElementVector
            element={spell.element}
            primary="#475569"
            secondary="#334155"
            gradId={gradId}
            dimmed
          />
        </div>
        <span className="font-display arcane-outline absolute inset-0 flex items-center justify-center text-base font-black text-slate-400/80">
          ?
        </span>
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} relative flex shrink-0 items-center justify-center overflow-hidden border-[2.5px] shadow-[inset_0_2px_0_rgba(255,255,255,0.3)]`}
      style={{
        borderColor: cfg.color,
        background: `radial-gradient(circle at 30% 22%, ${spell.secondaryColor}4d, ${spell.primaryColor}33 65%, #0c0f22 100%)`,
        boxShadow: `0 3px 0 #090b1c, 0 0 12px ${cfg.glowColor}, inset 0 2px 0 rgba(255,255,255,0.28)`,
      }}
    >
      {/* Subtle geometric corner shine for higher rarities */}
      {cfg.order >= 4 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 -left-2 h-5 w-5 rotate-45 opacity-35"
          style={{ backgroundColor: cfg.color }}
        />
      )}

      <div className={`${ICON_SVG_PADDING[size]} h-full w-full`}>
        <ElementVector
          element={spell.element}
          primary={spell.primaryColor}
          secondary={spell.secondaryColor}
          gradId={gradId}
        />
      </div>

      {showCastGlyph && size !== 'sm' && (
        <div
          className="absolute right-0.5 bottom-0.5 flex h-4 w-4 items-center justify-center rounded border border-[#090b1c] bg-[#0b0e20]/95 text-slate-100"
          title={`Cast style: ${spell.castType}`}
        >
          <CastGlyph className="h-2.5 w-2.5" style={{ color: cfg.color }} />
        </div>
      )}
    </div>
  );
}
