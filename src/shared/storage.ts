import { GAMEPASS_CATALOG } from './apexShop';
import { EQUIPMENT_CATALOG, EQUIPMENT_MAP } from './equipment';
import { QUEST_CATALOG } from './quests';
import { getSpellPedestalPrice } from './rarities';
import { SPELL_DATABASE, SPELL_MAP } from './spells';
import type {
  ArenaAreaId,
  EquipmentSlot,
  OwnedSpellRecord,
  PendingRollOffer,
  PlayerProgressState,
  SpellDefinition,
} from './types';

export type AccountMode = 'standard' | 'dev';

export const CURRENT_SAVE_SCHEMA_VERSION = 4;

const PROGRESS_STORAGE_KEY = 'spellbound_rng_progress_v3';
const DEV_PROGRESS_STORAGE_KEY = 'spellbound_rng_dev_progress_v1';
const ACCOUNT_MODE_KEY = 'spellbound_rng_account_mode_v1';

const VALID_SPELL_IDS = new Set(SPELL_DATABASE.map((sp) => sp.id));
const VALID_PASS_IDS = new Set<string>(GAMEPASS_CATALOG.map((p) => p.id));
const VALID_QUEST_IDS = new Set<string>(QUEST_CATALOG.map((q) => q.id));
const VALID_AREA_IDS = new Set<ArenaAreaId>([
  'whispering_glade',
  'ember_caldera',
  'stormspire_ruins',
  'astral_abyss',
]);
const STARTER_EQUIPMENT_IDS = [
  'oak_apprentice_staff',
  'indigo_wizard_hat',
  'azure_scholar_robe',
  'copper_focus_ring',
];

function clampInt(value: unknown, fallback: number, min: number, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  const floored = Math.floor(value);
  if (floored < min) return min;
  if (floored > max) return max;
  return floored;
}

export function compactOwnedSpells(
  records: unknown,
  fallback: OwnedSpellRecord[],
): OwnedSpellRecord[] {
  if (!Array.isArray(records)) return [...fallback];

  const bySpellId = new Map<string, OwnedSpellRecord>();
  for (const rawRec of records) {
    if (!rawRec || typeof rawRec !== 'object') continue;
    const rec = rawRec as Partial<OwnedSpellRecord>;
    if (typeof rec.spellId !== 'string' || !VALID_SPELL_IDS.has(rec.spellId)) continue;

    const recCount =
      typeof rec.count === 'number' && Number.isFinite(rec.count) && rec.count >= 1
        ? Math.floor(rec.count)
        : 1;
    const obtainedAt =
      typeof rec.obtainedAt === 'number' && Number.isFinite(rec.obtainedAt) && rec.obtainedAt > 0
        ? rec.obtainedAt
        : Date.now();

    const existing = bySpellId.get(rec.spellId);
    if (existing) {
      existing.count = (existing.count ?? 1) + recCount;
      existing.obtainedAt = Math.min(existing.obtainedAt, obtainedAt);
    } else {
      bySpellId.set(rec.spellId, {
        instanceId:
          typeof rec.instanceId === 'string' && rec.instanceId.trim()
            ? rec.instanceId
            : `spell_${rec.spellId}`,
        spellId: rec.spellId,
        obtainedAt,
        count: recCount,
      });
    }
  }

  if (bySpellId.size === 0) return [...fallback];
  return Array.from(bySpellId.values());
}

