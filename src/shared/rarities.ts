import type { RarityTier, SpellDefinition } from './types';

export interface RarityConfig {
  tier: RarityTier;
  order: number;
  color: string;
  secondaryColor: string;
  glowColor: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  frameClass: string;
  baseWeight: number;
  revealDurationMultiplier: number;
  powerBadge: string;
  revealTitle: string;
  auraLabel: string;
  ornamentLevel: number;
  pedestalGoldBase: number;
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
    secondaryColor: '#64748b',
    glowColor: 'rgba(148, 163, 184, 0.22)',
    bgClass: 'bg-[#191d38]/92',
    borderClass: 'border-slate-500/55',
    textClass: 'text-slate-200',
    frameClass: 'rarity-card-common',
    baseWeight: 4800,
    revealDurationMultiplier: 0.92,
    powerBadge: '1 in 2',
    revealTitle: 'Common Manifestation',
    auraLabel: 'Initiate Spark',
    ornamentLevel: 1,
    pedestalGoldBase: 25,
  },
  Uncommon: {
    tier: 'Uncommon',
    order: 2,
    color: '#45D69A',
    secondaryColor: '#10b981',
    glowColor: 'rgba(69, 214, 154, 0.3)',
    bgClass: 'bg-[#132635]/92',
    borderClass: 'border-emerald-400/65',
    textClass: 'text-emerald-300',
    frameClass: 'rarity-card-uncommon',
    baseWeight: 2700,
    revealDurationMultiplier: 0.96,
    powerBadge: '1 in 4',
    revealTitle: 'Uncommon Resonance',
    auraLabel: 'Verdant Pulse',
    ornamentLevel: 2,
    pedestalGoldBase: 75,
  },
  Rare: {
    tier: 'Rare',
    order: 3,
    color: '#35B9E8',
    secondaryColor: '#0284c7',
    glowColor: 'rgba(53, 185, 232, 0.36)',
    bgClass: 'bg-[#122546]/92',
    borderClass: 'border-sky-400/75',
    textClass: 'text-sky-300',
    frameClass: 'rarity-card-rare',
    baseWeight: 1300,
    revealDurationMultiplier: 1.0,
    powerBadge: '1 in 8',
    revealTitle: 'Rare Arcane Surge',
    auraLabel: 'Crystal Conduit',
    ornamentLevel: 3,
    pedestalGoldBase: 190,
  },
  Legendary: {
    tier: 'Legendary',
    order: 4,
    color: '#F2C653',
    secondaryColor: '#f59e0b',
    glowColor: 'rgba(242, 198, 83, 0.44)',
    bgClass: 'bg-[#2a201b]/94',
    borderClass: 'border-amber-400/85',
    textClass: 'text-amber-300',
    frameClass: 'rarity-card-legendary',
    baseWeight: 650,
    revealDurationMultiplier: 1.05,
    powerBadge: '1 in 15',
    revealTitle: 'Legendary Discovery',
    auraLabel: 'Sovereign Flare',
    ornamentLevel: 4,
    pedestalGoldBase: 480,
  },
  Mythic: {
    tier: 'Mythic',
    order: 5,
    color: '#F17DBB',
    secondaryColor: '#7654D9',
    glowColor: 'rgba(241, 125, 187, 0.5)',
    bgClass: 'bg-[#281843]/94',
    borderClass: 'border-pink-400/85',
    textClass: 'text-pink-300',
    frameClass: 'rarity-card-mythic',
    baseWeight: 300,
    revealDurationMultiplier: 1.1,
    powerBadge: '1 in 33',
    revealTitle: 'Mythic Awakening',
    auraLabel: 'Mystic Prism',
    ornamentLevel: 5,
    pedestalGoldBase: 1100,
  },
  Secret: {
    tier: 'Secret',
    order: 6,
    color: '#fb7185',
    secondaryColor: '#be123c',
    glowColor: 'rgba(251, 113, 133, 0.55)',
    bgClass: 'bg-[#2f1328]/95',
    borderClass: 'border-rose-400/90',
    textClass: 'text-rose-300',
    frameClass: 'rarity-card-secret',
    baseWeight: 150,
    revealDurationMultiplier: 1.15,
    powerBadge: '1 in 67',
    revealTitle: 'Secret Arcana Unsealed',
    auraLabel: 'Crimson Seal',
    ornamentLevel: 6,
    pedestalGoldBase: 2200,
  },
  Godly: {
    tier: 'Godly',
    order: 7,
    color: '#fde047',
    secondaryColor: '#eab308',
    glowColor: 'rgba(253, 224, 71, 0.62)',
    bgClass: 'bg-[#2e2412]/95',
    borderClass: 'border-yellow-300/95',
    textClass: 'text-yellow-200',
    frameClass: 'rarity-card-godly',
    baseWeight: 60,
    revealDurationMultiplier: 1.22,
    powerBadge: '1 in 167',
    revealTitle: 'Godly Ascension',
    auraLabel: 'Celestial Halo',
    ornamentLevel: 7,
    pedestalGoldBase: 4400,
  },
  Transcendent: {
    tier: 'Transcendent',
    order: 8,
    color: '#2dd4bf',
    secondaryColor: '#35B9E8',
    glowColor: 'rgba(45, 212, 191, 0.66)',
    bgClass: 'bg-[#102b36]/95',
    borderClass: 'border-teal-300',
    textClass: 'text-teal-200',
    frameClass: 'rarity-card-transcendent',
    baseWeight: 25,
    revealDurationMultiplier: 1.3,
    powerBadge: '1 in 400',
    revealTitle: 'Transcendent Convergence',
    auraLabel: 'Astral Facet',
    ornamentLevel: 8,
    pedestalGoldBase: 8800,
  },
  Primordial: {
    tier: 'Primordial',
    order: 9,
    color: '#fb923c',
    secondaryColor: '#ef4444',
    glowColor: 'rgba(251, 146, 60, 0.7)',
    bgClass: 'bg-[#331811]/95',
    borderClass: 'border-orange-300',
    textClass: 'text-orange-200',
    frameClass: 'rarity-card-primordial',
    baseWeight: 10,
    revealDurationMultiplier: 1.38,
    powerBadge: '1 in 1,000',
    revealTitle: 'Primordial Cataclysm',
    auraLabel: 'Solar Singularity',
    ornamentLevel: 9,
    pedestalGoldBase: 16500,
  },
  Apex: {
    tier: 'Apex',
    order: 10,
    color: '#fef08a',
    secondaryColor: '#7654D9',
    glowColor: 'rgba(242, 198, 83, 0.85)',
    bgClass: 'bg-[#24163d]/96',
    borderClass: 'border-amber-200',
    textClass: 'text-amber-100',
    frameClass: 'rarity-card-apex',
    baseWeight: 5,
    revealDurationMultiplier: 1.5,
    powerBadge: '1 in 2,000',
    revealTitle: 'APEX ANOMALY',
    auraLabel: 'Apex Zenith Corona',
    ornamentLevel: 10,
    pedestalGoldBase: 32000,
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

export function getSpellPedestalPrice(spell: SpellDefinition): number {
  const cfg = RARITY_CONFIGS[spell.rarity];
  const powerWeight = Math.round(spell.baseDamage * 0.35 + (spell.healAmount ?? 0) * 0.3);
  const raw = cfg.pedestalGoldBase + powerWeight;
  return Math.max(25, Math.round(raw / 5) * 5);
}
