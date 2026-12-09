import { BookOpen, Check, Library, Lock, Search, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { RARITY_CONFIGS, RARITY_ORDER } from '../shared/rarities';
import { SPELL_DATABASE } from '../shared/spells';
import type {
  PlayerProgressState,
  RarityTier,
  SpellDefinition,
  SpellElement,
  SpellRole,
} from '../shared/types';
import { computeWizardLevel } from '../shared/upgrades';
import { SpellEmblem } from './SpellEmblem';
import { ArcaneButton } from './ui/ArcaneButton';
import { ArcanePanel } from './ui/ArcanePanel';
import { CurrencyBar } from './ui/CurrencyBar';
import { RarityBadge } from './ui/RarityBadge';

interface SpellIndexModalProps {
  progress: PlayerProgressState;
  onClose: () => void;
  onEquipSpell: (slotIndex: number, spellId: string) => void;
  onOpenInventory: () => void;
}

type IndexSortMode = 'rarity' | 'name' | 'damage' | 'cooldown';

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

const ROLES: (SpellRole | 'All')[] = [
  'All',
  'Direct Damage',
  'Area Damage',
  'Healing',
  'Shield',
  'Mobility',
  'Crowd Control',
  'Summoning',
  'Defensive',
];

function estimateDps(spell: SpellDefinition): number {
  if (spell.baseDamage <= 0) return 0;
  const mult = spell.projectileCount ? spell.projectileCount : 1;
  return Math.round((spell.baseDamage * mult) / Math.max(0.2, spell.cooldown));
}

export function SpellIndexModal({
  progress,
  onClose,
  onEquipSpell,
  onOpenInventory,
}: SpellIndexModalProps) {
  const [search, setSearch] = useState('');
  const [rarityFilter, setRarityFilter] = useState<RarityTier | 'All'>('All');
  const [elementFilter, setElementFilter] = useState<SpellElement | 'All'>('All');
  const [roleFilter, setRoleFilter] = useState<SpellRole | 'All'>('All');
  const [sortMode, setSortMode] = useState<IndexSortMode>('rarity');
  const [selectedSpell, setSelectedSpell] = useState<SpellDefinition>(
    () =>
      SPELL_DATABASE.find((s) => progress.discoveredSpellIds.includes(s.id)) ?? SPELL_DATABASE[0],
  );
  const [equipSlot, setEquipSlot] = useState(0);

  const wizardInfo = useMemo(() => computeWizardLevel(progress), [progress]);
  const discoveredSet = useMemo(
    () => new Set(progress.discoveredSpellIds),
    [progress.discoveredSpellIds],
  );
  const ownedCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const rec of progress.ownedSpells) {
      map[rec.spellId] = (map[rec.spellId] ?? 0) + Math.max(1, rec.count ?? 1);
    }
    return map;
  }, [progress.ownedSpells]);

  const rarityStats = useMemo(
    () =>
      RARITY_ORDER.map((tier) => {
        const list = SPELL_DATABASE.filter((s) => s.rarity === tier);
        const found = list.filter((s) => discoveredSet.has(s.id)).length;
        return { tier, found, total: list.length };
      }),
    [discoveredSet],
  );

  const filteredSpells = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = SPELL_DATABASE.filter((sp) => {
      const unlocked = discoveredSet.has(sp.id);
      if (rarityFilter !== 'All' && sp.rarity !== rarityFilter) return false;
      if (elementFilter !== 'All' && (!unlocked || sp.element !== elementFilter)) return false;
      if (roleFilter !== 'All' && (!unlocked || sp.role !== roleFilter)) return false;
      if (query) {
        if (!unlocked) return sp.rarity.toLowerCase().includes(query);
        return (
          sp.name.toLowerCase().includes(query) ||
          sp.element.toLowerCase().includes(query) ||
          sp.role.toLowerCase().includes(query) ||
          sp.mechanicTag.toLowerCase().includes(query)
        );
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortMode === 'name') return a.name.localeCompare(b.name);
      if (sortMode === 'damage') return b.baseDamage - a.baseDamage;
      if (sortMode === 'cooldown') return a.cooldown - b.cooldown;
      return (
        RARITY_CONFIGS[a.rarity].order - RARITY_CONFIGS[b.rarity].order ||
        a.name.localeCompare(b.name)
      );
    });
  }, [discoveredSet, elementFilter, rarityFilter, roleFilter, search, sortMode]);

  const discoveryPct = Math.round((discoveredSet.size / SPELL_DATABASE.length) * 100);
  const selectedUnlocked = discoveredSet.has(selectedSpell.id);
  const selectedOwnedCount = ownedCounts[selectedSpell.id] ?? 0;
  const selectedCfg = RARITY_CONFIGS[selectedSpell.rarity];

  return (
    <ArcanePanel
      title="Spell Index"
      subtitle={`Grand Codex · ${discoveredSet.size} / ${SPELL_DATABASE.length} Spells Collected (${discoveryPct}%)`}
      icon={<Library className="h-5 w-5" />}
      size="full"
      onClose={onClose}
      bodyClassName="flex flex-col gap-4 overflow-hidden"
      headerRight={
        <div className="flex items-center gap-2.5">
          <div className="hidden lg:block">
            <CurrencyBar
              gold={progress.gold}
              gems={progress.gems}
              apexTokens={progress.apexTokens ?? 0}
              wizardLevel={wizardInfo.level}
              nextWorldLevel={wizardInfo.nextWorldLevel}
              compact
            />
          </div>
          <ArcaneButton variant="blue" size="sm" onClick={onOpenInventory}>
            <BookOpen className="h-4 w-4" />
            <span>Inventory (B)</span>
          </ArcaneButton>
        </div>
      }
    >
      {/* Top Completion Bar & Sort Strip */}
      <div className="arcane-card flex shrink-0 flex-wrap items-center justify-between gap-4 rounded-2xl px-4 py-3">
        <div className="min-w-[240px] flex-1">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="font-display text-slate-200 uppercase tracking-wider">
              Codex Completion
            </span>
            <span className="font-mono-num text-[#F2C653]">
              {discoveredSet.size} / {SPELL_DATABASE.length} ({discoveryPct}%)
            </span>
          </div>
          <div className="mt-1.5 h-3.5 w-full overflow-hidden rounded-lg border-2 border-[#090b1c] bg-[#0a0c1d]">
            <div
              className="arcane-bar-gloss h-full bg-gradient-to-r from-[#F17DBB] via-[#45D69A] to-[#35B9E8] transition-all duration-300"
              style={{ width: `${Math.max(2, discoveryPct)}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <span>Sort:</span>
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as IndexSortMode)}
              className="rounded-xl border-2 border-[#090b1c] bg-[#0e1127] px-3 py-1.5 text-xs font-semibold text-white outline-none focus:border-[#35B9E8]"
            >
              <option value="rarity">Rarity Tier</option>
              <option value="name">Name A–Z</option>
              <option value="damage">Highest Damage</option>
              <option value="cooldown">Fastest Cooldown</option>
            </select>
          </label>
        </div>
      </div>

      {/* 3-Column Index Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Rail: Search, Dropdowns & Rarity Progress */}
        <aside className="game-scroll flex flex-col gap-3 overflow-y-auto pr-1 lg:col-span-3">
          <div className="arcane-card space-y-3 rounded-2xl p-3.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search spells..."
                className="w-full rounded-xl border-2 border-[#090b1c] bg-[#090c1d] py-2 pr-3 pl-9 text-xs font-semibold text-white placeholder:text-slate-500 focus:border-[#35B9E8] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase">Rarity</label>
              <select
                value={rarityFilter}
                onChange={(e) => setRarityFilter(e.target.value as RarityTier | 'All')}
                className="mt-1 w-full rounded-xl border-2 border-[#090b1c] bg-[#090c1d] px-3 py-1.5 text-xs font-semibold text-slate-100 outline-none focus:border-[#35B9E8]"
              >
                <option value="All">All Rarities</option>
                {RARITY_ORDER.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase">Element</label>
              <select
                value={elementFilter}
                onChange={(e) => setElementFilter(e.target.value as SpellElement | 'All')}
                className="mt-1 w-full rounded-xl border-2 border-[#090b1c] bg-[#090c1d] px-3 py-1.5 text-xs font-semibold text-slate-100 outline-none focus:border-[#35B9E8]"
              >
                {ELEMENTS.map((el) => (
                  <option key={el} value={el}>
                    {el === 'All' ? 'All Elements' : el}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase">Role / Type</label>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as SpellRole | 'All')}
                className="mt-1 w-full rounded-xl border-2 border-[#090b1c] bg-[#090c1d] px-3 py-1.5 text-xs font-semibold text-slate-100 outline-none focus:border-[#35B9E8]"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r === 'All' ? 'All Roles' : r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Per-Rarity Discovery Checklist */}
          <div className="arcane-card space-y-1.5 rounded-2xl p-3">
            <div className="px-1 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              By Rarity Tier
            </div>
            {rarityStats.map((rp) => {
              const cfg = RARITY_CONFIGS[rp.tier];
              const active = rarityFilter === rp.tier;
              return (
                <button
                  key={rp.tier}
                  type="button"
                  onClick={() => setRarityFilter((prev) => (prev === rp.tier ? 'All' : rp.tier))}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                    active ? 'bg-[#2a3166] ring-1 ring-white/70' : 'hover:bg-white/5'
                  }`}
                >
                  <span style={{ color: cfg.color }}>{rp.tier}</span>
                  <span className="font-mono-num text-slate-300">
                    {rp.found}/{rp.total}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center Grid: Square Spell Cards */}
        <section className="game-scroll overflow-y-auto pr-1 lg:col-span-5 xl:col-span-6">
          {filteredSpells.length === 0 ? (
            <div className="arcane-card flex h-48 items-center justify-center rounded-2xl text-sm text-slate-400">
              No spells match the current filters.
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6">
              {filteredSpells.map((sp) => {
                const unlocked = discoveredSet.has(sp.id);
                const cfg = RARITY_CONFIGS[sp.rarity];
                const isSelected = selectedSpell.id === sp.id;
                const equippedIdx = progress.equippedSpellIds.indexOf(sp.id);

                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => setSelectedSpell(sp)}
                    className={`group relative flex cursor-pointer flex-col items-center justify-between rounded-2xl border-2 p-2.5 text-center transition-transform hover:-translate-y-0.5 ${
                      unlocked
                        ? `${cfg.bgClass} ${cfg.frameClass}`
                        : 'border-[#1d2347] bg-[#0b0e20]/90'
                    } ${isSelected ? 'ring-2 ring-white ring-offset-2 ring-offset-[#121530]' : ''}`}
                  >
                    {equippedIdx >= 0 && unlocked && (
                      <span
                        className="font-mono-num absolute top-1.5 left-1.5 rounded bg-[#45D69A] px-1 text-[9px] font-black text-[#091c14]"
                        title={`Equipped in Slot ${equippedIdx + 1}`}
                      >
                        S{equippedIdx + 1}
                      </span>
                    )}

                    <div className="my-1">
                      <SpellEmblem spell={sp} silhouette={!unlocked} size="md" />
                    </div>

                    <div className="w-full">
                      <div
                        className={`font-display truncate text-[11px] font-bold ${
                          unlocked ? 'text-white' : 'text-slate-500'
                        }`}
                      >
                        {unlocked ? sp.name : 'Undiscovered'}
                      </div>
                      <div
                        className="text-[9px] font-bold uppercase"
                        style={{ color: unlocked ? cfg.color : '#475569' }}
                      >
                        {sp.rarity}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Showcase Detail Card */}
        <aside className="game-scroll overflow-y-auto lg:col-span-4 xl:col-span-3">
          <div
            className={`arcane-card flex h-full flex-col justify-between rounded-2xl border-[2.5px] p-4 ${
              selectedUnlocked ? `${selectedCfg.bgClass} ${selectedCfg.frameClass}` : 'border-[#252b54]'
            }`}
          >
            <div>
              {/* Showcase Crest */}
              <div className="relative flex flex-col items-center rounded-2xl border-2 border-[#090b1c] bg-[#090c1c]/85 px-4 py-5 text-center">
                <SpellEmblem
                  spell={selectedSpell}
                  silhouette={!selectedUnlocked}
                  size="xl"
                />

                <div className="mt-3">
                  <RarityBadge rarity={selectedSpell.rarity} oneInText={selectedCfg.powerBadge} />
                </div>

                <h3 className="font-display arcane-outline mt-2.5 text-xl font-bold text-white">
                  {selectedUnlocked ? selectedSpell.name : 'Undiscovered Spell'}
                </h3>

                <div className="mt-1 text-xs font-semibold text-sky-200">
                  {selectedUnlocked
                    ? `${selectedSpell.element} · ${selectedSpell.role}`
                    : `${selectedSpell.rarity} Tier Mystery`}
                </div>
              </div>

              {selectedUnlocked ? (
                <>
                  <p className="mt-3 text-xs leading-relaxed text-slate-200">
                    {selectedSpell.description}
                  </p>

                  <div className="mt-3 space-y-1.5 rounded-xl border border-white/10 bg-[#0a0d1f]/80 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Cast Type</span>
                      <span className="font-bold text-white uppercase">
                        {selectedSpell.mechanicTag}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Base Damage</span>
                      <span className="font-mono-num font-bold text-[#F2C653]">
                        {selectedSpell.baseDamage > 0 ? selectedSpell.baseDamage : 'Support'}
                      </span>
                    </div>
                    {selectedSpell.baseDamage > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Est. DPS</span>
                        <span className="font-mono-num font-bold text-[#45D69A]">
                          {estimateDps(selectedSpell)}/s
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Cooldown</span>
                      <span className="font-mono-num font-bold text-[#35B9E8]">
                        {selectedSpell.cooldown}s
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Range</span>
                      <span className="font-mono-num font-bold text-white">
                        {selectedSpell.range}m
                      </span>
                    </div>
                    {selectedSpell.healAmount && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Heal Power</span>
                        <span className="font-mono-num font-bold text-emerald-300">
                          +{selectedSpell.healAmount} HP
                        </span>
                      </div>
                    )}
                    {selectedSpell.shieldAmount && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Arcane Shield</span>
                        <span className="font-mono-num font-bold text-amber-300">
                          +{selectedSpell.shieldAmount}
                        </span>
                      </div>
                    )}
                    {selectedSpell.statusEffect && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Effect</span>
                        <span className="font-bold text-pink-300 uppercase">
                          {selectedSpell.statusEffect.type} ({selectedSpell.statusEffect.duration}s)
                        </span>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="mt-4 rounded-xl border border-white/10 bg-[#0a0d1f]/80 p-4 text-center">
                  <Lock className="mx-auto h-6 w-6 text-slate-500" />
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    This <span style={{ color: selectedCfg.color }}>{selectedSpell.rarity}</span>{' '}
                    spell has not been awakened yet. Channel the{' '}
                    <span className="font-bold text-sky-300">Summoning Circle</span> in the Wizard
                    Tower to reveal and purchase it.
                  </p>
                </div>
              )}
            </div>

            {selectedUnlocked && selectedOwnedCount > 0 && (
              <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                  <span>Owned Copies: ×{selectedOwnedCount}</span>
                  <span>Equip Slot:</span>
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {[0, 1, 2, 3, 4, 5].map((slot) => {
                    const unlockedSlot = slot < progress.unlockedSlots;
                    const active = equipSlot === slot;
                    const isEquippedHere = progress.equippedSpellIds[slot] === selectedSpell.id;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={!unlockedSlot}
                        onClick={() => setEquipSlot(slot)}
                        className={`font-mono-num rounded-lg border py-1 text-xs font-bold ${
                          !unlockedSlot
                            ? 'cursor-not-allowed border-[#1b203f] bg-[#0a0d1e] text-slate-600'
                            : active
                              ? 'cursor-pointer border-[#F2C653] bg-[#7654D9] text-white'
                              : isEquippedHere
                                ? 'cursor-pointer border-[#45D69A] bg-[#132e2c] text-[#45D69A]'
                                : 'cursor-pointer border-[#2d3566] bg-[#121633] text-slate-300 hover:text-white'
                        }`}
                      >
                        {slot + 1}
                      </button>
                    );
                  })}
                </div>
                <ArcaneButton
                  variant={
                    progress.equippedSpellIds[equipSlot] === selectedSpell.id ? 'slate' : 'green'
                  }
                  size="sm"
                  className="w-full"
                  onClick={() => onEquipSpell(equipSlot, selectedSpell.id)}
                >
                  {progress.equippedSpellIds[equipSlot] === selectedSpell.id ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Equipped in Slot {equipSlot + 1}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Equip to Slot {equipSlot + 1}</span>
                    </>
                  )}
                </ArcaneButton>
              </div>
            )}
          </div>
        </aside>
      </div>
    </ArcanePanel>
  );
}
