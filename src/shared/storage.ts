import { EQUIPMENT_CATALOG } from './equipment';
import { SPELL_DATABASE } from './spells';
import type { PlayerProgressState } from './types';

export type AccountMode = 'standard' | 'dev';

const PROGRESS_STORAGE_KEY = 'spellbound_rng_progress_v3';
const DEV_PROGRESS_STORAGE_KEY = 'spellbound_rng_dev_progress_v1';
const ACCOUNT_MODE_KEY = 'spellbound_rng_account_mode_v1';

export function loadActiveAccountMode(): AccountMode {
  try {
    const raw = localStorage.getItem(ACCOUNT_MODE_KEY);
    return raw === 'dev' ? 'dev' : 'standard';
  } catch {
    return 'standard';
  }
}

export function saveActiveAccountMode(mode: AccountMode): void {
  try {
    localStorage.setItem(ACCOUNT_MODE_KEY, mode);
  } catch {
    // ignore storage quota failures
  }
}

export function createInitialProgress(): PlayerProgressState {
  return {
    gold: 100,
    gems: 0,
    apexTokens: 0,
    unlockedSlots: 1,
    luckLevel: 1,
    rollSpeedLevel: 1,
    rollMultiplierLevel: 1,
    maxHpLevel: 1,
    spellPowerLevel: 1,
    moveSpeedLevel: 1,
    hasteLevel: 1,
    gemLuckLevel: 1,
    gemGoldLevel: 1,
    gemCritLevel: 1,
    gemSeekerLevel: 1,
    ownedSpells: [
      {
        instanceId: 'starter_arcane_spark',
        spellId: 'arcane_spark',
        obtainedAt: Date.now(),
      },
    ],
    equippedSpellIds: ['arcane_spark', null, null, null, null, null],
    discoveredSpellIds: ['arcane_spark'],
    ownedEquipmentIds: [
      'oak_apprentice_staff',
      'indigo_wizard_hat',
      'azure_scholar_robe',
      'copper_focus_ring',
    ],
    equippedGear: {
      staff: 'oak_apprentice_staff',
      hat: 'indigo_wizard_hat',
      robe: 'azure_scholar_robe',
      relic: 'copper_focus_ring',
    },
    ownedPassIds: [],
    highestWaveArea1: 0,
    highestWaveArea2: 0,
    highestWaveArea3: 0,
    highestWaveArea4: 0,
    totalKills: 0,
    totalRolls: 0,
  };
}

export function createDevProgress(): PlayerProgressState {
  const now = Date.now();
  return {
    gold: 9_999_999,
    gems: 999_999,
    apexTokens: 9_999,
    unlockedSlots: 6,
    luckLevel: 50,
    rollSpeedLevel: 12,
    rollMultiplierLevel: 8,
    maxHpLevel: 25,
    spellPowerLevel: 25,
    moveSpeedLevel: 10,
    hasteLevel: 10,
    gemLuckLevel: 15,
    gemGoldLevel: 15,
    gemCritLevel: 8,
    gemSeekerLevel: 6,
    ownedSpells: SPELL_DATABASE.map((sp, i) => ({
      instanceId: `dev_${sp.id}_${i}`,
      spellId: sp.id,
      obtainedAt: now,
    })),
    equippedSpellIds: [
      'apex_singularity',
      'apex_hyperion_vortex',
      'apex_celestial_choir',
      'apex_ragnarok_volley',
      'apex_genesis_meteor',
      'apex_eternal_tempest',
    ],
    discoveredSpellIds: SPELL_DATABASE.map((sp) => sp.id),
    ownedEquipmentIds: EQUIPMENT_CATALOG.map((item) => item.id),
    equippedGear: {
      staff: 'chronos_astral_spire',
      hat: 'celestial_star_miter',
      robe: 'voidstar_imperial_regalia',
      relic: 'apex_halo_crown',
    },
    ownedPassIds: [
      'pass_double_gold',
      'pass_super_luck',
      'pass_hyper_roll',
      'pass_full_hotbar',
      'pass_world_key',
      'pass_vip_aura',
    ],
    highestWaveArea1: 10,
    highestWaveArea2: 10,
    highestWaveArea3: 10,
    highestWaveArea4: 10,
    totalKills: 0,
    totalRolls: 0,
  };
}

