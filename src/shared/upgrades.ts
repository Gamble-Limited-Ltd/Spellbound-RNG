import { computeEquipmentBonuses } from './equipment';
import { RARITY_CONFIGS } from './rarities';
import { getSpellById } from './spells';
import type { PlayerProgressState } from './types';

export function getSlotUnlockCost(unlockedSlots: number): number {
  const costs: Record<number, number> = {
    1: 120,
    2: 350,
    3: 900,
    4: 2200,
    5: 5000,
  };
  return costs[unlockedSlots] ?? 99999;
}

export function getRollDurationMs(rollSpeedLevel: number): number {
  return Math.max(1000, Math.round(5000 * Math.pow(0.86, rollSpeedLevel - 1)));
}

export function getEffectiveRollDurationMs(progress: PlayerProgressState): number {
  const base = getRollDurationMs(progress.rollSpeedLevel);
  const hasHyperRoll = (progress.ownedPassIds ?? []).includes('pass_hyper_roll');
  return hasHyperRoll ? Math.max(450, Math.round(base * 0.5)) : base;
}

export function getEffectiveRollCount(progress: PlayerProgressState): number {
  const hasHyperRoll = (progress.ownedPassIds ?? []).includes('pass_hyper_roll');
  return progress.rollMultiplierLevel + (hasHyperRoll ? 2 : 0);
}

export function getRollUpgradeCost(
  stat: 'luck' | 'rollSpeed' | 'rollMultiplier',
  level: number,
): number {
  const base = stat === 'luck' ? 60 : stat === 'rollSpeed' ? 75 : 220;
  return Math.round(base * Math.pow(1.65, level - 1));
}

export type GoldCharacterStat = 'maxHp' | 'spellPower' | 'moveSpeed' | 'haste';
export type GemUpgradeStat = 'gemLuck' | 'gemGold' | 'gemCrit' | 'gemSeeker';

export function getGoldCharacterUpgradeCost(stat: GoldCharacterStat, level: number): number {
  if (stat === 'maxHp') return Math.round(50 * Math.pow(1.52, level - 1));
  if (stat === 'spellPower') return Math.round(65 * Math.pow(1.58, level - 1));
  if (stat === 'moveSpeed') return Math.round(80 * Math.pow(1.6, level - 1));
  return Math.round(95 * Math.pow(1.62, level - 1)); // haste
}

export function getGemUpgradeCost(stat: GemUpgradeStat, level: number): number {
  if (stat === 'gemLuck') return 2 + (level - 1) * 2;
  if (stat === 'gemGold') return 2 + (level - 1) * 2;
  if (stat === 'gemCrit') return 3 + (level - 1) * 2;
  return 3 + (level - 1) * 3; // gemSeeker
}

export interface ComputedPlayerStats {
  maxHp: number;
  damageMultiplier: number;
  cooldownMultiplier: number;
  cooldownReductionPct: number;
  moveSpeed: number;
  moveSpeedPct: number;
  critChance: number;
  goldMultiplier: number;
  gemChanceMultiplier: number;
  effectiveLuckLevel: number;
}

