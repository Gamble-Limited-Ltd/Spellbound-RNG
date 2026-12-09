import {
  Check,
  Coins,
  Compass,
  Crown,
  Flame,
  Gem,
  Gift,
  Layers,
  ShoppingBag,
  Sparkles,
  Star,
  Wand2,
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
import type { EquipmentItem, PlayerProgressState } from '../shared/types';
import { ArcaneButton } from './ui/ArcaneButton';
import { ArcanePanel } from './ui/ArcanePanel';
import { RarityBadge } from './ui/RarityBadge';

interface ApexShopModalProps {
  progress: PlayerProgressState;
  onBuyGamepass: (pass: GamepassDefinition) => void;
  onBuyGear: (item: EquipmentItem) => void;
  onBuyBundle: (bundle: ApexBundleDefinition) => string | null;
  onOpenGiftModal: () => void;
  onClose: () => void;
}

type ShopTab = 'all' | 'passes' | 'gear' | 'boosts';

function PassIcon({ id, color }: { id: GamepassId; color: string }) {
  if (id === 'pass_double_gold') return <Coins className="h-7 w-7" style={{ color }} />;
  if (id === 'pass_super_luck') return <Sparkles className="h-7 w-7" style={{ color }} />;
  if (id === 'pass_hyper_roll') return <Zap className="h-7 w-7" style={{ color }} />;
  if (id === 'pass_full_hotbar') return <Layers className="h-7 w-7" style={{ color }} />;
  if (id === 'pass_world_key') return <Compass className="h-7 w-7" style={{ color }} />;
  return <Crown className="h-7 w-7" style={{ color }} />;
}

function BundleIcon({ id, color }: { id: ApexBundleId; color: string }) {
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
    setPurchaseBanner(result);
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
    <ArcanePanel
      title="Apex Token Store"
      subtitle="Permanent Gamepasses · Exclusive Architect Gear · Boost Packs"
      icon={<ShoppingBag className="h-5 w-5" />}
      size="xl"
      onClose={onClose}
      headerRight={
        <div className="flex items-center gap-2.5">
          <div className="arcane-card flex items-center gap-2 rounded-xl px-3 py-1.5">
            <Star className="h-4 w-4 fill-[#F2C653] text-[#F2C653]" />
            <span className="font-mono-num arcane-outline text-sm font-bold text-[#F17DBB]">
              {tokens.toLocaleString()} Tokens
            </span>
          </div>
          <ArcaneButton
            variant="purple"
            size="sm"
            onClick={() => {
              onClose();
              onOpenGiftModal();
            }}
          >
            <Gift className="h-4 w-4" />
            <span>Gift / Codes</span>
          </ArcaneButton>
        </div>
      }
    >
      <div className="space-y-5">
        {purchaseBanner && (
          <div className="arcane-card flex items-center justify-between gap-3 rounded-xl border-[#45D69A] bg-[#102c28]/90 px-4 py-2.5">
            <span className="font-display arcane-outline text-sm font-bold text-emerald-200">
              {purchaseBanner}
            </span>
            <button
              type="button"
              onClick={() => setPurchaseBanner(null)}
              className="cursor-pointer text-xs font-bold text-slate-300 hover:text-white"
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
              ['gear', 'Exclusive Architect Gear'],
              ['boosts', 'Currency & Boost Packs'],
            ] as const
          ).map(([id, label]) => (
            <ArcaneButton
              key={id}
              variant={tab === id ? 'gold' : 'slate'}
              size="sm"
              onClick={() => setTab(id)}
            >
              {label}
            </ArcaneButton>
          ))}
        </div>

        {/* 1. PERMANENT GAMEPASSES */}
        {(tab === 'all' || tab === 'passes') && (
          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display arcane-outline text-lg font-bold text-[#45D69A]">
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
                    className={`arcane-card flex flex-col justify-between rounded-2xl p-4 ${
                      owned ? 'ring-2 ring-[#45D69A]' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-start gap-3">
                        <div
                          className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl border-2 border-[#090b1c]"
                          style={{
                            background: `linear-gradient(145deg, ${pass.accentColor}33, #0b0e20)`,
                          }}
                        >
                          <PassIcon id={pass.id} color={pass.accentColor} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-bold" style={{ color: pass.accentColor }}>
                            {pass.tagline}
                          </div>
                          <h4 className="font-display arcane-outline mt-0.5 text-base font-bold text-white">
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
                        <ArcaneButton variant="slate" size="sm" className="w-full" disabled>
                          <Check className="h-4 w-4 text-[#45D69A]" />
                          <span className="text-[#45D69A]">OWNED PASS</span>
                        </ArcaneButton>
                      ) : (
                        <ArcaneButton
                          variant="green"
                          size="md"
                          className="w-full"
                          disabled={!canAfford}
                          onClick={() => handleBuyPassClick(pass)}
                        >
                          <Star className="h-4 w-4 fill-[#F2C653] text-[#F2C653]" />
                          <span className="font-mono-num">{pass.costApexTokens} Tokens</span>
                        </ArcaneButton>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 2. EXCLUSIVE ARCHITECT GEAR */}
        {(tab === 'all' || tab === 'gear') && (
          <section className={tab === 'all' ? 'border-t border-white/10 pt-5' : ''}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display arcane-outline text-lg font-bold text-[#F2C653]">
                Exclusive Architect Gear
              </h3>
              <span className="text-xs text-slate-300">
                Special equipment crafted for gifted Apex Tokens
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {tokenGear.map((item) => {
                const owned = ownedGearSet.has(item.id);
                const equipped = progress.equippedGear[item.slot] === item.id;
                const tokenCost = item.costApexTokens ?? 0;
                const canAfford = tokens >= tokenCost;

                return (
                  <div
                    key={item.id}
                    className={`arcane-card flex flex-col justify-between rounded-2xl p-4 ${
                      equipped ? 'ring-2 ring-[#F2C653]' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-[#090b1c]"
                        style={{
                          background: `linear-gradient(145deg, ${item.primaryColor}33, #0b0e20)`,
                        }}
                      >
                        {item.slot === 'staff' ? (
                          <Wand2 className="h-7 w-7" style={{ color: item.primaryColor }} />
                        ) : (
                          <Sparkles className="h-7 w-7" style={{ color: item.primaryColor }} />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <RarityBadge rarity={item.rarity} size="xs" />
                          {equipped && (
                            <span className="font-bold text-xs text-[#45D69A]">Equipped</span>
                          )}
                        </div>
                        <h4 className="font-display arcane-outline mt-1 text-lg font-bold text-white">
                          {item.name}
                        </h4>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          {item.description}
                        </p>
                        <div className="font-mono-num mt-2 text-[11px] font-bold text-sky-200">
                          +{Math.round(item.spellDamageBonus * 100)}% DMG · +{item.maxHpBonus} HP · +
                          {item.luckBonus} Luck · +{Math.round(item.critChanceBonus * 100)}% Crit
                        </div>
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
                          onClick={() => handleBuyGearClick(item)}
                        >
                          Equip Exclusive Gear
                        </ArcaneButton>
                      ) : (
                        <ArcaneButton
                          variant="purple"
                          size="md"
                          className="w-full"
                          disabled={!canAfford}
                          onClick={() => handleBuyGearClick(item)}
                        >
                          <Star className="h-4 w-4 fill-[#F2C653] text-[#F2C653]" />
                          <span className="font-mono-num">Buy · {tokenCost} Tokens</span>
                        </ArcaneButton>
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
          <section className={tab === 'all' ? 'border-t border-white/10 pt-5' : ''}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display arcane-outline text-lg font-bold text-[#35B9E8]">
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
                    className="arcane-card flex flex-col justify-between rounded-2xl p-4"
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#090b1c]"
                          style={{
                            background: `linear-gradient(145deg, ${bundle.accentColor}33, #0b0e20)`,
                          }}
                        >
                          <BundleIcon id={bundle.id} color={bundle.accentColor} />
                        </div>
                        <h4 className="font-display arcane-outline text-base font-bold text-white">
                          {bundle.name}
                        </h4>
                      </div>
                      <p className="mt-2.5 text-xs text-slate-300">{bundle.description}</p>
                    </div>

                    <ArcaneButton
                      variant="blue"
                      size="sm"
                      className="mt-4 w-full"
                      disabled={!canAfford}
                      onClick={() => handleBuyBundleClick(bundle)}
                    >
                      <Star className="h-3.5 w-3.5 fill-[#F2C653] text-[#F2C653]" />
                      <span className="font-mono-num">{bundle.costApexTokens} Tokens</span>
                    </ArcaneButton>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </ArcanePanel>
  );
}
