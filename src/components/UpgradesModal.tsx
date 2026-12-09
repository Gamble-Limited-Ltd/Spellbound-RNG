import { Coins, Flame, Gem, Sparkles, Star, TrendingUp, X, Zap } from 'lucide-react';
import {
  type GemUpgradeStat,
  getGemUpgradeCost,
  getGoldCharacterUpgradeCost,
  getSlotUnlockCost,
  type GoldCharacterStat,
} from '../shared/upgrades';
import type { PlayerProgressState } from '../shared/types';

export type ApexTokenRewardType = 'gold_pack' | 'gem_pack' | 'luck_surge' | 'apex_spell';

interface UpgradesModalProps {
  progress: PlayerProgressState;
  onClose: () => void;
  onUnlockSlot: () => void;
  onUpgradeCharacter: (stat: GoldCharacterStat) => void;
  onUpgradeGem: (stat: GemUpgradeStat) => void;
  onSpendApexToken: (reward: ApexTokenRewardType) => void;
}

export function UpgradesModal({
  progress,
  onClose,
  onUnlockSlot,
  onUpgradeCharacter,
  onUpgradeGem,
  onSpendApexToken,
}: UpgradesModalProps) {
  const slotCost = getSlotUnlockCost(progress.unlockedSlots);
  const maxHpCost = getGoldCharacterUpgradeCost('maxHp', progress.maxHpLevel);
  const powerCost = getGoldCharacterUpgradeCost('spellPower', progress.spellPowerLevel);
  const speedCost = getGoldCharacterUpgradeCost('moveSpeed', progress.moveSpeedLevel);
  const hasteCost = getGoldCharacterUpgradeCost('haste', progress.hasteLevel);

  const gemLuckCost = getGemUpgradeCost('gemLuck', progress.gemLuckLevel);
  const gemGoldCost = getGemUpgradeCost('gemGold', progress.gemGoldLevel);
  const gemCritCost = getGemUpgradeCost('gemCrit', progress.gemCritLevel);
  const gemSeekerCost = getGemUpgradeCost('gemSeeker', progress.gemSeekerLevel);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="rbx-panel flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl">
        {/* Roblox Ribbon Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#090d1a] bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-3">
          <div className="flex items-center gap-3">
            <TrendingUp className="h-6 w-6 text-white drop-shadow-[0_2px_0_#090d1a]" />
            <h2 className="rbx-text-outline font-display text-2xl font-bold text-white">
              Training &amp; Gem Shrine
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="rbx-card flex items-center gap-3 rounded-xl px-3 py-1.5 text-xs">
              <span className="flex items-center gap-1 font-mono-num font-bold text-amber-300">
                <Coins className="h-3.5 w-3.5" />
                {progress.gold.toLocaleString()}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="flex items-center gap-1 font-mono-num font-bold text-sky-300">
                <Gem className="h-3.5 w-3.5" />
                {progress.gems.toLocaleString()}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="flex items-center gap-1 font-mono-num font-bold text-fuchsia-200">
                <Star className="h-3.5 w-3.5 fill-amber-200 text-amber-100" />
                {(progress.apexTokens ?? 0).toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Upgrades"
              className="rbx-btn rbx-btn-red flex h-10 w-10 items-center justify-center rounded-xl cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="game-scroll flex-1 space-y-6 overflow-y-auto p-5">
          {/* Gold Upgrades Section */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="rbx-text-outline flex items-center gap-2 font-display text-lg font-bold text-amber-300">
                <Coins className="h-5 w-5" />
                <span>Gold Character Training</span>
              </h3>
              <span className="text-xs text-slate-300">Earn Gold by defeating enemies in Whispering Glade</span>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {/* Unlock Spell Slot */}
              <div className="rbx-card flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Hotbar Capacity</span>
                    <span className="font-mono-num font-bold text-amber-300">
                      {progress.unlockedSlots} / 6 Slots
                    </span>
                  </div>
                  <h4 className="mt-1 font-display text-lg font-bold text-white">Unlock Spell Slot</h4>
                  <p className="mt-1 text-xs text-slate-300">
                    Equip up to 6 different spells on your bottom hotbar at the same time.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={progress.unlockedSlots >= 6 || progress.gold < slotCost}
                  onClick={onUnlockSlot}
                  className="rbx-btn rbx-btn-gold mt-4 w-full rounded-xl py-2.5 font-display text-sm font-bold cursor-pointer"
                >
                  {progress.unlockedSlots >= 6 ? (
                    'All 6 Slots Unlocked'
                  ) : (
                    <>
                      Unlock Slot {progress.unlockedSlots + 1} ·{' '}
                      <span className="font-mono-num">{slotCost.toLocaleString()}g</span>
                    </>
                  )}
                </button>
              </div>

              {/* Max Health */}
              <div className="rbx-card flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Vitality</span>
                    <span className="font-mono-num font-bold text-emerald-300">
                      Lv.{progress.maxHpLevel}
                    </span>
                  </div>
                  <h4 className="mt-1 font-display text-lg font-bold text-white">Maximum Health</h4>
                  <p className="mt-1 text-xs text-slate-300">
                    Grants +30 Max HP per level (base{' '}
                    <span className="font-mono-num text-white">
                      {100 + progress.maxHpLevel * 30} HP
                    </span>
                    ).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={progress.gold < maxHpCost}
                  onClick={() => onUpgradeCharacter('maxHp')}
                  className="rbx-btn rbx-btn-green mt-4 w-full rounded-xl py-2.5 font-display text-sm font-bold cursor-pointer"
                >
                  <span className="rbx-text-outline">
                    Upgrade · <span className="font-mono-num">{maxHpCost.toLocaleString()}g</span>
                  </span>
                </button>
              </div>

              {/* Spell Power */}
              <div className="rbx-card flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Arcane Power</span>
                    <span className="font-mono-num font-bold text-sky-300">
                      Lv.{progress.spellPowerLevel}
                    </span>
                  </div>
                  <h4 className="mt-1 font-display text-lg font-bold text-white">Spell Damage</h4>
                  <p className="mt-1 text-xs text-slate-300">
                    +16% spell potency per level (currently{' '}
                    <span className="font-mono-num text-white">
                      +{(progress.spellPowerLevel - 1) * 16}%
                    </span>
                    ).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={progress.gold < powerCost}
                  onClick={() => onUpgradeCharacter('spellPower')}
                  className="rbx-btn rbx-btn-blue mt-4 w-full rounded-xl py-2.5 font-display text-sm font-bold cursor-pointer"
                >
                  <span className="rbx-text-outline">
                    Upgrade · <span className="font-mono-num">{powerCost.toLocaleString()}g</span>
                  </span>
                </button>
              </div>

              {/* Move Speed */}
              <div className="rbx-card flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Agility</span>
                    <span className="font-mono-num font-bold text-teal-300">
                      Lv.{progress.moveSpeedLevel} / 10
                    </span>
                  </div>
                  <h4 className="mt-1 font-display text-lg font-bold text-white">Swiftness Stride</h4>
                  <p className="mt-1 text-xs text-slate-300">
                    +5% movement speed per level to kite arena packs cleanly (currently{' '}
                    <span className="font-mono-num text-white">
                      +{(progress.moveSpeedLevel - 1) * 5}%
                    </span>
                    ).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={progress.moveSpeedLevel >= 10 || progress.gold < speedCost}
                  onClick={() => onUpgradeCharacter('moveSpeed')}
                  className="rbx-btn rbx-btn-green mt-4 w-full rounded-xl py-2.5 font-display text-sm font-bold cursor-pointer"
                >
                  {progress.moveSpeedLevel >= 10 ? (
                    'Max Level'
                  ) : (
                    <span className="rbx-text-outline">
                      Upgrade · <span className="font-mono-num">{speedCost.toLocaleString()}g</span>
                    </span>
                  )}
                </button>
              </div>

              {/* Cooldown Haste */}
              <div className="rbx-card flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Casting Speed</span>
                    <span className="font-mono-num font-bold text-purple-300">
                      Lv.{progress.hasteLevel} / 10
                    </span>
                  </div>
                  <h4 className="mt-1 font-display text-lg font-bold text-white">Cooldown Haste</h4>
                  <p className="mt-1 text-xs text-slate-300">
                    Reduces all spell cooldowns by 4% per level (currently{' '}
                    <span className="font-mono-num text-white">
                      -{(progress.hasteLevel - 1) * 4}%
                    </span>
                    ).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={progress.hasteLevel >= 10 || progress.gold < hasteCost}
                  onClick={() => onUpgradeCharacter('haste')}
                  className="rbx-btn rbx-btn-purple mt-4 w-full rounded-xl py-2.5 font-display text-sm font-bold cursor-pointer"
                >
                  {progress.hasteLevel >= 10 ? (
                    'Max Level'
                  ) : (
                    <span className="rbx-text-outline">
                      Upgrade · <span className="font-mono-num">{hasteCost.toLocaleString()}g</span>
                    </span>
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* Gem Upgrades Section */}
          <section className="border-t-2 border-slate-800 pt-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="rbx-text-outline flex items-center gap-2 font-display text-lg font-bold text-sky-300">
                <Gem className="h-5 w-5" />
                <span>Gem Arcane Shrine</span>
              </h3>
              <span className="text-xs text-slate-300">
                Rare Gems drop from monsters and Boss Waves (every 5th wave)
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {/* Gem Luck */}
              <div className="rbx-card flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-sky-300">
                    <Sparkles className="h-4 w-4" />
                    <span className="font-mono-num font-bold">Lv.{progress.gemLuckLevel}</span>
                  </div>
                  <h4 className="mt-2 font-display text-base font-bold text-white">Luck Blessing</h4>
                  <p className="mt-1 text-xs text-slate-300">
                    +2 permanent Luck Levels per rank for Secret through Apex rolls.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={progress.gems < gemLuckCost}
                  onClick={() => onUpgradeGem('gemLuck')}
                  className="rbx-btn rbx-btn-blue mt-4 w-full rounded-xl py-2 font-display text-xs font-bold cursor-pointer"
                >
                  <span className="rbx-text-outline font-mono-num">
                    Upgrade · {gemLuckCost} Gems
                  </span>
                </button>
              </div>

              {/* Gem Gold Magnet */}
              <div className="rbx-card flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-amber-300">
                    <Coins className="h-4 w-4" />
                    <span className="font-mono-num font-bold">Lv.{progress.gemGoldLevel}</span>
                  </div>
                  <h4 className="mt-2 font-display text-base font-bold text-white">Treasure Magnet</h4>
                  <p className="mt-1 text-xs text-slate-300">
                    +15% Gold earned from kills and wave clear bonuses per rank.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={progress.gems < gemGoldCost}
                  onClick={() => onUpgradeGem('gemGold')}
                  className="rbx-btn rbx-btn-blue mt-4 w-full rounded-xl py-2 font-display text-xs font-bold cursor-pointer"
                >
                  <span className="rbx-text-outline font-mono-num">
                    Upgrade · {gemGoldCost} Gems
                  </span>
                </button>
              </div>

              {/* Gem Crit */}
              <div className="rbx-card flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-rose-300">
                    <Flame className="h-4 w-4" />
                    <span className="font-mono-num font-bold">Lv.{progress.gemCritLevel} / 8</span>
                  </div>
                  <h4 className="mt-2 font-display text-base font-bold text-white">Critical Surge</h4>
                  <p className="mt-1 text-xs text-slate-300">
                    +5% Critical Hit chance per rank (1.55x spell damage on crits).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={progress.gemCritLevel >= 8 || progress.gems < gemCritCost}
                  onClick={() => onUpgradeGem('gemCrit')}
                  className="rbx-btn rbx-btn-blue mt-4 w-full rounded-xl py-2 font-display text-xs font-bold cursor-pointer"
                >
                  {progress.gemCritLevel >= 8 ? (
                    'Max Rank'
                  ) : (
                    <span className="rbx-text-outline font-mono-num">
                      Upgrade · {gemCritCost} Gems
                    </span>
                  )}
                </button>
              </div>

              {/* Gem Seeker */}
              <div className="rbx-card flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-cyan-300">
                    <Zap className="h-4 w-4" />
                    <span className="font-mono-num font-bold">Lv.{progress.gemSeekerLevel} / 6</span>
                  </div>
                  <h4 className="mt-2 font-display text-base font-bold text-white">Gem Seeker</h4>
                  <p className="mt-1 text-xs text-slate-300">
                    +25% Gem drop rate from enemies per rank.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={progress.gemSeekerLevel >= 6 || progress.gems < gemSeekerCost}
                  onClick={() => onUpgradeGem('gemSeeker')}
                  className="rbx-btn rbx-btn-blue mt-4 w-full rounded-xl py-2 font-display text-xs font-bold cursor-pointer"
                >
                  {progress.gemSeekerLevel >= 6 ? (
                    'Max Rank'
                  ) : (
                    <span className="rbx-text-outline font-mono-num">
                      Upgrade · {gemSeekerCost} Gems
                    </span>
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* Dev-Gifted Apex Token Shrine */}
          <section className="border-t-2 border-slate-800 pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="rbx-text-outline flex items-center gap-2 font-display text-lg font-bold text-fuchsia-300">
                <Star className="h-5 w-5 fill-amber-300 text-amber-200" />
                <span>Apex Token Shrine</span>
              </h3>
              <span className="text-xs text-slate-300">
                Redeem exclusive Apex Tokens gifted by the Dev Account
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rbx-card flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <h4 className="font-display text-base font-bold text-amber-300">
                    Royal Gold Vault
                  </h4>
                  <p className="mt-1 text-xs text-slate-300">
                    Convert 1 gifted Apex Token into +25,000 Gold immediately.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={(progress.apexTokens ?? 0) < 1}
                  onClick={() => onSpendApexToken('gold_pack')}
                  className="rbx-btn rbx-btn-purple mt-4 w-full rounded-xl py-2 font-display text-xs font-bold cursor-pointer"
                >
                  <span className="rbx-text-outline font-mono-num">1 Apex Token</span>
                </button>
              </div>

              <div className="rbx-card flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <h4 className="font-display text-base font-bold text-sky-300">
                    Prism Gem Cache
                  </h4>
                  <p className="mt-1 text-xs text-slate-300">
                    Convert 1 gifted Apex Token into +100 Gems immediately.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={(progress.apexTokens ?? 0) < 1}
                  onClick={() => onSpendApexToken('gem_pack')}
                  className="rbx-btn rbx-btn-purple mt-4 w-full rounded-xl py-2 font-display text-xs font-bold cursor-pointer"
                >
                  <span className="rbx-text-outline font-mono-num">1 Apex Token</span>
                </button>
              </div>

              <div className="rbx-card flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <h4 className="font-display text-base font-bold text-emerald-300">
                    Dev Luck Blessing
                  </h4>
                  <p className="mt-1 text-xs text-slate-300">
                    Permanently boost base Roll Luck by +5 Levels.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={(progress.apexTokens ?? 0) < 2}
                  onClick={() => onSpendApexToken('luck_surge')}
                  className="rbx-btn rbx-btn-purple mt-4 w-full rounded-xl py-2 font-display text-xs font-bold cursor-pointer"
                >
                  <span className="rbx-text-outline font-mono-num">2 Apex Tokens</span>
                </button>
              </div>

              <div className="rbx-card flex flex-col justify-between rounded-2xl p-4">
                <div>
                  <h4 className="font-display text-base font-bold text-fuchsia-200">
                    Instant Apex Spell
                  </h4>
                  <p className="mt-1 text-xs text-slate-300">
                    Unlock &amp; grant a random undiscovered Apex-tier spell right away.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={(progress.apexTokens ?? 0) < 5}
                  onClick={() => onSpendApexToken('apex_spell')}
                  className="rbx-btn rbx-btn-gold mt-4 w-full rounded-xl py-2 font-display text-xs font-bold text-amber-950 cursor-pointer"
                >
                  <span className="font-mono-num">5 Apex Tokens</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