export function computeEffectiveStats(progress: PlayerProgressState): ComputedPlayerStats {
  const gear = computeEquipmentBonuses(progress.equippedGear);
  const passes = new Set(progress.ownedPassIds ?? []);

  const vipHp = passes.has('pass_vip_aura') ? 150 : 0;
  const vipDmg = passes.has('pass_vip_aura') ? 0.35 : 0;
  const vipSpeed = passes.has('pass_vip_aura') ? 0.15 : 0;
  const superLuck = passes.has('pass_super_luck') ? 12 : 0;
  const superCrit = passes.has('pass_super_luck') ? 0.15 : 0;
  const doubleGoldMult = passes.has('pass_double_gold') ? 2 : 1;

  const maxHp = 100 + progress.maxHpLevel * 30 + gear.maxHpBonus + vipHp;
  const damageMultiplier = 1 + (progress.spellPowerLevel - 1) * 0.16 + gear.spellDamageBonus + vipDmg;

  const rawCdr = (progress.hasteLevel - 1) * 0.04 + gear.cooldownReduction;
  const cappedCdr = Math.min(0.55, rawCdr);
  const cooldownMultiplier = Math.max(0.45, 1 - cappedCdr);

  const speedBonus = (progress.moveSpeedLevel - 1) * 0.05 + gear.moveSpeedBonus + vipSpeed;
  const moveSpeed = 9.4 * (1 + speedBonus);

  const critChance = Math.min(
    0.85,
    0.12 + (progress.gemCritLevel - 1) * 0.05 + gear.critChanceBonus + superCrit,
  );

  const goldMultiplier = (1 + (progress.gemGoldLevel - 1) * 0.15 + gear.goldBonus) * doubleGoldMult;
  const gemChanceMultiplier = 1 + (progress.gemSeekerLevel - 1) * 0.25 + gear.gemBonus;
  const effectiveLuckLevel =
    progress.luckLevel + (progress.gemLuckLevel - 1) * 2 + gear.luckBonus + superLuck;

  return {
    maxHp,
    damageMultiplier,
    cooldownMultiplier,
    cooldownReductionPct: Math.round(cappedCdr * 100),
    moveSpeed,
    moveSpeedPct: Math.round(speedBonus * 100),
    critChance,
    goldMultiplier,
    gemChanceMultiplier,
    effectiveLuckLevel,
  };
}

export interface WizardLevelInfo {
  level: number;
  towerStage: 1 | 2 | 3 | 4;
  nextWorldLevel: number | null;
  progressToNextWorldPct: number;
}

/**
 * Derives overall Wizard Level deterministically from real character upgrades,
 * discovered spells, equipment collection, and cleared arena waves.
 * Drives Level 50 (Floating Island Ruins), Level 150 (Space), and Level 300 (Heaven) unlocks.
 */
export function computeWizardLevel(progress: PlayerProgressState): WizardLevelInfo {
  let spellPoints = 0;
  for (const id of progress.discoveredSpellIds) {
    if (id === 'arcane_spark') continue;
    const sp = getSpellById(id);
    const order = sp ? RARITY_CONFIGS[sp.rarity].order : 1;
    spellPoints += 2 + (order >= 6 ? 2 : order >= 4 ? 1 : 0) + (order === 10 ? 3 : 0);
  }

  const upgradePoints =
    (progress.maxHpLevel - 1) * 3 +
    (progress.spellPowerLevel - 1) * 3 +
    (progress.moveSpeedLevel - 1) * 3 +
    (progress.hasteLevel - 1) * 3 +
    (progress.luckLevel - 1) * 2 +
    (progress.rollSpeedLevel - 1) * 2 +
    (progress.rollMultiplierLevel - 1) * 4 +
    (progress.unlockedSlots - 1) * 5 +
    (progress.gemLuckLevel +
      progress.gemGoldLevel +
      progress.gemCritLevel +
      progress.gemSeekerLevel -
      4) *
      4;

  const gearPoints = Math.max(0, progress.ownedEquipmentIds.length - 4) * 4;
  const layer = progress.towerLayer ?? 0;
  const wavePoints =
    Math.max(
      layer,
      progress.highestWaveArea1 +
        progress.highestWaveArea2 +
        progress.highestWaveArea3 +
        progress.highestWaveArea4,
    ) * 2;

  const level = Math.max(1, 1 + upgradePoints + spellPoints + gearPoints + wavePoints);
  const towerStage: 1 | 2 | 3 | 4 = layer >= 150 ? 4 : layer >= 100 ? 3 : layer >= 50 ? 2 : 1;
  const nextWorldLevel = layer < 50 ? 50 : layer < 100 ? 100 : layer < 150 ? 150 : null;
  const prevTarget = layer < 50 ? 0 : layer < 100 ? 50 : 100;
  const progressToNextWorldPct =
    nextWorldLevel === null
      ? 100
      : Math.min(
          100,
          Math.max(0, Math.round(((layer - prevTarget) / (nextWorldLevel - prevTarget)) * 100)),
        );

  return {
    level,
    towerStage,
    nextWorldLevel,
    progressToNextWorldPct,
  };
}
