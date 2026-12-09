import {
  Check,
  Coins,
  Compass,
  Crown,
  Flame,
  Gem,
  Gift,
  Layers,
  PackageOpen,
  ShoppingBag,
  Sparkles,
  Star,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  APEX_BUNDLE_CATALOG,
  type ApexBundleDefinition,
  type ApexBundleId,
  GAMEPASS_CATALOG,
  type GamepassDefinition,
  type GamepassId,
} from '../shared/apexShop';
import { EQUIPMENT_CATALOG } from '../shared/equipment';
import { RARITY_CONFIGS } from '../shared/rarities';
import type { EquipmentItem, PlayerProgressState, SpellDefinition } from '../shared/types';

interface ApexShopModalProps {
  progress: PlayerProgressState;
  onBuyGamepass: (pass: GamepassDefinition) => void;
  onBuyGear: (item: EquipmentItem) => void;
  onBuyBundle: (bundle: ApexBundleDefinition) => SpellDefinition[] | string | null;
  onOpenGiftModal: () => void;
  onClose: () => void;
}

type ShopTab = 'all' | 'passes' | 'crates_gear' | 'boosts';

function PassIcon({ id, color }: { id: GamepassId; color: string }) {
  if (id === 'pass_double_gold') return <Coins className="h-7 w-7" style={{ color }} />;
  if (id === 'pass_super_luck') return <Sparkles className="h-7 w-7" style={{ color }} />;
  if (id === 'pass_hyper_roll') return <Zap className="h-7 w-7" style={{ color }} />;
  if (id === 'pass_full_hotbar') return <Layers className="h-7 w-7" style={{ color }} />;
  if (id === 'pass_world_key') return <Compass className="h-7 w-7" style={{ color }} />;
  return <Crown className="h-7 w-7" style={{ color }} />;
}

function BundleIcon({ id, color }: { id: ApexBundleId; color: string }) {
  if (id === 'crate_legendary_pack' || id === 'crate_apex_vault') {
    return <PackageOpen className="h-7 w-7" style={{ color }} />;
  }
  if (id === 'pack_gold_mega') return <Coins className="h-7 w-7" style={{ color }} />;
  if (id === 'pack_gems_mega') return <Gem className="h-7 w-7" style={{ color }} />;
  return <Flame className="h-7 w-7" style={{ color }} />;
}

