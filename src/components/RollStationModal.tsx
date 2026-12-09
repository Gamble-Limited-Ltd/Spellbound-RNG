import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../game/audio';
import {
  getSpellPedestalPrice,
  getWeightedRarityTable,
  RARITY_CONFIGS,
} from '../shared/rarities';
import { rollSpellForLuck, SPELL_DATABASE, SPELL_MAP } from '../shared/spells';
import type { PendingRollOffer, PlayerProgressState, SpellDefinition } from '../shared/types';
import {
  computeEffectiveStats,
  getEffectiveRollCount,
  getEffectiveRollDurationMs,
  getRollUpgradeCost,
} from '../shared/upgrades';
import { SpellEmblem } from './SpellEmblem';
import { ArcaneButton } from './ui/ArcaneButton';
import { ArcanePanel } from './ui/ArcanePanel';
import { CurrencyBar } from './ui/CurrencyBar';
import { RarityBadge } from './ui/RarityBadge';

interface RollStationModalProps {
  progress: PlayerProgressState;
  onClose: () => void;
  onRollCompleted: (offers: PendingRollOffer[]) => void;
  onPurchaseOffer: (offerId: string) => void;
  onPurchaseOffers?: (offerIds: string[]) => void;
  onUpgradeStat: (stat: 'luck' | 'rollSpeed' | 'rollMultiplier') => void;
  onRollingChange?: (isRolling: boolean) => void;
}