function hydrateProgress(
  rawJson: string | null,
  fallback: PlayerProgressState,
): { progress: PlayerProgressState; hasSave: boolean } {
  if (!rawJson) return { progress: fallback, hasSave: false };
  try {
    const parsed = JSON.parse(rawJson) as Partial<PlayerProgressState>;
    const equippedSlots = Array.isArray(parsed.equippedSpellIds)
      ? parsed.equippedSpellIds.slice(0, 6)
      : [...fallback.equippedSpellIds];
    while (equippedSlots.length < 6) equippedSlots.push(null);

    return {
      hasSave: true,
      progress: {
        ...fallback,
        ...parsed,
        apexTokens:
          typeof parsed.apexTokens === 'number' && Number.isFinite(parsed.apexTokens)
            ? parsed.apexTokens
            : fallback.apexTokens,
        equippedSpellIds: equippedSlots,
        equippedGear: {
          ...fallback.equippedGear,
          ...(parsed.equippedGear ?? {}),
        },
        ownedEquipmentIds: Array.isArray(parsed.ownedEquipmentIds)
          ? Array.from(new Set([...fallback.ownedEquipmentIds, ...parsed.ownedEquipmentIds]))
          : fallback.ownedEquipmentIds,
        ownedPassIds: Array.isArray(parsed.ownedPassIds)
          ? Array.from(new Set([...fallback.ownedPassIds, ...parsed.ownedPassIds]))
          : fallback.ownedPassIds,
        ownedSpells:
          Array.isArray(parsed.ownedSpells) && parsed.ownedSpells.length > 0
            ? parsed.ownedSpells
            : fallback.ownedSpells,
        discoveredSpellIds:
          Array.isArray(parsed.discoveredSpellIds) && parsed.discoveredSpellIds.length > 0
            ? Array.from(new Set([...fallback.discoveredSpellIds, ...parsed.discoveredSpellIds]))
            : fallback.discoveredSpellIds,
      },
    };
  } catch {
    return { progress: fallback, hasSave: false };
  }
}

export function loadProgressForMode(mode: AccountMode): {
  progress: PlayerProgressState;
  hasSave: boolean;
} {
  if (mode === 'dev') {
    const devFallback = createDevProgress();
    try {
      const raw = localStorage.getItem(DEV_PROGRESS_STORAGE_KEY);
      const result = hydrateProgress(raw, devFallback);
      // Ensure Dev Account always has all spells & gear unlocked
      const existingOwnedIds = new Set(result.progress.ownedSpells.map((s) => s.spellId));
      const missingSpells = SPELL_DATABASE.filter((sp) => !existingOwnedIds.has(sp.id)).map(
        (sp, idx) => ({
          instanceId: `dev_sync_${sp.id}_${idx}`,
          spellId: sp.id,
          obtainedAt: Date.now(),
        }),
      );
      return {
        hasSave: result.hasSave,
        progress: {
          ...result.progress,
          ownedSpells: [...result.progress.ownedSpells, ...missingSpells],
          discoveredSpellIds: SPELL_DATABASE.map((sp) => sp.id),
          ownedEquipmentIds: EQUIPMENT_CATALOG.map((item) => item.id),
        },
      };
    } catch {
      return { progress: devFallback, hasSave: false };
    }
  }

  try {
    return hydrateProgress(localStorage.getItem(PROGRESS_STORAGE_KEY), createInitialProgress());
  } catch {
    return { progress: createInitialProgress(), hasSave: false };
  }
}

export function saveProgressForMode(mode: AccountMode, progress: PlayerProgressState): void {
  try {
    const key = mode === 'dev' ? DEV_PROGRESS_STORAGE_KEY : PROGRESS_STORAGE_KEY;
    localStorage.setItem(key, JSON.stringify(progress));
  } catch {
    // ignore storage quota failures
  }
}

export function resetProgressForMode(mode: AccountMode): PlayerProgressState {
  try {
    const key = mode === 'dev' ? DEV_PROGRESS_STORAGE_KEY : PROGRESS_STORAGE_KEY;
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
  return mode === 'dev' ? createDevProgress() : createInitialProgress();
}

export function giftApexTokensToStandardSave(amount: number): number {
  const cleanAmount = Math.max(1, Math.floor(amount));
  const { progress: std } = loadProgressForMode('standard');
  const nextAmount = (std.apexTokens ?? 0) + cleanAmount;
  saveProgressForMode('standard', {
    ...std,
    apexTokens: nextAmount,
  });
  return nextAmount;
}

export function loadSavedProgress(): { progress: PlayerProgressState; hasSave: boolean } {
  return loadProgressForMode('standard');
}

export function saveProgressToLocal(progress: PlayerProgressState): void {
  saveProgressForMode('standard', progress);
}

export function clearSavedProgress(): PlayerProgressState {
  return resetProgressForMode('standard');
}
