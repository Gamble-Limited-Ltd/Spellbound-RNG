import { useCallback, useEffect, useRef, useState } from 'react';
import { ApexShopModal } from './components/ApexShopModal';
import { GameHUD } from './components/GameHUD';
import { GiftTokensModal } from './components/GiftTokensModal';
import { LoadoutModal } from './components/LoadoutModal';
import { RollStationModal } from './components/RollStationModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopGearModal } from './components/ShopGearModal';
import { TravelModal } from './components/TravelModal';
import { type ApexTokenRewardType, UpgradesModal } from './components/UpgradesModal';
import { SpellboundGameEngine } from './game/engine';
import type { ApexBundleDefinition, GamepassDefinition } from './shared/apexShop';
import { getSpellsByRarity } from './shared/spells';
import {
  type AccountMode,
  createDevProgress,
  giftApexTokensToStandardSave,
  loadActiveAccountMode,
  loadProgressForMode,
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
  PlayerProgressState,
  SpellDefinition,
} from './shared/types';

const DEFAULT_SETTINGS: GameSettings = {
  mouseSensitivity: 1.0,
  invertY: false,
  cameraFov: 68,
  audioVolume: 0.45,
  muted: false,
};

function loadSavedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem('spellbound_rng_settings');
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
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
  | 'travel'
  | 'shop'
  | 'tokens'
  | 'settings';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SpellboundGameEngine | null>(null);

  const [initialMode] = useState<AccountMode>(() => loadActiveAccountMode());
  const [accountMode, setAccountMode] = useState<AccountMode>(initialMode);
  const [initialLoad] = useState(() => loadProgressForMode(initialMode));
  const [progress, setProgress] = useState<PlayerProgressState>(initialLoad.progress);
  const [hasExistingSave, setHasExistingSave] = useState<boolean>(initialLoad.hasSave);
  const [settings, setSettings] = useState<GameSettings>(loadSavedSettings);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [showWelcome, setShowWelcome] = useState(true);

  const [hud, setHud] = useState<HudSnapshot>({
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
  });

  const handleInteractRef = useRef<(prompt: InteractionPrompt) => void>(() => {});
  const handleRewardRef = useRef<
    (
      goldDelta: number,
      gemDelta: number,
      killDelta: number,
      waveReached?: number,
      areaId?: ArenaAreaId,
    ) => void
  >(() => {});

  handleInteractRef.current = (prompt: InteractionPrompt) => {
    if (prompt.type === 'roll_altar') {
      setActiveModal('roll');
    } else if (prompt.type === 'loadout_tome') {
      setActiveModal('loadout');
    }
  };

  handleRewardRef.current = (goldDelta, gemDelta, killDelta, waveReached, areaId) => {
    setProgress((prev) => ({
      ...prev,
      gold: prev.gold + goldDelta,
      gems: prev.gems + gemDelta,
      totalKills: prev.totalKills + killDelta,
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

    const engine = new SpellboundGameEngine(container, initialLoad.progress, loadSavedSettings(), {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onInteract: (prompt) => handleInteractRef.current(prompt),
      onRewardEarned: (gold, gems, kills, waveReached, areaId) =>
        handleRewardRef.current(gold, gems, kills, waveReached, areaId),
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [initialLoad.progress]);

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

      // Ignore hotkeys when typing in search input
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
    [activeModal, hud.sceneId, showWelcome],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [handleGlobalKey]);

  const handleSpellsRolled = (spells: SpellDefinition[]) => {
    setProgress((prev) => {
      const now = Date.now();
      const newOwned = spells.map((sp, i) => ({
        instanceId: `roll_${now}_${i}_${Math.random().toString(36).slice(2, 7)}`,
        spellId: sp.id,
        obtainedAt: now,
      }));
      const discovered = new Set(prev.discoveredSpellIds);
      for (const sp of spells) discovered.add(sp.id);

      return {
        ...prev,
        ownedSpells: [...prev.ownedSpells, ...newOwned],
        discoveredSpellIds: Array.from(discovered),
        totalRolls: prev.totalRolls + spells.length,
      };
    });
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
    if (accountMode !== 'dev') return null;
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
    if (accountMode !== 'dev') return;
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

  const handleSpendApexTokenShrine = (reward: ApexTokenRewardType) => {
    setProgress((prev) => {
      const tokens = prev.apexTokens ?? 0;
      if (reward === 'gold_pack') {
        if (tokens < 1) return prev;
        return { ...prev, apexTokens: tokens - 1, gold: prev.gold + 25_000 };
      }
      if (reward === 'gem_pack') {
        if (tokens < 1) return prev;
        return { ...prev, apexTokens: tokens - 1, gems: prev.gems + 100 };
      }
      if (reward === 'luck_surge') {
        if (tokens < 2) return prev;
        return { ...prev, apexTokens: tokens - 2, luckLevel: prev.luckLevel + 5 };
      }
      if (reward === 'apex_spell') {
        if (tokens < 5) return prev;
        const apexPool = getSpellsByRarity('Apex');
        const discoveredSet = new Set(prev.discoveredSpellIds);
        const undiscovered = apexPool.filter((s) => !discoveredSet.has(s.id));
        const candidates = undiscovered.length > 0 ? undiscovered : apexPool;
        const chosen = candidates[Math.floor(Math.random() * candidates.length)];
        if (!chosen) return prev;
        discoveredSet.add(chosen.id);
        return {
          ...prev,
          apexTokens: tokens - 5,
          ownedSpells: [
            ...prev.ownedSpells,
            {
              instanceId: `apex_shrine_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              spellId: chosen.id,
              obtainedAt: Date.now(),
            },
          ],
          discoveredSpellIds: Array.from(discoveredSet),
        };
      }
      return prev;
    });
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

  const handleBuyApexBundle = (bundle: ApexBundleDefinition): SpellDefinition[] | string | null => {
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

    const granted: SpellDefinition[] = [];
    if (bundle.id === 'crate_legendary_pack') {
      const pool = [
        ...getSpellsByRarity('Legendary'),
        ...getSpellsByRarity('Mythic'),
        ...getSpellsByRarity('Secret'),
        ...getSpellsByRarity('Godly'),
      ];
      for (let i = 0; i < 3; i++) {
        granted.push(pool[Math.floor(Math.random() * pool.length)]);
      }
    } else if (bundle.id === 'crate_apex_vault') {
      const apexPool = getSpellsByRarity('Apex');
      const primPool = getSpellsByRarity('Primordial');
      const discovered = new Set(progress.discoveredSpellIds);
      const undiscoveredApex = apexPool.filter((s) => !discovered.has(s.id));
      const apexCandidates = undiscoveredApex.length > 0 ? undiscoveredApex : apexPool;
      granted.push(apexCandidates[Math.floor(Math.random() * apexCandidates.length)]);
      granted.push(primPool[Math.floor(Math.random() * primPool.length)]);
      granted.push(primPool[Math.floor(Math.random() * primPool.length)]);
    }

    setProgress((prev) => {
      if ((prev.apexTokens ?? 0) < bundle.costApexTokens) return prev;
      const now = Date.now();
      const discoveredSet = new Set(prev.discoveredSpellIds);
      const addedRecords = granted.map((sp, i) => {
        discoveredSet.add(sp.id);
        return {
          instanceId: `crate_${now}_${i}_${Math.random().toString(36).slice(2, 6)}`,
          spellId: sp.id,
          obtainedAt: now,
        };
      });
      return {
        ...prev,
        apexTokens: (prev.apexTokens ?? 0) - bundle.costApexTokens,
        ownedSpells: [...prev.ownedSpells, ...addedRecords],
        discoveredSpellIds: Array.from(discoveredSet),
      };
    });

    return granted;
  };

  const handleSwitchAccountMode = (nextMode: AccountMode) => {
    saveProgressForMode(accountMode, progress);
    saveActiveAccountMode(nextMode);
    const loaded = loadProgressForMode(nextMode);
    setAccountMode(nextMode);
    setProgress(loaded.progress);
    setHasExistingSave(loaded.hasSave);
    engineRef.current?.switchScene('wizard_tower');
  };

  const handleRefillDevKit = () => {
    if (accountMode !== 'dev') return;
    const maxed = createDevProgress();
    setProgress(maxed);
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

      {/* In-Game Roblox RPG HUD */}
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
          onReviveToTower={() => engineRef.current?.reviveToTower()}
          onLockPointer={() => engineRef.current?.requestPointerLock()}
        />
      )}

      {/* Roblox RPG Title / Entry Card */}
      {showWelcome && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="rbx-panel w-full max-w-lg overflow-hidden rounded-2xl text-center">
            <div className="border-b-[3px] border-[#090d1a] bg-gradient-to-b from-sky-400 to-blue-600 px-6 py-4">
              <div className="text-xs font-bold tracking-wide text-amber-200">
                Apexeal Studios · 3D Fantasy Spell Simulator
              </div>
              <h1 className="rbx-text-outline mt-1 font-display text-4xl font-bold tracking-tight text-white">
                SPELLBOUND RNG
              </h1>
            </div>

            <div className="p-6">
              <p className="text-sm leading-relaxed text-slate-200">
                Roll 90 spells across 10 rarities, equip wizard staffs, hats, robes &amp; relics,
                unlock Gem Shrine blessings, and conquer all 4 world arenas!
              </p>

              <div className="rbx-card mt-5 grid grid-cols-2 gap-2 rounded-xl p-4 text-left text-xs text-slate-200">
                <div>
                  <span className="font-bold text-amber-300">WASD</span> · Move
                </div>
                <div>
                  <span className="font-bold text-amber-300">Mouse</span> · Aim Camera
                </div>
                <div>
                  <span className="font-bold text-amber-300">Click / F</span> · Cast Spell
                </div>
                <div>
                  <span className="font-bold text-amber-300">Space / Shift</span> · Jump / Dash
                </div>
                <div>
                  <span className="font-bold text-amber-300">1–6</span> · Hotbar Slots
                </div>
                <div>
                  <span className="font-bold text-amber-300">R / B / G / U / I / M / K / T</span> · Menus
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (accountMode !== 'standard') {
                    handleSwitchAccountMode('standard');
                  }
                  setShowWelcome(false);
                  engineRef.current?.requestPointerLock();
                }}
                className="rbx-btn rbx-btn-green mt-6 w-full rounded-2xl px-6 py-3.5 font-display text-xl font-bold cursor-pointer"
              >
                <span className="rbx-text-outline">
                  {accountMode === 'standard' && hasExistingSave
                    ? 'Continue Adventure!'
                    : 'Play Standard Save!'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleSwitchAccountMode('dev');
                  setShowWelcome(false);
                  engineRef.current?.requestPointerLock();
                }}
                className="rbx-btn rbx-btn-purple mt-2.5 w-full rounded-2xl px-6 py-2.5 font-display text-sm font-bold cursor-pointer"
              >
                <span className="rbx-text-outline">
                  Play Dev Account (All 90 Spells, Gear &amp; Worlds Unlocked)
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Roblox RPG Modals */}
      {activeModal === 'roll' && (
        <RollStationModal
          progress={progress}
          onClose={() => setActiveModal('none')}
          onSpellsRolled={handleSpellsRolled}
          onUpgradeStat={handleUpgradeRollStat}
        />
      )}

      {(activeModal === 'loadout' || activeModal === 'index') && (
        <LoadoutModal
          key={activeModal}
          progress={progress}
          initialTab={activeModal === 'index' ? 'index' : 'loadout'}
          onClose={() => setActiveModal('none')}
          onEquipSpell={handleEquipSpell}
          onOpenUpgrades={() => setActiveModal('upgrades')}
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
          onSpendApexToken={handleSpendApexTokenShrine}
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
          accountMode={accountMode}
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
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          settings={settings}
          accountMode={accountMode}
          totalRolls={progress.totalRolls}
          totalKills={progress.totalKills}
          highestWave={Math.max(
            progress.highestWaveArea1,
            progress.highestWaveArea2,
            progress.highestWaveArea3,
            progress.highestWaveArea4,
          )}
          onChange={setSettings}
          onSwitchAccountMode={handleSwitchAccountMode}
          onRefillDevKit={handleRefillDevKit}
          onResetSave={handleResetSave}
          onClose={() => setActiveModal('none')}
        />
      )}
    </div>
  );
}
