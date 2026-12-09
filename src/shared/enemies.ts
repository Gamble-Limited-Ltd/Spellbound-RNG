import type { ArenaAreaId, EnemyArchetype, EnemyDefinition } from './types';

export const ENEMY_DEFINITIONS: Record<EnemyArchetype, EnemyDefinition> = {
  // ===================== AREA 1: WHISPERING GLADE =====================
  slime_sprout: {
    archetype: 'slime_sprout',
    name: 'Bramble Slime',
    faction: 'Glade Swarm',
    isBoss: false,
    isRanged: false,
    baseHp: 55,
    baseDamage: 9,
    moveSpeed: 4.8,
    attackRange: 1.8,
    attackCooldown: 1.1,
    radius: 0.75,
    rewardGold: 14,
    gemChance: 0.04,
    primaryColor: '#4ade80',
    accentColor: '#bbf7d0',
  },
  goblin_hexer: {
    archetype: 'goblin_hexer',
    name: 'Goblin Hexer',
    faction: 'Bramble Syndicate',
    isBoss: false,
    isRanged: true,
    baseHp: 75,
    baseDamage: 12,
    moveSpeed: 4.2,
    attackRange: 15,
    attackCooldown: 2.1,
    radius: 0.8,
    rewardGold: 22,
    gemChance: 0.07,
    primaryColor: '#84cc16',
    accentColor: '#a855f7',
  },
  moss_golem: {
    archetype: 'moss_golem',
    name: 'Moss Golem',
    faction: 'Ancient Guardians',
    isBoss: false,
    isRanged: false,
    baseHp: 185,
    baseDamage: 20,
    moveSpeed: 2.9,
    attackRange: 2.3,
    attackCooldown: 1.6,
    radius: 1.25,
    rewardGold: 38,
    gemChance: 0.12,
    primaryColor: '#64748b',
    accentColor: '#22c55e',
  },
  glade_warden: {
    archetype: 'glade_warden',
    name: 'Elder Glade Warden',
    faction: 'Ancient Guardians',
    isBoss: true,
    isRanged: true,
    baseHp: 850,
    baseDamage: 28,
    moveSpeed: 3.3,
    attackRange: 16,
    attackCooldown: 1.9,
    radius: 1.9,
    rewardGold: 190,
    gemChance: 0.9,
    primaryColor: '#78350f',
    accentColor: '#facc15',
  },

  // ===================== AREA 2: EMBER CALDERA =====================
  magma_imp: {
    archetype: 'magma_imp',
    name: 'Magma Imp',
    faction: 'Caldera Swarm',
    isBoss: false,
    isRanged: false,
    baseHp: 145,
    baseDamage: 22,
    moveSpeed: 5.5,
    attackRange: 1.9,
    attackCooldown: 1.0,
    radius: 0.78,
    rewardGold: 34,
    gemChance: 0.07,
    primaryColor: '#f97316',
    accentColor: '#fde047',
  },
  ash_cultist: {
    archetype: 'ash_cultist',
    name: 'Cinder Pyromancer',
    faction: 'Ash Order',
    isBoss: false,
    isRanged: true,
    baseHp: 195,
    baseDamage: 27,
    moveSpeed: 4.5,
    attackRange: 17,
    attackCooldown: 1.9,
    radius: 0.85,
    rewardGold: 52,
    gemChance: 0.11,
    primaryColor: '#dc2626',
    accentColor: '#fb923c',
  },
  obsidian_brute: {
    archetype: 'obsidian_brute',
    name: 'Obsidian Brute',
    faction: 'Forge Titans',
    isBoss: false,
    isRanged: false,
    baseHp: 460,
    baseDamage: 40,
    moveSpeed: 3.3,
    attackRange: 2.5,
    attackCooldown: 1.5,
    radius: 1.35,
    rewardGold: 88,
    gemChance: 0.18,
    primaryColor: '#292524',
    accentColor: '#ea580c',
  },
  caldera_colossus: {
    archetype: 'caldera_colossus',
    name: 'Caldera Lava Colossus',
    faction: 'Forge Titans',
    isBoss: true,
    isRanged: true,
    baseHp: 2150,
    baseDamage: 56,
    moveSpeed: 3.6,
    attackRange: 18,
    attackCooldown: 1.75,
    radius: 2.1,
    rewardGold: 460,
    gemChance: 1.0,
    primaryColor: '#450a0a',
    accentColor: '#facc15',
  },

  // ===================== AREA 3: STORMSPIRE RUINS =====================
  frost_wisp: {
    archetype: 'frost_wisp',
    name: 'Frostbite Wisp',
    faction: 'Stormfront',
    isBoss: false,
    isRanged: false,
    baseHp: 340,
    baseDamage: 42,
    moveSpeed: 5.9,
    attackRange: 2.0,
    attackCooldown: 0.95,
    radius: 0.82,
    rewardGold: 78,
    gemChance: 0.11,
    primaryColor: '#38bdf8',
    accentColor: '#e0f2fe',
  },
  storm_acolyte: {
    archetype: 'storm_acolyte',
    name: 'Stormcaller Acolyte',
    faction: 'Sky Conclave',
    isBoss: false,
    isRanged: true,
    baseHp: 430,
    baseDamage: 52,
    moveSpeed: 4.8,
    attackRange: 18,
    attackCooldown: 1.75,
    radius: 0.88,
    rewardGold: 112,
    gemChance: 0.16,
    primaryColor: '#0284c7',
    accentColor: '#fef08a',
  },
  glacial_sentinel: {
    archetype: 'glacial_sentinel',
    name: 'Glacial Knight',
    faction: 'Sky Conclave',
    isBoss: false,
    isRanged: false,
    baseHp: 1050,
    baseDamage: 74,
    moveSpeed: 3.7,
    attackRange: 2.6,
    attackCooldown: 1.45,
    radius: 1.4,
    rewardGold: 190,
    gemChance: 0.25,
    primaryColor: '#bae6fd',
    accentColor: '#38bdf8',
  },
  stormfrost_titan: {
    archetype: 'stormfrost_titan',
    name: 'Stormfrost Titan',
    faction: 'Sky Conclave',
    isBoss: true,
    isRanged: true,
    baseHp: 5200,
    baseDamage: 98,
    moveSpeed: 3.9,
    attackRange: 20,
    attackCooldown: 1.65,
    radius: 2.2,
    rewardGold: 980,
    gemChance: 1.0,
    primaryColor: '#0c4a6e',
    accentColor: '#5eead4',
  },

  // ===================== AREA 4: ASTRAL ABYSS =====================
  void_stalker: {
    archetype: 'void_stalker',
    name: 'Astral Stalker',
    faction: 'Abyssal Rift',
    isBoss: false,
    isRanged: false,
    baseHp: 760,
    baseDamage: 82,
    moveSpeed: 6.3,
    attackRange: 2.1,
    attackCooldown: 0.9,
    radius: 0.86,
    rewardGold: 170,
    gemChance: 0.18,
    primaryColor: '#9333ea',
    accentColor: '#f472b6',
  },
  astral_mage: {
    archetype: 'astral_mage',
    name: 'Starbound Warlock',
    faction: 'Abyssal Rift',
    isBoss: false,
    isRanged: true,
    baseHp: 960,
    baseDamage: 98,
    moveSpeed: 5.0,
    attackRange: 20,
    attackCooldown: 1.6,
    radius: 0.92,
    rewardGold: 240,
    gemChance: 0.24,
    primaryColor: '#4f46e5',
    accentColor: '#fef08a',
  },
  chronos_knight: {
    archetype: 'chronos_knight',
    name: 'Chronos Vanguard',
    faction: 'Abyssal Rift',
    isBoss: false,
    isRanged: false,
    baseHp: 2300,
    baseDamage: 135,
    moveSpeed: 4.1,
    attackRange: 2.8,
    attackCooldown: 1.35,
    radius: 1.45,
    rewardGold: 390,
    gemChance: 0.35,
    primaryColor: '#312e81',
    accentColor: '#facc15',
  },
  apex_void_monarch: {
    archetype: 'apex_void_monarch',
    name: 'Apex Void Monarch',
    faction: 'Abyssal Rift',
    isBoss: true,
    isRanged: true,
    baseHp: 12500,
    baseDamage: 185,
    moveSpeed: 4.2,
    attackRange: 22,
    attackCooldown: 1.5,
    radius: 2.35,
    rewardGold: 2200,
    gemChance: 1.0,
    primaryColor: '#1e1b4b',
    accentColor: '#fef08a',
  },
};

