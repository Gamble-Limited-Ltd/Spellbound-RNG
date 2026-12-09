import { BookOpen, Check, Library, Lock, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { RARITY_CONFIGS, RARITY_ORDER } from '../shared/rarities';
import { getSpellById, SPELL_DATABASE } from '../shared/spells';
import type { PlayerProgressState, RarityTier, SpellDefinition, SpellElement } from '../shared/types';
import { computeWizardLevel } from '../shared/upgrades';
import { SpellEmblem } from './SpellEmblem';
import { ArcaneButton } from './ui/ArcaneButton';
import { ArcanePanel } from './ui/ArcanePanel';
import { CurrencyBar } from './ui/CurrencyBar';
import { RarityBadge } from './ui/RarityBadge';

interface LoadoutModalProps {
  progress: PlayerProgressState;
  onClose: () => void;
  onEquipSpell: (slotIndex: number, spellId: string | null) => void;
  onOpenUpgrades: () => void;
  onOpenIndex: () => void;
}

type SortMode = 'rarity' | 'damage' | 'cooldown';

const ELEMENTS: (SpellElement | 'All')[] = [
  'All',
  'Fire',
  'Ice',
  'Lightning',
  'Earth',
  'Wind',
  'Water',
  'Shadow',
  'Light',
  'Arcane',
];

function estimateDps(spell: SpellDefinition): number {
  if (spell.baseDamage <= 0) return 0;
  const mult = spell.projectileCount ? spell.projectileCount : 1;
  return Math.round((spell.baseDamage * mult) / Math.max(0.2, spell.cooldown));
}

export function LoadoutModal({
  progress,
  onClose,
  onEquipSpell,
  onOpenUpgrades,
  onOpenIndex,
}: LoadoutModalProps) {
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [inspectedSpell, setInspectedSpell] = useState<SpellDefinition | null>(() => {
    const firstId = progress.equippedSpellIds[0] ?? progress.ownedSpells[0]?.spellId;
    return (firstId && getSpellById(firstId)) || SPELL_DATABASE[0];
  });
  const [rarityFilter, setRarityFilter] = useState<RarityTier | 'All'>('All');
  const [elementFilter, setElementFilter] = useState<SpellElement | 'All'>('All');
  const [sortMode, setSortMode] = useState<SortMode>('rarity');
  const [search, setSearch] = useState('');

  const wizardInfo = useMemo(() => computeWizardLevel(progress), [progress]);

  const ownedCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const rec of progress.ownedSpells) {
      map[rec.spellId] = (map[rec.spellId] ?? 0) + Math.max(1, rec.count ?? 1);
    }
    return map;
  }, [progress.ownedSpells]);

  const totalOwnedCount = useMemo(
    () => progress.ownedSpells.reduce((sum, rec) => sum + Math.max(1, rec.count ?? 1), 0),
    [progress.ownedSpells],
  );

  const filteredOwned = useMemo(() => {
    const list = SPELL_DATABASE.filter((sp) => {
      if ((ownedCounts[sp.id] ?? 0) === 0) return false;
      if (rarityFilter !== 'All' && sp.rarity !== rarityFilter) return false;
      if (elementFilter !== 'All' && sp.element !== elementFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          sp.name.toLowerCase().includes(q) ||
          sp.element.toLowerCase().includes(q) ||
          sp.role.toLowerCase().includes(q) ||
          sp.mechanicTag.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortMode === 'damage') return b.baseDamage - a.baseDamage;
      if (sortMode === 'cooldown') return a.cooldown - b.cooldown;
      return (
        RARITY_CONFIGS[b.rarity].order - RARITY_CONFIGS[a.rarity].order ||
        b.baseDamage - a.baseDamage
      );
    });
  }, [ownedCounts, rarityFilter, elementFilter, search, sortMode]);

  const slotEquippedId = progress.equippedSpellIds[selectedSlot];
  const slotEquippedSpell = slotEquippedId ? getSpellById(slotEquippedId) : null;

  return (
    <ArcanePanel
      title="Spell Inventory & Loadout"
      subtitle={`${totalOwnedCount.toLocaleString()} Owned Spells · Equip into your 1–6 Hotbar`}
      icon={<BookOpen className="h-5 w-5" />}
      size="xl"
      onClose={onClose}
      headerRight={
        <div className="flex items-center gap-2.5">
          <div className="hidden lg:block">
            <CurrencyBar
              gold={progress.gold}
              gems={progress.gems}
              apexTokens={progress.apexTokens ?? 0}
              wizardLevel={wizardInfo.level}
              compact
            />
          </div>
          <ArcaneButton variant="purple" size="sm" onClick={onOpenIndex}>
            <Library className="h-4 w-4" />
            <span>Spell Index (I)</span>
          </ArcaneButton>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Hotbar Slots 1-6 */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold tracking-wider text-sky-200 uppercase">
              Active Hotbar Deck ({progress.unlockedSlots} / 6 Slots Unlocked)
            </h3>
            <button
              type="button"
              onClick={onOpenUpgrades}
              className="cursor-pointer text-xs font-bold text-[#45D69A] hover:underline"
            >
              Unlock more slots in Upgrades →
            </button>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {[0, 1, 2, 3, 4, 5].map((slotIdx) => {
              const unlocked = slotIdx < progress.unlockedSlots;
              const spellId = progress.equippedSpellIds[slotIdx];
              const spell = spellId ? getSpellById(spellId) : null;
              const cfg = spell ? RARITY_CONFIGS[spell.rarity] : null;
              const isSelected = selectedSlot === slotIdx;

              return (
                <div
                  key={slotIdx}
                  onClick={() => {
                    if (unlocked) setSelectedSlot(slotIdx);
                    else onOpenUpgrades();
                  }}
                  className={`arcane-card cursor-pointer rounded-2xl p-3 transition-transform ${
                    !unlocked
                      ? 'opacity-65 hover:opacity-90'
                      : isSelected
                        ? 'ring-2 ring-[#F2C653]'
                        : 'hover:border-[#35B9E8]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono-num font-bold text-[#35B9E8]">
                      Slot {slotIdx + 1}
                    </span>
                    {!unlocked ? (
                      <Lock className="h-3.5 w-3.5 text-slate-400" />
                    ) : spell ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEquipSpell(slotIdx, null);
                        }}
                        className="cursor-pointer font-bold text-rose-300 hover:underline"
                      >
                        Clear
                      </button>
                    ) : null}
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    {spell ? (
                      <SpellEmblem spell={spell} size="sm" showCastGlyph={false} />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <div className="font-display truncate text-xs font-bold text-white">
                        {!unlocked ? 'Locked Slot' : spell ? spell.name : 'Empty'}
                      </div>
                      {spell && cfg && (
                        <div className="truncate text-[10px] font-bold" style={{ color: cfg.color }}>
                          {spell.rarity}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Filter + Inventory Grid + Right Comparison Panel */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search your spells..."
                  className="w-full rounded-xl border-2 border-[#090b1c] bg-[#0a0c1d] py-1.5 pr-3 pl-8 text-xs text-white placeholder:text-slate-500 focus:border-[#35B9E8] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={rarityFilter}
                  onChange={(e) => setRarityFilter(e.target.value as RarityTier | 'All')}
                  className="rounded-xl border-2 border-[#090b1c] bg-[#0a0c1d] px-2.5 py-1.5 text-xs font-semibold text-slate-100"
                >
                  <option value="All">All Rarities</option>
                  {RARITY_ORDER.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>

                <select
                  value={elementFilter}
                  onChange={(e) => setElementFilter(e.target.value as SpellElement | 'All')}
                  className="rounded-xl border-2 border-[#090b1c] bg-[#0a0c1d] px-2.5 py-1.5 text-xs font-semibold text-slate-100"
                >
                  {ELEMENTS.map((el) => (
                    <option key={el} value={el}>
                      {el === 'All' ? 'All Elements' : el}
                    </option>
                  ))}
                </select>

                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="rounded-xl border-2 border-[#090b1c] bg-[#0a0c1d] px-2.5 py-1.5 text-xs font-semibold text-slate-100"
                >
                  <option value="rarity">Sort: Rarity</option>
                  <option value="damage">Sort: Damage</option>
                  <option value="cooldown">Sort: Cooldown</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {filteredOwned.map((sp) => {
                const cfg = RARITY_CONFIGS[sp.rarity];
                const count = ownedCounts[sp.id];
                const equippedInSelected = progress.equippedSpellIds[selectedSlot] === sp.id;
                const isInspected = inspectedSpell?.id === sp.id;

                return (
                  <div
                    key={sp.id}
                    onClick={() => setInspectedSpell(sp)}
                    className={`arcane-card flex cursor-pointer flex-col justify-between rounded-2xl p-3 text-left transition-colors ${
                      cfg.bgClass
                    } ${cfg.frameClass} ${isInspected ? 'ring-2 ring-white' : ''}`}
                  >
                    <div className="flex items-start gap-2.5">
                      <SpellEmblem spell={sp} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <RarityBadge rarity={sp.rarity} size="xs" />
                          <span className="font-mono-num text-xs font-bold text-slate-200">
                            ×{count}
                          </span>
                        </div>
                        <div className="font-display arcane-outline mt-1 truncate text-sm font-bold text-white">
                          {sp.name}
                        </div>
                        <div className="text-[11px] text-slate-200">
                          {sp.element} · {sp.mechanicTag}
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-xs">
                      <span className="font-mono-num font-bold text-[#F2C653]">
                        {sp.baseDamage > 0
                          ? `${sp.baseDamage} DMG`
                          : `${sp.healAmount ?? sp.shieldAmount} Power`}
                      </span>
                      <ArcaneButton
                        variant={equippedInSelected ? 'slate' : 'green'}
                        size="xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEquipSpell(selectedSlot, sp.id);
                        }}
                      >
                        {equippedInSelected ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#45D69A]" />
                            <span>Equipped</span>
                          </>
                        ) : (
                          <span>Equip S{selectedSlot + 1}</span>
                        )}
                      </ArcaneButton>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Inspect & Compare */}
          <div className="arcane-card rounded-2xl p-4">
            {inspectedSpell ? (
              <div>
                <div className="flex items-start gap-3">
                  <SpellEmblem spell={inspectedSpell} size="lg" />
                  <div className="min-w-0 flex-1">
                    <RarityBadge rarity={inspectedSpell.rarity} size="xs" />
                    <h4 className="font-display arcane-outline mt-1 truncate text-lg font-bold text-white">
                      {inspectedSpell.name}
                    </h4>
                    <div className="text-xs text-slate-300">
                      {inspectedSpell.element} · {inspectedSpell.role}
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-200">
                  {inspectedSpell.description}
                </p>

                <div className="mt-4 space-y-2 border-t border-white/10 pt-3 text-xs">
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Stat</span>
                    <span>
                      Selected{' '}
                      {slotEquippedSpell && slotEquippedSpell.id !== inspectedSpell.id
                        ? `(vs Slot ${selectedSlot + 1})`
                        : ''}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Base Damage</span>
                    <span className="font-mono-num font-bold text-white">
                      {inspectedSpell.baseDamage}
                      {slotEquippedSpell && slotEquippedSpell.id !== inspectedSpell.id && (
                        <span
                          className={`ml-1.5 ${
                            inspectedSpell.baseDamage >= slotEquippedSpell.baseDamage
                              ? 'text-[#45D69A]'
                              : 'text-rose-400'
                          }`}
                        >
                          ({inspectedSpell.baseDamage - slotEquippedSpell.baseDamage >= 0 ? '+' : ''}
                          {inspectedSpell.baseDamage - slotEquippedSpell.baseDamage})
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Est. DPS</span>
                    <span className="font-mono-num font-bold text-white">
                      {estimateDps(inspectedSpell)}/s
                      {slotEquippedSpell && slotEquippedSpell.id !== inspectedSpell.id && (
                        <span
                          className={`ml-1.5 ${
                            estimateDps(inspectedSpell) >= estimateDps(slotEquippedSpell)
                              ? 'text-[#45D69A]'
                              : 'text-rose-400'
                          }`}
                        >
                          (
                          {estimateDps(inspectedSpell) - estimateDps(slotEquippedSpell) >= 0
                            ? '+'
                            : ''}
                          {estimateDps(inspectedSpell) - estimateDps(slotEquippedSpell)})
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Cooldown</span>
                    <span className="font-mono-num font-bold text-[#35B9E8]">
                      {inspectedSpell.cooldown}s
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Range</span>
                    <span className="font-mono-num font-bold text-white">
                      {inspectedSpell.range}m
                    </span>
                  </div>

                  {inspectedSpell.healAmount && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-300">Healing</span>
                      <span className="font-mono-num font-bold text-[#45D69A]">
                        +{inspectedSpell.healAmount} HP
                      </span>
                    </div>
                  )}

                  {inspectedSpell.shieldAmount && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-300">Shield</span>
                      <span className="font-mono-num font-bold text-[#F2C653]">
                        +{inspectedSpell.shieldAmount}
                      </span>
                    </div>
                  )}
                </div>

                <ArcaneButton
                  variant="green"
                  size="md"
                  className="mt-4 w-full"
                  onClick={() => onEquipSpell(selectedSlot, inspectedSpell.id)}
                >
                  Equip into Slot {selectedSlot + 1}
                </ArcaneButton>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400">
                Select a spell to inspect and compare statistics.
              </div>
            )}
          </div>
        </div>
      </div>
    </ArcanePanel>
  );
}
