import type { AreaDefinition, ArenaAreaId, PlayerProgressState } from './types';

export const WORLD_AREAS: AreaDefinition[] = [
  {
    id: 'whispering_glade',
    name: 'Forest Village',
    subtitle: 'World 1 · Enchanted Arcane Woods',
    order: 1,
    requiredLevel: 1,
    requiredLayer: 0,
    themeColor: '#45D69A',
    skyColor: '#67b8f7',
    fogColor: '#9ad4f5',
    rewardMultiplier: 1,
    difficultyLabel: 'Starter World · 1x Gold & Gems',
    unlockRequirementText: 'Open at Base Layer 0',
    playableInCurrentPhase: true,
  },
  {
    id: 'ember_caldera',
    name: 'Floating Island Ruins',
    subtitle: 'World 2 · Skybound Ancient Sanctum',
    order: 2,
    requiredLevel: 50,
    requiredLayer: 50,
    themeColor: '#35B9E8',
    skyColor: '#1e3a8a',
    fogColor: '#38bdf8',
    rewardMultiplier: 2.4,
    difficultyLabel: 'Wind & Stone Tier · 2.4x Gold & Gems',
    unlockRequirementText: 'Reach Layer 50 in Middle Arena',
    playableInCurrentPhase: true,
  },
  {
    id: 'stormspire_ruins',
    name: 'Space',
    subtitle: 'World 3 · Cosmic Astral Nebula',
    order: 3,
    requiredLevel: 100,
    requiredLayer: 100,
    themeColor: '#7654D9',
    skyColor: '#090b1c',
    fogColor: '#1e1b4b',
    rewardMultiplier: 5.2,
    difficultyLabel: 'Cosmic Tier · 5.2x Gold & Gems',
    unlockRequirementText: 'Reach Layer 100 (+50 Layers)',
    playableInCurrentPhase: true,
  },
  {
    id: 'astral_abyss',
    name: 'Heaven',
    subtitle: 'World 4 · Golden Celestial Citadel',
    order: 4,
    requiredLevel: 150,
    requiredLayer: 150,
    themeColor: '#F2C653',
    skyColor: '#fef3c7',
    fogColor: '#fde68a',
    rewardMultiplier: 11,
    difficultyLabel: 'Celestial Endgame · 11x Gold & Gems',
    unlockRequirementText: 'Reach Layer 150 (+50 Layers)',
    playableInCurrentPhase: true,
  },
];

export const AREA_MAP: Record<ArenaAreaId, AreaDefinition> = Object.fromEntries(
  WORLD_AREAS.map((a) => [a.id, a]),
) as Record<ArenaAreaId, AreaDefinition>;

export function isAreaUnlocked(areaId: ArenaAreaId, progress: PlayerProgressState): boolean {
  if ((progress.ownedPassIds ?? []).includes('pass_world_key')) return true;
  const area = AREA_MAP[areaId];
  const layer = progress.towerLayer ?? 0;
  return layer >= area.requiredLayer;
}

export function getNextLockedArea(progress: PlayerProgressState): AreaDefinition | null {
  for (const area of WORLD_AREAS) {
    if (!isAreaUnlocked(area.id, progress)) {
      return area;
    }
  }
  return null;
}

export function getNewlyUnlockedAreaAtLayer(layer: number): AreaDefinition | null {
  return WORLD_AREAS.find((a) => a.requiredLayer > 0 && a.requiredLayer === layer) ?? null;
}

export function getAreaBestWave(areaId: ArenaAreaId, progress: PlayerProgressState): number {
  if (areaId === 'whispering_glade') return progress.highestWaveArea1;
  if (areaId === 'ember_caldera') return progress.highestWaveArea2;
  if (areaId === 'stormspire_ruins') return progress.highestWaveArea3;
  return progress.highestWaveArea4;
}