export interface WaveSpawnEntry {
  archetype: EnemyArchetype;
  count: number;
}

export interface WavePlan {
  wave: number;
  hpScale: number;
  damageScale: number;
  rewardScale: number;
  isBossWave: boolean;
  entries: WaveSpawnEntry[];
}

const AREA_ROSTERS: Record<
  ArenaAreaId,
  { swarm: EnemyArchetype; ranged: EnemyArchetype; brute: EnemyArchetype; boss: EnemyArchetype }
> = {
  whispering_glade: {
    swarm: 'slime_sprout',
    ranged: 'goblin_hexer',
    brute: 'moss_golem',
    boss: 'glade_warden',
  },
  ember_caldera: {
    swarm: 'magma_imp',
    ranged: 'ash_cultist',
    brute: 'obsidian_brute',
    boss: 'caldera_colossus',
  },
  stormspire_ruins: {
    swarm: 'frost_wisp',
    ranged: 'storm_acolyte',
    brute: 'glacial_sentinel',
    boss: 'stormfrost_titan',
  },
  astral_abyss: {
    swarm: 'void_stalker',
    ranged: 'astral_mage',
    brute: 'chronos_knight',
    boss: 'apex_void_monarch',
  },
};

export function buildWavePlan(areaId: ArenaAreaId, wave: number): WavePlan {
  const roster = AREA_ROSTERS[areaId];
  const isBossWave = wave % 5 === 0;
  const tierWave = ((Math.max(1, wave) - 1) % 50) + 1;
  const completedRealms = Math.floor((Math.max(1, wave) - 1) / 50);
  const endlessBonus = Math.max(0, completedRealms - 3) * 0.4;
  const hpScale = 1 + (tierWave - 1) * 0.16 + Math.floor((tierWave - 1) / 5) * 0.25 + endlessBonus;
  const damageScale = 1 + (tierWave - 1) * 0.08 + endlessBonus * 0.35;
  const rewardScale = 1 + (tierWave - 1) * 0.16 + completedRealms * 0.25;

  const entries: WaveSpawnEntry[] = [];
  const swarmCount = Math.min(12, 3 + Math.floor(tierWave * 0.45));
  entries.push({ archetype: roster.swarm, count: swarmCount });

  if (wave >= 2) {
    entries.push({
      archetype: roster.ranged,
      count: Math.min(7, 1 + Math.floor(tierWave * 0.3)),
    });
  }

  if (wave >= 3) {
    entries.push({
      archetype: roster.brute,
      count: Math.min(4, Math.floor((tierWave - 1) * 0.22)),
    });
  }

  if (isBossWave) {
    entries.push({ archetype: roster.boss, count: 1 });
  }

  return {
    wave,
    hpScale,
    damageScale,
    rewardScale,
    isBossWave,
    entries,
  };
}
