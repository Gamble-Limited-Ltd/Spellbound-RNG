import { Coins, Flame, Gem, Sparkles, TrendingUp, Zap } from 'lucide-react';
import type { PlayerProgressState } from '../shared/types';
import {
  type GemUpgradeStat,
  getGemUpgradeCost,
  getGoldCharacterUpgradeCost,
  getSlotUnlockCost,
  type GoldCharacterStat,
} from '../shared/upgrades';
import { ArcaneButton } from './ui/ArcaneButton';
import { ArcanePanel } from './ui/ArcanePanel';
import { CurrencyBar } from './ui/CurrencyBar';

interface UpgradesModalProps {
  progress: PlayerProgressState;
  onClose: () => void;
  onUnlockSlot: () => void;
  onUpgradeCharacter: (stat: GoldCharacterStat) => void;
  onUpgradeGem: (stat: GemUpgradeStat) => void;
}

export function UpgradesModal({
  progress,
  onClose,
  onUnlockSlot,
  onUpgradeCharacter,
  onUpgradeGem,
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
    <ArcanePanel
      title="Upgrades & Gem Shrine"
      subtitle="Permanent character training and rare Gem blessings"
      icon={<TrendingUp className="h-5 w-5" />}
      size="xl"
      onClose={onClose}
      headerRight={
        <div className="hidden md:block">
          <CurrencyBar
            gold={progress.gold}
            gems={progress.gems}
            apexTokens={progress.apexTokens ?? 0}
            compact
          />
        </div>
      }
    >
      <div className="space-y-6">
        {/* Gold Upgrades Section */}
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display arcane-outline flex items-center gap-2 text-lg font-bold text-[#F2C653]">
              <Coins className="h-5 w-5" />
              <span>Gold Character Training</span>
            </h3>
            <span className="text-xs text-slate-300">
              Earn Gold by defeating enemies across the 4 World Arenas
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {/* Unlock Spell Slot */}
            <div className="arcane-card flex flex-col justify-between rounded-2xl p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Hotbar Capacity</span>
                  <span className="font-mono-num font-bold text-[#F2C653]">
                    {progress.unlockedSlots} / 6 Slots
                  </span>
                </div>
                <h4 className="font-display mt-1 text-lg font-bold text-white">
                  Unlock Spell Slot
                </h4>
                <p className="mt-1 text-xs text-slate-300">
                  Equip up to 6 different spells on your bottom hotbar simultaneously.
                </p>
              </div>
              <ArcaneButton
                variant="gold"
                size="md"
                className="mt-4 w-full"
                disabled={progress.unlockedSlots >= 6 || progress.gold < slotCost}
                onClick={onUnlockSlot}
              >
                {progress.unlockedSlots >= 6 ? (
                  'All 6 Slots Unlocked'
                ) : (
                  <span>
                    Unlock Slot {progress.unlockedSlots + 1} · {slotCost.toLocaleString()}g
                  </span>
                )}
              </ArcaneButton>
            </div>

            {/* Max Health */}
            <div className="arcane-card flex flex-col justify-between rounded-2xl p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Vitality</span>
                  <span className="font-mono-num font-bold text-[#45D69A]">
                    Lv.{progress.maxHpLevel}
                  </span>
                </div>
                <h4 className="font-display mt-1 text-lg font-bold text-white">Maximum Health</h4>
                <p className="mt-1 text-xs text-slate-300">
                  Grants +30 Max HP per level (base{' '}
                  <span className="font-mono-num text-white">
                    {100 + progress.maxHpLevel * 30} HP
                  </span>
                  ).
                </p>
              </div>
              <ArcaneButton
                variant="green"
                size="md"
                className="mt-4 w-full"
                disabled={progress.gold < maxHpCost}
                onClick={() => onUpgradeCharacter('maxHp')}
              >
                Upgrade · {maxHpCost.toLocaleString()}g
              </ArcaneButton>
            </div>

            {/* Spell Power */}
            <div className="arcane-card flex flex-col justify-between rounded-2xl p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Arcane Power</span>
                  <span className="font-mono-num font-bold text-[#35B9E8]">
                    Lv.{progress.spellPowerLevel}
                  </span>
                </div>
                <h4 className="font-display mt-1 text-lg font-bold text-white">Spell Damage</h4>
                <p className="mt-1 text-xs text-slate-300">
                  +16% spell potency per level (currently{' '}
                  <span className="font-mono-num text-white">
                    +{(progress.spellPowerLevel - 1) * 16}%
                  </span>
                  ).
                </p>
              </div>
              <ArcaneButton
                variant="blue"
                size="md"
                className="mt-4 w-full"
                disabled={progress.gold < powerCost}
                onClick={() => onUpgradeCharacter('spellPower')}
              >
                Upgrade · {powerCost.toLocaleString()}g
              </ArcaneButton>
            </div>

            {/* Move Speed */}
            <div className="arcane-card flex flex-col justify-between rounded-2xl p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Agility</span>
                  <span className="font-mono-num font-bold text-[#45D69A]">
                    Lv.{progress.moveSpeedLevel} / 10
                  </span>
                </div>
                <h4 className="font-display mt-1 text-lg font-bold text-white">
                  Swiftness Stride
                </h4>
                <p className="mt-1 text-xs text-slate-300">
                  +5% movement speed per level to kite arena packs cleanly (currently{' '}
                  <span className="font-mono-num text-white">
                    +{(progress.moveSpeedLevel - 1) * 5}%
                  </span>
                  ).
                </p>
              </div>
              <ArcaneButton
                variant="green"
                size="md"
                className="mt-4 w-full"
                disabled={progress.moveSpeedLevel >= 10 || progress.gold < speedCost}
                onClick={() => onUpgradeCharacter('moveSpeed')}
              >
                {progress.moveSpeedLevel >= 10
                  ? 'Max Level'
                  : `Upgrade · ${speedCost.toLocaleString()}g`}
              </ArcaneButton>
            </div>

            {/* Cooldown Haste */}
            <div className="arcane-card flex flex-col justify-between rounded-2xl p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Casting Speed</span>
                  <span className="font-mono-num font-bold text-[#F17DBB]">
                    Lv.{progress.hasteLevel} / 10
                  </span>
                </div>
                <h4 className="font-display mt-1 text-lg font-bold text-white">Cooldown Haste</h4>
                <p className="mt-1 text-xs text-slate-300">
                  Reduces all spell cooldowns by 4% per level (currently{' '}
                  <span className="font-mono-num text-white">
                    -{(progress.hasteLevel - 1) * 4}%
                  </span>
                  ).
                </p>
              </div>
              <ArcaneButton
                variant="purple"
                size="md"
                className="mt-4 w-full"
                disabled={progress.hasteLevel >= 10 || progress.gold < hasteCost}
                onClick={() => onUpgradeCharacter('haste')}
              >
                {progress.hasteLevel >= 10
                  ? 'Max Level'
                  : `Upgrade · ${hasteCost.toLocaleString()}g`}
              </ArcaneButton>
            </div>
          </div>
        </section>

        {/* Gem Upgrades Section */}
        <section className="border-t border-white/10 pt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display arcane-outline flex items-center gap-2 text-lg font-bold text-[#35B9E8]">
              <Gem className="h-5 w-5" />
              <span>Gem Arcane Shrine</span>
            </h3>
            <span className="text-xs text-slate-300">
              Rare Gems drop from monsters and Boss Waves (every 5th wave)
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {/* Gem Luck */}
            <div className="arcane-card flex flex-col justify-between rounded-2xl p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-[#35B9E8]">
                  <Sparkles className="h-4 w-4" />
                  <span className="font-mono-num font-bold">Lv.{progress.gemLuckLevel}</span>
                </div>
                <h4 className="font-display mt-2 text-base font-bold text-white">Luck Blessing</h4>
                <p className="mt-1 text-xs text-slate-300">
                  +2 permanent Luck Levels per rank for Secret through Apex rolls.
                </p>
              </div>
              <ArcaneButton
                variant="blue"
                size="sm"
                className="mt-4 w-full"
                disabled={progress.gems < gemLuckCost}
                onClick={() => onUpgradeGem('gemLuck')}
              >
                Upgrade · {gemLuckCost} Gems
              </ArcaneButton>
            </div>

            {/* Gem Gold Magnet */}
            <div className="arcane-card flex flex-col justify-between rounded-2xl p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-[#F2C653]">
                  <Coins className="h-4 w-4" />
                  <span className="font-mono-num font-bold">Lv.{progress.gemGoldLevel}</span>
                </div>
                <h4 className="font-display mt-2 text-base font-bold text-white">
                  Treasure Magnet
                </h4>
                <p className="mt-1 text-xs text-slate-300">
                  +15% Gold earned from kills and wave clear bonuses per rank.
                </p>
              </div>
              <ArcaneButton
                variant="blue"
                size="sm"
                className="mt-4 w-full"
                disabled={progress.gems < gemGoldCost}
                onClick={() => onUpgradeGem('gemGold')}
              >
                Upgrade · {gemGoldCost} Gems
              </ArcaneButton>
            </div>

            {/* Gem Crit */}
            <div className="arcane-card flex flex-col justify-between rounded-2xl p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-rose-300">
                  <Flame className="h-4 w-4" />
                  <span className="font-mono-num font-bold">
                    Lv.{progress.gemCritLevel} / 8
                  </span>
                </div>
                <h4 className="font-display mt-2 text-base font-bold text-white">
                  Critical Surge
                </h4>
                <p className="mt-1 text-xs text-slate-300">
                  +5% Critical Hit chance per rank (1.55x spell damage on crits).
                </p>
              </div>
              <ArcaneButton
                variant="blue"
                size="sm"
                className="mt-4 w-full"
                disabled={progress.gemCritLevel >= 8 || progress.gems < gemCritCost}
                onClick={() => onUpgradeGem('gemCrit')}
              >
                {progress.gemCritLevel >= 8 ? 'Max Rank' : `Upgrade · ${gemCritCost} Gems`}
              </ArcaneButton>
            </div>

            {/* Gem Seeker */}
            <div className="arcane-card flex flex-col justify-between rounded-2xl p-4">
              <div>
                <div className="flex items-center justify-between text-xs text-[#45D69A]">
                  <Zap className="h-4 w-4" />
                  <span className="font-mono-num font-bold">
                    Lv.{progress.gemSeekerLevel} / 6
                  </span>
                </div>
                <h4 className="font-display mt-2 text-base font-bold text-white">Gem Seeker</h4>
                <p className="mt-1 text-xs text-slate-300">
                  +25% Gem drop rate from enemies per rank.
                </p>
              </div>
              <ArcaneButton
                variant="blue"
                size="sm"
                className="mt-4 w-full"
                disabled={progress.gemSeekerLevel >= 6 || progress.gems < gemSeekerCost}
                onClick={() => onUpgradeGem('gemSeeker')}
              >
                {progress.gemSeekerLevel >= 6 ? 'Max Rank' : `Upgrade · ${gemSeekerCost} Gems`}
              </ArcaneButton>
            </div>
          </div>
        </section>
      </div>
    </ArcanePanel>
  );
}
