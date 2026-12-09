import type { PlayerProgressState } from './types';

export interface QuestDefinition {
  id: string;
  title: string;
  description: string;
  category: 'Rolling' | 'Collection' | 'Combat' | 'Progression';
  target: number;
  rewardGold: number;
  rewardGems: number;
  getCurrent: (progress: PlayerProgressState) => number;
}

export const QUEST_CATALOG: QuestDefinition[] = [
  {
    id: 'quest_roll_10',
    title: 'Arcane Apprentice',
    description: 'Channel the Roll Station 10 times to expand your magical repertoire.',
    category: 'Rolling',
    target: 10,
    rewardGold: 150,
    rewardGems: 2,
    getCurrent: (p) => p.totalRolls,
  },
  {
    id: 'quest_discover_15',
    title: 'Spellbook Collector',
    description: 'Discover 15 unique spells across any rarities in the Spell Index.',
    category: 'Collection',
    target: 15,
    rewardGold: 450,
    rewardGems: 5,
    getCurrent: (p) => p.discoveredSpellIds.length,
  },
  {
    id: 'quest_kills_50',
    title: 'Glade Defender',
    description: 'Defeat 50 arena monsters using your equipped spells.',
    category: 'Combat',
    target: 50,
    rewardGold: 320,
    rewardGems: 3,
    getCurrent: (p) => p.totalKills,
  },
  {
    id: 'quest_wave_5_forest',
    title: 'Forest Boss Slayer',
    description: 'Clear Wave 5 in Forest Village and defeat its Guardian Boss.',
    category: 'Combat',
    target: 5,
    rewardGold: 600,
    rewardGems: 8,
    getCurrent: (p) => p.highestWaveArea1,
  },
  {
    id: 'quest_level_50',
    title: 'Ascend to the Ruins',
    description: 'Beat 50 waves (Layer 50) in the Middle Arena to unlock Floating Island Ruins.',
    category: 'Progression',
    target: 50,
    rewardGold: 1200,
    rewardGems: 12,
    getCurrent: (p) => p.towerLayer ?? 0,
  },
  {
    id: 'quest_discover_45',
    title: 'Grand Archivist',
    description: 'Discover 45 of the 90 spells in the Spell Index.',
    category: 'Collection',
    target: 45,
    rewardGold: 2800,
    rewardGems: 20,
    getCurrent: (p) => p.discoveredSpellIds.length,
  },
  {
    id: 'quest_level_150',
    title: 'Starbound Voyager',
    description: 'Climb 50 more layers (Layer 100) in the Middle Arena to unlock Space.',
    category: 'Progression',
    target: 100,
    rewardGold: 5500,
    rewardGems: 35,
    getCurrent: (p) => p.towerLayer ?? 0,
  },
  {
    id: 'quest_level_300',
    title: 'Celestial Sovereign',
    description: 'Climb 50 more layers (Layer 150) in the Middle Arena to unlock Heaven.',
    category: 'Progression',
    target: 150,
    rewardGold: 15000,
    rewardGems: 75,
    getCurrent: (p) => p.towerLayer ?? 0,
  },
];

export function evaluateQuest(quest: QuestDefinition, progress: PlayerProgressState) {
  const current = Math.min(quest.target, Math.max(0, quest.getCurrent(progress)));
  const claimed = (progress.claimedQuestIds ?? []).includes(quest.id);
  const completed = current >= quest.target;
  const pct = Math.min(100, Math.round((current / Math.max(1, quest.target)) * 100));
  return {
    current,
    completed,
    claimed,
    claimable: completed && !claimed,
    pct,
  };
}
