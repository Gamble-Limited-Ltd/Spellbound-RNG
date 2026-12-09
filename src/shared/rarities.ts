import type { RarityTier } from './types';

export interface RarityConfig {
  tier: RarityTier;
  order: number;
  color: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  baseWeight: number;
  revealDurationMultiplier: number;
  powerBadge: string;
  revealTitle: string;
}

export const RARITY_ORDER: RarityTier[] = [
  'Common',
  'Uncommon',
  'Rare',
  'Legendary',
  'Mythic',
  'Secret',
  'Godly',
  'Transcendent',
  'Primordial',
  'Apex',
];

export const RARITY_CONFIGS: Record<RarityTier, RarityConfig> = {
  Common: {
    tier: 'Common',
    order: 1,
    color: '#94a3b8',
    bgClass: 'bg-slate-800/90',
    borderClass: 'border-slate-500/50',
    textClass: 'text-slate-200',
    baseWeight: 4800,
    revealDurationMultiplier: 0.92,
    powerBadge: '1 in 2',
    revealTitle: 'Common Manifestation',
  },
  Uncommon: {
    tier: 'Uncommon',
    order: 2,
    color: '#22c55e',
    bgClass: 'bg-emerald-950/90',
    borderClass: 'border-emerald-500/60',
    textClass: 'text-emerald-300',
    baseWeight: 2700,
    revealDurationMultiplier: 0.96,
    powerBadge: '1 in 4',
    revealTitle: 'Uncommon Resonance',
  },
  Rare: {
    tier: 'Rare',
    order: 3,
    color: '#38bdf8',
    bgClass: 'bg-sky-950/90',
    borderClass: 'border-sky-400/75',
    textClass: 'text-sky-300',
    baseWeight: 1300,
    revealDurationMultiplier: 1.0,
    powerBadge: '1 in 8',
    revealTitle: 'Rare Arcane Surge',
  },
  Legendary: {
    tier: 'Legendary',
    order: 4,
    color: '#f59e0b',
    bgClass: 'bg-amber-950/90',
    borderClass: 'border-amber-400/85',
    textClass: 'text-amber-300',
    baseWeight: 650,
    revealDurationMultiplier: 1.05,
    powerBadge: '1 in 15',
    revealTitle: 'Legendary Discovery',
  },
  Mythic: {
    tier: 'Mythic',
    order: 5,
    color: '#e879f9',
    bgClass: 'bg-fuchsia-950/90',
    borderClass: 'border-fuchsia-400/85',
    textClass: 'text-fuchsia-300',
    baseWeight: 300,
    revealDurationMultiplier: 1.1,
    powerBadge: '1 in 33',
    revealTitle: 'Mythic Awakening',
  },
  Secret: {
    tier: 'Secret',
    order: 6,
    color: '#fb7185',
    bgClass: 'bg-rose-950/92',
    borderClass: 'border-rose-400/90',
    textClass: 'text-rose-300',
    baseWeight: 150,
    revealDurationMultiplier: 1.15,
    powerBadge: '1 in 67',
    revealTitle: 'Secret Arcana Unsealed',
  },
  Godly: {
    tier: 'Godly',
    order: 7,
    color: '#fde047',
    bgClass: 'bg-yellow-950/92',
    borderClass: 'border-yellow-300/90',
    textClass: 'text-yellow-200',
    baseWeight: 60,
    revealDurationMultiplier: 1.22,
    powerBadge: '1 in 167',
    revealTitle: 'Godly Ascension',
  },
  Transcendent: {
    tier: 'Transcendent',
    order: 8,
    color: '#2dd4bf',
    bgClass: 'bg-teal-950/92',
    borderClass: 'border-teal-300/95',
    textClass: 'text-teal-200',
    baseWeight: 25,
    revealDurationMultiplier: 1.3,
    powerBadge: '1 in 400',
    revealTitle: 'Transcendent Convergence',
  },
  Primordial: {
    tier: 'Primordial',
    order: 9,
    color: '#fb923c',
    bgClass: 'bg-orange-950/95',
    borderClass: 'border-orange-300',
    textClass: 'text-orange-200',
    baseWeight: 10,
    revealDurationMultiplier: 1.38,
    powerBadge: '1 in 1,000',
    revealTitle: 'Primordial Cataclysm',
  },
  Apex: {
    tier: 'Apex',
    order: 10,
    color: '#fef08a',
    bgClass: 'bg-amber-950/95',
    borderClass: 'border-amber-200',
    textClass: 'text-amber-100',
    baseWeight: 5,
    revealDurationMultiplier: 1.5,
    powerBadge: '1 in 2,000',
    revealTitle: 'APEX ANOMALY',
  },
};

export interface RarityChanceEntry {
  tier: RarityTier;
  weight: number;
  probability: number; // 0 to 1
  oneInText: string;
}

/**
 * Computes rarity weights adjusted by player Luck level.
 * Luck meaningfully improves rarer tiers while keeping Primordial and Apex truly chase-worthy.
 */
export function getWeightedRarityTable(luckLevel: number): RarityChanceEntry[] {
  const luckBonus = Math.max(0, luckLevel - 1) * 0.2;
  const raw = RARITY_ORDER.map((tier) => {
    const cfg = RARITY_CONFIGS[tier];
    const exponent = (cfg.order - 1) * 0.34;
    const multiplier =
      cfg.order === 1 ? Math.max(0.42, 1 - luckBonus * 0.085) : 1 + luckBonus * (1 + exponent);
    return {
      tier,
      weight: cfg.baseWeight * multiplier,
    };
  });

  const total = raw.reduce((acc, item) => acc + item.weight, 0);
  return raw.map((item) => {
    const probability = item.weight / total;
    const oneIn = Math.max(1, Math.round(1 / probability));
    return {
      tier: item.tier,
      weight: item.weight,
      probability,
      oneInText: `1 in ${oneIn.toLocaleString()}`,
    };
  });
}

export function rollRarityTier(luckLevel: number): RarityTier {
  const table = getWeightedRarityTable(luckLevel);
  const totalWeight = table.reduce((acc, entry) => acc + entry.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const entry of table) {
    roll -= entry.weight;
    if (roll <= 0) return entry.tier;
  }
  return 'Common';
}
