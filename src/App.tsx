import { useCallback, useEffect, useRef, useState } from 'react';
import { ApexShopModal } from './components/ApexShopModal';
import { GameHUD } from './components/GameHUD';
import { GiftTokensModal } from './components/GiftTokensModal';
import { LoadoutModal } from './components/LoadoutModal';
import { QuestsModal } from './components/QuestsModal';
import { RollStationModal } from './components/RollStationModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopGearModal } from './components/ShopGearModal';
import { SpellIndexModal } from './components/SpellIndexModal';
import { TravelModal } from './components/TravelModal';
import { ArcaneButton } from './components/ui/ArcaneButton';
import { UpgradesModal } from './components/UpgradesModal';
import { SpellboundGameEngine } from './game/engine';
import type { ApexBundleDefinition, GamepassDefinition } from './shared/apexShop';
import { getNextLockedArea, isAreaUnlocked } from './shared/areas';
import { evaluateQuest, QUEST_CATALOG } from './shared/quests';
import { SPELL_MAP } from './shared/spells';
import {
  type AccountMode,
  createDevProgress,
  giftApexTokensToStandardSave,
  loadActiveAccountMode,
  loadProgressForMode,
  mergeRolledSpells,
  resetProgressForMode,
  saveActiveAccountMode,
  saveProgressForMode,
} from './shared/storage';
import {
  type GemUpgradeStat,
  getGemUpgradeCost,
  getGoldCharacterUpgradeCost,
  getRollUpgradeCost,
  getSlotUnlockCost,
  type GoldCharacterStat,
} from './shared/upgrades';
import type {
  ArenaAreaId,
  EquipmentItem,
  GameSettings,
  HudSnapshot,
  InteractionPrompt,
  PendingRollOffer,
  PlayerProgressState,
} from './shared/types';

const DEFAULT_SETTINGS: GameSettings = {
  mouseSensitivity: 1.0,
  invertY: false,
  cameraFov: 68,
  audioVolume: 0.45,
  muted: false,
};

