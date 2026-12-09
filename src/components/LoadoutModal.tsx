import { BookOpen, Check, Coins, Gem, Lock, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { RARITY_CONFIGS, RARITY_ORDER } from '../shared/rarities';
import { getSpellById, SPELL_DATABASE } from '../shared/spells';
import type { PlayerProgressState, RarityTier, SpellDefinition, SpellElement } from '../shared/types';
import { SpellEmblem } from './SpellEmblem';

interface LoadoutModalProps {
  progress: PlayerProgressState;
  initialTab?: 'loadout' | 'index';
  onClose: () => void;
  onEquipSpell: (slotIndex: number, spellId: string | null) => void;
  onOpenUpgrades: () => void;
}

type TabId = 'loadout' | 'index';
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
  initialTab = 'loadout',
  onClose,
  onEquipSpell,
  onOpenUpgrades,
}: LoadoutModalProps) {
  const [tab, setTab] = useState<TabId>(initialTab);
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [inspectedSpell, setInspectedSpell] = useState<SpellDefinition | null>(SPELL_DATABASE[0]);
  const [rarityFilter, setRarityFilter] = useState<RarityTier | 'All'>('All');
  const [elementFilter, setElementFilter] = useState<SpellElement | 'All'>('All');
  const [sortMode, setSortMode] = useState<SortMode>('rarity');
  const [search, setSearch] = useState('');

  const ownedCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const rec of progress.ownedSpells) {
      map[rec.spellId] = (map[rec.spellId] ?? 0) + 1;
    }
    return map;
  }, [progress.ownedSpells]);

  const discoveredSet = useMemo(
    () => new Set(progress.discoveredSpellIds),
    [progress.discoveredSpellIds],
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

  const filteredIndex = useMemo(() => {
    return SPELL_DATABASE.filter((sp) => {
      if (rarityFilter !== 'All' && sp.rarity !== rarityFilter) return false;
      const isDiscovered = discoveredSet.has(sp.id);
      if (elementFilter !== 'All') {
        if (!isDiscovered || sp.element !== elementFilter) return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (!isDiscovered) return sp.rarity.toLowerCase().includes(q);
        return (
          sp.name.toLowerCase().includes(q) ||
          sp.element.toLowerCase().includes(q) ||
          sp.role.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rarityFilter, elementFilter, search, discoveredSet]);

  const rarityProgress = useMemo(() => {
    return RARITY_ORDER.map((tier) => {
      const total = SPELL_DATABASE.filter((s) => s.rarity === tier).length;
      const found = SPELL_DATABASE.filter(
        (s) => s.rarity === tier && discoveredSet.has(s.id),
      ).length;
      return { tier, found, total };
    });
  }, [discoveredSet]);

  const discoveryPct = Math.round((discoveredSet.size / SPELL_DATABASE.length) * 100);
  const slotEquippedId = progress.equippedSpellIds[selectedSlot];
  const slotEquippedSpell = slotEquippedId ? getSpellById(slotEquippedId) : null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="rbx-panel flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl">
        {/* Roblox Ribbon Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#090d1a] bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-3">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2.5">
              <BookOpen className="h-6 w-6 text-white drop-shadow-[0_2px_0_#090d1a]" />
              <h2 className="rbx-text-outline font-display text-2xl font-bold text-white">
                Spellbook &amp; Index
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTab('loadout')}
                className={`rbx-btn rounded-xl px-4 py-1.5 font-display text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'loadout' ? 'rbx-btn-gold' : 'rbx-btn-slate'
                }`}
              >
                Spell Inventory
              </button>
              <button
                type="button"
                onClick={() => setTab('index')}
                className={`rbx-btn rounded-xl px-4 py-1.5 font-display text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'index' ? 'rbx-btn-gold' : 'rbx-btn-slate'
                }`}
              >
                Spell Index ({discoveredSet.size}/{SPELL_DATABASE.length})
              </button>
            </div>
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
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Spellbook"
              className="rbx-btn rbx-btn-red flex h-10 w-10 items-center justify-center rounded-xl cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="game-scroll flex-1 overflow-y-auto p-5">
          {tab === 'loadout' ? (
            <div className="space-y-5">
              {/* Hotbar Slots 1-6 */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-white">
                    Equipped Backpack Slots ({progress.unlockedSlots} / 6 Unlocked)
                  </h3>
                  <button
                    type="button"
                    onClick={onOpenUpgrades}
                    className="text-xs font-bold text-emerald-300 hover:underline cursor-pointer"
                  >
                    Need more slots? Unlock in Upgrades →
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
                        className={`rbx-card rounded-xl p-3 transition-transform cursor-pointer ${
                          !unlocked
                            ? 'opacity-65 hover:opacity-90'
                            : isSelected
                              ? 'ring-2 ring-amber-300'
                              : 'hover:border-sky-400'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-mono-num font-bold text-sky-300">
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
                              className="font-bold text-rose-300 hover:underline cursor-pointer"
                            >
                              Clear
                            </button>
                          ) : null}
                        </div>
                        <div className="mt-1.5 truncate font-display text-sm font-bold text-white">
                          {!unlocked ? 'Locked Slot' : spell ? spell.name : 'Empty'}
                        </div>
                        {spell && cfg && (
                          <div className="mt-0.5 truncate text-[11px] font-semibold" style={{ color: cfg.color }}>
                            {spell.rarity} · {spell.element}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Filter + Inventory + Inspect Split */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                <div className="space-y-3 lg:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-white">
                      Collected Spells ({progress.ownedSpells.length} rolls stored)
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Search spells..."
                          className="w-40 rounded-xl border-2 border-[#090d1a] bg-[#0e1427] py-1.5 pl-8 pr-2.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                        />
                      </div>
                      <select
                        value={sortMode}
                        onChange={(e) => setSortMode(e.target.value as SortMode)}
                        className="rounded-xl border-2 border-[#090d1a] bg-[#0e1427] px-2.5 py-1.5 text-xs font-semibold text-slate-200"
                      >
                        <option value="rarity">Sort: Rarity</option>
                        <option value="damage">Sort: Damage</option>
                        <option value="cooldown">Sort: Cooldown</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <select
                      value={rarityFilter}
                      onChange={(e) => setRarityFilter(e.target.value as RarityTier | 'All')}
                      className="rounded-xl border-2 border-[#090d1a] bg-[#0e1427] px-2.5 py-1 text-xs font-semibold text-slate-200"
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
                      className="rounded-xl border-2 border-[#090d1a] bg-[#0e1427] px-2.5 py-1 text-xs font-semibold text-slate-200"
                    >
                      {ELEMENTS.map((el) => (
                        <option key={el} value={el}>
                          {el === 'All' ? 'All Elements' : el}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {filteredOwned.map((sp) => {
                      const cfg = RARITY_CONFIGS[sp.rarity];
                      const count = ownedCounts[sp.id];
                      const equippedInSlot = progress.equippedSpellIds.indexOf(sp.id);
                      const isInspected = inspectedSpell?.id === sp.id;

                      return (
                        <div
                          key={sp.id}
                          onClick={() => setInspectedSpell(sp)}
                          className={`rbx-card flex flex-col justify-between rounded-2xl p-3 text-left transition-colors cursor-pointer ${
                            cfg.bgClass
                          } ${isInspected ? 'ring-2 ring-white' : ''}`}
                        >
                          <div className="flex items-start gap-2.5">
                            <SpellEmblem spell={sp} size="sm" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-display font-bold" style={{ color: cfg.color }}>
                                  {sp.rarity}
                                </span>
                                <span className="font-mono-num font-bold text-slate-200">×{count}</span>
                              </div>
                              <div className="rbx-text-outline truncate font-display text-sm font-bold text-white">
                                {sp.name}
                              </div>
                              <div className="text-[11px] text-slate-200">
                                {sp.element} · {sp.mechanicTag}
                              </div>
                            </div>
                          </div>

                          <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-xs">
                            <span className="font-mono-num font-bold text-slate-200">
                              {sp.baseDamage > 0
                                ? `${sp.baseDamage} DMG`
                                : `${sp.healAmount ?? sp.shieldAmount} Power`}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEquipSpell(selectedSlot, sp.id);
                              }}
                              className="font-display font-bold text-sky-300 hover:text-sky-200 cursor-pointer"
                            >
                              {equippedInSlot === selectedSlot ? (
                                <span className="flex items-center gap-1 text-emerald-300">
                                  <Check className="h-3.5 w-3.5" />
                                  Equipped
                                </span>
                              ) : (
                                `Equip Slot ${selectedSlot + 1}`
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right Column: Inspect & Compare */}
                <div className="rbx-card rounded-2xl p-4">
                  {inspectedSpell ? (
                    <div>
                      <div className="flex items-start gap-3">
                        <SpellEmblem spell={inspectedSpell} size="md" />
                        <div>
                          <div
                            className="font-display text-xs font-bold"
                            style={{ color: RARITY_CONFIGS[inspectedSpell.rarity].color }}
                          >
                            {inspectedSpell.rarity} · {inspectedSpell.element}
                          </div>
                          <h4 className="rbx-text-outline font-display text-lg font-bold text-white">
                            {inspectedSpell.name}
                          </h4>
                          <div className="text-xs text-slate-300">
                            {inspectedSpell.role} · {inspectedSpell.mechanicTag}
                          </div>
                        </div>
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-slate-200">
                        {inspectedSpell.description}
                      </p>

                      <div className="mt-4 space-y-2 border-t border-slate-700/70 pt-3 text-xs">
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
                                    ? 'text-emerald-400'
                                    : 'text-rose-400'
                                }`}
                              >
                                ({inspectedSpell.baseDamage - slotEquippedSpell.baseDamage >= 0
                                  ? '+'
                                  : ''}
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
                                    ? 'text-emerald-400'
                                    : 'text-rose-400'
                                }`}
                              >
                                ({estimateDps(inspectedSpell) - estimateDps(slotEquippedSpell) >= 0
                                  ? '+'
                                  : ''}
                                {estimateDps(inspectedSpell) - estimateDps(slotEquippedSpell)})
                              </span>
                            )}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-slate-300">Cooldown</span>
                          <span className="font-mono-num font-bold text-white">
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
                            <span className="font-mono-num font-bold text-emerald-300">
                              +{inspectedSpell.healAmount} HP
                            </span>
                          </div>
                        )}

                        {inspectedSpell.shieldAmount && (
                          <div className="flex items-center justify-between">
                            <span className="text-slate-300">Shield</span>
                            <span className="font-mono-num font-bold text-amber-300">
                              +{inspectedSpell.shieldAmount}
                            </span>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onEquipSpell(selectedSlot, inspectedSpell.id)}
                        className="rbx-btn rbx-btn-green mt-4 w-full rounded-xl py-2.5 font-display text-sm font-bold cursor-pointer"
                      >
                        <span className="rbx-text-outline">
                          Equip into Slot {selectedSlot + 1}
                        </span>
                      </button>
                    </div>
                  ) : (
                    <div className="py-12 text-center text-xs text-slate-400">
                      Select a spell to inspect and compare statistics.
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Spell Index Pokédex Tab */
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-display text-base font-bold text-white">
                    Spell Index Progress:{' '}
                    <span className="font-mono-num text-amber-300">
                      {discoveredSet.size} / {SPELL_DATABASE.length} ({discoveryPct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-3.5 w-64 overflow-hidden rounded-xl border-2 border-[#090d1a] bg-[#0e1427]">
                    <div
                      className="rbx-bar-gloss h-full bg-gradient-to-b from-sky-400 to-blue-600 transition-[width]"
                      style={{ width: `${discoveryPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search Index..."
                      className="rounded-xl border-2 border-[#090d1a] bg-[#0e1427] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                  <select
                    value={elementFilter}
                    onChange={(e) => setElementFilter(e.target.value as SpellElement | 'All')}
                    className="rounded-xl border-2 border-[#090d1a] bg-[#0e1427] px-2.5 py-1.5 text-xs font-semibold text-slate-200"
                  >
                    {ELEMENTS.map((el) => (
                      <option key={el} value={el}>
                        {el === 'All' ? 'All Elements' : el}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Per-Rarity Clickable Filters */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {rarityProgress.map((rp) => {
                  const cfg = RARITY_CONFIGS[rp.tier];
                  const pct = Math.round((rp.found / Math.max(1, rp.total)) * 100);
                  return (
                    <button
                      key={rp.tier}
                      type="button"
                      onClick={() =>
                        setRarityFilter((prev) => (prev === rp.tier ? 'All' : rp.tier))
                      }
                      className={`rbx-card rounded-xl p-2.5 text-left transition-colors cursor-pointer ${
                        rarityFilter === rp.tier ? 'ring-2 ring-white' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-display font-bold" style={{ color: cfg.color }}>
                          {rp.tier}
                        </span>
                        <span className="font-mono-num font-bold text-slate-200">
                          {rp.found}/{rp.total}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded border border-[#090d1a] bg-[#090d1a]">
                        <div
                          className="h-full"
                          style={{ width: `${pct}%`, backgroundColor: cfg.color }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Pokédex Cards */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredIndex.map((sp) => {
                  const unlocked = discoveredSet.has(sp.id);
                  const cfg = RARITY_CONFIGS[sp.rarity];

                  return (
                    <div
                      key={sp.id}
                      className={`rbx-card flex items-start gap-3 rounded-2xl p-3.5 ${
                        unlocked ? cfg.bgClass : ''
                      }`}
                    >
                      <SpellEmblem spell={sp} silhouette={!unlocked} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-display font-bold" style={{ color: cfg.color }}>
                            {sp.rarity}
                          </span>
                          <span className="font-mono-num text-slate-300">{cfg.powerBadge}</span>
                        </div>
                        <div className="rbx-text-outline mt-1 truncate font-display text-base font-bold text-white">
                          {unlocked ? sp.name : '???'}
                        </div>
                        {unlocked ? (
                          <>
                            <div className="mt-0.5 text-xs text-slate-200">
                              {sp.element} · {sp.role} ·{' '}
                              <span className="font-mono-num">{sp.cooldown}s CD</span>
                            </div>
                            <p className="mt-1 text-xs text-slate-300">{sp.description}</p>
                          </>
                        ) : (
                          <p className="mt-1.5 text-xs text-slate-400">
                            Undiscovered {sp.rarity} spell. Roll at the Tower Altar to unlock.
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
