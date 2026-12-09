import type { AreaDefinition, ArenaAreaId, PlayerProgressState } from './types';

export const WORLD_AREAS: AreaDefinition[] = [
  {
    id: 'whispering_glade',
    name: 'Whispering Glade',
    subtitle: 'Area 1 · Enchanted Emerald Forest',
    order: 1,
    themeColor: '#22c55e',
    skyColor: '#67b8f7',
    fogColor: '#9ad4f5',
    difficultyLabel: 'Starter Arena · 1x Rewards',
    unlockRequirementText: 'Open to all Wizard Tower initiates',
    playableInCurrentPhase: true,
  },
  {
    id: 'ember_caldera',
    name: 'Ember Caldera',
    subtitle: 'Area 2 · Volcanic Obsidian Basin',
    order: 2,
    themeColor: '#f97316',
    skyColor: '#431407',
    fogColor: '#7c2d12',
    difficultyLabel: 'Hot Tier · 2.4x Gold & Gems',
    unlockRequirementText: 'Clear Wave 5 Boss in Whispering Glade',
    playableInCurrentPhase: true,
  },
  {
    id: 'stormspire_ruins',
    name: 'Stormspire Ruins',
    subtitle: 'Area 3 · Frozen Storm Archipelago',
    order: 3,
    themeColor: '#38bdf8',
    skyColor: '#0c4a6e',
    fogColor: '#1e3a8a',
    difficultyLabel: 'Storm Tier · 5.2x Gold & Gems',
    unlockRequirementText: 'Clear Wave 5 Boss in Ember Caldera',
    playableInCurrentPhase: true,
  },
  {
    id: 'astral_abyss',
    name: 'Astral Abyss',
    subtitle: 'Area 4 · Primordial Star Sanctum',
    order: 4,
    themeColor: '#c084fc',
    skyColor: '#1e1b4b',
    fogColor: '#312e81',
    difficultyLabel: 'Endgame Tier · 11x Gold & Gems',
    unlockRequirementText: 'Clear Wave 5 Boss in Stormspire Ruins',
    playableInCurrentPhase: true,
  },
];

export const AREA_MAP: Record<ArenaAreaId, AreaDefinition> = Object.fromEntries(
  WORLD_AREAS.map((a) => [a.id, a]),
) as Record<ArenaAreaId, AreaDefinition>;

export function isAreaUnlocked(areaId: ArenaAreaId, progress: PlayerProgressState): boolean {
  if ((progress.ownedPassIds ?? []).includes('pass_world_key')) return true;
  if (areaId === 'whispering_glade') return true;
  if (areaId === 'ember_caldera') return progress.highestWaveArea1 >= 5;
  if (areaId === 'stormspire_ruins') return progress.highestWaveArea2 >= 5;
  if (areaId === 'astral_abyss') return progress.highestWaveArea3 >= 5;
  return false;
}

export function getAreaBestWave(areaId: ArenaAreaId, progress: PlayerProgressState): number {
  if (areaId === 'whispering_glade') return progress.highestWaveArea1;
  if (areaId === 'ember_caldera') return progress.highestWaveArea2;
  if (areaId === 'stormspire_ruins') return progress.highestWaveArea3;
  return progress.highestWaveArea4;
}
