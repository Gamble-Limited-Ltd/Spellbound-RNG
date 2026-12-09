import { Check, Crown, Shield, Shirt, Sparkles, Wand2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { computeEquipmentBonuses, getEquipmentBySlot } from '../shared/equipment';
import { RARITY_CONFIGS } from '../shared/rarities';
import type { EquipmentItem, EquipmentSlot, PlayerProgressState } from '../shared/types';
import { ArcaneButton } from './ui/ArcaneButton';
import { ArcanePanel } from './ui/ArcanePanel';
import { CurrencyBar } from './ui/CurrencyBar';
import { RarityBadge } from './ui/RarityBadge';

interface ShopGearModalProps {
  progress: PlayerProgressState;
  onClose: () => void;
  onBuyOrEquip: (item: EquipmentItem) => void;
}

const SLOT_TABS: { id: EquipmentSlot; label: string }[] = [
  { id: 'staff', label: 'Staffs' },
  { id: 'hat', label: 'Hats' },
  { id: 'robe', label: 'Robes' },
  { id: 'relic', label: 'Relics' },
];

function GearSlotIcon({ slot, color }: { slot: EquipmentSlot; color: string }) {
  if (slot === 'staff') return <Wand2 className="h-7 w-7" style={{ color }} />;
  if (slot === 'hat') return <Crown className="h-7 w-7" style={{ color }} />;
  if (slot === 'robe') return <Shirt className="h-7 w-7" style={{ color }} />;
  return <Sparkles className="h-7 w-7" style={{ color }} />;
}

function summarizeBonuses(item: EquipmentItem): string[] {
  const lines: string[] = [];
  if (item.spellDamageBonus > 0) lines.push(`+${Math.round(item.spellDamageBonus * 100)}% Spell DMG`);
  if (item.cooldownReduction > 0) lines.push(`-${Math.round(item.cooldownReduction * 100)}% Cooldown`);
  if (item.maxHpBonus > 0) lines.push(`+${item.maxHpBonus} Max HP`);
  if (item.luckBonus > 0) lines.push(`+${item.luckBonus} Luck`);
  if (item.moveSpeedBonus > 0) lines.push(`+${Math.round(item.moveSpeedBonus * 100)}% Speed`);
  if (item.critChanceBonus > 0) lines.push(`+${Math.round(item.critChanceBonus * 100)}% Crit`);
  if (item.goldBonus > 0) lines.push(`+${Math.round(item.goldBonus * 100)}% Gold`);
  if (item.gemBonus > 0) lines.push(`+${Math.round(item.gemBonus * 100)}% Gem Drop`);
  return lines.length > 0 ? lines : ['Starter Equipment'];
}

export function ShopGearModal({ progress, onClose, onBuyOrEquip }: ShopGearModalProps) {
  const [slotTab, setSlotTab] = useState<EquipmentSlot>('staff');

  const items = useMemo(() => getEquipmentBySlot(slotTab), [slotTab]);
  const totals = useMemo(() => computeEquipmentBonuses(progress.equippedGear), [progress.equippedGear]);
  const ownedSet = useMemo(() => new Set(progress.ownedEquipmentIds), [progress.ownedEquipmentIds]);

  return (
    <ArcanePanel
      title="Equipment Forge & Armory"
      subtitle="Equipped gear updates both your stats and 3D Wizard appearance"
      icon={<Shield className="h-5 w-5" />}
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
      <div className="space-y-5">
        {/* Combined Gear Bonuses Bar */}
        <div className="arcane-card flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3.5">
          <span className="font-display text-sm font-bold text-[#F2C653]">
            Active Gear Totals
          </span>
          <div className="font-mono-num flex flex-wrap items-center gap-2 text-xs font-bold text-slate-200">
            <span>+{Math.round(totals.spellDamageBonus * 100)}% DMG</span>
            <span className="text-slate-600">·</span>
            <span>+{totals.maxHpBonus} HP</span>
            <span className="text-slate-600">·</span>
            <span>+{totals.luckBonus} Luck</span>
            <span className="text-slate-600">·</span>
            <span>-{Math.round(totals.cooldownReduction * 100)}% CD</span>
            <span className="text-slate-600">·</span>
            <span>+{Math.round(totals.goldBonus * 100)}% Gold</span>
          </div>
        </div>

        {/* Slot Tabs */}
        <div className="flex flex-wrap gap-2">
          {SLOT_TABS.map((t) => (
            <ArcaneButton
              key={t.id}
              variant={slotTab === t.id ? 'gold' : 'slate'}
              size="sm"
              onClick={() => setSlotTab(t.id)}
            >
              {t.label}
            </ArcaneButton>
          ))}
        </div>

        {/* Equipment Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {items.map((item) => {
            const owned = ownedSet.has(item.id);
            const equipped = progress.equippedGear[item.slot] === item.id;
            const cfg = RARITY_CONFIGS[item.rarity];
            const tokenCost = item.costApexTokens ?? 0;
            const canAfford =
              progress.gold >= item.costGold &&
              progress.gems >= item.costGems &&
              (progress.apexTokens ?? 0) >= tokenCost;
            const bonuses = summarizeBonuses(item);

            return (
              <div
                key={item.id}
                className={`arcane-card flex flex-col justify-between rounded-2xl p-4 ${
                  cfg.frameClass
                } ${equipped ? 'ring-2 ring-[#F2C653]' : ''}`}
              >
                <div>
                  <div className="flex items-start gap-3.5">
                    <div
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-[#090b1c]"
                      style={{
                        background: `linear-gradient(145deg, ${item.primaryColor}33, #0b0e20)`,
                      }}
                    >
                      <GearSlotIcon slot={item.slot} color={item.primaryColor} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <RarityBadge rarity={item.rarity} size="xs" />
                        {equipped && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#45D69A]">
                            <Check className="h-3.5 w-3.5" />
                            Equipped
                          </span>
                        )}
                      </div>
                      <h3 className="font-display arcane-outline mt-1 truncate text-lg font-bold text-white">
                        {item.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-white/10 pt-2.5 text-xs font-semibold text-sky-200">
                    {bonuses.map((line, i) => (
                      <span key={line} className="font-mono-num">
                        {i > 0 && <span className="mr-2 text-slate-600">·</span>}
                        {line}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4">
                  {equipped ? (
                    <ArcaneButton variant="slate" size="md" className="w-full" disabled>
                      Currently Equipped
                    </ArcaneButton>
                  ) : owned ? (
                    <ArcaneButton
                      variant="green"
                      size="md"
                      className="w-full"
                      onClick={() => onBuyOrEquip(item)}
                    >
                      Equip Gear
                    </ArcaneButton>
                  ) : (
                    <ArcaneButton
                      variant="blue"
                      size="md"
                      className="w-full"
                      disabled={!canAfford}
                      onClick={() => onBuyOrEquip(item)}
                    >
                      <span>Buy</span>
                      {item.costGold > 0 && (
                        <span className="font-mono-num text-[#F2C653]">
                          {item.costGold.toLocaleString()}g
                        </span>
                      )}
                      {item.costGems > 0 && (
                        <span className="font-mono-num text-cyan-200">
                          {item.costGold > 0 ? `+ ${item.costGems} Gems` : `${item.costGems} Gems`}
                        </span>
                      )}
                      {tokenCost > 0 && (
                        <span className="font-mono-num text-pink-200">{tokenCost} Tokens</span>
                      )}
                    </ArcaneButton>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </ArcanePanel>
  );
}
