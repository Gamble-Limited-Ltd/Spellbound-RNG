import { Check, Coins, Crown, Gem, Shield, Shirt, Sparkles, Star, Wand2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { computeEquipmentBonuses, getEquipmentBySlot } from '../shared/equipment';
import { RARITY_CONFIGS } from '../shared/rarities';
import type { EquipmentItem, EquipmentSlot, PlayerProgressState } from '../shared/types';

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
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="rbx-panel flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl">
        {/* Roblox Ribbon Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#090d1a] bg-gradient-to-b from-amber-400 to-amber-600 px-5 py-3">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-white drop-shadow-[0_2px_0_#090d1a]" />
            <h2 className="rbx-text-outline font-display text-2xl font-bold text-white">
              Wizard Armory &amp; Gear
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
              aria-label="Close Armory"
              className="rbx-btn rbx-btn-red flex h-10 w-10 items-center justify-center rounded-xl cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="game-scroll flex-1 space-y-5 overflow-y-auto p-5">
          {/* Combined Gear Bonuses Bar */}
          <div className="rbx-card rounded-xl p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-sm font-bold text-amber-200">
                Active Gear Bonuses (Visible on your 3D Wizard!)
              </span>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-200 font-mono-num">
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
          </div>

          {/* Slot Tabs */}
          <div className="flex flex-wrap gap-2">
            {SLOT_TABS.map((t) => {
              const active = slotTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSlotTab(t.id)}
                  className={`rbx-btn rounded-xl px-5 py-2 font-display text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'rbx-btn-gold' : 'rbx-btn-slate'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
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
                  className={`rbx-card flex flex-col justify-between rounded-2xl p-4 transition-transform ${
                    equipped ? 'ring-2 ring-amber-300' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start gap-3.5">
                      <div
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-[2.5px] border-[#090d1a]"
                        style={{
                          background: `linear-gradient(145deg, ${item.primaryColor}33, #0b1020)`,
                        }}
                      >
                        <GearSlotIcon slot={item.slot} color={item.primaryColor} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold" style={{ color: cfg.color }}>
                            {item.rarity}
                          </span>
                          {equipped && (
                            <span className="flex items-center gap-1 font-bold text-emerald-300">
                              <Check className="h-3.5 w-3.5" />
                              Equipped
                            </span>
                          )}
                        </div>
                        <h3 className="mt-0.5 truncate font-display text-lg font-bold text-white">
                          {item.name}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-slate-700/60 pt-2.5 text-xs font-semibold text-sky-200">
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
                      <button
                        type="button"
                        disabled
                        className="rbx-btn rbx-btn-slate w-full rounded-xl py-2.5 font-display text-sm font-bold"
                      >
                        Currently Equipped
                      </button>
                    ) : owned ? (
                      <button
                        type="button"
                        onClick={() => onBuyOrEquip(item)}
                        className="rbx-btn rbx-btn-green w-full rounded-xl py-2.5 font-display text-sm font-bold cursor-pointer"
                      >
                        <span className="rbx-text-outline">Equip Gear</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyOrEquip(item)}
                        className="rbx-btn rbx-btn-blue flex w-full items-center justify-center gap-2 rounded-xl py-2.5 font-display text-sm font-bold cursor-pointer"
                      >
                        <span className="rbx-text-outline">Buy</span>
                        {item.costGold > 0 && (
                          <span className="rbx-text-outline font-mono-num text-amber-300">
                            {item.costGold.toLocaleString()}g
                          </span>
                        )}
                        {item.costGems > 0 && (
                          <span className="rbx-text-outline font-mono-num text-cyan-200">
                            {item.costGold > 0 ? `+ ${item.costGems} Gems` : `${item.costGems} Gems`}
                          </span>
                        )}
                        {(item.costApexTokens ?? 0) > 0 && (
                          <span className="rbx-text-outline font-mono-num text-fuchsia-200">
                            {item.costApexTokens} Apex Tokens
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