export function ApexShopModal({
  progress,
  onBuyGamepass,
  onBuyGear,
  onBuyBundle,
  onOpenGiftModal,
  onClose,
}: ApexShopModalProps) {
  const [tab, setTab] = useState<ShopTab>('all');
  const [purchaseBanner, setPurchaseBanner] = useState<string | null>(null);

  const tokens = progress.apexTokens ?? 0;
  const ownedPassSet = useMemo(() => new Set(progress.ownedPassIds ?? []), [progress.ownedPassIds]);
  const ownedGearSet = useMemo(() => new Set(progress.ownedEquipmentIds), [progress.ownedEquipmentIds]);

  const tokenGear = useMemo(
    () => EQUIPMENT_CATALOG.filter((item) => (item.costApexTokens ?? 0) > 0),
    [],
  );

  const handleBuyBundleClick = (bundle: ApexBundleDefinition) => {
    const result = onBuyBundle(bundle);
    if (!result) return;
    if (typeof result === 'string') {
      setPurchaseBanner(result);
    } else if (Array.isArray(result) && result.length > 0) {
      setPurchaseBanner(
        `Unboxed ${bundle.name}: ${result.map((s) => `${s.name} (${s.rarity})`).join(' · ')}`,
      );
    }
  };

  const handleBuyPassClick = (pass: GamepassDefinition) => {
    if (ownedPassSet.has(pass.id) || tokens < pass.costApexTokens) return;
    onBuyGamepass(pass);
    setPurchaseBanner(`Unlocked Gamepass: ${pass.name}!`);
  };

  const handleBuyGearClick = (item: EquipmentItem) => {
    const owned = ownedGearSet.has(item.id);
    if (!owned && tokens < (item.costApexTokens ?? 0)) return;
    onBuyGear(item);
    setPurchaseBanner(owned ? `Equipped ${item.name}!` : `Purchased & Equipped ${item.name}!`);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="rbx-panel flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl">
        {/* Robux-Style Shop Ribbon Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#090d1a] bg-gradient-to-b from-emerald-400 via-emerald-500 to-green-700 px-5 py-3">
          <div className="flex items-center gap-3">
            <ShoppingBag className="h-6 w-6 text-white drop-shadow-[0_2px_0_#090d1a]" />
            <div>
              <h2 className="rbx-text-outline font-display text-2xl font-bold leading-none text-white">
                Apex Token Store
              </h2>
              <p className="mt-0.5 text-[11px] font-bold text-emerald-950">
                Permanent Gamepasses · Mystery Crates · Exclusive Gear
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="rbx-card flex items-center gap-2 rounded-xl px-3.5 py-1.5">
              <Star className="h-4 w-4 fill-amber-200 text-amber-100" />
              <span className="rbx-text-outline font-mono-num text-sm font-bold text-fuchsia-200">
                {tokens.toLocaleString()} Apex Tokens
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenGiftModal();
              }}
              className="rbx-btn rbx-btn-purple flex items-center gap-1.5 rounded-xl px-3 py-2 font-display text-xs font-bold cursor-pointer"
            >
              <Gift className="h-4 w-4" />
              <span className="rbx-text-outline">Gift / Codes</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Apex Store"
              className="rbx-btn rbx-btn-red flex h-10 w-10 items-center justify-center rounded-xl cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="game-scroll flex-1 space-y-5 overflow-y-auto p-5">
          {/* Purchase Feedback Banner */}
          {purchaseBanner && (
            <div className="rbx-card flex items-center justify-between gap-3 rounded-xl border-emerald-400 bg-emerald-950/60 px-4 py-2.5">
              <span className="rbx-text-outline font-display text-sm font-bold text-emerald-200">
                {purchaseBanner}
              </span>
              <button
                type="button"
                onClick={() => setPurchaseBanner(null)}
                className="text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Category Filter Tabs */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', 'All Store'],
                ['passes', `Gamepasses (${ownedPassSet.size}/${GAMEPASS_CATALOG.length})`],
                ['crates_gear', 'Crates & Exclusive Gear'],
                ['boosts', 'Currency & Boost Packs'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rbx-btn rounded-xl px-4 py-2 font-display text-xs font-bold whitespace-nowrap cursor-pointer ${
                  tab === id ? 'rbx-btn-gold text-amber-950' : 'rbx-btn-slate'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* 1. PERMANENT GAMEPASSES */}
          {(tab === 'all' || tab === 'passes') && (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="rbx-text-outline font-display text-lg font-bold text-emerald-300">
                  Permanent Gamepasses
                </h3>
                <span className="text-xs text-slate-300">
                  One-time unlocks active across every arena
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {GAMEPASS_CATALOG.map((pass) => {
                  const owned = ownedPassSet.has(pass.id);
                  const canAfford = tokens >= pass.costApexTokens;

                  return (
                    <div
                      key={pass.id}
                      className={`rbx-card flex flex-col justify-between rounded-2xl p-4 ${
                        owned ? 'ring-2 ring-emerald-400' : ''
                      }`}
                    >
                      <div>
                        <div className="flex items-start gap-3">
                          <div
                            className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl border-[2.5px] border-[#090d1a]"
                            style={{
                              background: `linear-gradient(145deg, ${pass.accentColor}33, #0b1020)`,
                            }}
                          >
                            <PassIcon id={pass.id} color={pass.accentColor} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div
                              className="text-[11px] font-bold"
                              style={{ color: pass.accentColor }}
                            >
                              {pass.tagline}
                            </div>
                            <h4 className="rbx-text-outline mt-0.5 font-display text-base font-bold text-white">
                              {pass.name}
                            </h4>
                          </div>
                        </div>
                        <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                          {pass.description}
                        </p>
                      </div>

                      <div className="mt-4">
                        {owned ? (
                          <button
                            type="button"
                            disabled
                            className="rbx-btn rbx-btn-slate flex w-full items-center justify-center gap-1.5 rounded-xl py-2 font-display text-xs font-bold text-emerald-300"
                          >
                            <Check className="h-4 w-4" />
                            <span>OWNED PASS</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handleBuyPassClick(pass)}
                            className="rbx-btn rbx-btn-green flex w-full items-center justify-center gap-2 rounded-xl py-2.5 font-display text-sm font-bold cursor-pointer"
                          >
                            <Star className="h-4 w-4 fill-amber-200 text-amber-100" />
                            <span className="rbx-text-outline font-mono-num">
                              {pass.costApexTokens} Apex Tokens
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 2. MYSTERY SPELL CRATES & EXCLUSIVE GEAR */}
          {(tab === 'all' || tab === 'crates_gear') && (
            <section className={tab === 'all' ? 'border-t-2 border-slate-800 pt-5' : ''}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="rbx-text-outline font-display text-lg font-bold text-amber-300">
                  Spell Crates &amp; Exclusive Dev Gear
                </h3>
                <span className="text-xs text-slate-300">
                  High-tier spell drops &amp; Architect equipment
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {APEX_BUNDLE_CATALOG.filter((b) => b.category === 'crate').map((bundle) => {
                  const canAfford = tokens >= bundle.costApexTokens;
                  return (
                    <div
                      key={bundle.id}
                      className="rbx-card flex flex-col justify-between rounded-2xl p-4"
                    >
                      <div className="flex items-start gap-3.5">
                        <div
                          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-[2.5px] border-[#090d1a]"
                          style={{
                            background: `linear-gradient(145deg, ${bundle.accentColor}33, #0b1020)`,
                          }}
                        >
                          <BundleIcon id={bundle.id} color={bundle.accentColor} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-bold text-amber-300">
                            MYSTERY SPELL CRATE
                          </div>
                          <h4 className="rbx-text-outline mt-0.5 font-display text-lg font-bold text-white">
                            {bundle.name}
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-slate-300">
                            {bundle.description}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => handleBuyBundleClick(bundle)}
                        className="rbx-btn rbx-btn-gold mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 font-display text-sm font-bold text-amber-950 cursor-pointer"
                      >
                        <Star className="h-4 w-4 fill-amber-950 text-amber-950" />
                        <span className="font-mono-num">
                          Open Crate · {bundle.costApexTokens} Tokens
                        </span>
                      </button>
                    </div>
                  );
                })}

                {tokenGear.map((item) => {
                  const owned = ownedGearSet.has(item.id);
                  const equipped = progress.equippedGear[item.slot] === item.id;
                  const cfg = RARITY_CONFIGS[item.rarity];
                  const tokenCost = item.costApexTokens ?? 0;
                  const canAfford = tokens >= tokenCost;

                  return (
                    <div
                      key={item.id}
                      className={`rbx-card flex flex-col justify-between rounded-2xl p-4 ${
                        equipped ? 'ring-2 ring-amber-300' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div
                          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-[2.5px] border-[#090d1a]"
                          style={{
                            background: `linear-gradient(145deg, ${item.primaryColor}33, #0b1020)`,
                          }}
                        >
                          {item.slot === 'staff' ? (
                            <Wand2 className="h-7 w-7" style={{ color: item.primaryColor }} />
                          ) : (
                            <Sparkles className="h-7 w-7" style={{ color: item.primaryColor }} />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold" style={{ color: cfg.color }}>
                              {item.rarity} Exclusive {item.slot}
                            </span>
                            {equipped && (
                              <span className="font-bold text-emerald-300">Equipped</span>
                            )}
                          </div>
                          <h4 className="rbx-text-outline mt-0.5 font-display text-lg font-bold text-white">
                            {item.name}
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-slate-300">
                            {item.description}
                          </p>
                          <div className="mt-2 font-mono-num text-[11px] font-bold text-sky-200">
                            +{Math.round(item.spellDamageBonus * 100)}% DMG · +{item.maxHpBonus} HP · +
                            {item.luckBonus} Luck · +{Math.round(item.critChanceBonus * 100)}% Crit
                          </div>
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
                            onClick={() => handleBuyGearClick(item)}
                            className="rbx-btn rbx-btn-green w-full rounded-xl py-2.5 font-display text-sm font-bold cursor-pointer"
                          >
                            <span className="rbx-text-outline">Equip Exclusive Gear</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handleBuyGearClick(item)}
                            className="rbx-btn rbx-btn-purple flex w-full items-center justify-center gap-2 rounded-xl py-2.5 font-display text-sm font-bold cursor-pointer"
                          >
                            <Star className="h-4 w-4 fill-amber-200 text-amber-100" />
                            <span className="rbx-text-outline font-mono-num">
                              Buy · {tokenCost} Apex Tokens
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 3. CURRENCY & BOOST PACKS */}
          {(tab === 'all' || tab === 'boosts') && (
            <section className={tab === 'all' ? 'border-t-2 border-slate-800 pt-5' : ''}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="rbx-text-outline font-display text-lg font-bold text-sky-300">
                  Currency &amp; Boost Packs
                </h3>
                <span className="text-xs text-slate-300">
                  Repeatable resource &amp; luck bundles
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                {APEX_BUNDLE_CATALOG.filter((b) => b.category === 'boost').map((bundle) => {
                  const canAfford = tokens >= bundle.costApexTokens;
                  return (
                    <div
                      key={bundle.id}
                      className="rbx-card flex flex-col justify-between rounded-2xl p-4"
                    >
                      <div>
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-[2.5px] border-[#090d1a]"
                            style={{
                              background: `linear-gradient(145deg, ${bundle.accentColor}33, #0b1020)`,
                            }}
                          >
                            <BundleIcon id={bundle.id} color={bundle.accentColor} />
                          </div>
                          <h4 className="rbx-text-outline font-display text-base font-bold text-white">
                            {bundle.name}
                          </h4>
                        </div>
                        <p className="mt-2.5 text-xs text-slate-300">{bundle.description}</p>
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => handleBuyBundleClick(bundle)}
                        className="rbx-btn rbx-btn-blue mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 font-display text-xs font-bold cursor-pointer"
                      >
                        <Star className="h-3.5 w-3.5 fill-amber-200 text-amber-100" />
                        <span className="rbx-text-outline font-mono-num">
                          {bundle.costApexTokens} Apex Tokens
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
