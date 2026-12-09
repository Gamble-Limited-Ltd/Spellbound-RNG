import { Coins, Crown, Gem, Layers, Sparkles } from 'lucide-react';

export interface CurrencyBarProps {
  gold: number;
  gems: number;
  apexTokens: number;
  wizardLevel?: number;
  nextWorldLevel?: number | null;
  towerLayer?: number;
  nextAreaLayer?: number | null;
  compact?: boolean;
  onTokensClick?: () => void;
}

function formatCompact(val: number): string {
  if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(2).replace(/\.00$/, '')}B`;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2).replace(/\.00$/, '')}M`;
  if (val >= 100_000) return `${(val / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return val.toLocaleString();
}

export function CurrencyBar({
  gold,
  gems,
  apexTokens,
  wizardLevel,
  nextWorldLevel,
  towerLayer,
  nextAreaLayer,
  compact = false,
  onTokensClick,
}: CurrencyBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {typeof wizardLevel === 'number' && (
        <div
          className="arcane-card flex h-10 shrink-0 items-center gap-2 rounded-xl px-3"
          title={`Wizard Level ${wizardLevel}${nextWorldLevel ? ` · Next milestone Layer ${nextWorldLevel}` : ''}`}
        >
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#090b1c] bg-gradient-to-b from-[#9878f0] to-[#5e38c2] text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <div className="flex flex-col leading-none">
            <div className="flex items-baseline gap-1">
              <span className="font-display text-[11px] font-bold tracking-wide text-slate-300 uppercase">
                Lv
              </span>
              <span className="font-mono-num arcane-outline text-sm font-extrabold text-white">
                {wizardLevel}
              </span>
            </div>
            {!compact && (
              <span className="mt-0.5 text-[10px] font-semibold text-purple-200/80">
                Wizard
              </span>
            )}
          </div>
        </div>
      )}

      {typeof towerLayer === 'number' && (
        <div
          className="arcane-card flex h-10 shrink-0 items-center gap-2 rounded-xl px-3"
          title={
            nextAreaLayer
              ? `Middle Arena Layer ${towerLayer} · Next World unlocks at Layer ${nextAreaLayer}`
              : `Middle Arena Layer ${towerLayer} · All 4 Worlds unlocked`
          }
        >
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#090b1c] bg-gradient-to-b from-[#45D69A] to-[#0f9b6e] text-[#05291d]">
            <Layers className="h-3.5 w-3.5 stroke-[2.5]" />
          </div>
          <div className="flex flex-col leading-none">
            <div className="flex items-baseline gap-1">
              <span className="font-display text-[10px] font-bold tracking-wide text-emerald-300 uppercase">
                Layer
              </span>
              <span className="font-mono-num arcane-outline text-sm font-extrabold text-white">
                {towerLayer}
              </span>
            </div>
            {nextAreaLayer !== undefined && (
              <span className="font-mono-num mt-0.5 text-[10px] font-semibold text-sky-300/85">
                {nextAreaLayer ? `Area @ ${nextAreaLayer}` : 'Max Realm'}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Gold */}
      <div
        className="arcane-card flex h-10 shrink-0 items-center gap-2 rounded-xl px-3"
        title={`Gold: ${gold.toLocaleString()}`}
      >
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#090b1c] bg-gradient-to-b from-[#fae082] to-[#d99416] text-[#281904]">
          <Coins className="h-3.5 w-3.5 stroke-[2.5]" />
        </div>
        <div className="flex flex-col leading-none">
          {!compact && (
            <span className="text-[10px] font-bold tracking-wider text-amber-300/80 uppercase">
              Gold
            </span>
          )}
          <span className="font-mono-num arcane-outline text-sm font-extrabold text-[#F2C653]">
            {formatCompact(gold)}
          </span>
        </div>
      </div>

      {/* Gems */}
      <div
        className="arcane-card flex h-10 shrink-0 items-center gap-2 rounded-xl px-3"
        title={`Gems: ${gems.toLocaleString()}`}
      >
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#090b1c] bg-gradient-to-b from-[#67d5fa] to-[#1a8bc2] text-white">
          <Gem className="h-3.5 w-3.5 stroke-[2.5]" />
        </div>
        <div className="flex flex-col leading-none">
          {!compact && (
            <span className="text-[10px] font-bold tracking-wider text-sky-300/85 uppercase">
              Gems
            </span>
          )}
          <span className="font-mono-num arcane-outline text-sm font-extrabold text-[#35B9E8]">
            {formatCompact(gems)}
          </span>
        </div>
      </div>

      {/* Apex Tokens */}
      {onTokensClick ? (
        <button
          type="button"
          onClick={onTokensClick}
          title={`Apex Tokens: ${apexTokens.toLocaleString()} · Open Apex Shop (K)`}
          className="arcane-card flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3 transition-transform hover:-translate-y-0.5"
        >
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#090b1c] bg-gradient-to-b from-[#f69bce] to-[#b83d82] text-white">
            <Crown className="h-3.5 w-3.5 stroke-[2.5]" />
          </div>
          <div className="flex flex-col text-left leading-none">
            {!compact && (
              <span className="text-[10px] font-bold tracking-wider text-pink-300/85 uppercase">
                Tokens
              </span>
            )}
            <span className="font-mono-num arcane-outline text-sm font-extrabold text-[#F17DBB]">
              {formatCompact(apexTokens)}
            </span>
          </div>
        </button>
      ) : (
        <div
          className="arcane-card flex h-10 shrink-0 items-center gap-2 rounded-xl px-3"
          title={`Apex Tokens: ${apexTokens.toLocaleString()}`}
        >
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#090b1c] bg-gradient-to-b from-[#f69bce] to-[#b83d82] text-white">
            <Crown className="h-3.5 w-3.5 stroke-[2.5]" />
          </div>
          <div className="flex flex-col leading-none">
            {!compact && (
              <span className="text-[10px] font-bold tracking-wider text-pink-300/85 uppercase">
                Tokens
              </span>
            )}
            <span className="font-mono-num arcane-outline text-sm font-extrabold text-[#F17DBB]">
              {formatCompact(apexTokens)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