function clampSettingNum(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

function loadSavedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem('spellbound_rng_settings');
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      mouseSensitivity: clampSettingNum(parsed.mouseSensitivity, DEFAULT_SETTINGS.mouseSensitivity, 0.3, 2.5),
      invertY: typeof parsed.invertY === 'boolean' ? parsed.invertY : DEFAULT_SETTINGS.invertY,
      cameraFov: clampSettingNum(parsed.cameraFov, DEFAULT_SETTINGS.cameraFov, 55, 90),
      audioVolume: clampSettingNum(parsed.audioVolume, DEFAULT_SETTINGS.audioVolume, 0, 1),
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

type ActiveModal =
  | 'none'
  | 'roll'
  | 'loadout'
  | 'index'
  | 'gear'
  | 'upgrades'
  | 'quests'
  | 'travel'
  | 'shop'
  | 'tokens'
  | 'settings';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SpellboundGameEngine | null>(null);

  // Always start in standard mode; dev mode is only activated after server session verification
  const [accountMode, setAccountMode] = useState<AccountMode>('standard');
  const [isDevAuthorized, setIsDevAuthorized] = useState(false);
  const [devToolsEnabled, setDevToolsEnabled] = useState(false);
  const [initialLoad] = useState(() => loadProgressForMode('standard'));
  const [progress, setProgress] = useState<PlayerProgressState>(initialLoad.progress);
  const [hasExistingSave, setHasExistingSave] = useState<boolean>(initialLoad.hasSave);
  const [saveWarning, setSaveWarning] = useState<string | null>(
    initialLoad.corrupted
      ? 'Corrupted local save data was repaired back to safe starter defaults.'
      : null,
  );
  const [settings, setSettings] = useState<GameSettings>(loadSavedSettings);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [isRollInProgress, setIsRollInProgress] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);

  const initialEngineProgressRef = useRef(initialLoad.progress);
  const initialEngineSettingsRef = useRef(settings);

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const startNextArea = getNextLockedArea(initialLoad.progress);
    return {
      sceneId: 'wizard_tower',
      hp: 130,
      maxHp: 130,
      shield: 0,
      maxShield: 130,
      activeSlot: 0,
      cooldowns: [0, 0, 0, 0, 0, 0],
      maxCooldowns: [0.45, 1, 1, 1, 1, 1],
      wave: 0,
      waveStatus: 'idle',
      intermissionTimer: 0,
      enemiesRemaining: 0,
      boss: null,
      nearbyPrompt: null,
      pointerLocked: false,
      dashCooldown: 0,
      dashMaxCooldown: 2.6,
      activeSummonCount: 0,
      effectiveDamagePct: 0,
      effectiveLuck: 1,
      effectiveCritPct: 14,
      effectiveCdrPct: 0,
      hubLocationLabel: 'Central Shared Hub',
      currentPlotSlotIndex: null,
      currentPlotIsOwner: false,
      towerLayer: initialLoad.progress.towerLayer ?? 0,
      nextAreaLayer: startNextArea ? startNextArea.requiredLayer : null,
      isInMiddleArena: false,
      activeCombatArea: initialLoad.progress.selectedHubWorld ?? 'whispering_glade',
    };
  });

  const handleInteractRef = useRef<(prompt: InteractionPrompt) => void>(() => {});
  const handleRewardRef = useRef<
    (
      goldDelta: number,
      gemDelta: number,
      killDelta: number,
      waveReached?: number,
      areaId?: ArenaAreaId,
      layerDelta?: number,
      unlockedAreaId?: ArenaAreaId,
    ) => void
  >(() => {});

  handleInteractRef.current = (prompt: InteractionPrompt) => {
    if (prompt.type === 'roll_altar') {
      setActiveModal('roll');
    } else if (prompt.type === 'loadout_tome') {
      setActiveModal('loadout');
    } else if (prompt.type === 'equipment_station') {
      setActiveModal('gear');
    } else if (prompt.type === 'gem_station') {
      setActiveModal('upgrades');
    }
  };

  handleRewardRef.current = (
    goldDelta,
    gemDelta,
    killDelta,
    waveReached,
    areaId,
    layerDelta,
    unlockedAreaId,
  ) => {
    setProgress((prev) => ({
      ...prev,
      gold: prev.gold + Math.max(0, Math.round(goldDelta)),
      gems: prev.gems + Math.max(0, Math.round(gemDelta)),
      totalKills: prev.totalKills + Math.max(0, Math.round(killDelta)),
      towerLayer: (prev.towerLayer ?? 0) + Math.max(0, Math.round(layerDelta ?? 0)),
      selectedHubWorld: unlockedAreaId ?? prev.selectedHubWorld,
      highestWaveArea1:
        waveReached !== undefined && (!areaId || areaId === 'whispering_glade')
          ? Math.max(prev.highestWaveArea1, waveReached)
          : prev.highestWaveArea1,
      highestWaveArea2:
        waveReached !== undefined && areaId === 'ember_caldera'
          ? Math.max(prev.highestWaveArea2, waveReached)
          : prev.highestWaveArea2,
      highestWaveArea3:
        waveReached !== undefined && areaId === 'stormspire_ruins'
          ? Math.max(prev.highestWaveArea3, waveReached)
          : prev.highestWaveArea3,
      highestWaveArea4:
        waveReached !== undefined && areaId === 'astral_abyss'
          ? Math.max(prev.highestWaveArea4, waveReached)
          : prev.highestWaveArea4,
    }));
  };

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new SpellboundGameEngine(
      container,
      initialEngineProgressRef.current,
      initialEngineSettingsRef.current,
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onInteract: (prompt) => handleInteractRef.current(prompt),
        onRewardEarned: (gold, gems, kills, waveReached, areaId, layerDelta, unlockedAreaId) =>
          handleRewardRef.current(gold, gems, kills, waveReached, areaId, layerDelta, unlockedAreaId),
      },
    );

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Verify dev authorization against server session on startup
  useEffect(() => {
    let active = true;
    fetch('/api/dev-auth/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { authorized?: boolean; devToolsEnabled?: boolean } | null) => {
        if (!active || !data) return;
        const auth = Boolean(data.authorized);
        setIsDevAuthorized(auth);
        setDevToolsEnabled(Boolean(data.devToolsEnabled));
        if (auth && loadActiveAccountMode() === 'dev') {
          const devLoaded = loadProgressForMode('dev');
          setAccountMode('dev');
          setProgress(devLoaded.progress);
          setHasExistingSave(devLoaded.hasSave);
        } else if (!auth && loadActiveAccountMode() === 'dev') {
          saveActiveAccountMode('standard');
        }
      })
      .catch(() => {
        // Offline / server unavailable: remain strictly on standard save
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.syncProgress(progress);
    saveProgressForMode(accountMode, progress);
  }, [accountMode, progress]);

  useEffect(() => {
    engineRef.current?.syncSettings(settings);
    try {
      localStorage.setItem('spellbound_rng_settings', JSON.stringify(settings));
    } catch {
      // ignore storage quota issues
    }
  }, [settings]);

  useEffect(() => {
    engineRef.current?.setMenuOpen(activeModal !== 'none' || showWelcome);
  }, [activeModal, showWelcome]);

  const handleGlobalKey = useCallback(
    (e: KeyboardEvent) => {
      if (showWelcome) {
        if (e.code === 'Enter' || e.code === 'Space') {
          setShowWelcome(false);
          engineRef.current?.requestPointerLock();
        }
        return;
      }

      // Prevent closing or hotkeys while a roll animation is in flight
      if (activeModal === 'roll' && isRollInProgress) {
        if (e.code === 'Escape' || e.code === 'KeyR') {
          e.preventDefault();
        }
        return;
      }

      // Ignore hotkeys when typing in search/secret input
      if (
        document.activeElement &&
        ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)
      ) {
        if (e.code === 'Escape') {
          (document.activeElement as HTMLElement).blur();
        }
        return;
      }

      if (e.code === 'KeyR' && hud.sceneId === 'wizard_tower') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'roll' ? 'none' : 'roll'));
      } else if (e.code === 'KeyB') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'loadout' ? 'none' : 'loadout'));
      } else if (e.code === 'KeyI') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'index' ? 'none' : 'index'));
      } else if (e.code === 'KeyG') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'gear' ? 'none' : 'gear'));
      } else if (e.code === 'KeyU') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'upgrades' ? 'none' : 'upgrades'));
      } else if (e.code === 'KeyQ') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'quests' ? 'none' : 'quests'));
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'travel' ? 'none' : 'travel'));
      } else if (e.code === 'KeyK') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'shop' ? 'none' : 'shop'));
      } else if (e.code === 'KeyT') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'tokens' ? 'none' : 'tokens'));
      } else if (e.code === 'Escape' && activeModal !== 'none') {
        setActiveModal('none');
      }
    },
    [activeModal, hud.sceneId, isRollInProgress, showWelcome],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [handleGlobalKey]);

  const handleRollCompleted = (offers: PendingRollOffer[]) => {
    setProgress((prev) => ({
      ...prev,
      pendingRollOffers: offers,
      totalRolls: prev.totalRolls + offers.length,
    }));
  };

  const handlePurchasePedestalOffers = (offerIds: string[]) => {
    if (offerIds.length === 0) return;
    const wantedSet = new Set(offerIds);
    setProgress((prev) => {
      const currentOffers = prev.pendingRollOffers ?? [];
      let remainingGold = prev.gold;
      const boughtSpells = [];
      const boughtIds = new Set<string>();
      const discovered = new Set(prev.discoveredSpellIds);

      for (const offer of currentOffers) {
        if (!wantedSet.has(offer.offerId) || offer.purchased) continue;
        if (remainingGold < offer.priceGold) continue;
        const spell = SPELL_MAP[offer.spellId];
        if (!spell) continue;
        remainingGold -= offer.priceGold;
        boughtIds.add(offer.offerId);
        boughtSpells.push(spell);
        discovered.add(spell.id);
      }

      if (boughtIds.size === 0) return prev;

      return {
        ...prev,
        gold: remainingGold,
        ownedSpells: mergeRolledSpells(prev.ownedSpells, boughtSpells),
        discoveredSpellIds: Array.from(discovered),
        pendingRollOffers: currentOffers.map((o) =>
          boughtIds.has(o.offerId) ? { ...o, purchased: true } : o,
        ),
      };
    });
  };

  const handlePurchasePedestalOffer = (offerId: string) => {
    handlePurchasePedestalOffers([offerId]);
  };

  const handleUpgradeRollStat = (stat: 'luck' | 'rollSpeed' | 'rollMultiplier') => {
    setProgress((prev) => {
      const currentLevel =
        stat === 'luck'
          ? prev.luckLevel
          : stat === 'rollSpeed'
            ? prev.rollSpeedLevel
            : prev.rollMultiplierLevel;

      if (stat === 'rollMultiplier' && currentLevel >= 8) return prev;
      if (stat === 'rollSpeed' && currentLevel >= 12) return prev;
      const cost = getRollUpgradeCost(stat, currentLevel);
      if (prev.gold < cost) return prev;

      return {
        ...prev,
        gold: prev.gold - cost,
        luckLevel: stat === 'luck' ? prev.luckLevel + 1 : prev.luckLevel,
        rollSpeedLevel: stat === 'rollSpeed' ? prev.rollSpeedLevel + 1 : prev.rollSpeedLevel,
        rollMultiplierLevel:
          stat === 'rollMultiplier' ? prev.rollMultiplierLevel + 1 : prev.rollMultiplierLevel,
      };
    });
  };

  const handleEquipSpell = (slotIndex: number, spellId: string | null) => {
    setProgress((prev) => {
      if (slotIndex < 0 || slotIndex >= prev.unlockedSlots) return prev;
      if (spellId !== null && !prev.ownedSpells.some((s) => s.spellId === spellId)) {
        return prev;
      }
      const next = [...prev.equippedSpellIds];
      next[slotIndex] = spellId;
      return { ...prev, equippedSpellIds: next };
    });
  };

  const handleUnlockSlot = () => {
    setProgress((prev) => {
      if (prev.unlockedSlots >= 6) return prev;
      const cost = getSlotUnlockCost(prev.unlockedSlots);
      if (prev.gold < cost) return prev;
      return {
        ...prev,
        gold: prev.gold - cost,
        unlockedSlots: prev.unlockedSlots + 1,
      };
    });
  };

  const handleUpgradeCharacter = (stat: GoldCharacterStat) => {
    setProgress((prev) => {
      const level =
        stat === 'maxHp'
          ? prev.maxHpLevel
          : stat === 'spellPower'
            ? prev.spellPowerLevel
            : stat === 'moveSpeed'
              ? prev.moveSpeedLevel
              : prev.hasteLevel;

      if ((stat === 'moveSpeed' || stat === 'haste') && level >= 10) return prev;
      const cost = getGoldCharacterUpgradeCost(stat, level);
      if (prev.gold < cost) return prev;

      return {
        ...prev,
        gold: prev.gold - cost,
        maxHpLevel: stat === 'maxHp' ? prev.maxHpLevel + 1 : prev.maxHpLevel,
        spellPowerLevel: stat === 'spellPower' ? prev.spellPowerLevel + 1 : prev.spellPowerLevel,
        moveSpeedLevel: stat === 'moveSpeed' ? prev.moveSpeedLevel + 1 : prev.moveSpeedLevel,
        hasteLevel: stat === 'haste' ? prev.hasteLevel + 1 : prev.hasteLevel,
      };
    });
  };

  const handleUpgradeGem = (stat: GemUpgradeStat) => {
    setProgress((prev) => {
      const level =
        stat === 'gemLuck'
          ? prev.gemLuckLevel
          : stat === 'gemGold'
            ? prev.gemGoldLevel
            : stat === 'gemCrit'
              ? prev.gemCritLevel
              : prev.gemSeekerLevel;

      if (stat === 'gemCrit' && level >= 8) return prev;
      if (stat === 'gemSeeker' && level >= 6) return prev;
      const cost = getGemUpgradeCost(stat, level);
      if (prev.gems < cost) return prev;

      return {
        ...prev,
        gems: prev.gems - cost,
        gemLuckLevel: stat === 'gemLuck' ? prev.gemLuckLevel + 1 : prev.gemLuckLevel,
        gemGoldLevel: stat === 'gemGold' ? prev.gemGoldLevel + 1 : prev.gemGoldLevel,
        gemCritLevel: stat === 'gemCrit' ? prev.gemCritLevel + 1 : prev.gemCritLevel,
        gemSeekerLevel: stat === 'gemSeeker' ? prev.gemSeekerLevel + 1 : prev.gemSeekerLevel,
      };
    });
  };

  const handleBuyOrEquipGear = (item: EquipmentItem) => {
    setProgress((prev) => {
      const owned = prev.ownedEquipmentIds.includes(item.id);
      if (owned) {
        return {
          ...prev,
          equippedGear: {
            ...prev.equippedGear,
            [item.slot]: item.id,
          },
        };
      }

      const tokenCost = item.costApexTokens ?? 0;
      if (
        prev.gold < item.costGold ||
        prev.gems < item.costGems ||
        (prev.apexTokens ?? 0) < tokenCost
      ) {
        return prev;
      }
      return {
        ...prev,
        gold: prev.gold - item.costGold,
        gems: prev.gems - item.costGems,
        apexTokens: (prev.apexTokens ?? 0) - tokenCost,
        ownedEquipmentIds: [...prev.ownedEquipmentIds, item.id],
        equippedGear: {
          ...prev.equippedGear,
          [item.slot]: item.id,
        },
      };
    });
  };

  const handleGiftToStandardSave = (amount: number): number | null => {
    if (accountMode !== 'dev' || !isDevAuthorized) return null;
    const clean = Math.max(1, Math.floor(amount));
    if ((progress.apexTokens ?? 0) < clean) return null;
    const newStandardBalance = giftApexTokensToStandardSave(clean);
    setProgress((prev) => ({
      ...prev,
      apexTokens: Math.max(0, (prev.apexTokens ?? 0) - clean),
    }));
    return newStandardBalance;
  };

  const handleMintGiftCodeSuccess = (amount: number) => {
    if (accountMode !== 'dev' || !isDevAuthorized) return;
    setProgress((prev) => ({
      ...prev,
      apexTokens: Math.max(0, (prev.apexTokens ?? 0) - amount),
    }));
  };

  const handleClaimGiftTokens = (amount: number) => {
    const clean = Math.max(1, Math.floor(amount));
    setProgress((prev) => ({
      ...prev,
      apexTokens: (prev.apexTokens ?? 0) + clean,
    }));
  };

  const handleBuyGamepass = (pass: GamepassDefinition) => {
    setProgress((prev) => {
      const tokens = prev.apexTokens ?? 0;
      const owned = prev.ownedPassIds ?? [];
      if (owned.includes(pass.id) || tokens < pass.costApexTokens) return prev;
      return {
        ...prev,
        apexTokens: tokens - pass.costApexTokens,
        ownedPassIds: [...owned, pass.id],
        unlockedSlots: pass.id === 'pass_full_hotbar' ? 6 : prev.unlockedSlots,
      };
    });
  };

  const handleBuyApexBundle = (bundle: ApexBundleDefinition): string | null => {
    if ((progress.apexTokens ?? 0) < bundle.costApexTokens) return null;

    if (bundle.id === 'pack_gold_mega') {
      setProgress((prev) => {
        if ((prev.apexTokens ?? 0) < bundle.costApexTokens) return prev;
        return {
          ...prev,
          apexTokens: (prev.apexTokens ?? 0) - bundle.costApexTokens,
          gold: prev.gold + 50_000,
        };
      });
      return 'Credited +50,000 Gold to your account!';
    }

    if (bundle.id === 'pack_gems_mega') {
      setProgress((prev) => {
        if ((prev.apexTokens ?? 0) < bundle.costApexTokens) return prev;
        return {
          ...prev,
          apexTokens: (prev.apexTokens ?? 0) - bundle.costApexTokens,
          gems: prev.gems + 250,
        };
      });
      return 'Credited +250 Gems to your account!';
    }

    if (bundle.id === 'pack_luck_elixir') {
      setProgress((prev) => {
        if ((prev.apexTokens ?? 0) < bundle.costApexTokens) return prev;
        return {
          ...prev,
          apexTokens: (prev.apexTokens ?? 0) - bundle.costApexTokens,
          luckLevel: prev.luckLevel + 5,
        };
      });
      return 'Permanently increased Roll Luck by +5 Levels!';
    }

    return null;
  };

  const handleSwitchAccountMode = (nextMode: AccountMode) => {
    if (nextMode === 'dev' && !isDevAuthorized) return;
    saveProgressForMode(accountMode, progress);
    saveActiveAccountMode(nextMode);
    const loaded = loadProgressForMode(nextMode);
    setAccountMode(nextMode);
    setProgress(loaded.progress);
    setHasExistingSave(loaded.hasSave);
    engineRef.current?.switchScene('wizard_tower');
  };

  const handleAuthorizeDev = async (secret: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const resp = await fetch('/api/dev-auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.authorized) {
        return { ok: false, error: data?.error ?? 'Invalid secret.' };
      }
      setIsDevAuthorized(true);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Failed to reach authentication server.' };
    }
  };

  const handleLogoutDev = async () => {
    try {
      await fetch('/api/dev-auth/logout', { method: 'POST' });
    } catch {
      // ignore network failure
    }
    setIsDevAuthorized(false);
    if (accountMode === 'dev') {
      handleSwitchAccountMode('standard');
    }
  };

  const handleRefillDevKit = () => {
    if (accountMode !== 'dev' || !isDevAuthorized) return;
    const maxed = createDevProgress();
    setProgress(maxed);
  };

  const handleClaimQuest = (questId: string) => {
    const quest = QUEST_CATALOG.find((q) => q.id === questId);
    if (!quest) return;
    setProgress((prev) => {
      const status = evaluateQuest(quest, prev);
      if (!status.claimable) return prev;
      return {
        ...prev,
        gold: prev.gold + quest.rewardGold,
        gems: prev.gems + quest.rewardGems,
        claimedQuestIds: [...(prev.claimedQuestIds ?? []), quest.id],
      };
    });
  };

  const handleSelectHubWorld = (areaId: ArenaAreaId) => {
    setProgress((prev) => {
      if (!isAreaUnlocked(areaId, prev)) return prev;
      return {
        ...prev,
        selectedHubWorld: areaId,
      };
    });
  };

  const handleSelectPlotSlot = (slotIndex: number) => {
    const clean = Math.max(0, Math.min(5, Math.floor(slotIndex)));
    setProgress((prev) => ({
      ...prev,
      assignedPlotSlot: clean,
    }));
  };

  const handleChangeVisitPolicy = (policy: 'friends' | 'public' | 'private') => {
    setProgress((prev) => ({
      ...prev,
      plotVisitPolicy: policy,
    }));
  };

  const handleResetSave = () => {
    const fresh = resetProgressForMode(accountMode);
    setProgress(fresh);
    setHasExistingSave(false);
    engineRef.current?.switchScene('wizard_tower');
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950">
      {/* Isolated WebGL Canvas Container */}
      <div ref={canvasMountRef} className="fixed inset-0 h-full w-full" />

      {/* Repaired Save Notice */}
      {saveWarning && !showWelcome && (
        <div className="fixed left-1/2 top-4 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl border-2 border-amber-400 bg-slate-900/95 px-4 py-2 text-xs text-amber-200 shadow-lg">
          <span>{saveWarning}</span>
          <button
            type="button"
            onClick={() => setSaveWarning(null)}
            className="font-bold text-white hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* In-Game Arcane Simulator HUD */}
      {!showWelcome && (
        <GameHUD
          hud={hud}
          progress={progress}
          accountMode={accountMode}
          onSelectSlot={(idx) => engineRef.current?.setActiveSlot(idx)}
          onOpenRoll={() => setActiveModal('roll')}
          onOpenLoadout={(tab) => setActiveModal(tab)}
          onOpenGear={() => setActiveModal('gear')}
          onOpenUpgrades={() => setActiveModal('upgrades')}
          onOpenQuests={() => setActiveModal('quests')}
          onOpenShop={() => setActiveModal('shop')}
          onOpenTokens={() => setActiveModal('tokens')}
          onOpenSettings={() => setActiveModal('settings')}
          onSwitchScene={() => {
            if (hud.sceneId === 'wizard_tower') {
              setActiveModal('travel');
            } else {
              engineRef.current?.switchScene('wizard_tower');
            }
          }}
          onTeleportHubZone={(target) => engineRef.current?.teleportToHubZone(target)}
          onStartMiddleCombat={() => engineRef.current?.startMiddleCombat()}
          onReviveToTower={() => engineRef.current?.reviveToTower()}
          onLockPointer={() => engineRef.current?.requestPointerLock()}
        />
      )}

      {/* Arcane Fantasy Simulator Entry Screen */}
      {showWelcome && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060814]/70 p-4">
          <div className="arcane-panel w-full max-w-lg overflow-hidden rounded-3xl text-center">
            <div className="border-b-[2.5px] border-[#090b1c] bg-gradient-to-r from-[#2e2768] via-[#7654D9] to-[#2b4d8f] px-6 py-5">
              <div className="text-xs font-bold tracking-wider text-[#F2C653] uppercase">
                Apexeal Studios · Arcane Fantasy Simulator
              </div>
              <h1 className="font-display arcane-outline mt-1 text-4xl font-bold tracking-tight text-white">
                SPELLBOUND RNG
              </h1>
            </div>

            <div className="p-6">
              <p className="text-sm leading-relaxed text-slate-200">
                Roll 90 spells across 10 rarities, gear up in your personal sanctum plot, and fight
                waves in the Middle Arena—raising it 1 layer per wave to unlock Forest Village,
                Floating Island Ruins, Space, and Heaven every +50 layers!
              </p>

              <div className="arcane-card mt-5 grid grid-cols-2 gap-2.5 rounded-2xl p-4 text-left text-xs text-slate-200">
                <div>
                  <span className="font-bold text-[#F2C653]">WASD</span> · Move
                </div>
                <div>
                  <span className="font-bold text-[#F2C653]">Mouse</span> · Aim Camera
                </div>
                <div>
                  <span className="font-bold text-[#F2C653]">Click / F</span> · Cast Spell
                </div>
                <div>
                  <span className="font-bold text-[#F2C653]">Space / Shift</span> · Jump / Dash
                </div>
                <div>
                  <span className="font-bold text-[#F2C653]">1–6</span> · Hotbar Slots
                </div>
                <div>
                  <span className="font-bold text-[#F2C653]">R I B G U Q M</span> · Menus
                </div>
              </div>

              <ArcaneButton
                variant="green"
                size="lg"
                className="mt-6 w-full"
                onClick={() => {
                  setShowWelcome(false);
                  engineRef.current?.requestPointerLock();
                }}
              >
                {hasExistingSave ? 'Continue Adventure!' : 'Enter The Wizard Tower!'}
              </ArcaneButton>
            </div>
          </div>
        </div>
      )}

      {/* Arcane Fantasy Modals */}
      {activeModal === 'roll' && (
        <RollStationModal
          progress={progress}
          onClose={() => {
            if (!isRollInProgress) setActiveModal('none');
          }}
          onRollCompleted={handleRollCompleted}
          onPurchaseOffer={handlePurchasePedestalOffer}
          onPurchaseOffers={handlePurchasePedestalOffers}
          onUpgradeStat={handleUpgradeRollStat}
          onRollingChange={setIsRollInProgress}
        />
      )}

      {activeModal === 'loadout' && (
        <LoadoutModal
          progress={progress}
          onClose={() => setActiveModal('none')}
          onEquipSpell={handleEquipSpell}
          onOpenUpgrades={() => setActiveModal('upgrades')}
          onOpenIndex={() => setActiveModal('index')}
        />
      )}

      {activeModal === 'index' && (
        <SpellIndexModal
          progress={progress}
          onClose={() => setActiveModal('none')}
          onEquipSpell={(slot, spellId) => handleEquipSpell(slot, spellId)}
          onOpenInventory={() => setActiveModal('loadout')}
        />
      )}

      {activeModal === 'gear' && (
        <ShopGearModal
          progress={progress}
          onClose={() => setActiveModal('none')}
          onBuyOrEquip={handleBuyOrEquipGear}
        />
      )}

      {activeModal === 'upgrades' && (
        <UpgradesModal
          progress={progress}
          onClose={() => setActiveModal('none')}
          onUnlockSlot={handleUnlockSlot}
          onUpgradeCharacter={handleUpgradeCharacter}
          onUpgradeGem={handleUpgradeGem}
        />
      )}

      {activeModal === 'quests' && (
        <QuestsModal
          progress={progress}
          onClaimQuest={handleClaimQuest}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'shop' && (
        <ApexShopModal
          progress={progress}
          onBuyGamepass={handleBuyGamepass}
          onBuyGear={handleBuyOrEquipGear}
          onBuyBundle={handleBuyApexBundle}
          onOpenGiftModal={() => setActiveModal('tokens')}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'tokens' && (
        <GiftTokensModal
          progress={progress}
          accountMode={isDevAuthorized ? accountMode : 'standard'}
          onGiftToStandardSave={handleGiftToStandardSave}
          onMintGiftCodeSuccess={handleMintGiftCodeSuccess}
          onClaimGiftTokens={handleClaimGiftTokens}
          onOpenShop={() => setActiveModal('shop')}
          onOpenGear={() => setActiveModal('gear')}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'travel' && (
        <TravelModal
          progress={progress}
          currentScene={hud.sceneId}
          onTravel={(areaId) => engineRef.current?.switchScene(areaId)}
          onSelectHubWorld={handleSelectHubWorld}
          onSelectPlotSlot={handleSelectPlotSlot}
          onTeleportHubZone={(target) => engineRef.current?.teleportToHubZone(target)}
          onChangeVisitPolicy={handleChangeVisitPolicy}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          settings={settings}
          accountMode={accountMode}
          isDevAuthorized={isDevAuthorized}
          devToolsEnabled={devToolsEnabled}
          totalRolls={progress.totalRolls}
          totalKills={progress.totalKills}
          highestWave={Math.max(
            progress.highestWaveArea1,
            progress.highestWaveArea2,
            progress.highestWaveArea3,
            progress.highestWaveArea4,
          )}
          onChange={setSettings}
          onAuthorizeDev={handleAuthorizeDev}
          onLogoutDev={handleLogoutDev}
          onSwitchAccountMode={handleSwitchAccountMode}
          onRefillDevKit={handleRefillDevKit}
          onResetSave={handleResetSave}
          onClose={() => setActiveModal('none')}
        />
      )}
    </div>
  );
}
