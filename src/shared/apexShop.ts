export type GamepassId =
  | 'pass_double_gold'
  | 'pass_super_luck'
  | 'pass_hyper_roll'
  | 'pass_full_hotbar'
  | 'pass_world_key'
  | 'pass_vip_aura';

export interface GamepassDefinition {
  id: GamepassId;
  name: string;
  tagline: string;
  description: string;
  costApexTokens: number;
  accentColor: string;
}

export const GAMEPASS_CATALOG: GamepassDefinition[] = [
  {
    id: 'pass_double_gold',
    name: '2x Gold Gamepass',
    tagline: 'Permanent Economic Boost',
    description: 'Permanently doubles all Gold earned from enemy kills and wave clear rewards.',
    costApexTokens: 15,
    accentColor: '#facc15',
  },
  {
    id: 'pass_super_luck',
    name: 'VIP Ultra Luck Pass',
    tagline: 'Rare & Apex Hunter',
    description: 'Grants +12 permanent Luck Levels and +15% Critical Hit Chance.',
    costApexTokens: 20,
    accentColor: '#34d399',
  },
  {
    id: 'pass_hyper_roll',
    name: 'Hyper Roll Speed Pass',
    tagline: '2x Faster + Multi-Batch',
    description: 'Cuts spell rolling duration in half and adds +2 extra spells to every roll.',
    costApexTokens: 12,
    accentColor: '#38bdf8',
  },
  {
    id: 'pass_full_hotbar',
    name: 'Master 6-Slot Pass',
    tagline: 'Full Arsenal Capacity',
    description: 'Instantly unlocks all 6 spell hotbar slots so you can equip a full loadout.',
    costApexTokens: 18,
    accentColor: '#a855f7',
  },
  {
    id: 'pass_world_key',
    name: 'All-Worlds Portal Key',
    tagline: 'Universal Realm Access',
    description: 'Unlocks all 4 world arenas immediately, bypassing Wave 5 Boss requirements.',
    costApexTokens: 25,
    accentColor: '#fb923c',
  },
  {
    id: 'pass_vip_aura',
    name: 'VIP Archmage Pass',
    tagline: 'Combat & Vitality Power',
    description: 'Grants +35% Spell Damage, +150 Max HP, and +15% Move Speed permanently.',
    costApexTokens: 15,
    accentColor: '#f472b6',
  },
];

export type ApexBundleId =
  | 'crate_legendary_pack'
  | 'crate_apex_vault'
  | 'pack_gold_mega'
  | 'pack_gems_mega'
  | 'pack_luck_elixir';

export interface ApexBundleDefinition {
  id: ApexBundleId;
  name: string;
  category: 'crate' | 'boost';
  description: string;
  costApexTokens: number;
  accentColor: string;
}

export const APEX_BUNDLE_CATALOG: ApexBundleDefinition[] = [
  {
    id: 'crate_legendary_pack',
    name: 'Legendary+ 3-Spell Crate',
    category: 'crate',
    description: 'Unlocks and grants 3 random Legendary, Mythic, Secret, or Godly spells.',
    costApexTokens: 4,
    accentColor: '#f59e0b',
  },
  {
    id: 'crate_apex_vault',
    name: 'Apex Anomaly Vault',
    category: 'crate',
    description: 'Guarantees 1 undiscovered Apex-tier spell plus 2 Primordial-tier spells.',
    costApexTokens: 8,
    accentColor: '#fef08a',
  },
  {
    id: 'pack_gold_mega',
    name: 'Royal Gold Chest',
    category: 'boost',
    description: 'Instantly credits +50,000 Gold to your account.',
    costApexTokens: 2,
    accentColor: '#facc15',
  },
  {
    id: 'pack_gems_mega',
    name: 'Prism Gem Chest',
    category: 'boost',
    description: 'Instantly credits +250 Gems for the Gem Shrine and Armory.',
    costApexTokens: 2,
    accentColor: '#38bdf8',
  },
  {
    id: 'pack_luck_elixir',
    name: 'Architect Luck Surge',
    category: 'boost',
    description: 'Permanently upgrades your base Luck by +5 Levels.',
    costApexTokens: 3,
    accentColor: '#e879f9',
  },
];