export function mergeRolledSpells(
  existing: OwnedSpellRecord[],
  rolled: SpellDefinition[],
): OwnedSpellRecord[] {
  const now = Date.now();
  const bySpellId = new Map<string, OwnedSpellRecord>();
  for (const rec of existing) {
    if (!VALID_SPELL_IDS.has(rec.spellId)) continue;
    const prev = bySpellId.get(rec.spellId);
    const count = Math.max(1, rec.count ?? 1);
    if (prev) {
      prev.count = (prev.count ?? 1) + count;
    } else {
      bySpellId.set(rec.spellId, {
        instanceId: rec.instanceId || `spell_${rec.spellId}`,
        spellId: rec.spellId,
        obtainedAt: rec.obtainedAt || now,
        count,
      });
    }
  }

  for (let i = 0; i < rolled.length; i++) {
    const sp = rolled[i];
    if (!VALID_SPELL_IDS.has(sp.id)) continue;
    const prev = bySpellId.get(sp.id);
    if (prev) {
      prev.count = (prev.count ?? 1) + 1;
    } else {
      bySpellId.set(sp.id, {
        instanceId: `roll_${now}_${i}_${sp.id}`,
        spellId: sp.id,
        obtainedAt: now,
        count: 1,
      });
    }
  }

  return Array.from(bySpellId.values());
}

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
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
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
        count: 1,
      },
    ],
    equippedSpellIds: ['arcane_spark', null, null, null, null, null],
    discoveredSpellIds: ['arcane_spark'],
    ownedEquipmentIds: [...STARTER_EQUIPMENT_IDS],
    equippedGear: {
      staff: 'oak_apprentice_staff',
      hat: 'indigo_wizard_hat',
      robe: 'azure_scholar_robe',
      relic: 'copper_focus_ring',
    },
    ownedPassIds: [],
    claimedQuestIds: [],
    pendingRollOffers: [],
    selectedHubWorld: 'whispering_glade',
    assignedPlotSlot: 0,
    plotVisitPolicy: 'friends',
    towerLayer: 0,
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
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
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
      count: 1,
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
    claimedQuestIds: [],
    pendingRollOffers: [],
    selectedHubWorld: 'whispering_glade',
    assignedPlotSlot: 0,
    plotVisitPolicy: 'friends',
    towerLayer: 150,
    highestWaveArea1: 10,
    highestWaveArea2: 10,
    highestWaveArea3: 10,
    highestWaveArea4: 10,
    totalKills: 0,
    totalRolls: 0,
  };
}

function sanitizePendingRollOffers(raw: unknown): PendingRollOffer[] {
  if (!Array.isArray(raw)) return [];
  const seenOfferIds = new Set<string>();
  const clean: PendingRollOffer[] = [];

  for (let i = 0; i < Math.min(12, raw.length); i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<PendingRollOffer>;
    if (typeof rec.spellId !== 'string') continue;
    const spell = SPELL_MAP[rec.spellId];
    if (!spell) continue;

    const rawId =
      typeof rec.offerId === 'string' && rec.offerId.trim()
        ? rec.offerId.trim()
        : `offer_${i}_${rec.spellId}`;
    if (seenOfferIds.has(rawId)) continue;
    seenOfferIds.add(rawId);

    const priceGold =
      typeof rec.priceGold === 'number' && Number.isFinite(rec.priceGold) && rec.priceGold >= 0
        ? Math.floor(rec.priceGold)
        : getSpellPedestalPrice(spell);

    clean.push({
      offerId: rawId,
      spellId: spell.id,
      priceGold,
      purchased: Boolean(rec.purchased),
      isNewDiscovery: Boolean(rec.isNewDiscovery),
    });
  }

  return clean;
}

