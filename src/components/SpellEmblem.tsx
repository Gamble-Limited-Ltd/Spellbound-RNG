import {
  Compass,
  Crown,
  Droplets,
  Eye,
  Flame,
  Ghost,
  Orbit,
  Shield,
  Snowflake,
  Sparkles,
  Sun,
  Wind,
  Zap,
} from 'lucide-react';
import type { SpellDefinition } from '../shared/types';

interface SpellEmblemProps {
  spell: SpellDefinition;
  silhouette?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function SpellEmblem({ spell, silhouette = false, size = 'md' }: SpellEmblemProps) {
  const dims =
    size === 'lg' ? 'h-16 w-16' : size === 'sm' ? 'h-9 w-9' : 'h-12 w-12';
  const iconSize =
    size === 'lg' ? 'h-7 w-7' : size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  const renderGlyph = () => {
    switch (spell.element) {
      case 'Fire':
        return <Flame className={iconSize} />;
      case 'Ice':
        return <Snowflake className={iconSize} />;
      case 'Lightning':
        return <Zap className={iconSize} />;
      case 'Wind':
        return <Wind className={iconSize} />;
      case 'Water':
        return <Droplets className={iconSize} />;
      case 'Shadow':
        return spell.castType === 'vortex' ? (
          <Orbit className={iconSize} />
        ) : (
          <Ghost className={iconSize} />
        );
      case 'Light':
        return spell.castType === 'shield' ? (
          <Shield className={iconSize} />
        ) : (
          <Sun className={iconSize} />
        );
      case 'Earth':
        return <Compass className={iconSize} />;
      default:
        return spell.rarity === 'Apex' ? (
          <Crown className={iconSize} />
        ) : spell.castType === 'orbit' ? (
          <Orbit className={iconSize} />
        ) : spell.castType === 'summon' ? (
          <Eye className={iconSize} />
        ) : (
          <Sparkles className={iconSize} />
        );
    }
  };

  if (silhouette) {
    return (
      <div
        className={`${dims} relative flex shrink-0 items-center justify-center rounded-xl border-[2.5px] border-[#090d1a] bg-[#0e1427] text-slate-600 shadow-[inset_0_2px_0_rgba(255,255,255,0.06)]`}
        aria-hidden="true"
      >
        <div className="opacity-35 grayscale">{renderGlyph()}</div>
      </div>
    );
  }

  return (
    <div
      className={`${dims} relative flex shrink-0 items-center justify-center rounded-xl border-[2.5px] border-[#090d1a] shadow-[inset_0_2px_0_rgba(255,255,255,0.28)]`}
      style={{
        background: `radial-gradient(circle at 30% 25%, ${spell.secondaryColor}44, ${spell.primaryColor}33 70%, #0b1020)`,
        color: spell.primaryColor,
      }}
    >
      {renderGlyph()}
    </div>
  );
}