export function RollStationModal({
  progress,
  onClose,
  onRollCompleted,
  onPurchaseOffer,
  onPurchaseOffers,
  onUpgradeStat,
  onRollingChange,
}: RollStationModalProps) {
  const [isRolling, setIsRolling] = useState(false);
  const [previewSpell, setPreviewSpell] = useState<SpellDefinition>(() => {
    const firstOffer = progress.pendingRollOffers?.[0];
    return (firstOffer && SPELL_MAP[firstOffer.spellId]) || SPELL_DATABASE[0];
  });
  const [rollProgress, setRollProgress] = useState(0);
  const [showOdds, setShowOdds] = useState(false);
  const [confirmOverwriteOpen, setConfirmOverwriteOpen] = useState(false);
  const [revealBanner, setRevealBanner] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    onRollingChange?.(isRolling);
  }, [isRolling, onRollingChange]);

  useEffect(() => {
    return () => {
      onRollingChange?.(false);
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [onRollingChange]);

  const computedStats = useMemo(() => computeEffectiveStats(progress), [progress]);
  const effectiveLuck = computedStats.effectiveLuckLevel;
  const rollDurationMs = getEffectiveRollDurationMs(progress);
  const rollCount = getEffectiveRollCount(progress);
  const oddsTable = useMemo(() => getWeightedRarityTable(effectiveLuck), [effectiveLuck]);

  const pendingOffers = useMemo(() => progress.pendingRollOffers ?? [], [progress.pendingRollOffers]);
  const unpurchasedOffers = useMemo(
    () => pendingOffers.filter((o) => !o.purchased),
    [pendingOffers],
  );

  // Visual tier of summoning circle scales directly with Roll Speed, Luck, and Multiplier upgrades
  const ringTier = Math.min(3, Math.floor((progress.rollSpeedLevel - 1) / 3) + 1);
  const speedTierSeconds = (rollDurationMs / 1000).toFixed(2);

  const executeRoll = () => {
    if (isRolling) return;
    setConfirmOverwriteOpen(false);

    const currProgress = progressRef.current;
    const currEffectiveLuck = computeEffectiveStats(currProgress).effectiveLuckLevel;
    const duration = getEffectiveRollDurationMs(currProgress);
    const count = getEffectiveRollCount(currProgress);

    setIsRolling(true);
    setRevealBanner(null);
    setRollProgress(0);

    const startTime = performance.now();
    let tickCount = 0;

    const finalSpells: SpellDefinition[] = [];
    for (let i = 0; i < count; i++) {
      finalSpells.push(rollSpellForLuck(currEffectiveLuck));
    }

    const topSpell = [...finalSpells].sort(
      (a, b) => RARITY_CONFIGS[b.rarity].order - RARITY_CONFIGS[a.rarity].order,
    )[0];
    const topOrder = RARITY_CONFIGS[topSpell.rarity].order;

    const stepMs = 80;
    timerRef.current = window.setInterval(() => {
      const elapsed = performance.now() - startTime;
      const pct = Math.min(1, elapsed / duration);
      setRollProgress(pct);

      if (pct < 0.85 || tickCount % 2 === 0) {
        const pool =
          pct > 0.78 && topOrder >= 4
            ? SPELL_DATABASE.filter((s) => RARITY_CONFIGS[s.rarity].order >= 4)
            : SPELL_DATABASE;
        const randomIdx = Math.floor(Math.random() * pool.length);
        setPreviewSpell(pool[randomIdx]);
        soundEngine.playRollTick(tickCount);
      }
      tickCount++;

      if (pct >= 1) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
        setIsRolling(false);

        const existingDiscovered = new Set(progressRef.current.discoveredSpellIds);
        const now = Date.now();
        const offers: PendingRollOffer[] = finalSpells.map((sp, i) => ({
          offerId: `ped_${now}_${i}_${sp.id}`,
          spellId: sp.id,
          priceGold: getSpellPedestalPrice(sp),
          purchased: false,
          isNewDiscovery: !existingDiscovered.has(sp.id),
        }));

        setPreviewSpell(topSpell);
        soundEngine.playRollReveal(topSpell.rarity);
        onRollCompleted(offers);

        const newCount = new Set(offers.filter((o) => o.isNewDiscovery).map((o) => o.spellId)).size;
        if (topOrder >= 7) {
          setRevealBanner(`${RARITY_CONFIGS[topSpell.rarity].revealTitle}: ${topSpell.name}!`);
        } else if (newCount > 0) {
          setRevealBanner(
            `${newCount} Undiscovered Spell${newCount === 1 ? '' : 's'} Revealed on Pedestals!`,
          );
        }
      }
    }, stepMs);
  };

  const handleRollClick = () => {
    if (isRolling) return;
    if (unpurchasedOffers.length > 0) {
      setConfirmOverwriteOpen(true);
      return;
    }
    executeRoll();
  };

  const affordableOffers = useMemo(() => {
    const sorted = [...unpurchasedOffers].sort((a, b) => a.priceGold - b.priceGold);
    const chosen: PendingRollOffer[] = [];
    let budget = progress.gold;
    for (const offer of sorted) {
      if (budget >= offer.priceGold) {
        budget -= offer.priceGold;
        chosen.push(offer);
      }
    }
    return chosen;
  }, [progress.gold, unpurchasedOffers]);

  const handleBuyAllAffordable = () => {
    if (affordableOffers.length === 0) return;
    if (onPurchaseOffers) {
      onPurchaseOffers(affordableOffers.map((o) => o.offerId));
      return;
    }
    let remaining = progressRef.current.gold;
    for (const offer of affordableOffers) {
      if (remaining >= offer.priceGold) {
        remaining -= offer.priceGold;
        onPurchaseOffer(offer.offerId);
      }
    }
  };

  const activeRarity = RARITY_CONFIGS[previewSpell.rarity];
  const topOfferOrder =
    pendingOffers.length > 0
      ? Math.max(
          ...pendingOffers.map((o) => {
            const sp = SPELL_MAP[o.spellId];
            return sp ? RARITY_CONFIGS[sp.rarity].order : 1;
          }),
        )
      : 0;

  const luckCost = getRollUpgradeCost('luck', progress.luckLevel);
  const speedCost = getRollUpgradeCost('rollSpeed', progress.rollSpeedLevel);
  const multCost = getRollUpgradeCost('rollMultiplier', progress.rollMultiplierLevel);

  const affordableCount = affordableOffers.length;

  return (
    <ArcanePanel
      title="Spell Rolling Station"
      subtitle="Channel the Summoning Circle, then purchase any rolled spells from their pedestals"
      icon={<Sparkles className="h-5 w-5" />}
      size="xl"
      onClose={isRolling ? undefined : onClose}
      headerRight={
        <div className="flex items-center gap-2.5">
          <div className="hidden lg:block">
            <CurrencyBar
              gold={progress.gold}
              gems={progress.gems}
              apexTokens={progress.apexTokens ?? 0}
              compact
            />
          </div>
          <ArcaneButton
            variant="slate"
            size="sm"
            onClick={() => setShowOdds((v) => !v)}
          >
            <span>Odds</span>
            {showOdds ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </ArcaneButton>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Top Parameters Strip */}
        <div className="arcane-card flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              Luck Bonus:{' '}
              <strong className="font-mono-num text-[#45D69A]">Lv.{effectiveLuck}</strong>
            </span>
            <span>
              Roll Multiplier:{' '}
              <strong className="font-mono-num text-[#F2C653]">{rollCount}x Pedestals</strong>
            </span>
            <span>
              Roll Speed:{' '}
              <strong className="font-mono-num text-[#35B9E8]">{speedTierSeconds}s</strong>
            </span>
          </div>
          <div className="font-mono-num flex items-center gap-3 font-bold">
            <span className="text-slate-300">Total Rolls: {progress.totalRolls.toLocaleString()}</span>
            <span className="inline-flex items-center gap-1 text-[#F2C653]">
              <Coins className="h-3.5 w-3.5" />
              {progress.gold.toLocaleString()}g
            </span>
          </div>
        </div>

        {/* Collapsible Live Rarity Odds */}
        {showOdds && (
          <div className="arcane-card grid grid-cols-2 gap-2 rounded-2xl p-3.5 sm:grid-cols-5">
            {oddsTable.map((entry) => {
              const cfg = RARITY_CONFIGS[entry.tier];
              return (
                <div
                  key={entry.tier}
                  className="rounded-xl border border-[#252b54] bg-[#0a0c1d] px-2.5 py-2 text-xs"
                >
                  <div className="font-display font-bold" style={{ color: cfg.color }}>
                    {entry.tier}
                  </div>
                  <div className="font-mono-num mt-0.5 font-bold text-white">
                    {(entry.probability * 100).toFixed(entry.probability < 0.01 ? 3 : 2)}%
                  </div>
                  <div className="font-mono-num text-[11px] text-slate-400">{entry.oneInText}</div>
                </div>
              );
            })}
          </div>
        )}

        {/* High-Rarity / Discovery Celebration Banner */}
        {revealBanner && !isRolling && (
          <div className="arcane-card rounded-2xl border-[#F2C653] bg-gradient-to-r from-[#3b295e]/90 via-[#512a6c]/90 to-[#3a2815]/90 px-4 py-2.5 text-center">
            <span className="font-display arcane-outline text-base font-bold text-[#F2C653]">
              {revealBanner}
            </span>
          </div>
        )}

        {/* ==================== CENTRAL SUMMONING CIRCLE + RESULT PEDESTALS ==================== */}
        <div
          className="arcane-card relative overflow-hidden rounded-3xl p-5 sm:p-6"
          style={{
            background:
              effectiveLuck >= 15
                ? 'radial-gradient(circle at 50% 24%, rgba(118,84,217,0.34), rgba(14,16,36,0.94) 72%)'
                : 'radial-gradient(circle at 50% 24%, rgba(53,185,232,0.18), rgba(14,16,36,0.94) 72%)',
            boxShadow:
              !isRolling && topOfferOrder >= 5
                ? `0 0 38px ${activeRarity.glowColor}`
                : undefined,
          }}
        >
          {/* Enchanted Orb & Animated Rune Rings */}
          <div className="flex flex-col items-center">
            <div className="relative flex h-44 w-44 items-center justify-center sm:h-48 sm:w-48">
              {/* Outer Rune Ring */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 rounded-full border-[3px] border-dashed ${
                  isRolling ? 'animate-arcane-spin-fast' : 'animate-arcane-spin'
                }`}
                style={{
                  borderColor: isRolling
                    ? activeRarity.color
                    : effectiveLuck >= 10
                      ? '#F2C653'
                      : '#7654D9',
                  opacity: effectiveLuck >= 10 ? 0.85 : 0.6,
                }}
              />

              {/* Middle Ring (unlocked visually as Roll Speed climbs) */}
              {ringTier >= 2 && (
                <div
                  aria-hidden="true"
                  className="animate-arcane-spin-reverse pointer-events-none absolute inset-3.5 rounded-full border-2 border-dotted border-[#35B9E8]/80"
                />
              )}

              {/* Inner Arcane Ring (Rank 3 visual mastery) */}
              {ringTier >= 3 && (
                <div
                  aria-hidden="true"
                  className="animate-arcane-spin pointer-events-none absolute inset-7 rounded-full border-2 border-[#F17DBB]/75"
                />
              )}

              {/* Enchanted Core Orb */}
              <div
                className={`relative z-10 flex h-28 w-28 flex-col items-center justify-center rounded-full border-[3px] border-[#090b1c] shadow-[0_0_28px_rgba(118,84,217,0.55),inset_0_3px_10px_rgba(255,255,255,0.45)] ${
                  isRolling ? 'animate-arcane-orb' : ''
                }`}
                style={{
                  background: isRolling
                    ? `radial-gradient(circle at 35% 30%, #ffffff, ${activeRarity.color} 55%, #171A35 100%)`
                    : 'radial-gradient(circle at 35% 30%, #e0e7ff, #7654D9 58%, #171A35 100%)',
                }}
              >
                {isRolling ? (
                  <SpellEmblem spell={previewSpell} size="lg" showCastGlyph={false} />
                ) : (
                  <Sparkles className="h-10 w-10 text-[#F2C653] drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]" />
                )}
              </div>
            </div>

            {/* Channeling Feedback or Roll CTA */}
            {isRolling ? (
              <div className="mt-4 w-full max-w-md text-center">
                <div
                  className="font-display arcane-outline text-xl font-bold"
                  style={{ color: activeRarity.color }}
                >
                  {previewSpell.name}
                </div>
                <div className="text-xs font-semibold text-slate-300">
                  {previewSpell.rarity} · {previewSpell.element}
                </div>
                <div className="mt-3 h-4 w-full overflow-hidden rounded-xl border-2 border-[#090b1c] bg-[#0a0c1d]">
                  <div
                    className="arcane-bar-gloss h-full transition-[width] duration-75"
                    style={{
                      width: `${Math.round(rollProgress * 100)}%`,
                      backgroundColor: activeRarity.color,
                    }}
                  />
                </div>
                <div className="font-mono-num mt-1.5 text-xs font-bold text-slate-200">
                  Channeling {rollCount}x Pedestal{rollCount === 1 ? '' : 's'}...{' '}
                  {Math.round(rollProgress * 100)}%
                </div>
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <ArcaneButton variant="purple" size="lg" onClick={handleRollClick}>
                  <Sparkles className="h-5 w-5 text-[#F2C653]" />
                  <span>
                    {pendingOffers.length > 0
                      ? `Roll New Batch (${rollCount}x)`
                      : `Channel Roll (${rollCount}x)`}
                  </span>
                </ArcaneButton>

                {affordableCount > 1 && (
                  <ArcaneButton variant="gold" size="lg" onClick={handleBuyAllAffordable}>
                    <Coins className="h-4 w-4" />
                    <span>Buy All Affordable ({affordableCount})</span>
                  </ArcaneButton>
                )}
              </div>
            )}
          </div>

          {/* Unpurchased Offers Overwrite Confirmation Dialog */}
          {confirmOverwriteOpen && !isRolling && (
            <div className="mt-4 rounded-2xl border-2 border-[#F2C653] bg-[#2a1e12]/95 p-4 text-center">
              <div className="flex items-center justify-center gap-2 font-display text-base font-bold text-[#F2C653]">
                <AlertTriangle className="h-5 w-5" />
                <span>
                  {unpurchasedOffers.length} Unpurchased Spell
                  {unpurchasedOffers.length === 1 ? '' : 's'} Still on Pedestals!
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-200">
                Rolling again will replace your current unpurchased offers. Keep them until you earn
                more Gold, or confirm to discard and roll a new batch.
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
                <ArcaneButton variant="slate" size="sm" onClick={() => setConfirmOverwriteOpen(false)}>
                  Keep Current Pedestals
                </ArcaneButton>
                <ArcaneButton variant="red" size="sm" onClick={executeRoll}>
                  Replace &amp; Roll Again
                </ArcaneButton>
              </div>
            </div>
          )}

          {/* Simultaneous Result Pedestals */}
          {!isRolling && pendingOffers.length > 0 && (
            <div className="mt-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-display font-bold tracking-wider text-sky-200 uppercase">
                  Result Pedestals ({pendingOffers.length} Revealed Simultaneously)
                </span>
                <span className="text-slate-300">
                  Unpurchased pedestals stay saved until you roll again
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {pendingOffers.map((offer) => {
                  const spell = SPELL_MAP[offer.spellId];
                  if (!spell) return null;
                  const cfg = RARITY_CONFIGS[spell.rarity];
                  const canAfford = progress.gold >= offer.priceGold;

                  return (
                    <div
                      key={offer.offerId}
                      className={`relative flex flex-col justify-between rounded-2xl border-[2.5px] p-3.5 text-center ${
                        cfg.bgClass
                      } ${cfg.frameClass} ${offer.purchased ? 'opacity-80' : ''}`}
                    >
                      {/* New Discovery Corner Stamp */}
                      {offer.isNewDiscovery && !offer.purchased && (
                        <span className="font-display absolute top-2 right-2 rounded bg-[#F2C653] px-1.5 py-0.5 text-[10px] font-black text-[#1f1604]">
                          NEW!
                        </span>
                      )}

                      <div className="flex flex-col items-center">
                        {/* Pedestal Glow Base + Spell Art */}
                        <div className="relative mt-1 flex flex-col items-center">
                          <SpellEmblem spell={spell} size="lg" />
                          <div
                            aria-hidden="true"
                            className="mt-1.5 h-2 w-16 rounded-full opacity-75"
                            style={{
                              background: `radial-gradient(circle, ${cfg.color}, transparent 75%)`,
                            }}
                          />
                        </div>

                        <div className="mt-2">
                          <RarityBadge rarity={spell.rarity} size="xs" />
                        </div>

                        <h4 className="font-display arcane-outline mt-1.5 w-full truncate text-base font-bold text-white">
                          {spell.name}
                        </h4>

                        <div className="text-[11px] font-semibold text-slate-300">
                          {spell.element} ·{' '}
                          {spell.baseDamage > 0
                            ? `${spell.baseDamage} DMG`
                            : `${spell.healAmount ?? spell.shieldAmount} Power`}
                        </div>
                      </div>

                      <div className="mt-3 pt-2">
                        {offer.purchased ? (
                          <ArcaneButton variant="slate" size="sm" className="w-full" disabled>
                            <Check className="h-4 w-4 text-[#45D69A]" />
                            <span className="text-[#45D69A]">Purchased</span>
                          </ArcaneButton>
                        ) : (
                          <ArcaneButton
                            variant={canAfford ? 'gold' : 'slate'}
                            size="sm"
                            className="w-full"
                            disabled={!canAfford}
                            onClick={() => onPurchaseOffer(offer.offerId)}
                          >
                            <Coins className="h-3.5 w-3.5" />
                            <span>
                              {canAfford
                                ? `Buy · ${offer.priceGold.toLocaleString()}g`
                                : `${offer.priceGold.toLocaleString()}g`}
                            </span>
                          </ArcaneButton>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Three Independent Rolling Upgrades */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="arcane-card flex flex-col justify-between rounded-2xl p-4">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Luck Mastery</span>
                <span className="font-mono-num font-bold text-[#45D69A]">
                  Lv.{progress.luckLevel}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-300">
                Boosts Rare through Apex probabilities and intensifies summoning circle runes.
              </p>
            </div>
            <ArcaneButton
              variant="green"
              size="sm"
              className="mt-3 w-full"
              disabled={progress.gold < luckCost || isRolling}
              onClick={() => onUpgradeStat('luck')}
            >
              Upgrade Luck · {luckCost.toLocaleString()}g
            </ArcaneButton>
          </div>

          <div className="arcane-card flex flex-col justify-between rounded-2xl p-4">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Roll Speed</span>
                <span className="font-mono-num font-bold text-[#35B9E8]">
                  Lv.{progress.rollSpeedLevel} / 12
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-300">
                Speeds up channeling from 5.0s down to 1.0s and adds concentric rune rings.
              </p>
            </div>
            <ArcaneButton
              variant="blue"
              size="sm"
              className="mt-3 w-full"
              disabled={progress.gold < speedCost || progress.rollSpeedLevel >= 12 || isRolling}
              onClick={() => onUpgradeStat('rollSpeed')}
            >
              {progress.rollSpeedLevel >= 12
                ? 'Max Speed (1.0s)'
                : `Upgrade Speed · ${speedCost.toLocaleString()}g`}
            </ArcaneButton>
          </div>

          <div className="arcane-card flex flex-col justify-between rounded-2xl p-4">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Roll Multiplier</span>
                <span className="font-mono-num font-bold text-[#F2C653]">
                  {progress.rollMultiplierLevel}x / 8x
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-300">
                Adds simultaneous Result Pedestals (up to 8x base, 10x with Hyper-Roll Pass).
              </p>
            </div>
            <ArcaneButton
              variant="gold"
              size="sm"
              className="mt-3 w-full"
              disabled={progress.gold < multCost || progress.rollMultiplierLevel >= 8 || isRolling}
              onClick={() => onUpgradeStat('rollMultiplier')}
            >
              {progress.rollMultiplierLevel >= 8
                ? 'Max Batch (8x)'
                : `Upgrade Batch · ${multCost.toLocaleString()}g`}
            </ArcaneButton>
          </div>
        </div>
      </div>
    </ArcanePanel>
  );
}