export function sanitizeProgress(
  rawInput: unknown,
  fallback: PlayerProgressState,
): { progress: PlayerProgressState; valid: boolean } {
  if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    return { progress: fallback, valid: false };
  }

  const parsed = rawInput as Partial<PlayerProgressState>;

  const ownedPassIds = Array.isArray(parsed.ownedPassIds)
    ? Array.from(
        new Set([
          ...fallback.ownedPassIds,
          ...parsed.ownedPassIds.filter(
            (id): id is string => typeof id === 'string' && VALID_PASS_IDS.has(id),
          ),
        ]),
      )
    : [...fallback.ownedPassIds];

  const ownedEquipmentIds = Array.isArray(parsed.ownedEquipmentIds)
    ? Array.from(
        new Set([
          ...fallback.ownedEquipmentIds,
          ...parsed.ownedEquipmentIds.filter(
            (id): id is string => typeof id === 'string' && Boolean(EQUIPMENT_MAP[id]),
          ),
        ]),
      )
    : [...fallback.ownedEquipmentIds];
  const ownedGearSet = new Set(ownedEquipmentIds);

  const slots: EquipmentSlot[] = ['staff', 'hat', 'robe', 'relic'];
  const rawEquippedGear =
    parsed.equippedGear && typeof parsed.equippedGear === 'object'
      ? parsed.equippedGear
      : ({} as Partial<Record<EquipmentSlot, string>>);
  const equippedGear = { ...fallback.equippedGear };
  for (const slot of slots) {
    const candidate = rawEquippedGear[slot];
    if (
      typeof candidate === 'string' &&
      ownedGearSet.has(candidate) &&
      EQUIPMENT_MAP[candidate]?.slot === slot
    ) {
      equippedGear[slot] = candidate;
    }
  }

  const ownedSpells = compactOwnedSpells(parsed.ownedSpells, fallback.ownedSpells);
  const ownedSpellIdSet = new Set(ownedSpells.map((s) => s.spellId));

  const discoveredSet = new Set<string>(fallback.discoveredSpellIds);
  if (Array.isArray(parsed.discoveredSpellIds)) {
    for (const id of parsed.discoveredSpellIds) {
      if (typeof id === 'string' && VALID_SPELL_IDS.has(id)) {
        discoveredSet.add(id);
      }
    }
  }
  for (const id of ownedSpellIdSet) {
    discoveredSet.add(id);
  }

  const rawSlots = Array.isArray(parsed.equippedSpellIds)
    ? parsed.equippedSpellIds.slice(0, 6)
    : [...fallback.equippedSpellIds];
  while (rawSlots.length < 6) rawSlots.push(null);
  const equippedSpellIds = rawSlots.map((id) =>
    typeof id === 'string' && VALID_SPELL_IDS.has(id) && ownedSpellIdSet.has(id) ? id : null,
  );

  const baseUnlockedSlots = clampInt(parsed.unlockedSlots, fallback.unlockedSlots, 1, 6);
  const unlockedSlots = ownedPassIds.includes('pass_full_hotbar') ? 6 : baseUnlockedSlots;

  const claimedQuestIds = Array.isArray(parsed.claimedQuestIds)
    ? Array.from(
        new Set(
          parsed.claimedQuestIds.filter(
            (id): id is string => typeof id === 'string' && VALID_QUEST_IDS.has(id),
          ),
        ),
      )
    : [...(fallback.claimedQuestIds ?? [])];

  const pendingRollOffers = sanitizePendingRollOffers(parsed.pendingRollOffers);

  const selectedHubWorld: ArenaAreaId =
    typeof parsed.selectedHubWorld === 'string' &&
    VALID_AREA_IDS.has(parsed.selectedHubWorld as ArenaAreaId)
      ? (parsed.selectedHubWorld as ArenaAreaId)
      : (fallback.selectedHubWorld ?? 'whispering_glade');

  const assignedPlotSlot = clampInt(
    parsed.assignedPlotSlot,
    fallback.assignedPlotSlot ?? 0,
    0,
    5,
  );
  const plotVisitPolicy: 'friends' | 'public' | 'private' =
    parsed.plotVisitPolicy === 'public' ||
    parsed.plotVisitPolicy === 'private' ||
    parsed.plotVisitPolicy === 'friends'
      ? parsed.plotVisitPolicy
      : (fallback.plotVisitPolicy ?? 'friends');

  const inferredLayer =
    parsed.towerLayer !== undefined
      ? parsed.towerLayer
      : Math.max(0, typeof parsed.highestWaveArea1 === 'number' ? parsed.highestWaveArea1 : 0);
  const towerLayer = clampInt(inferredLayer, fallback.towerLayer ?? 0, 0, 1_000_000);

  return {
    valid: true,
    progress: {
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      gold: clampInt(parsed.gold, fallback.gold, 0),
      gems: clampInt(parsed.gems, fallback.gems, 0),
      apexTokens: clampInt(parsed.apexTokens, fallback.apexTokens, 0),
      unlockedSlots,
      luckLevel: clampInt(parsed.luckLevel, fallback.luckLevel, 1, 10_000),
      rollSpeedLevel: clampInt(parsed.rollSpeedLevel, fallback.rollSpeedLevel, 1, 12),
      rollMultiplierLevel: clampInt(parsed.rollMultiplierLevel, fallback.rollMultiplierLevel, 1, 8),
      maxHpLevel: clampInt(parsed.maxHpLevel, fallback.maxHpLevel, 1, 10_000),
      spellPowerLevel: clampInt(parsed.spellPowerLevel, fallback.spellPowerLevel, 1, 10_000),
      moveSpeedLevel: clampInt(parsed.moveSpeedLevel, fallback.moveSpeedLevel, 1, 10),
      hasteLevel: clampInt(parsed.hasteLevel, fallback.hasteLevel, 1, 10),
      gemLuckLevel: clampInt(parsed.gemLuckLevel, fallback.gemLuckLevel, 1, 10_000),
      gemGoldLevel: clampInt(parsed.gemGoldLevel, fallback.gemGoldLevel, 1, 10_000),
      gemCritLevel: clampInt(parsed.gemCritLevel, fallback.gemCritLevel, 1, 8),
      gemSeekerLevel: clampInt(parsed.gemSeekerLevel, fallback.gemSeekerLevel, 1, 6),
      ownedSpells,
      equippedSpellIds,
      discoveredSpellIds: Array.from(discoveredSet),
      ownedEquipmentIds,
      equippedGear,
      ownedPassIds,
      claimedQuestIds,
      pendingRollOffers,
      selectedHubWorld,
      assignedPlotSlot,
      plotVisitPolicy,
      towerLayer,
      highestWaveArea1: clampInt(parsed.highestWaveArea1, fallback.highestWaveArea1, 0, 100_000),
      highestWaveArea2: clampInt(parsed.highestWaveArea2, fallback.highestWaveArea2, 0, 100_000),
      highestWaveArea3: clampInt(parsed.highestWaveArea3, fallback.highestWaveArea3, 0, 100_000),
      highestWaveArea4: clampInt(parsed.highestWaveArea4, fallback.highestWaveArea4, 0, 100_000),
      totalKills: clampInt(parsed.totalKills, fallback.totalKills, 0),
      totalRolls: clampInt(parsed.totalRolls, fallback.totalRolls, 0),
    },
  };
}

