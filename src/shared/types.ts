export type RarityTier =
  | 'Common'
  | 'Uncommon'
  | 'Rare'
  | 'Legendary'
  | 'Mythic'
  | 'Secret'
  | 'Godly'
  | 'Transcendent'
  | 'Primordial'
  | 'Apex';

export type SpellElement =
  | 'Fire'
  | 'Ice'
  | 'Lightning'
  | 'Earth'
  | 'Wind'
  | 'Water'
  | 'Shadow'
  | 'Light'
  | 'Arcane';

export type SpellRole =
  | 'Direct Damage'
  | 'Area Damage'
  | 'Healing'
  | 'Shield'
  | 'Mobility'
  | 'Crowd Control'
  | 'Summoning'
  | 'Defensive';

export type SpellCastType =
  | 'projectile'
  | 'volley'
  | 'boomerang'
  | 'orbit'
  | 'vortex'
  | 'aoe'
  | 'chain'
  | 'heal'
  | 'shield'
  | 'dash'
  | 'nova'
  | 'meteor'
  | 'summon';

export type StatusEffectType = 'burn' | 'slow' | 'stun' | 'knockback';

export interface SummonProfile {
  name: string;
  duration: number;
  attackDamage: number;
  attackInterval: number;
  range: number;
  color: string;
  accentColor: string;
}

export interface SpellDefinition {
  id: string;
  name: string;
  rarity: RarityTier;
  element: SpellElement;
  role: SpellRole;
  castType: SpellCastType;
  iconId: string;
  mechanicTag: string;
  description: string;
  baseDamage: number;
  healAmount?: number;
  shieldAmount?: number;
  cooldown: number;
  range: number;
  projectileSpeed?: number;
  projectileCount?: number;
  spreadAngle?: number;
  bounces?: number;
  aoeRadius?: number;
  pullRadius?: number;
  chainCount?: number;
  dashDistance?: number;
  orbitCount?: number;
  orbitDuration?: number;
  summonProfile?: SummonProfile;
  statusEffect?: {
    type: StatusEffectType;
    duration: number;
    magnitude: number;
  };
  visualEffectId: string;
  primaryColor: string;
  secondaryColor: string;
  unlockNote: string;
}

export interface OwnedSpellRecord {
  instanceId: string;
  spellId: string;
  obtainedAt: number;
  count?: number;
}

export type EquipmentSlot = 'staff' | 'hat' | 'robe' | 'relic';

export interface EquipmentItem {
  id: string;
  name: string;
  slot: EquipmentSlot;
  rarity: RarityTier;
  description: string;
  costGold: number;
  costGems: number;
  costApexTokens?: number;
  spellDamageBonus: number;
  cooldownReduction: number;
  maxHpBonus: number;
  luckBonus: number;
  moveSpeedBonus: number;
  critChanceBonus: number;
  goldBonus: number;
  gemBonus: number;
  primaryColor: string;
  accentColor: string;
  starter?: boolean;
}

export type EnemyArchetype =
  // Area 1: Whispering Glade
  | 'slime_sprout'
  | 'goblin_hexer'
  | 'moss_golem'
  | 'glade_warden'
  // Area 2: Ember Caldera
  | 'magma_imp'
  | 'ash_cultist'
  | 'obsidian_brute'
  | 'caldera_colossus'
  // Area 3: Stormspire Ruins
  | 'frost_wisp'
  | 'storm_acolyte'
  | 'glacial_sentinel'
  | 'stormfrost_titan'
  // Area 4: Astral Abyss
  | 'void_stalker'
  | 'astral_mage'
  | 'chronos_knight'
  | 'apex_void_monarch';

export interface EnemyDefinition {
  archetype: EnemyArchetype;
  name: string;
  faction: string;
  isBoss: boolean;
  isRanged: boolean;
  baseHp: number;
  baseDamage: number;
  moveSpeed: number;
  attackRange: number;
  attackCooldown: number;
  radius: number;
  rewardGold: number;
  gemChance: number;
  primaryColor: string;
  accentColor: string;
}

export type ArenaAreaId =
  | 'whispering_glade'
  | 'ember_caldera'
  | 'stormspire_ruins'
  | 'astral_abyss';

export type SceneId = 'wizard_tower' | ArenaAreaId;

export interface AreaDefinition {
  id: ArenaAreaId;
  name: string;
  subtitle: string;
  order: number;
  requiredLevel: number;
  requiredLayer: number;
  themeColor: string;
  skyColor: string;
  fogColor: string;
  rewardMultiplier: number;
  difficultyLabel: string;
  unlockRequirementText: string;
  playableInCurrentPhase: boolean;
}

export interface GameSettings {
  mouseSensitivity: number;
  invertY: boolean;
  cameraFov: number;
  audioVolume: number;
  muted: boolean;
}

export interface InteractionPrompt {
  id: string;
  label: string;
  actionHint: string;
  ownerSlotIndex?: number;
  isOwnerLocked?: boolean;
  type:
    | 'roll_altar'
    | 'loadout_tome'
    | 'equipment_station'
    | 'gem_station'
    | 'portal_area1'
    | 'portal_area2'
    | 'portal_area3'
    | 'portal_area4'
    | 'portal_tower'
    | 'arena_challenge'
    | 'training_dummy';
}

export interface PendingRollOffer {
  offerId: string;
  spellId: string;
  priceGold: number;
  purchased: boolean;
  isNewDiscovery: boolean;
}

export interface PlayerProgressState {
  schemaVersion?: number;
  gold: number;
  gems: number;
  apexTokens: number;
  unlockedSlots: number;
  luckLevel: number;
  rollSpeedLevel: number;
  rollMultiplierLevel: number;
  maxHpLevel: number;
  spellPowerLevel: number;
  moveSpeedLevel: number;
  hasteLevel: number;
  gemLuckLevel: number;
  gemGoldLevel: number;
  gemCritLevel: number;
  gemSeekerLevel: number;
  ownedSpells: OwnedSpellRecord[];
  equippedSpellIds: (string | null)[];
  discoveredSpellIds: string[];
  ownedEquipmentIds: string[];
  equippedGear: Record<EquipmentSlot, string>;
  ownedPassIds: string[];
  claimedQuestIds?: string[];
  pendingRollOffers?: PendingRollOffer[];
  selectedHubWorld?: ArenaAreaId;
  assignedPlotSlot?: number;
  plotVisitPolicy?: 'friends' | 'public' | 'private';
  towerLayer?: number;
  highestWaveArea1: number;
  highestWaveArea2: number;
  highestWaveArea3: number;
  highestWaveArea4: number;
  totalKills: number;
  totalRolls: number;
}

export interface HudSnapshot {
  sceneId: SceneId;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  activeSlot: number;
  cooldowns: number[];
  maxCooldowns: number[];
  wave: number;
  waveStatus: 'idle' | 'active' | 'intermission' | 'defeat';
  intermissionTimer: number;
  enemiesRemaining: number;
  boss: {
    name: string;
    hp: number;
    maxHp: number;
  } | null;
  nearbyPrompt: InteractionPrompt | null;
  pointerLocked: boolean;
  dashCooldown: number;
  dashMaxCooldown: number;
  activeSummonCount: number;
  effectiveDamagePct: number;
  effectiveLuck: number;
  effectiveCritPct: number;
  effectiveCdrPct: number;
  hubLocationLabel: string;
  currentPlotSlotIndex: number | null;
  currentPlotIsOwner: boolean;
  towerLayer: number;
  nextAreaLayer: number | null;
  isInMiddleArena: boolean;
  activeCombatArea: ArenaAreaId;
}
