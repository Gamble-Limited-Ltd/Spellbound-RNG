import { ChevronDown, ChevronUp, Coins, Repeat, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../game/audio';
import { getWeightedRarityTable, RARITY_CONFIGS } from '../shared/rarities';
import { rollSpellForLuck, SPELL_DATABASE } from '../shared/spells';
import {
  computeEffectiveStats,
  getEffectiveRollCount,
  getEffectiveRollDurationMs,
  getRollUpgradeCost,
} from '../shared/upgrades';
import type { PlayerProgressState, SpellDefinition } from '../shared/types';
import { SpellEmblem } from './SpellEmblem';

interface RollStationModalProps {
  progress: PlayerProgressState;
  onClose: () => void;
  onSpellsRolled: (spells: SpellDefinition[]) => void;
  onUpgradeStat: (stat: 'luck' | 'rollSpeed' | 'rollMultiplier') => void;
}

export function RollStationModal({
  progress,
  onClose,
  onSpellsRolled,
  onUpgradeStat,
}: RollStationModalProps) {
  const [isRolling, setIsRolling] = useState(false);
  const [previewSpell, setPreviewSpell] = useState<SpellDefinition>(SPELL_DATABASE[0]);
  const [revealedBatch, setRevealedBatch] = useState<{ spell: SpellDefinition; isNew: boolean }[] | null>(
    null,
  );
  const [rollProgress, setRollProgress] = useState(0);
  const [autoRoll, setAutoRoll] = useState(false);
  const [showOdds, setShowOdds] = useState(false);
  const [newDiscoveryBanner, setNewDiscoveryBanner] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);
  const autoTimeoutRef = useRef<number | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const autoRollRef = useRef(autoRoll);
  autoRollRef.current = autoRoll;

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (autoTimeoutRef.current) window.clearTimeout(autoTimeoutRef.current);
    };
  }, []);

  const computedStats = useMemo(() => computeEffectiveStats(progress), [progress]);
  const effectiveLuck = computedStats.effectiveLuckLevel;
  const rollDurationMs = getEffectiveRollDurationMs(progress);
  const rollCount = getEffectiveRollCount(progress);
  const oddsTable = useMemo(() => getWeightedRarityTable(effectiveLuck), [effectiveLuck]);

  const startRoll = () => {
    if (isRolling) return;
    if (autoTimeoutRef.current) {
      window.clearTimeout(autoTimeoutRef.current);
      autoTimeoutRef.current = null;
    }

    const currProgress = progressRef.current;
    const currEffectiveLuck = computeEffectiveStats(currProgress).effectiveLuckLevel;
    const duration = getEffectiveRollDurationMs(currProgress);
    const count = getEffectiveRollCount(currProgress);

    setIsRolling(true);
    setRevealedBatch(null);
    setNewDiscoveryBanner(null);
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

    const stepMs = 85;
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
        const results = finalSpells.map((sp) => {
          const isNew = !existingDiscovered.has(sp.id);
          existingDiscovered.add(sp.id);
          return { spell: sp, isNew };
        });

        setPreviewSpell(topSpell);
        setRevealedBatch(results);
        soundEngine.playRollReveal(topSpell.rarity);
        onSpellsRolled(finalSpells);

        const newNames = results.filter((r) => r.isNew).map((r) => r.spell.name);
        if (newNames.length > 0) {
          setNewDiscoveryBanner(
            newNames.length === 1
              ? `New Spell Discovered: ${newNames[0]}`
              : `${newNames.length} New Spells Discovered!`,
          );
        }

        if (autoRollRef.current) {
          if (newNames.length > 0 || topOrder >= 5) {
            setAutoRoll(false);
          } else {
            autoTimeoutRef.current = window.setTimeout(() => {
              startRoll();
            }, 650);
          }
        }
      }
    }, stepMs);
  };

  const activeRarity = RARITY_CONFIGS[previewSpell.rarity];
  const topRevealedOrder = revealedBatch
    ? Math.max(...revealedBatch.map((b) => RARITY_CONFIGS[b.spell.rarity].order))
    : 0;

  const luckCost = getRollUpgradeCost('luck', progress.luckLevel);
  const speedCost = getRollUpgradeCost('rollSpeed', progress.rollSpeedLevel);
  const multCost = getRollUpgradeCost('rollMultiplier', progress.rollMultiplierLevel);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="rbx-panel flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl">
        {/* Roblox Ribbon Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#090d1a] bg-gradient-to-b from-purple-500 to-indigo-700 px-5 py-3">
          <div className="flex items-center gap-3">
            <Sparkles className="h-6 w-6 text-white drop-shadow-[0_2px_0_#090d1a]" />
            <div>
              <h2 className="rbx-text-outline font-display text-2xl font-bold text-white">
                Spell Rolling Altar
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowOdds((v) => !v)}
              className="rbx-btn rbx-btn-slate flex items-center gap-1 rounded-xl px-3 py-1.5 font-display text-xs font-bold cursor-pointer"
            >
              <span>Rarity Odds</span>
              {showOdds ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setAutoRoll((prev) => !prev)}
              className={`rbx-btn flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-display text-xs font-bold cursor-pointer ${
                autoRoll ? 'rbx-btn-green' : 'rbx-btn-slate'
              }`}
            >
              <Repeat className="h-3.5 w-3.5" />
              <span>Auto: {autoRoll ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAutoRoll(false);
                onClose();
              }}
              disabled={isRolling}
              aria-label="Close Roll Altar"
              className="rbx-btn rbx-btn-red flex h-10 w-10 items-center justify-center rounded-xl cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="game-scroll flex-1 space-y-4 overflow-y-auto p-5">
          {/* Quick Info Strip */}
          <div className="rbx-card flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-xs text-slate-200">
            <div>
              <span className="font-semibold text-emerald-300">Free Arcane Rolls</span>
              <span className="mx-2 text-slate-600">·</span>
              <span>
                Time <span className="font-mono-num font-bold text-white">{(rollDurationMs / 1000).toFixed(2)}s</span>
              </span>
              <span className="mx-2 text-slate-600">·</span>
              <span>
                Batch <span className="font-mono-num font-bold text-amber-300">{rollCount}x</span>
              </span>
              <span className="mx-2 text-slate-600">·</span>
              <span>
                Effective Luck{' '}
                <span className="font-mono-num font-bold text-sky-300">Lv.{effectiveLuck}</span>
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono-num font-bold">
              <span className="text-slate-300">Rolls {progress.totalRolls.toLocaleString()}</span>
              <span className="flex items-center gap-1 text-amber-300">
                <Coins className="h-3.5 w-3.5" />
                {progress.gold.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Collapsible Live Odds */}
          {showOdds && (
            <div className="rbx-card grid grid-cols-2 gap-2 rounded-xl p-3.5 sm:grid-cols-5">
              {oddsTable.map((entry) => {
                const cfg = RARITY_CONFIGS[entry.tier];
                return (
                  <div
                    key={entry.tier}
                    className="rounded-xl border-2 border-[#090d1a] bg-[#0e1427] px-2.5 py-2 text-xs"
                  >
                    <div className="font-display font-bold" style={{ color: cfg.color }}>
                      {entry.tier}
                    </div>
                    <div className="mt-0.5 font-mono-num font-bold text-white">
                      {(entry.probability * 100).toFixed(entry.probability < 0.01 ? 3 : 2)}%
                    </div>
                    <div className="font-mono-num text-[11px] text-slate-400">{entry.oneInText}</div>
                  </div>
                );
              })}
            </div>
          )}

          {/* New Discovery Banner */}
          {newDiscoveryBanner && (
            <div className="rbx-panel rounded-xl border-amber-300 bg-gradient-to-r from-amber-600/85 to-yellow-600/85 px-4 py-2.5 text-center">
              <span className="rbx-text-outline font-display text-base font-bold text-white">
                {newDiscoveryBanner} · Added to your Spell Index!
              </span>
            </div>
          )}

          {/* Center Roll Stage */}
          <div
            className={`rbx-card rounded-2xl p-6 text-center transition-all duration-200 ${activeRarity.bgClass}`}
            style={
              !isRolling && revealedBatch && topRevealedOrder >= 4
                ? { boxShadow: `0 0 42px ${RARITY_CONFIGS[previewSpell.rarity].color}44` }
                : undefined
            }
          >
            {!isRolling && !revealedBatch ? (
              <div className="py-5">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-[3px] border-[#090d1a] bg-gradient-to-b from-sky-400 to-indigo-600">
                  <Sparkles className="h-8 w-8 text-white drop-shadow-[0_2px_0_#090d1a]" />
                </div>
                <h3 className="rbx-text-outline mt-4 font-display text-2xl font-bold text-white">
                  Channel the Arcane Altar
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-200">
                  Roll for spells across all 10 rarities! Auto-Roll stops automatically whenever you
                  discover a new spell or roll Mythic+.
                </p>
              </div>
            ) : isRolling ? (
              <div className="py-3">
                <div className="rbx-text-outline font-display text-sm font-bold text-slate-200">
                  {previewSpell.rarity} · {previewSpell.element} · {previewSpell.role}
                </div>
                <div className="mt-3 flex flex-col items-center justify-center gap-2">
                  <SpellEmblem spell={previewSpell} size="lg" />
                  <div
                    className="rbx-text-outline font-display text-3xl font-bold"
                    style={{ color: activeRarity.color }}
                  >
                    {previewSpell.name}
                  </div>
                </div>
                <div className="mx-auto mt-5 h-4 w-full max-w-md overflow-hidden rounded-xl border-[2.5px] border-[#090d1a] bg-[#090d1a]">
                  <div
                    className="rbx-bar-gloss h-full transition-[width] duration-75"
                    style={{
                      width: `${Math.round(rollProgress * 100)}%`,
                      backgroundColor: activeRarity.color,
                    }}
                  />
                </div>
                <div className="mt-2 font-mono-num text-xs font-bold text-slate-200">
                  Channeling... {Math.round(rollProgress * 100)}%
                </div>
              </div>
            ) : (
              <div className="py-2">
                <div
                  className="rbx-text-outline font-display text-lg font-bold"
                  style={{ color: activeRarity.color }}
                >
                  {activeRarity.revealTitle} · {revealedBatch?.length}{' '}
                  {revealedBatch?.length === 1 ? 'Spell Rolled!' : 'Spells Rolled!'}
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {revealedBatch?.map((entry, idx) => {
                    const cfg = RARITY_CONFIGS[entry.spell.rarity];
                    return (
                      <div
                        key={`${entry.spell.id}_${idx}`}
                        className={`flex items-start gap-3 rounded-2xl border-[2.5px] border-[#090d1a] p-3.5 text-left shadow-[0_3px_0_#090d1a] ${cfg.bgClass}`}
                      >
                        <SpellEmblem spell={entry.spell} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-display font-bold" style={{ color: cfg.color }}>
                              {entry.spell.rarity} · {cfg.powerBadge}
                            </span>
                            {entry.isNew ? (
                              <span className="rbx-text-outline font-display font-bold text-amber-300">
                                NEW!
                              </span>
                            ) : (
                              <span className="text-slate-300">Stored</span>
                            )}
                          </div>
                          <div className="rbx-text-outline mt-0.5 truncate font-display text-base font-bold text-white">
                            {entry.spell.name}
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-slate-200">
                            {entry.spell.element} · {entry.spell.mechanicTag}
                          </div>
                          <p className="mt-1 text-xs text-slate-300">{entry.spell.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={startRoll}
                disabled={isRolling}
                className="rbx-btn rbx-btn-green flex items-center gap-2 rounded-2xl px-9 py-3.5 font-display text-lg font-bold cursor-pointer"
              >
                <Sparkles className="h-5 w-5 drop-shadow-[0_2px_0_#090d1a]" />
                <span className="rbx-text-outline">
                  {isRolling
                    ? 'Rolling...'
                    : revealedBatch
                      ? `Roll Again (${rollCount}x)`
                      : `FREE ROLL (${rollCount}x)`}
                </span>
              </button>
            </div>
          </div>

          {/* Three Independent Rolling Upgrades */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rbx-card flex flex-col justify-between rounded-2xl p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Luck</span>
                  <span className="font-mono-num font-bold text-emerald-300">
                    Lv.{progress.luckLevel}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  Boosts Rare through Apex odds independently of speed or multiplier.
                </p>
              </div>
              <button
                type="button"
                disabled={progress.gold < luckCost || isRolling}
                onClick={() => onUpgradeStat('luck')}
                className="rbx-btn rbx-btn-green mt-3 w-full rounded-xl py-2 font-display text-xs font-bold cursor-pointer"
              >
                <span className="rbx-text-outline">
                  Upgrade Luck · <span className="font-mono-num text-amber-200">{luckCost}g</span>
                </span>
              </button>
            </div>

            <div className="rbx-card flex flex-col justify-between rounded-2xl p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Roll Speed</span>
                  <span className="font-mono-num font-bold text-sky-300">
                    Lv.{progress.rollSpeedLevel}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  Cuts roll duration (currently {(rollDurationMs / 1000).toFixed(2)}s down to 1.0s max).
                </p>
              </div>
              <button
                type="button"
                disabled={progress.gold < speedCost || progress.rollSpeedLevel >= 12 || isRolling}
                onClick={() => onUpgradeStat('rollSpeed')}
                className="rbx-btn rbx-btn-blue mt-3 w-full rounded-xl py-2 font-display text-xs font-bold cursor-pointer"
              >
                {progress.rollSpeedLevel >= 12 ? (
                  'Max Speed (1.0s)'
                ) : (
                  <span className="rbx-text-outline">
                    Upgrade Speed · <span className="font-mono-num text-amber-200">{speedCost}g</span>
                  </span>
                )}
              </button>
            </div>

            <div className="rbx-card flex flex-col justify-between rounded-2xl p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Roll Multiplier</span>
                  <span className="font-mono-num font-bold text-amber-300">
                    {progress.rollMultiplierLevel}x
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  Roll up to 8 spells simultaneously in a single sequence.
                </p>
              </div>
              <button
                type="button"
                disabled={progress.gold < multCost || progress.rollMultiplierLevel >= 8 || isRolling}
                onClick={() => onUpgradeStat('rollMultiplier')}
                className="rbx-btn rbx-btn-gold mt-3 w-full rounded-xl py-2 font-display text-xs font-bold cursor-pointer"
              >
                {progress.rollMultiplierLevel >= 8 ? (
                  'Max Batch (8x)'
                ) : (
                  <span>
                    Upgrade Batch · <span className="font-mono-num">{multCost}g</span>
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