function hydrateProgress(
  rawJson: string | null,
  fallback: PlayerProgressState,
): { progress: PlayerProgressState; hasSave: boolean; corrupted?: boolean } {
  if (!rawJson) return { progress: fallback, hasSave: false };
  try {
    const parsed = JSON.parse(rawJson) as unknown;
    const sanitized = sanitizeProgress(parsed, fallback);
    if (!sanitized.valid) {
      console.warn('[Spellbound RNG] Save payload failed structural validation; restored defaults.');
      return { progress: fallback, hasSave: false, corrupted: true };
    }
    return {
      hasSave: true,
      progress: sanitized.progress,
    };
  } catch (err) {
    console.warn('[Spellbound RNG] Corrupted local save JSON detected; using safe defaults.', err);
    return { progress: fallback, hasSave: false, corrupted: true };
  }
}

export function loadProgressForMode(mode: AccountMode): {
  progress: PlayerProgressState;
  hasSave: boolean;
  corrupted?: boolean;
} {
  if (mode === 'dev') {
    const devFallback = createDevProgress();
    try {
      const raw = localStorage.getItem(DEV_PROGRESS_STORAGE_KEY);
      const result = hydrateProgress(raw, devFallback);
      const compacted = compactOwnedSpells(
        [
          ...result.progress.ownedSpells,
          ...SPELL_DATABASE.filter(
            (sp) => !result.progress.ownedSpells.some((o) => o.spellId === sp.id),
          ).map((sp, idx) => ({
            instanceId: `dev_sync_${sp.id}_${idx}`,
            spellId: sp.id,
            obtainedAt: Date.now(),
            count: 1,
          })),
        ],
        devFallback.ownedSpells,
      );
      return {
        hasSave: result.hasSave,
        corrupted: result.corrupted,
        progress: {
          ...result.progress,
          ownedSpells: compacted,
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
    const payload: PlayerProgressState = {
      ...progress,
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    };
    localStorage.setItem(key, JSON.stringify(payload));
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
