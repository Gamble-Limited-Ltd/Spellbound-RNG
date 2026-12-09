import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AREA_MAP, getNewlyUnlockedAreaAtLayer, getNextLockedArea, isAreaUnlocked } from '../shared/areas';
import { buildWavePlan, ENEMY_DEFINITIONS } from '../shared/enemies';
import { getEquipmentById } from '../shared/equipment';
import { getSpellById } from '../shared/spells';
import { computeEffectiveStats, computeWizardLevel, getEffectiveRollCount, type ComputedPlayerStats } from '../shared/upgrades';
import {
  ARENA_COMBAT_LIMIT_RADIUS,
  ARENA_DISK_RADIUS,
  buildHubSlotStates,
  canModifyPlotStation,
  clampToRadialHubWalkable,
  describeHubLocationAtPosition,
  getLayerTierInfo,
  getLocalAssignedSlotIndex,
  getPlotSpawnPoint,
  HUB_PLOT_LAYOUTS,
  PLOT_STATION_LAYOUT,
  PLOT_WORLD_PORTAL_COORDS,
  plotLocalToWorld,
  type HubPlotSlotState,
} from '../shared/hubLayout';
import type {
  ArenaAreaId,
  EnemyArchetype,
  GameSettings,
  HudSnapshot,
  InteractionPrompt,
  PlayerProgressState,
  SceneId,
  SpellDefinition,
} from '../shared/types';
import { soundEngine } from './audio';
import { ThirdPersonCameraController } from './camera';
import {
  buildWizardTowerEnvironment,
  type InteractiveZone,
  type PlotSceneObjects,
  type TowerSceneObjects,
} from './environments';
import {
  createEnemyRig,
  createOrbitalBladeMesh,
  createSummonRig,
  createWizardRig,
  disposeSharedModelCaches,
  getPlotSignTexture,
  type EnemyRig,
  type WizardRig,
} from './models';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import { VfxSystem } from './vfx';

interface ActiveEnemy {
  id: string;
  archetype: EnemyArchetype;
  name: string;
  isBoss: boolean;
  isRanged: boolean;
  hp: number;
  maxHp: number;
  damage: number;
  moveSpeed: number;
  attackRange: number;
  attackCooldown: number;
  attackTimer: number;
  radius: number;
  rewardGold: number;
  gemChance: number;
  position: THREE.Vector3;
  knockbackVel: THREE.Vector3;
  burnTimer: number;
  burnDps: number;
  burnTickTimer: number;
  slowTimer: number;
  slowAmount: number;
  stunTimer: number;
  hitFlashTimer: number;
  rig: EnemyRig;
}

interface ActiveSummon {
  id: string;
  mesh: THREE.Group;
  position: THREE.Vector3;
  life: number;
  attackTimer: number;
  attackInterval: number;
  damage: number;
  range: number;
  color: string;
  statusEffect?: SpellDefinition['statusEffect'];
}

interface ActiveOrbitalGroup {
  blades: THREE.Group[];
  life: number;
  angleOffset: number;
  damage: number;
  color: string;
  statusEffect?: SpellDefinition['statusEffect'];
  hitCooldowns: Map<string, number>;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onInteract: (prompt: InteractionPrompt) => void;
  onRewardEarned: (
    goldDelta: number,
    gemDelta: number,
    killDelta: number,
    waveReached?: number,
    areaId?: ArenaAreaId,
    layerDelta?: number,
    unlockedAreaId?: ArenaAreaId,
  ) => void;
}

const _moveVec = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _toTarget = new THREE.Vector3();
const _tmpVec = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

function detectSoftwareGl(): boolean {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class SpellboundGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private textures: ProceduralTextureSet;
  private vfx: VfxSystem;
  private camCtrl: ThirdPersonCameraController;

  private wizard: WizardRig;
  private towerEnv: TowerSceneObjects;

  private sceneId: SceneId = 'wizard_tower';
  private activeCombatArea: ArenaAreaId = 'whispering_glade';
  private localTowerLayer = 0;
  private currentArenaY = 0.16;
  private targetArenaY = 0.16;

  private playerPos = new THREE.Vector3(0, 0, 17.3);
  private playerVelY = 0;
  private isGrounded = true;
  private playerFacingYaw = Math.PI;
  private castAnimTimer = 0;
  private walkTime = 0;
  private hubSlotStates: HubPlotSlotState[] = [];

  private hp = 120;
  private maxHp = 120;
  private shield = 0;
  private maxShield = 120;
  private activeSlot = 0;
  private slotCooldowns = [0, 0, 0, 0, 0, 0];
  private dashCooldown = 0;
  private readonly dashMaxCooldown = 2.6;

  private progress: PlayerProgressState;
  private computedStats: ComputedPlayerStats;
  private settings: GameSettings;
  private isMenuOpen = false;

  // Wave, Enemy, Summon & Orbital state
  private enemies: ActiveEnemy[] = [];
  private summons: ActiveSummon[] = [];
  private orbitals: ActiveOrbitalGroup[] = [];
  private summonIdCounter = 1;
  private enemyIdCounter = 1;
  private bossAttackCounter = 0;
  private wave = 0;
  private waveStatus: 'idle' | 'active' | 'intermission' | 'defeat' = 'idle';
  private intermissionTimer = 0;
  private pendingSpawns: EnemyArchetype[] = [];
  private spawnTimer = 0;
  private hpScaleCurrent = 1;
  private dmgScaleCurrent = 1;
  private rewardScaleCurrent = 1;

  private keys: Record<string, boolean> = {};
  private frameId = 0;
  private lastTime = performance.now();
  private hudAccumulator = 0;
  private elapsed = 0;
  private nearbyPrompt: InteractionPrompt | null = null;
  private disposed = false;

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private envRT: THREE.WebGLRenderTarget;

  constructor(
    container: HTMLElement,
    initialProgress: PlayerProgressState,
    initialSettings: GameSettings,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.progress = initialProgress;
    this.computedStats = computeEffectiveStats(initialProgress);
    this.settings = initialSettings;
    this.callbacks = callbacks;

    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      initialSettings.cameraFov,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      260,
    );

    // 3-Point Warm/Cool Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x334155, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
    this.keyLight.position.set(28, 48, 26);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.left = -64;
    this.keyLight.shadow.camera.right = 64;
    this.keyLight.shadow.camera.top = 64;
    this.keyLight.shadow.camera.bottom = -64;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 150;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    const rimLight = new THREE.DirectionalLight(0x818cf8, 0.45);
    rimLight.position.set(-22, 18, -28);
    this.scene.add(rimLight);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.vfx = new VfxSystem(this.scene);

    this.wizard = createWizardRig();
    this.scene.add(this.wizard.root);

    this.towerEnv = buildWizardTowerEnvironment(this.textures);
    this.scene.add(this.towerEnv.group);
    this.localTowerLayer = initialProgress.towerLayer ?? 0;
    const initTier = getLayerTierInfo(this.localTowerLayer);
    this.currentArenaY = initTier.elevationY;
    this.targetArenaY = initTier.elevationY;
    this.towerEnv.middleArena.deckGroup.position.y = this.currentArenaY;

    this.camCtrl = new ThirdPersonCameraController(
      this.renderer.domElement,
      this.settings,
      () => this.emitHudSnapshot(),
      () => this.handlePrimaryCast(),
    );

    soundEngine.setSettings(initialSettings.audioVolume, initialSettings.muted);
    this.recomputeStats();
    this.switchScene('wizard_tower');

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('wheel', this.handleWheel, { passive: true });
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.lastTime = performance.now();
    this.scheduleNextTick();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  public syncProgress(progress: PlayerProgressState) {
    this.progress = progress;
    this.recomputeStats();
    if (this.activeSlot >= progress.unlockedSlots) {
      this.activeSlot = 0;
    }
    this.emitHudSnapshot();
  }

  public syncSettings(settings: GameSettings) {
    this.settings = settings;
    this.camCtrl.updateSettings(settings);
    this.camera.fov = settings.cameraFov;
    this.camera.updateProjectionMatrix();
    soundEngine.setSettings(settings.audioVolume, settings.muted);
  }

  public setMenuOpen(open: boolean) {
    this.isMenuOpen = open;
    if (open) {
      this.camCtrl.releaseLock();
      this.keys = {};
    }
  }

  public requestPointerLock() {
    if (!this.isMenuOpen) {
      this.camCtrl.requestLock();
    }
  }

  public setActiveSlot(slotIdx: number) {
    if (slotIdx >= 0 && slotIdx < this.progress.unlockedSlots) {
      this.activeSlot = slotIdx;
      this.emitHudSnapshot();
    }
  }

  private recomputeStats() {
    this.computedStats = computeEffectiveStats(this.progress);
    const prevMax = this.maxHp;
    this.maxHp = this.computedStats.maxHp;
    this.maxShield = this.maxHp;
    if (this.maxHp > prevMax) {
      this.hp = Math.min(this.maxHp, this.hp + (this.maxHp - prevMax));
    }
    this.hp = Math.min(this.hp, this.maxHp);

    // Apply equipped Gear visuals to 3D Wizard Rig
    const staff = getEquipmentById(this.progress.equippedGear.staff);
    const hat = getEquipmentById(this.progress.equippedGear.hat);
    const robe = getEquipmentById(this.progress.equippedGear.robe);
    const relic = getEquipmentById(this.progress.equippedGear.relic);

    this.wizard.robeMat.color.set(robe.primaryColor);
    this.wizard.capeMat.color.set(robe.accentColor);
    this.wizard.hatMat.color.set(hat.primaryColor);
    this.wizard.trimMat.color.set(hat.accentColor);
    this.wizard.staffRingMat.color.set(staff.accentColor);

    if (relic.starter) {
      this.wizard.relicHalo.visible = false;
    } else {
      this.wizard.relicHalo.visible = true;
      this.wizard.relicMat.color.set(relic.primaryColor);
      this.wizard.relicMat.emissive.set(relic.primaryColor);
    }

    // Update Wizard Tower circular portal gate visuals based on area unlock progress
    for (const gate of this.towerEnv.portalGates) {
      const unlocked = isAreaUnlocked(gate.areaId, this.progress);
      const coreMat = gate.core.material as THREE.MeshBasicMaterial;
      const floorMat = gate.floorCore.material as THREE.MeshBasicMaterial;
      coreMat.color.setHex(unlocked ? gate.themeColor : 0x1e293b);
      coreMat.opacity = unlocked ? 0.92 : 0.45;
      floorMat.color.setHex(unlocked ? gate.themeColor : 0x1e293b);
      floorMat.opacity = unlocked ? 0.78 : 0.25;
      gate.trimMat.color.setHex(unlocked ? gate.themeColor : 0x475569);
      gate.trimMat.emissive.setHex(unlocked ? gate.themeColor : 0x000000);
      gate.trimMat.emissiveIntensity = unlocked ? 1.15 : 0;
    }

    // Refresh Rising Middle Combat Arena visuals & layer stack
    this.localTowerLayer = this.progress.towerLayer ?? 0;
    this.applyMiddleLayerVisuals(this.localTowerLayer);

    const selected = this.progress.selectedHubWorld ?? 'whispering_glade';
    this.activeCombatArea = isAreaUnlocked(selected, this.progress) ? selected : 'whispering_glade';

    const { level: wizardLevel, towerStage } = computeWizardLevel(this.progress);

    // Build Plot Slot Ownership & Refresh All 6 Personal Plot Visuals
    this.hubSlotStates = buildHubSlotStates(this.progress);
    const activePedestals = getEffectiveRollCount(this.progress);
    const effLuck = this.computedStats.effectiveLuckLevel;

    for (const plot of this.towerEnv.plots) {
      const slotState = this.hubSlotStates[plot.slotIndex];
      const isOwner = Boolean(slotState?.isLocalOwner);

      plot.ownerBeaconGroup.visible = isOwner;
      plot.bridgeStripMat.opacity = isOwner ? 0.88 : 0.32;
      plot.statueHalo.visible = isOwner && towerStage >= 2;
      plot.statueBodyMat.color.setHex(isOwner ? 0xf2c653 : 0x64748b);
      plot.statueCrystalMat.emissiveIntensity = isOwner ? 1.85 : 0.9;

      const entranceTex = getPlotSignTexture(
        isOwner ? `YOUR SANCTUM · SLOT ${plot.layout.slotNumber}` : `SLOT ${plot.layout.slotNumber} · UNCLAIMED`,
        isOwner ? `Owner: You · Lv.${wizardLevel}` : 'Multiplayer Slot Ready',
        plot.layout.accentColor,
        isOwner,
      );
      const entMat = plot.entranceSignMesh.material as THREE.MeshBasicMaterial;
      if (entMat.map !== entranceTex) {
        entMat.map = entranceTex;
        entMat.needsUpdate = true;
      }

      const statueTex = getPlotSignTexture(
        isOwner ? `ARCHMAGE LV.${wizardLevel}` : `SLOT ${plot.layout.slotNumber}`,
        isOwner ? `Your Plot (${plot.layout.compassLabel})` : 'Unclaimed Sanctuary',
        plot.layout.accentColor,
        isOwner,
      );
      const stMat = plot.statueSignMesh.material as THREE.MeshBasicMaterial;
      if (stMat.map !== statueTex) {
        stMat.map = statueTex;
        stMat.needsUpdate = true;
      }

      // Scale owner's Spell-Rolling Station pedestals & arcane rings by upgrades
      const pedLimit = isOwner ? activePedestals : 1;
      plot.altarPedestals.forEach((ped, idx) => {
        ped.visible = idx < pedLimit;
      });
      if (plot.altarRings[1]) plot.altarRings[1].visible = isOwner && effLuck >= 3;
      if (plot.altarRings[2]) plot.altarRings[2].visible = isOwner && effLuck >= 7;
    }

    this.applyHubWorldTheme();
  }

  private applyMiddleLayerVisuals(layer: number) {
    const tierInfo = getLayerTierInfo(layer);
    this.targetArenaY = tierInfo.elevationY;
    this.towerEnv.middleArena.layerColumnInst.count = tierInfo.visualSteps;
    this.towerEnv.middleArena.milestoneCollarInst.count = Math.floor(tierInfo.visualSteps / 5);
    this.towerEnv.middleArena.ascensionCrownGroup.visible = tierInfo.completedFiftyTiers > 0;

    const nextLocked = getNextLockedArea(this.progress);
    const signTex = getPlotSignTexture(
      `MIDDLE ARENA · LAYER ${tierInfo.layer}`,
      nextLocked ? `Next Area (${nextLocked.name}): Layer ${nextLocked.requiredLayer}` : 'All 4 Worlds Unlocked!',
      '#F2C653',
      true,
    );
    const signMat = this.towerEnv.middleArena.pedestalSignMesh.material as THREE.MeshBasicMaterial;
    if (signMat.map !== signTex) {
      signMat.map = signTex;
      signMat.needsUpdate = true;
    }
  }

  private applyHubWorldTheme(overrideArea?: ArenaAreaId) {
    const selected = overrideArea ?? this.progress.selectedHubWorld ?? 'whispering_glade';
    const themeArea: ArenaAreaId = isAreaUnlocked(selected, this.progress)
      ? selected
      : 'whispering_glade';
    const mats = this.towerEnv.hubThemeMaterials;

    if (themeArea === 'whispering_glade') {
      this.scene.background = new THREE.Color(0x101730);
      this.scene.fog = new THREE.FogExp2(0x1b2648, 0.0052);
      this.hemiLight.color.setHex(0xbae6fd);
      this.hemiLight.groundColor.setHex(0x1e293b);
      mats.stoneDeckMat.map = this.textures.stoneFloor;
      mats.stoneDeckMat.color.setHex(0xffffff);
      mats.stoneDeckMat.needsUpdate = true;
      mats.plotTurfMat.map = this.textures.grassFloor;
      mats.plotTurfMat.color.setHex(0xffffff);
      mats.plotTurfMat.needsUpdate = true;
      mats.parapetStoneMat.color.setHex(0x334155);
      mats.lanternMat.color.setHex(0x35b9e8);
      mats.lanternMat.emissive.setHex(0x35b9e8);
      mats.brazierMat.color.setHex(0x45d69a);
      mats.brazierMat.emissive.setHex(0x10b981);
      mats.spireCrystalMat.color.setHex(0x9b6dff);
      mats.spireCrystalMat.emissive.setHex(0x7654d9);
      mats.islandTopMat.color.setHex(0x45d69a);
      mats.islandCrystalMat.color.setHex(0xc084fc);
      mats.islandCrystalMat.emissive.setHex(0xa855f7);
    } else if (themeArea === 'ember_caldera') {
      this.scene.background = new THREE.Color(0x1e3a8a);
      this.scene.fog = new THREE.FogExp2(0x38bdf8, 0.0046);
      this.hemiLight.color.setHex(0xe0f2fe);
      this.hemiLight.groundColor.setHex(0x334155);
      mats.stoneDeckMat.map = this.textures.skyRuinFloor;
      mats.stoneDeckMat.color.setHex(0xe2e8f0);
      mats.stoneDeckMat.needsUpdate = true;
      mats.plotTurfMat.map = this.textures.grassFloor;
      mats.plotTurfMat.color.setHex(0xa7f3d0);
      mats.plotTurfMat.needsUpdate = true;
      mats.parapetStoneMat.color.setHex(0x475569);
      mats.lanternMat.color.setHex(0x38bdf8);
      mats.lanternMat.emissive.setHex(0x0ea5e9);
      mats.brazierMat.color.setHex(0x38bdf8);
      mats.brazierMat.emissive.setHex(0x0284c7);
      mats.spireCrystalMat.color.setHex(0x38bdf8);
      mats.spireCrystalMat.emissive.setHex(0x0284c7);
      mats.islandTopMat.color.setHex(0x94a3b8);
      mats.islandCrystalMat.color.setHex(0x38bdf8);
      mats.islandCrystalMat.emissive.setHex(0x0ea5e9);
    } else if (themeArea === 'stormspire_ruins') {
      this.scene.background = new THREE.Color(0x090b1c);
      this.scene.fog = new THREE.FogExp2(0x1e1b4b, 0.0056);
      this.hemiLight.color.setHex(0xc4b5fd);
      this.hemiLight.groundColor.setHex(0x1e1b4b);
      mats.stoneDeckMat.map = this.textures.spaceFloor;
      mats.stoneDeckMat.color.setHex(0xdbeafe);
      mats.stoneDeckMat.needsUpdate = true;
      mats.plotTurfMat.map = this.textures.astralFloor;
      mats.plotTurfMat.color.setHex(0xc4b5fd);
      mats.plotTurfMat.needsUpdate = true;
      mats.parapetStoneMat.color.setHex(0x1e1b4b);
      mats.lanternMat.color.setHex(0xe879f9);
      mats.lanternMat.emissive.setHex(0xa855f7);
      mats.brazierMat.color.setHex(0x7654d9);
      mats.brazierMat.emissive.setHex(0x9333ea);
      mats.spireCrystalMat.color.setHex(0xe879f9);
      mats.spireCrystalMat.emissive.setHex(0x9333ea);
      mats.islandTopMat.color.setHex(0x312e81);
      mats.islandCrystalMat.color.setHex(0xf17dbb);
      mats.islandCrystalMat.emissive.setHex(0xc026d3);
    } else {
      // Heaven Hub Theme
      this.scene.background = new THREE.Color(0x312e81);
      this.scene.fog = new THREE.FogExp2(0xfde68a, 0.0044);
      this.hemiLight.color.setHex(0xfef3c7);
      this.hemiLight.groundColor.setHex(0x475569);
      mats.stoneDeckMat.map = this.textures.heavenFloor;
      mats.stoneDeckMat.color.setHex(0xffffff);
      mats.stoneDeckMat.needsUpdate = true;
      mats.plotTurfMat.map = this.textures.grassFloor;
      mats.plotTurfMat.color.setHex(0xfef08a);
      mats.plotTurfMat.needsUpdate = true;
      mats.parapetStoneMat.color.setHex(0xe2e8f0);
      mats.lanternMat.color.setHex(0xf2c653);
      mats.lanternMat.emissive.setHex(0xf59e0b);
      mats.brazierMat.color.setHex(0xfef08a);
      mats.brazierMat.emissive.setHex(0xf2c653);
      mats.spireCrystalMat.color.setHex(0xf2c653);
      mats.spireCrystalMat.emissive.setHex(0xf59e0b);
      mats.islandTopMat.color.setHex(0xfef3c7);
      mats.islandCrystalMat.color.setHex(0xf2c653);
      mats.islandCrystalMat.emissive.setHex(0xf59e0b);
    }
  }

  private isArenaScene(): boolean {
    return this.sceneId !== 'wizard_tower';
  }

  public getPreferredCombatArea(): ArenaAreaId {
    const selected = this.progress.selectedHubWorld ?? 'whispering_glade';
    return isAreaUnlocked(selected, this.progress) ? selected : 'whispering_glade';
  }

  public switchScene(target: SceneId) {
    if (target !== 'wizard_tower' && !isAreaUnlocked(target, this.progress)) {
      return;
    }

    this.sceneId = target;
    this.clearEnemies();
    this.clearSummonsAndOrbitals();
    this.vfx.clearAllActive();
    this.shield = 0;
    this.hp = this.maxHp;

    const barrierMat = this.towerEnv.middleArena.barrierMesh.material as THREE.MeshBasicMaterial;

    if (target === 'wizard_tower') {
      this.applyHubWorldTheme();
      this.playerPos.set(0, 0, 17.3);
      this.camCtrl.yaw = 0;
      this.wave = 0;
      this.waveStatus = 'idle';
      barrierMat.opacity = 0.14;
    } else {
      this.activeCombatArea = target;
      this.applyHubWorldTheme(target);
      const area = AREA_MAP[target];
      barrierMat.color.set(area.themeColor);
      barrierMat.opacity = 0.42;

      this.playerPos.set(0, this.currentArenaY, 7.6);
      this.camCtrl.yaw = 0;
      const startWaveNum = (this.localTowerLayer ?? 0) + 1;
      this.startWave(startWaveNum);
    }

    this.playerVelY = 0;
    this.isGrounded = true;
    this.wizard.root.position.copy(this.playerPos);
    this.camCtrl.update(this.camera, this.playerPos, 0.016, true);
    this.emitHudSnapshot();
  }

  public startMiddleCombat(areaOverride?: ArenaAreaId) {
    const targetArea =
      areaOverride && isAreaUnlocked(areaOverride, this.progress)
        ? areaOverride
        : this.getPreferredCombatArea();
    this.switchScene(targetArea);
  }

  public teleportToHubZone(target: 'center' | 'own_plot' | number) {
    if (this.sceneId !== 'wizard_tower') {
      this.switchScene('wizard_tower');
    }
    if (target === 'center') {
      this.playerPos.set(0, this.currentArenaY, 7.2);
      this.camCtrl.yaw = 0;
    } else {
      const slotIdx =
        target === 'own_plot'
          ? getLocalAssignedSlotIndex(this.progress)
          : Math.max(0, Math.min(5, Math.floor(target)));
      const pt = getPlotSpawnPoint(slotIdx);
      this.playerPos.set(pt.x, 0, pt.z);
      this.camCtrl.yaw = pt.yaw;
    }
    this.playerVelY = 0;
    this.isGrounded = true;
    this.wizard.root.position.copy(this.playerPos);
    this.camCtrl.update(this.camera, this.playerPos, 0.016, true);
    this.emitHudSnapshot();
  }

  private startWave(waveNum: number) {
    if (this.sceneId === 'wizard_tower') return;
    this.wave = waveNum;
    this.waveStatus = 'active';

    const plan = buildWavePlan(this.sceneId, waveNum);
    this.hpScaleCurrent = plan.hpScale;
    this.dmgScaleCurrent = plan.damageScale;
    this.rewardScaleCurrent = plan.rewardScale;
    this.pendingSpawns = [];
    for (const entry of plan.entries) {
      for (let i = 0; i < entry.count; i++) {
        this.pendingSpawns.push(entry.archetype);
      }
    }
    this.spawnTimer = 0.38;
    this.vfx.spawnFloatingText(
      this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0)),
      plan.isBossWave ? `BOSS WAVE ${waveNum}!` : `Layer ${this.localTowerLayer} · Wave ${waveNum}`,
      plan.isBossWave ? '#F2C653' : '#35B9E8',
      true,
    );
    this.emitHudSnapshot();
  }

  private spawnEnemy(archetype: EnemyArchetype) {
    const def = ENEMY_DEFINITIONS[archetype];
    const rig = createEnemyRig(archetype);
    const spawns = this.towerEnv.middleArena.spawnPoints;
    const sp = spawns[Math.floor(Math.random() * spawns.length)];
    const jitterX = (Math.random() - 0.5) * 2.4;
    const jitterZ = (Math.random() - 0.5) * 2.4;

    const enemy: ActiveEnemy = {
      id: `enemy_${this.enemyIdCounter++}`,
      archetype,
      name: def.name,
      isBoss: def.isBoss,
      isRanged: def.isRanged,
      hp: Math.round(def.baseHp * this.hpScaleCurrent),
      maxHp: Math.round(def.baseHp * this.hpScaleCurrent),
      damage: Math.round(def.baseDamage * this.dmgScaleCurrent),
      moveSpeed: def.moveSpeed,
      attackRange: def.attackRange,
      attackCooldown: def.attackCooldown,
      attackTimer: 0.8 + Math.random() * 0.5,
      radius: def.radius,
      rewardGold: Math.round(def.rewardGold * this.rewardScaleCurrent),
      gemChance: def.gemChance,
      position: new THREE.Vector3(sp.x + jitterX, this.currentArenaY, sp.z + jitterZ),
      knockbackVel: new THREE.Vector3(),
      burnTimer: 0,
      burnDps: 0,
      burnTickTimer: 0,
      slowTimer: 0,
      slowAmount: 0,
      stunTimer: 0,
      hitFlashTimer: 0,
      rig,
    };

    rig.root.position.copy(enemy.position);
    this.scene.add(rig.root);
    this.enemies.push(enemy);
  }

  private disposeObject3D(root: THREE.Object3D) {
    this.scene.remove(root);
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
        else m.material?.dispose();
      }
    });
  }

  private clearEnemies() {
    for (const e of this.enemies) {
      this.disposeObject3D(e.rig.root);
    }
    this.enemies = [];
    this.pendingSpawns = [];
  }

  private clearSummonsAndOrbitals() {
    for (const s of this.summons) {
      this.disposeObject3D(s.mesh);
    }
    this.summons = [];

    for (const grp of this.orbitals) {
      for (const b of grp.blades) {
        this.disposeObject3D(b);
      }
    }
    this.orbitals = [];
  }

  private handleResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.isMenuOpen) return;
    const slots = this.progress.unlockedSlots;
    if (slots <= 1) return;
    const dir = e.deltaY > 0 ? 1 : -1;
    this.activeSlot = (this.activeSlot + dir + slots) % slots;
    this.emitHudSnapshot();
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
    if (this.isMenuOpen) return;

    if (e.code === 'Digit1') this.setActiveSlot(0);
    if (e.code === 'Digit2') this.setActiveSlot(1);
    if (e.code === 'Digit3') this.setActiveSlot(2);
    if (e.code === 'Digit4') this.setActiveSlot(3);
    if (e.code === 'Digit5') this.setActiveSlot(4);
    if (e.code === 'Digit6') this.setActiveSlot(5);

    if (e.code === 'KeyF') {
      this.handlePrimaryCast();
    }

    if (e.code === 'KeyE' && this.nearbyPrompt) {
      const portalMap: Partial<Record<InteractionPrompt['type'], ArenaAreaId>> = {
        portal_area1: 'whispering_glade',
        portal_area2: 'ember_caldera',
        portal_area3: 'stormspire_ruins',
        portal_area4: 'astral_abyss',
      };
      const targetArea = portalMap[this.nearbyPrompt.type];
      if (targetArea) {
        if (isAreaUnlocked(targetArea, this.progress)) {
          this.switchScene(targetArea);
        } else {
          const areaDef = AREA_MAP[targetArea];
          this.vfx.spawnFloatingText(
            this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0)),
            `Locked: ${areaDef.unlockRequirementText}`,
            '#f87171',
            true,
          );
        }
      } else if (this.nearbyPrompt.type === 'arena_challenge') {
        this.startMiddleCombat();
      } else if (this.nearbyPrompt.type === 'portal_tower') {
        this.switchScene('wizard_tower');
      } else {
        if (
          this.nearbyPrompt.ownerSlotIndex !== undefined &&
          this.nearbyPrompt.type !== 'training_dummy'
        ) {
          const slotState = this.hubSlotStates[this.nearbyPrompt.ownerSlotIndex];
          const guard = canModifyPlotStation(slotState);
          if (!guard.allowed) {
            this.vfx.spawnFloatingText(
              this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0)),
              guard.reason ?? 'Owner Only Station',
              '#f87171',
              true,
            );
            return;
          }
        }
        this.callbacks.onInteract(this.nearbyPrompt);
      }
    }

    if (e.code === 'Space' && this.isGrounded) {
      this.playerVelY = 9.2;
      this.isGrounded = false;
    }

    if (e.code === 'ShiftLeft' && this.dashCooldown <= 0) {
      this.performDash();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private performDash() {
    this.dashCooldown = this.dashMaxCooldown;
    this.camCtrl.getForwardFlat(_fwd);
    this.camCtrl.getRightFlat(_right);
    _moveVec.set(0, 0, 0);
    if (this.keys['KeyW']) _moveVec.add(_fwd);
    if (this.keys['KeyS']) _moveVec.sub(_fwd);
    if (this.keys['KeyD']) _moveVec.add(_right);
    if (this.keys['KeyA']) _moveVec.sub(_right);
    if (_moveVec.lengthSq() < 0.01) _moveVec.copy(_fwd);
    _moveVec.normalize();

    this.playerPos.addScaledVector(_moveVec, 6.2);
    this.clampPlayerToArena();
    this.vfx.spawnBurst(this.playerPos.clone().add(new THREE.Vector3(0, 1, 0)), '#38bdf8', 10, 5);
    soundEngine.playDash();
    this.emitHudSnapshot();
  }

  private getActiveSpell(): SpellDefinition | null {
    const id = this.progress.equippedSpellIds[this.activeSlot];
    if (!id) return null;
    return getSpellById(id);
  }

  private getDamageMultiplier(): number {
    return this.computedStats.damageMultiplier;
  }

  public handlePrimaryCast() {
    if (this.isMenuOpen || this.waveStatus === 'defeat') return;
    const spell = this.getActiveSpell();
    if (!spell) return;
    if (this.slotCooldowns[this.activeSlot] > 0) return;

    this.slotCooldowns[this.activeSlot] = spell.cooldown * this.computedStats.cooldownMultiplier;
    this.castAnimTimer = 0.28;

    // Face camera direction on cast
    this.playerFacingYaw = this.camCtrl.yaw + Math.PI;
    soundEngine.playCast(spell.rarity);

    const dmg = Math.round(spell.baseDamage * this.getDamageMultiplier());
    const staffPos = new THREE.Vector3();
    this.wizard.staffOrb.getWorldPosition(staffPos);
    const groundY = this.getGroundHeightAtPlayer();
    this.vfx.spawnCastFlare(staffPos, spell.primaryColor, groundY);

    // Collect raycast targets (enemies or any plot training dummy in Hub)
    const rayTargets: THREE.Object3D[] = [];
    if (this.isArenaScene()) {
      for (const e of this.enemies) rayTargets.push(e.rig.body);
    } else {
      for (const plot of this.towerEnv.plots) {
        rayTargets.push(plot.dummyBody);
      }
    }

    const aimPoint = this.camCtrl.computeAimPoint(this.camera, rayTargets, spell.range, groundY);

    if (spell.castType === 'projectile') {
      const dir = aimPoint.clone().sub(staffPos).normalize();
      this.vfx.spawnProjectile({
        origin: staffPos,
        direction: dir,
        speed: spell.projectileSpeed ?? 36,
        range: spell.range,
        damage: dmg,
        aoeRadius: spell.aoeRadius ?? 0,
        colorHex: spell.primaryColor,
        isEnemy: false,
        scale: spell.aoeRadius ? 1.35 : 1.0,
        bounces: spell.bounces ?? 0,
        statusEffect: spell.statusEffect,
      });
    } else if (spell.castType === 'volley') {
      const count = spell.projectileCount ?? 3;
      const spread = spell.spreadAngle ?? 0.3;
      const baseDir = aimPoint.clone().sub(staffPos).normalize();
      for (let i = 0; i < count; i++) {
        const frac = count === 1 ? 0 : i / (count - 1) - 0.5;
        const angle = frac * spread;
        const dir = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
        this.vfx.spawnProjectile({
          origin: staffPos,
          direction: dir,
          speed: spell.projectileSpeed ?? 36,
          range: spell.range,
          damage: dmg,
          aoeRadius: spell.aoeRadius ?? 0,
          colorHex: spell.primaryColor,
          isEnemy: false,
          scale: 0.95,
          bounces: spell.bounces ?? 0,
          statusEffect: spell.statusEffect,
        });
      }
    } else if (spell.castType === 'boomerang') {
      const dir = aimPoint.clone().sub(staffPos).normalize();
      this.vfx.spawnProjectile({
        origin: staffPos,
        direction: dir,
        speed: spell.projectileSpeed ?? 30,
        range: spell.range,
        damage: dmg,
        aoeRadius: 0,
        colorHex: spell.primaryColor,
        isEnemy: false,
        scale: 1.25,
        isBoomerang: true,
        statusEffect: spell.statusEffect,
      });
    } else if (spell.castType === 'orbit') {
      this.spawnOrbitalGroup(spell, dmg);
      if (spell.shieldAmount) {
        const shAmt = Math.round(spell.shieldAmount * this.getDamageMultiplier());
        this.shield = Math.min(this.maxShield, this.shield + shAmt);
        this.vfx.spawnFloatingText(this.playerPos, `+${shAmt} Shield`, '#fde047', false);
      }
    } else if (spell.castType === 'summon' && spell.summonProfile) {
      this.spawnSummon(spell);
      if (spell.healAmount) {
        const hAmt = Math.round(spell.healAmount * this.getDamageMultiplier());
        this.hp = Math.min(this.maxHp, this.hp + hAmt);
        this.vfx.spawnFloatingText(this.playerPos, `+${hAmt}`, '#34d399', true);
      }
      if (spell.shieldAmount) {
        const shAmt = Math.round(spell.shieldAmount * this.getDamageMultiplier());
        this.shield = Math.min(this.maxShield, this.shield + shAmt);
        this.vfx.spawnFloatingText(this.playerPos, `+${shAmt} Shield`, '#fde047', false);
      }
      if (spell.orbitCount) {
        this.spawnOrbitalGroup(spell, dmg);
      }
    } else if (spell.castType === 'vortex') {
      const targetGround = new THREE.Vector3(aimPoint.x, groundY, aimPoint.z);
      const pullRad = spell.pullRadius ?? 10;
      const dmgRad = spell.aoeRadius ?? 8;
      this.vfx.spawnRing(targetGround, pullRad, spell.secondaryColor, 0.55, true);
      this.vfx.spawnRing(targetGround, dmgRad, spell.primaryColor, 0.5, false);
      this.vfx.spawnBurst(targetGround.clone().add(new THREE.Vector3(0, 1.0, 0)), spell.primaryColor, 24, 10);
      this.applyVortexPull(targetGround, pullRad);
      this.applyAoeDamage(targetGround, dmgRad, dmg, spell);
      if (spell.healAmount) {
        const hAmt = Math.round(spell.healAmount * this.getDamageMultiplier());
        this.hp = Math.min(this.maxHp, this.hp + hAmt);
        this.vfx.spawnFloatingText(this.playerPos, `+${hAmt}`, '#34d399', true);
      }
    } else if (spell.castType === 'heal') {
      const healAmt = Math.round((spell.healAmount ?? 35) * this.getDamageMultiplier());
      this.hp = Math.min(this.maxHp, this.hp + healAmt);
      this.vfx.spawnFloatingText(this.playerPos, `+${healAmt}`, '#34d399', true);
      this.vfx.spawnRing(this.playerPos, spell.aoeRadius ?? 4.5, spell.primaryColor, 0.55);
      soundEngine.playHeal();
      if (spell.shieldAmount) {
        const shAmt = Math.round(spell.shieldAmount * this.getDamageMultiplier());
        this.shield = Math.min(this.maxShield, this.shield + shAmt);
        this.vfx.spawnFloatingText(this.playerPos, `+${shAmt} Shield`, '#fde047', false);
      }
      if (dmg > 0 && spell.aoeRadius) {
        this.applyAoeDamage(this.playerPos, spell.aoeRadius, dmg, spell);
      }
    } else if (spell.castType === 'shield') {
      const shAmt = Math.round((spell.shieldAmount ?? 50) * this.getDamageMultiplier());
      this.shield = Math.min(this.maxShield, this.shield + shAmt);
      this.vfx.spawnFloatingText(this.playerPos, `+${shAmt} Shield`, '#fde047', true);
      this.vfx.spawnRing(this.playerPos, spell.aoeRadius ?? 3.5, spell.primaryColor, 0.5);
      soundEngine.playShield();
      if (dmg > 0 && spell.aoeRadius) {
        this.applyAoeDamage(this.playerPos, spell.aoeRadius, dmg, spell);
      }
    } else if (spell.castType === 'dash') {
      this.camCtrl.getForwardFlat(_fwd);
      this.playerPos.addScaledVector(_fwd, spell.dashDistance ?? 9);
      this.clampPlayerToArena();
      if (spell.pullRadius) {
        this.vfx.spawnRing(this.playerPos, spell.pullRadius, spell.secondaryColor, 0.45, true);
        this.applyVortexPull(this.playerPos, spell.pullRadius);
      }
      this.vfx.spawnRing(this.playerPos, spell.aoeRadius ?? 3.5, spell.primaryColor, 0.4);
      this.vfx.spawnBurst(this.playerPos, spell.primaryColor, 16, 8);
      soundEngine.playDash();
      this.applyAoeDamage(this.playerPos, spell.aoeRadius ?? 3.5, dmg, spell);
    } else if (spell.castType === 'aoe' || spell.castType === 'nova') {
      const rad = spell.aoeRadius ?? 7.5;
      this.vfx.spawnRing(this.playerPos, rad, spell.primaryColor, 0.6);
      this.vfx.spawnBurst(this.playerPos.clone().add(new THREE.Vector3(0, 1.2, 0)), spell.secondaryColor, 22, 11);
      if (spell.shieldAmount) {
        const shAmt = Math.round(spell.shieldAmount * this.getDamageMultiplier());
        this.shield = Math.min(this.maxShield, this.shield + shAmt);
        this.vfx.spawnFloatingText(this.playerPos, `+${shAmt} Shield`, '#fde047', false);
      }
      this.applyAoeDamage(this.playerPos, rad, dmg, spell);
      if (spell.chainCount) {
        this.applyChainLightning(this.playerPos, Math.round(dmg * 0.45), spell.chainCount, spell);
      }
    } else if (spell.castType === 'meteor') {
      const targetGround = new THREE.Vector3(aimPoint.x, groundY, aimPoint.z);
      const rad = spell.aoeRadius ?? 7.0;
      this.vfx.spawnBeam(
        targetGround.clone().add(new THREE.Vector3(0, 18, 0)),
        targetGround,
        spell.secondaryColor,
      );
      this.vfx.spawnRing(targetGround, rad, spell.primaryColor, 0.65);
      this.vfx.spawnBurst(targetGround.clone().add(new THREE.Vector3(0, 0.8, 0)), spell.primaryColor, 26, 12);
      this.applyAoeDamage(targetGround, rad, dmg, spell);
    } else if (spell.castType === 'chain') {
      this.applyChainLightning(staffPos, dmg, spell.chainCount ?? 4, spell, aimPoint);
    }

    this.emitHudSnapshot();
  }

  private applyVortexPull(center: THREE.Vector3, pullRadius: number) {
    if (!this.isArenaScene()) return;
    for (const enemy of this.enemies) {
      const dist = enemy.position.distanceTo(center);
      if (dist <= pullRadius && dist > 1.2) {
        _toTarget.subVectors(center, enemy.position);
        _toTarget.y = 0;
        _toTarget.normalize();
        const pullStep = Math.min(dist - 1.0, pullRadius * 0.62);
        enemy.position.addScaledVector(_toTarget, pullStep);
      }
    }
  }

  private spawnOrbitalGroup(spell: SpellDefinition, dmg: number) {
    const count = spell.orbitCount ?? 3;
    const blades: THREE.Group[] = [];
    for (let i = 0; i < count; i++) {
      const mesh = createOrbitalBladeMesh(spell.primaryColor, spell.secondaryColor);
      this.scene.add(mesh);
      blades.push(mesh);
    }
    this.orbitals.push({
      blades,
      life: spell.orbitDuration ?? 7.0,
      angleOffset: 0,
      damage: dmg,
      color: spell.primaryColor,
      statusEffect: spell.statusEffect,
      hitCooldowns: new Map(),
    });
  }

  private spawnSummon(spell: SpellDefinition) {
    if (!spell.summonProfile) return;
    // Cap active summons at 3 to preserve frame rate & clarity
    if (this.summons.length >= 3) {
      const oldest = this.summons.shift()!;
      this.disposeObject3D(oldest.mesh);
    }
    const prof = spell.summonProfile;
    const mesh = createSummonRig(prof.color, prof.accentColor);
    const spawnPos = this.playerPos.clone().add(new THREE.Vector3(1.8, 2.1, 0));
    mesh.position.copy(spawnPos);
    this.scene.add(mesh);
    this.summons.push({
      id: `summon_${this.summonIdCounter++}`,
      mesh,
      position: spawnPos,
      life: prof.duration,
      attackTimer: 0.35,
      attackInterval: prof.attackInterval,
      damage: Math.round(prof.attackDamage * this.getDamageMultiplier()),
      range: prof.range,
      color: prof.color,
      statusEffect: spell.statusEffect,
    });
    this.vfx.spawnFloatingText(spawnPos, prof.name, prof.color, false);
  }

  private applyAoeDamage(center: THREE.Vector3, radius: number, dmg: number, spell: SpellDefinition) {
    if (this.sceneId === 'wizard_tower') {
      for (const plot of this.towerEnv.plots) {
        if (center.distanceTo(plot.dummyPosition) <= radius + 1.2) {
          this.hitTrainingDummy(plot, dmg, spell.primaryColor);
        }
      }
      return;
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      const dist = enemy.position.distanceTo(center);
      if (dist <= radius + enemy.radius) {
        this.damageEnemy(enemy, dmg, spell, center);
      }
    }
  }

  private applyChainLightning(
    origin: THREE.Vector3,
    dmg: number,
    maxJumps: number,
    spell: SpellDefinition,
    aimPoint?: THREE.Vector3,
  ) {
    if (this.sceneId === 'wizard_tower') {
      let nearestPlot: PlotSceneObjects | null = null;
      let nearestDist = spell.range + 2;
      for (const plot of this.towerEnv.plots) {
        const d = origin.distanceTo(plot.dummyPosition);
        if (d <= nearestDist) {
          nearestDist = d;
          nearestPlot = plot;
        }
      }
      if (nearestPlot) {
        const dummyTop = nearestPlot.dummyPosition.clone().add(new THREE.Vector3(0, 1.4, 0));
        this.vfx.spawnBeam(origin, dummyTop, spell.primaryColor);
        this.hitTrainingDummy(nearestPlot, dmg, spell.primaryColor);
      }
      return;
    }

    if (this.enemies.length === 0) return;

    const hitSet = new Set<string>();
    let currentOrigin = origin.clone();
    const searchRef = aimPoint ?? origin;

    // First target closest to aimPoint (within spell range of player)
    let firstTarget: ActiveEnemy | null = null;
    let bestScore = Infinity;
    for (const e of this.enemies) {
      if (e.position.distanceTo(this.playerPos) > spell.range) continue;
      const score = e.position.distanceTo(searchRef);
      if (score < bestScore) {
        bestScore = score;
        firstTarget = e;
      }
    }
    if (!firstTarget) return;

    let current: ActiveEnemy | null = firstTarget;
    for (let j = 0; j < maxJumps && current; j++) {
      hitSet.add(current.id);
      const targetPoint = current.position.clone().add(new THREE.Vector3(0, 1.1, 0));
      this.vfx.spawnBeam(currentOrigin, targetPoint, spell.primaryColor);
      const jumpDmg = Math.round(dmg * Math.pow(0.84, j));
      this.damageEnemy(current, jumpDmg, spell, currentOrigin);
      currentOrigin = targetPoint;

      // Find next nearest unhit enemy
      let nextEnemy: ActiveEnemy | null = null;
      let nextDist = 11.5;
      for (const candidate of this.enemies) {
        if (hitSet.has(candidate.id) || candidate.hp <= 0) continue;
        const d = candidate.position.distanceTo(current.position);
        if (d < nextDist) {
          nextDist = d;
          nextEnemy = candidate;
        }
      }
      current = nextEnemy;
    }
  }

  private hitTrainingDummy(plot: PlotSceneObjects, dmg: number, color: string) {
    plot.dummyWobble = 0.45;
    this.vfx.spawnFloatingText(plot.dummyPosition, `${dmg}`, color, dmg >= 90);
    this.vfx.spawnBurst(
      plot.dummyPosition.clone().add(new THREE.Vector3(0, 1.5, 0)),
      color,
      8,
      5,
    );
    soundEngine.playHit(dmg >= 90);
  }

  private damageEnemy(
    enemy: ActiveEnemy,
    rawDmg: number,
    spell: SpellDefinition | null,
    impactOrigin: THREE.Vector3,
  ) {
    const isCrit = Math.random() < this.computedStats.critChance;
    const finalDmg = isCrit ? Math.round(rawDmg * 1.55) : rawDmg;
    enemy.hp -= finalDmg;
    enemy.hitFlashTimer = 0.12;

    this.vfx.spawnFloatingText(
      enemy.position,
      isCrit ? `${finalDmg}!` : `${finalDmg}`,
      isCrit ? '#fde047' : spell?.primaryColor ?? '#ffffff',
      isCrit,
    );
    soundEngine.playHit(isCrit);

    if (spell?.statusEffect) {
      const se = spell.statusEffect;
      if (se.type === 'burn') {
        enemy.burnTimer = se.duration;
        enemy.burnDps = se.magnitude * this.getDamageMultiplier();
      } else if (se.type === 'slow') {
        enemy.slowTimer = se.duration;
        enemy.slowAmount = se.magnitude;
      } else if (se.type === 'stun') {
        enemy.stunTimer = Math.max(enemy.stunTimer, se.duration);
      } else if (se.type === 'knockback') {
        _toTarget.subVectors(enemy.position, impactOrigin);
        _toTarget.y = 0;
        if (_toTarget.lengthSq() > 0.001) {
          _toTarget.normalize().multiplyScalar(se.magnitude);
          enemy.knockbackVel.copy(_toTarget);
        }
      }
    }

    if (enemy.hp <= 0) {
      this.handleEnemyKilled(enemy);
    }
  }

  private handleEnemyKilled(enemy: ActiveEnemy) {
    const idx = this.enemies.indexOf(enemy);
    if (idx === -1) return;
    this.enemies.splice(idx, 1);

    this.vfx.spawnBurst(enemy.position.clone().add(new THREE.Vector3(0, 0.9, 0)), '#facc15', 14, 7);
    this.disposeObject3D(enemy.rig.root);

    const goldEarned = Math.max(1, Math.round(enemy.rewardGold * this.computedStats.goldMultiplier));
    const gemDrop = Math.random() < enemy.gemChance * this.computedStats.gemChanceMultiplier ? 1 : 0;
    this.vfx.spawnFloatingText(
      enemy.position.clone().add(new THREE.Vector3(0, 0.4, 0)),
      gemDrop ? `+${goldEarned}g  +1 Gem` : `+${goldEarned}g`,
      gemDrop ? '#38bdf8' : '#facc15',
    );
    this.callbacks.onRewardEarned(goldEarned, gemDrop, 1);

    if (this.enemies.length === 0 && this.pendingSpawns.length === 0 && this.waveStatus === 'active') {
      const activeArea = this.sceneId === 'wizard_tower' ? this.activeCombatArea : this.sceneId;
      const areaMult = AREA_MAP[activeArea].rewardMultiplier;
      const isBossWaveClear = this.wave % 5 === 0;
      const waveBonus = Math.round((25 + this.wave * 15) * areaMult * this.computedStats.goldMultiplier);
      const bonusGem = isBossWaveClear ? Math.max(2, Math.round(2 * areaMult)) : 0;

      // Raise the Middle Arena up +1 Layer and unlock a new Area every 50 layers!
      this.localTowerLayer += 1;
      this.applyMiddleLayerVisuals(this.localTowerLayer);
      const newlyUnlockedArea = getNewlyUnlockedAreaAtLayer(this.localTowerLayer);
      if (newlyUnlockedArea) {
        this.activeCombatArea = newlyUnlockedArea.id;
        this.sceneId = newlyUnlockedArea.id;
        this.applyHubWorldTheme(newlyUnlockedArea.id);
        const barrierMat = this.towerEnv.middleArena.barrierMesh.material as THREE.MeshBasicMaterial;
        barrierMat.color.set(newlyUnlockedArea.themeColor);
      }

      this.callbacks.onRewardEarned(
        waveBonus,
        bonusGem,
        0,
        this.wave,
        activeArea,
        1,
        newlyUnlockedArea?.id,
      );
      soundEngine.playWaveClear();
      this.waveStatus = 'intermission';
      this.intermissionTimer = newlyUnlockedArea ? 4.4 : isBossWaveClear ? 3.4 : 2.5;

      this.vfx.spawnBurst(
        new THREE.Vector3(0, this.currentArenaY + 1.4, 0),
        newlyUnlockedArea ? '#F2C653' : '#35B9E8',
        newlyUnlockedArea ? 36 : 22,
        11,
      );
      this.vfx.spawnRing(
        new THREE.Vector3(0, this.currentArenaY + 0.1, 0),
        9.5,
        newlyUnlockedArea ? '#F2C653' : '#45D69A',
        0.75,
      );

      const bannerText = newlyUnlockedArea
        ? `Layer ${this.localTowerLayer} · ${newlyUnlockedArea.name} UNLOCKED!`
        : isBossWaveClear
          ? `Layer ${this.localTowerLayer} (+1) · Boss Down! +${waveBonus}g`
          : `Layer ${this.localTowerLayer} Raised! +${waveBonus}g`;
      this.vfx.spawnFloatingText(
        this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0)),
        bannerText,
        newlyUnlockedArea || isBossWaveClear ? '#F2C653' : '#45D69A',
        true,
      );
    }
  }

  private damagePlayer(amount: number) {
    if (this.waveStatus === 'defeat') return;
    let remaining = amount;
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, remaining);
      this.shield -= absorbed;
      remaining -= absorbed;
    }
    if (remaining > 0) {
      this.hp = Math.max(0, this.hp - remaining);
      soundEngine.playPlayerHurt();
      this.vfx.spawnFloatingText(this.playerPos, `-${Math.round(remaining)}`, '#ef4444');
    }

    if (this.hp <= 0) {
      this.waveStatus = 'defeat';
      this.camCtrl.releaseLock();
      this.emitHudSnapshot();
    }
  }

  public reviveToTower() {
    this.switchScene('wizard_tower');
  }

  private resolveCircleObstacle(ox: number, oz: number, radius: number) {
    const dx = this.playerPos.x - ox;
    const dz = this.playerPos.z - oz;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.001) {
        this.playerPos.x = ox + (dx / dist) * radius;
        this.playerPos.z = oz + (dz / dist) * radius;
      } else {
        this.playerPos.z = oz + radius;
      }
    }
  }

  private clampPlayerToArena() {
    if (this.isArenaScene()) {
      const maxR = ARENA_COMBAT_LIMIT_RADIUS;
      const lenSq = this.playerPos.x * this.playerPos.x + this.playerPos.z * this.playerPos.z;
      if (lenSq > maxR * maxR) {
        const len = Math.sqrt(lenSq);
        this.playerPos.x = (this.playerPos.x / len) * maxR;
        this.playerPos.z = (this.playerPos.z / len) * maxR;
      }
      return;
    }

    clampToRadialHubWalkable(this.playerPos);

    // Outer Hub Ring Obstacles (Braziers, Benches, Challenge Pedestal, World Portals)
    for (const obs of this.towerEnv.socialObstacles) {
      this.resolveCircleObstacle(obs.x, obs.z, obs.radius);
    }
    for (const pCoord of PLOT_WORLD_PORTAL_COORDS) {
      this.resolveCircleObstacle(pCoord.x, pCoord.z, 1.45);
    }

    // Personal Plot Station obstacles across all 6 plots
    const stationSpecs = Object.values(PLOT_STATION_LAYOUT);
    for (const slot of HUB_PLOT_LAYOUTS) {
      const dx = this.playerPos.x - slot.centerX;
      const dz = this.playerPos.z - slot.centerZ;
      if (dx * dx + dz * dz > 20 * 20) continue;
      for (const spec of stationSpecs) {
        const w = plotLocalToWorld(slot, spec.localX, spec.localZ);
        this.resolveCircleObstacle(w.x, w.z, spec.obstacleRadius);
      }
    }

    // Re-clamp onto walkable geometry after any obstacle pushout
    clampToRadialHubWalkable(this.playerPos);
  }

  private getGroundHeightAtPlayer(): number {
    if (this.isArenaScene()) {
      return this.currentArenaY;
    }
    const distFromCenterSq = this.playerPos.x * this.playerPos.x + this.playerPos.z * this.playerPos.z;
    if (distFromCenterSq <= ARENA_DISK_RADIUS * ARENA_DISK_RADIUS) {
      return this.currentArenaY;
    }
    return 0;
  }

  private updatePlayer(dt: number) {
    if (this.isMenuOpen || this.waveStatus === 'defeat') return;

    // Optional keyboard camera yaw fallback
    if (this.keys['ArrowLeft']) this.camCtrl.yaw += dt * 2.1;
    if (this.keys['ArrowRight']) this.camCtrl.yaw -= dt * 2.1;

    this.camCtrl.getForwardFlat(_fwd);
    this.camCtrl.getRightFlat(_right);

    _moveVec.set(0, 0, 0);
    if (this.keys['KeyW']) _moveVec.add(_fwd);
    if (this.keys['KeyS']) _moveVec.sub(_fwd);
    if (this.keys['KeyD']) _moveVec.add(_right);
    if (this.keys['KeyA']) _moveVec.sub(_right);

    const isMoving = _moveVec.lengthSq() > 0.001;
    if (isMoving) {
      _moveVec.normalize();
      const speed = this.computedStats.moveSpeed;
      this.playerPos.addScaledVector(_moveVec, speed * dt);
      this.clampPlayerToArena();

      const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
      let diff = targetYaw - this.playerFacingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerFacingYaw += diff * Math.min(1, dt * 14);
      this.walkTime += dt * 10;
    }

    // Jump, gravity & post-boss ascension dais elevation
    const groundY = this.getGroundHeightAtPlayer();
    if (!this.isGrounded) {
      this.playerVelY -= 24 * dt;
      this.playerPos.y += this.playerVelY * dt;
      if (this.playerPos.y <= groundY) {
        this.playerPos.y = groundY;
        this.playerVelY = 0;
        this.isGrounded = true;
      }
    } else {
      this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, groundY, 16, dt);
    }

    // Animate Wizard rig
    this.wizard.root.position.copy(this.playerPos);
    this.wizard.root.rotation.y = this.playerFacingYaw;

    const swing = isMoving && this.isGrounded ? Math.sin(this.walkTime) * 0.55 : 0;
    this.wizard.leftLeg.rotation.x = THREE.MathUtils.damp(this.wizard.leftLeg.rotation.x, swing, 14, dt);
    this.wizard.rightLeg.rotation.x = THREE.MathUtils.damp(this.wizard.rightLeg.rotation.x, -swing, 14, dt);
    this.wizard.leftArm.rotation.x = THREE.MathUtils.damp(this.wizard.leftArm.rotation.x, -swing * 0.8, 14, dt);

    if (this.castAnimTimer > 0) {
      this.castAnimTimer -= dt;
      this.wizard.rightArmGroup.rotation.x = -0.85;
    } else {
      this.wizard.rightArmGroup.rotation.x = THREE.MathUtils.damp(
        this.wizard.rightArmGroup.rotation.x,
        swing * 0.45,
        12,
        dt,
      );
    }

    // Staff orb color matches active spell (or equipped staff core)
    const activeSpell = this.getActiveSpell();
    const staffGear = getEquipmentById(this.progress.equippedGear.staff);
    const orbMat = this.wizard.staffOrb.material as THREE.MeshStandardMaterial;
    const orbColor = activeSpell ? activeSpell.primaryColor : staffGear.primaryColor;
    orbMat.color.set(orbColor);
    orbMat.emissive.set(orbColor);
    this.wizard.staffOrb.rotation.y += dt * 2.5;
    if (this.wizard.relicHalo.visible) {
      this.wizard.relicHalo.rotation.z += dt * 1.4;
      this.wizard.relicHalo.position.y = 3.2 + Math.sin(this.elapsed * 3.0) * 0.08;
    }
    this.wizard.shieldBubble.visible = this.shield > 0;
    if (this.shield > 0) {
      this.wizard.shieldBubble.rotation.y += dt * 0.8;
    }

    // Cooldowns
    for (let i = 0; i < this.slotCooldowns.length; i++) {
      if (this.slotCooldowns[i] > 0) {
        this.slotCooldowns[i] = Math.max(0, this.slotCooldowns[i] - dt);
      }
    }
    if (this.dashCooldown > 0) {
      this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    }

    // Nearby interactive zone check (in Hub mode)
    if (!this.isArenaScene()) {
      const zones = this.towerEnv.zones;
      let found: InteractiveZone | null = null;
      let minDist = Infinity;
      for (const z of zones) {
        const dx = this.playerPos.x - z.position.x;
        const dz = this.playerPos.z - z.position.z;
        const d = Math.hypot(dx, dz);
        if (d <= z.radius && d < minDist) {
          minDist = d;
          found = z;
        }
      }

      const distToCenter = Math.hypot(this.playerPos.x, this.playerPos.z);
      if (found) {
        const portalMap: Partial<Record<InteractionPrompt['type'], ArenaAreaId>> = {
          portal_area1: 'whispering_glade',
          portal_area2: 'ember_caldera',
          portal_area3: 'stormspire_ruins',
          portal_area4: 'astral_abyss',
        };
        const portalArea = portalMap[found.type];
        let label = found.label;
        let actionHint = found.actionHint;
        let isOwnerLocked = false;

        if (portalArea && !isAreaUnlocked(portalArea, this.progress)) {
          actionHint = `Locked · ${AREA_MAP[portalArea].unlockRequirementText}`;
        } else if (found.type === 'arena_challenge') {
          const nextWave = this.localTowerLayer + 1;
          const areaName = AREA_MAP[this.getPreferredCombatArea()].name;
          label = `Middle Arena · Layer ${this.localTowerLayer}`;
          actionHint = `Press E to Fight Wave ${nextWave} (${areaName})`;
        } else if (found.ownerSlotIndex !== undefined) {
          const slotState = this.hubSlotStates[found.ownerSlotIndex];
          if (slotState) {
            if (slotState.isLocalOwner) {
              label = `Your Plot · ${found.label}`;
            } else if (found.type === 'training_dummy') {
              label = `Slot ${slotState.slotNumber} (${slotState.ownerName ?? 'Unclaimed'}) · ${found.label}`;
            } else {
              const guard = canModifyPlotStation(slotState);
              if (!guard.allowed) {
                isOwnerLocked = true;
                label = `Slot ${slotState.slotNumber} (${slotState.ownerName ?? 'Unclaimed'}) · ${found.label}`;
                actionHint = 'Owner Only · Visit your own plot to modify';
              }
            }
          }
        }

        this.nearbyPrompt = {
          id: found.id,
          label,
          actionHint,
          ownerSlotIndex: found.ownerSlotIndex,
          isOwnerLocked,
          type: found.type,
        };
      } else if (distToCenter <= ARENA_DISK_RADIUS) {
        const nextWave = this.localTowerLayer + 1;
        const areaName = AREA_MAP[this.getPreferredCombatArea()].name;
        this.nearbyPrompt = {
          id: 'arena_challenge_floor',
          type: 'arena_challenge',
          label: `Middle Combat Arena · Layer ${this.localTowerLayer}`,
          actionHint: `Press E to Fight Wave ${nextWave} (${areaName})`,
        };
      } else {
        this.nearbyPrompt = null;
      }
    } else {
      this.nearbyPrompt = null;
    }
  }

  private updateProjectiles(dt: number) {
    for (const p of this.vfx.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      if (p.isBoomerang && !p.boomerangReturning && p.life <= p.maxLife * 0.5) {
        p.boomerangReturning = true;
        p.hitIds.clear();
      }
      if (p.isBoomerang && p.boomerangReturning) {
        _tmpVec.copy(this.playerPos).setY(this.playerPos.y + 1.25).sub(p.position);
        const distBack = _tmpVec.length();
        if (distBack < 1.1) {
          p.active = false;
          p.mesh.visible = false;
          continue;
        }
        _tmpVec.divideScalar(distBack).multiplyScalar(p.speed * 1.15);
        p.velocity.copy(_tmpVec);
      }

      p.position.addScaledVector(p.velocity, dt);
      p.mesh.position.copy(p.position);
      p.mesh.rotation.x += p.isBoomerang ? dt * 2 : dt * 8;
      p.mesh.rotation.y += p.isBoomerang ? dt * 20 : dt * 9;

      const surfaceY =
        this.isArenaScene() ||
        p.position.x * p.position.x + p.position.z * p.position.z <= ARENA_DISK_RADIUS * ARENA_DISK_RADIUS
          ? this.currentArenaY
          : 0;
      if (p.position.y <= surfaceY + 0.12 && !p.isBoomerang) {
        p.active = false;
        p.mesh.visible = false;
        if (!p.isEnemy && p.aoeRadius > 0) {
          const colHex = `#${p.color.toString(16).padStart(6, '0')}`;
          const impactPos = new THREE.Vector3(p.position.x, surfaceY, p.position.z);
          this.vfx.spawnRing(impactPos, p.aoeRadius, colHex);
          this.applyAoeDamage(impactPos, p.aoeRadius, p.damage, {
            id: 'aoe',
            name: '',
            rarity: 'Common',
            element: 'Fire',
            role: 'Area Damage',
            castType: 'projectile',
            iconId: 'fireball',
            mechanicTag: '',
            description: '',
            baseDamage: p.damage,
            cooldown: 1,
            range: 20,
            visualEffectId: '',
            primaryColor: colHex,
            secondaryColor: '#ffffff',
            unlockNote: '',
            statusEffect: p.statusType
              ? { type: p.statusType, duration: p.statusDuration ?? 2, magnitude: p.statusMagnitude ?? 4 }
              : undefined,
          });
        }
        continue;
      }

      if (p.isEnemy) {
        _tmpVec.copy(this.playerPos).setY(this.playerPos.y + 1.15);
        if (p.position.distanceTo(_tmpVec) <= 1.05) {
          p.active = false;
          p.mesh.visible = false;
          this.damagePlayer(p.damage);
          this.vfx.spawnBurst(p.position, '#a855f7', 6, 4);
        }
      } else if (this.sceneId === 'wizard_tower') {
        for (const plot of this.towerEnv.plots) {
          const dummyKey = `dummy_${plot.slotIndex}`;
          if (p.hitIds.has(dummyKey)) continue;
          _tmpVec.copy(plot.dummyPosition).setY(1.45);
          if (p.position.distanceTo(_tmpVec) <= 1.25) {
            p.hitIds.add(dummyKey);
            this.hitTrainingDummy(plot, p.damage, `#${p.color.toString(16).padStart(6, '0')}`);
            if (!p.isBoomerang) {
              p.active = false;
              p.mesh.visible = false;
              break;
            }
          }
        }
      } else {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const enemy = this.enemies[i];
          if (p.hitIds.has(enemy.id)) continue;
          _tmpVec.copy(enemy.position).setY(enemy.position.y + 1.0);
          if (p.position.distanceTo(_tmpVec) <= enemy.radius + (p.isBoomerang ? 0.95 : 0.55)) {
            p.hitIds.add(enemy.id);
            const colHex = `#${p.color.toString(16).padStart(6, '0')}`;
            const syntheticSpell: SpellDefinition = {
              id: 'proj_hit',
              name: '',
              rarity: 'Common',
              element: 'Arcane',
              role: 'Direct Damage',
              castType: 'projectile',
              iconId: 'spark',
              mechanicTag: '',
              description: '',
              baseDamage: p.damage,
              cooldown: 1,
              range: 20,
              visualEffectId: '',
              primaryColor: colHex,
              secondaryColor: '#ffffff',
              unlockNote: '',
              statusEffect: p.statusType
                ? { type: p.statusType, duration: p.statusDuration ?? 2, magnitude: p.statusMagnitude ?? 4 }
                : undefined,
            };

            if (p.aoeRadius > 0) {
              this.vfx.spawnRing(enemy.position, p.aoeRadius, colHex);
              this.vfx.spawnBurst(p.position, colHex, 14, 7);
              this.applyAoeDamage(enemy.position, p.aoeRadius, p.damage, syntheticSpell);
            } else {
              this.vfx.spawnBurst(p.position, colHex, 8, 5);
              this.damageEnemy(enemy, p.damage, syntheticSpell, this.playerPos);
            }

            if (p.isBoomerang) {
              // Boomerang pierces through!
              continue;
            }

            if (p.bouncesRemaining > 0) {
              p.bouncesRemaining--;
              let nextTarget: ActiveEnemy | null = null;
              let bestDist = 14;
              for (const cand of this.enemies) {
                if (p.hitIds.has(cand.id) || cand.hp <= 0) continue;
                const d = cand.position.distanceTo(p.position);
                if (d < bestDist) {
                  bestDist = d;
                  nextTarget = cand;
                }
              }
              if (nextTarget) {
                const newDir = nextTarget.position
                  .clone()
                  .setY(nextTarget.position.y + 1.0)
                  .sub(p.position)
                  .normalize();
                p.velocity.copy(newDir.multiplyScalar(p.speed));
                p.life = Math.max(p.life, 0.55);
                break;
              }
            }

            p.active = false;
            p.mesh.visible = false;
            break;
          }
        }
      }
    }
  }

  private updateSummonsAndOrbitals(dt: number) {
    // Update summoned allies
    for (let i = this.summons.length - 1; i >= 0; i--) {
      const s = this.summons[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.disposeObject3D(s.mesh);
        this.summons.splice(i, 1);
        continue;
      }

      const orbitAngle = this.elapsed * 1.4 + i * 2.1;
      const desiredX = this.playerPos.x + Math.cos(orbitAngle) * 2.2;
      const desiredZ = this.playerPos.z + Math.sin(orbitAngle) * 2.2;
      const desiredY = this.playerPos.y + 2.0 + Math.sin(this.elapsed * 3 + i) * 0.28;

      s.position.x = THREE.MathUtils.damp(s.position.x, desiredX, 6, dt);
      s.position.y = THREE.MathUtils.damp(s.position.y, desiredY, 6, dt);
      s.position.z = THREE.MathUtils.damp(s.position.z, desiredZ, 6, dt);
      s.mesh.position.copy(s.position);
      s.mesh.rotation.y += dt * 1.6;

      s.attackTimer -= dt;
      if (s.attackTimer <= 0) {
        if (this.sceneId === 'wizard_tower') {
          let targetPlot: PlotSceneObjects | null = null;
          let minDist = s.range;
          for (const plot of this.towerEnv.plots) {
            const d = s.position.distanceTo(plot.dummyPosition);
            if (d <= minDist) {
              minDist = d;
              targetPlot = plot;
            }
          }
          if (targetPlot) {
            s.attackTimer = s.attackInterval;
            const dir = targetPlot.dummyPosition
              .clone()
              .setY(1.45)
              .sub(s.position)
              .normalize();
            this.vfx.spawnProjectile({
              origin: s.position.clone(),
              direction: dir,
              speed: 34,
              range: s.range,
              damage: s.damage,
              aoeRadius: 0,
              colorHex: s.color,
              isEnemy: false,
              scale: 0.78,
              statusEffect: s.statusEffect,
            });
          }
        } else if (this.enemies.length > 0) {
          let nearest: ActiveEnemy | null = null;
          let minDist = s.range;
          for (const e of this.enemies) {
            const d = s.position.distanceTo(e.position);
            if (d <= minDist) {
              minDist = d;
              nearest = e;
            }
          }
          if (nearest) {
            s.attackTimer = s.attackInterval;
            const dir = nearest.position.clone().setY(nearest.position.y + 1.0).sub(s.position).normalize();
            this.vfx.spawnProjectile({
              origin: s.position.clone(),
              direction: dir,
              speed: 36,
              range: s.range,
              damage: s.damage,
              aoeRadius: 0,
              colorHex: s.color,
              isEnemy: false,
              scale: 0.82,
              statusEffect: s.statusEffect,
            });
          }
        }
      }
    }

    // Update orbiting blade rings
    for (let g = this.orbitals.length - 1; g >= 0; g--) {
      const grp = this.orbitals[g];
      grp.life -= dt;
      if (grp.life <= 0) {
        for (const b of grp.blades) this.disposeObject3D(b);
        this.orbitals.splice(g, 1);
        continue;
      }

      grp.angleOffset += dt * 4.2;
      grp.hitCooldowns.forEach((cd, key) => {
        if (cd - dt <= 0) grp.hitCooldowns.delete(key);
        else grp.hitCooldowns.set(key, cd - dt);
      });

      const count = grp.blades.length;
      for (let bIdx = 0; bIdx < count; bIdx++) {
        const blade = grp.blades[bIdx];
        const a = grp.angleOffset + (bIdx / count) * Math.PI * 2;
        const bx = this.playerPos.x + Math.cos(a) * 2.75;
        const bz = this.playerPos.z + Math.sin(a) * 2.75;
        const bladeY = this.playerPos.y + 1.25;
        blade.position.set(bx, bladeY, bz);
        blade.rotation.y = -a;

        if (this.sceneId === 'wizard_tower') {
          for (const plot of this.towerEnv.plots) {
            const dummyKey = `dummy_${plot.slotIndex}`;
            if (
              !grp.hitCooldowns.has(dummyKey) &&
              blade.position.distanceTo(_tmpVec.copy(plot.dummyPosition).setY(1.25)) <= 1.5
            ) {
              grp.hitCooldowns.set(dummyKey, 0.45);
              this.hitTrainingDummy(plot, grp.damage, grp.color);
            }
          }
        } else {
          for (let eIdx = this.enemies.length - 1; eIdx >= 0; eIdx--) {
            const enemy = this.enemies[eIdx];
            if (grp.hitCooldowns.has(enemy.id)) continue;
            _tmpVec.copy(enemy.position).setY(enemy.position.y + 1.25);
            if (blade.position.distanceTo(_tmpVec) <= enemy.radius + 0.95) {
              grp.hitCooldowns.set(enemy.id, 0.45);
              this.vfx.spawnBurst(blade.position, grp.color, 6, 4);
              this.damageEnemy(
                enemy,
                grp.damage,
                {
                  id: 'orbital_hit',
                  name: '',
                  rarity: 'Rare',
                  element: 'Shadow',
                  role: 'Defensive',
                  castType: 'orbit',
                  iconId: 'orbit',
                  mechanicTag: '',
                  description: '',
                  baseDamage: grp.damage,
                  cooldown: 1,
                  range: 5,
                  visualEffectId: '',
                  primaryColor: grp.color,
                  secondaryColor: '#ffffff',
                  unlockNote: '',
                  statusEffect: grp.statusEffect,
                },
                this.playerPos,
              );
            }
          }
        }
      }
    }
  }

  private updateArenaAndEnemies(dt: number) {
    if (!this.isArenaScene() || this.waveStatus === 'defeat') return;

    if (this.waveStatus === 'intermission') {
      this.intermissionTimer -= dt;
      if (this.intermissionTimer <= 0) {
        this.startWave(this.wave + 1);
      }
      return;
    }

    // Spawn staggered enemies
    if (this.pendingSpawns.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const nextType = this.pendingSpawns.shift()!;
        this.spawnEnemy(nextType);
        this.spawnTimer = 0.45;
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];

      // Status effects
      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        e.burnTickTimer += dt;
        if (e.burnTickTimer >= 0.65) {
          e.burnTickTimer = 0;
          const burnTick = Math.max(2, Math.round(e.burnDps * 0.65));
          e.hp -= burnTick;
          this.vfx.spawnFloatingText(e.position, `${burnTick}`, '#fb923c');
          if (e.hp <= 0) {
            this.handleEnemyKilled(e);
            continue;
          }
        }
      }
      if (e.slowTimer > 0) e.slowTimer -= dt;
      if (e.stunTimer > 0) e.stunTimer -= dt;

      // Hit flash feedback
      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer -= dt;
        for (const mat of e.rig.hitMaterials) {
          mat.emissiveIntensity = 2.4;
        }
      } else {
        for (const mat of e.rig.hitMaterials) {
          mat.emissiveIntensity = mat.emissive.getHex() === 0 ? 0 : 0.9;
        }
      }

      // Knockback decay
      if (e.knockbackVel.lengthSq() > 0.05) {
        e.position.addScaledVector(e.knockbackVel, dt);
        e.knockbackVel.multiplyScalar(Math.max(0, 1 - dt * 8));
      }

      // AI Movement & Attacks
      if (e.stunTimer <= 0) {
        _toTarget.subVectors(this.playerPos, e.position);
        _toTarget.y = 0;
        const dist = _toTarget.length();
        if (dist > 0.01) {
          _toTarget.divideScalar(dist);
          e.rig.body.rotation.y = Math.atan2(_toTarget.x, _toTarget.z);
        }

        const speedFactor = e.slowTimer > 0 ? Math.max(0.3, 1 - e.slowAmount) : 1;
        if (dist > e.attackRange * 0.92) {
          e.position.addScaledVector(_toTarget, e.moveSpeed * speedFactor * dt);
        }

        e.attackTimer -= dt;
        if (dist <= e.attackRange && e.attackTimer <= 0) {
          e.attackTimer = e.attackCooldown;
          if (e.isRanged) {
            const origin = e.position.clone().add(new THREE.Vector3(0, e.isBoss ? 2.4 : 1.35, 0));
            const dir = this.playerPos
              .clone()
              .add(new THREE.Vector3(0, 1.1, 0))
              .sub(origin)
              .normalize();
            if (e.isBoss && ++this.bossAttackCounter % 3 === 0) {
              // Boss fan burst every 3rd cast for distinct boss encounter pacing
              const fanAngles = [-0.26, 0, 0.26];
              for (const angle of fanAngles) {
                this.vfx.spawnProjectile({
                  origin: origin.clone(),
                  direction: dir.clone().applyAxisAngle(_upAxis, angle),
                  speed: 19,
                  range: 26,
                  damage: Math.round(e.damage * 0.78),
                  aoeRadius: 0,
                  colorHex: '#f97316',
                  isEnemy: true,
                  scale: 1.35,
                });
              }
            } else {
              this.vfx.spawnProjectile({
                origin,
                direction: dir,
                speed: e.isBoss ? 20 : 16,
                range: 24,
                damage: e.damage,
                aoeRadius: 0,
                colorHex: e.isBoss ? '#facc15' : '#c084fc',
                isEnemy: true,
                scale: e.isBoss ? 1.5 : 0.95,
              });
            }
          } else {
            this.damagePlayer(e.damage);
          }
        }
      }

      // Clamp enemy inside Middle Combat Arena on the active layer height
      e.position.y = this.currentArenaY;
      const maxEnemyR = ARENA_COMBAT_LIMIT_RADIUS;
      const lenSq = e.position.x * e.position.x + e.position.z * e.position.z;
      if (lenSq > maxEnemyR * maxEnemyR) {
        const len = Math.sqrt(lenSq);
        e.position.x = (e.position.x / len) * maxEnemyR;
        e.position.z = (e.position.z / len) * maxEnemyR;
      }

      e.rig.root.position.copy(e.position);

      // Walk / bounce animation
      if (e.archetype === 'slime_sprout' || e.archetype === 'frost_wisp') {
        const hop = Math.abs(Math.sin(this.elapsed * 5 + i));
        e.rig.body.position.y = hop * 0.35;
        if (e.archetype === 'slime_sprout') {
          e.rig.body.scale.set(1 + (1 - hop) * 0.12, 0.88 + hop * 0.18, 1 + (1 - hop) * 0.12);
        }
      } else if (e.rig.leftLimb && e.rig.rightLimb) {
        const s = Math.sin(this.elapsed * 6 + i) * 0.45;
        e.rig.leftLimb.rotation.x = s;
        e.rig.rightLimb.rotation.x = -s;
      }
      if (e.rig.coreMesh) {
        e.rig.coreMesh.rotation.y += dt * 2.2;
      }

      // Billboard nameplate + left-anchored HP bar toward camera
      e.rig.hpBarGroup.quaternion.copy(this.camera.quaternion);
      const hpRatio = Math.max(0.01, e.hp / e.maxHp);
      e.rig.hpBarFill.scale.x = hpRatio;
    }
  }

  private updateAmbientAnimations(dt: number) {
    // Smoothly elevate the Middle Combat Arena toward its current Layer height
    this.currentArenaY = THREE.MathUtils.damp(this.currentArenaY, this.targetArenaY, 6.5, dt);
    this.towerEnv.middleArena.deckGroup.position.y = this.currentArenaY;

    for (let i = 0; i < this.towerEnv.middleArena.liftRings.length; i++) {
      const lr = this.towerEnv.middleArena.liftRings[i];
      lr.position.y = 0.36 + Math.sin(this.elapsed * 3.0 + i * 1.4) * 0.1;
      lr.rotation.z += dt * 1.2;
    }
    for (let i = 0; i < this.towerEnv.middleArena.obeliskCrystals.length; i++) {
      const oc = this.towerEnv.middleArena.obeliskCrystals[i];
      oc.rotation.y += dt * 1.5;
      oc.position.y = 2.95 + Math.sin(this.elapsed * 2.6 + i) * 0.14;
    }
    if (this.towerEnv.middleArena.ascensionCrownGroup.visible) {
      this.towerEnv.middleArena.ascensionCrownGroup.rotation.y += dt * 0.45;
    }

    const ownerSlotIdx = getLocalAssignedSlotIndex(this.progress);
    const ownerRollSpeedMult = 1 + this.progress.rollSpeedLevel * 0.25;

    for (const gate of this.towerEnv.portalGates) {
      if (isAreaUnlocked(gate.areaId, this.progress)) {
        gate.core.rotation.z -= dt * 1.15;
        gate.floorCore.rotation.z += dt * 0.9;
      }
    }

    for (let i = 0; i < this.towerEnv.brazierFlames.length; i++) {
      const f = this.towerEnv.brazierFlames[i];
      f.rotation.y += dt * 2.2;
      f.position.y = 1.68 + Math.sin(this.elapsed * 3.5 + i) * 0.08;
    }

    for (let i = 0; i < this.towerEnv.floatingIslands.length; i++) {
      this.towerEnv.floatingIslands[i].position.y += Math.sin(this.elapsed * 0.9 + i * 1.6) * dt * 0.18;
    }

    // 6 Individual Plot Animations (remain alive even during Middle Arena combat!)
    for (const plot of this.towerEnv.plots) {
      const isOwner = plot.slotIndex === ownerSlotIdx;
      const speedMult = isOwner ? ownerRollSpeedMult : 1.0;

      plot.altarCrystal.rotation.y += dt * 1.4 * speedMult;
      plot.altarCrystal.position.y = 2.9 + Math.sin(this.elapsed * 2.2 + plot.slotIndex) * 0.14;
      plot.altarRing.rotation.x = Math.sin(this.elapsed * 1.3 + plot.slotIndex) * 0.5;
      plot.altarRing.rotation.y -= dt * 1.8 * speedMult;
      if (plot.altarRings[1]?.visible) {
        plot.altarRings[1].rotation.z += dt * 1.5 * speedMult;
      }
      if (plot.altarRings[2]?.visible) {
        plot.altarRings[2].rotation.x += dt * 1.2 * speedMult;
      }

      plot.tomeGroup.position.y = 2.0 + Math.sin(this.elapsed * 2.5 + plot.slotIndex) * 0.1;
      plot.tomeGroup.rotation.y += dt * 0.7;
      plot.forgeGlow.rotation.y += dt * 2.4;
      plot.forgeGlow.scale.setScalar(1 + Math.sin(this.elapsed * 5 + plot.slotIndex) * 0.12);
      plot.gemCrystal.rotation.y += dt * 1.6;
      plot.gemCrystal.position.y = 1.92 + Math.sin(this.elapsed * 2.8 + plot.slotIndex) * 0.1;

      if (plot.statueHalo.visible) {
        plot.statueHalo.rotation.z += dt * 0.9;
      }
      if (plot.ownerBeaconGroup.visible) {
        plot.ownerBeaconGroup.children[1].rotation.y += dt * 1.6;
      }

      if (plot.dummyWobble > 0) {
        plot.dummyWobble = Math.max(0, plot.dummyWobble - dt * 1.4);
        plot.dummyBody.rotation.x = Math.sin(this.elapsed * 28) * plot.dummyWobble * 0.35;
        plot.dummyBody.rotation.z = Math.cos(this.elapsed * 24) * plot.dummyWobble * 0.25;
      } else {
        plot.dummyBody.rotation.set(0, 0, 0);
      }
    }
  }

  private emitHudSnapshot() {
    let bossInfo: HudSnapshot['boss'] = null;
    for (const e of this.enemies) {
      if (e.isBoss) {
        bossInfo = { name: e.name, hp: Math.max(0, e.hp), maxHp: e.maxHp };
        break;
      }
    }

    const maxCooldowns = [0, 1, 2, 3, 4, 5].map((idx) => {
      const id = this.progress.equippedSpellIds[idx];
      return id ? getSpellById(id).cooldown * this.computedStats.cooldownMultiplier : 1;
    });

    const loc = describeHubLocationAtPosition(
      this.playerPos.x,
      this.playerPos.z,
      this.hubSlotStates,
      this.localTowerLayer,
    );
    const isInMiddleArena =
      this.isArenaScene() ||
      this.playerPos.x * this.playerPos.x + this.playerPos.z * this.playerPos.z <=
        ARENA_DISK_RADIUS * ARENA_DISK_RADIUS;
    const nextArea = getNextLockedArea(this.progress);

    this.callbacks.onHudUpdate({
      sceneId: this.sceneId,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      shield: Math.round(this.shield),
      maxShield: this.maxShield,
      activeSlot: this.activeSlot,
      cooldowns: [...this.slotCooldowns],
      maxCooldowns,
      wave: this.wave,
      waveStatus: this.waveStatus,
      intermissionTimer: Math.max(0, this.intermissionTimer),
      enemiesRemaining: this.enemies.length + this.pendingSpawns.length,
      boss: bossInfo,
      nearbyPrompt: this.nearbyPrompt,
      pointerLocked: this.camCtrl.isPointerLocked,
      dashCooldown: this.dashCooldown,
      dashMaxCooldown: this.dashMaxCooldown,
      activeSummonCount: this.summons.length,
      effectiveDamagePct: Math.round((this.computedStats.damageMultiplier - 1) * 100),
      effectiveLuck: this.computedStats.effectiveLuckLevel,
      effectiveCritPct: Math.round(this.computedStats.critChance * 100),
      effectiveCdrPct: this.computedStats.cooldownReductionPct,
      hubLocationLabel: this.isArenaScene()
        ? `Middle Arena · Layer ${this.localTowerLayer}`
        : loc.zoneName,
      currentPlotSlotIndex: loc.slotIndex,
      currentPlotIsOwner: loc.isOwnerPlot,
      towerLayer: this.localTowerLayer,
      nextAreaLayer: nextArea ? nextArea.requiredLayer : null,
      isInMiddleArena,
      activeCombatArea: this.activeCombatArea,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextTick() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    this.updatePlayer(dt);
    this.updateProjectiles(dt);
    this.updateSummonsAndOrbitals(dt);
    this.updateArenaAndEnemies(dt);
    this.updateAmbientAnimations(dt);
    this.vfx.update(dt);
    this.camCtrl.update(this.camera, this.playerPos, dt);

    this.hudAccumulator += dt;
    if (this.hudAccumulator >= 0.08) {
      this.hudAccumulator = 0;
      this.emitHudSnapshot();
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('wheel', this.handleWheel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    this.camCtrl.dispose();
    this.clearEnemies();
    this.clearSummonsAndOrbitals();
    this.vfx.dispose();
    this.textures.dispose();
    disposeSharedModelCaches();
    this.envRT.dispose();

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
        else m.material?.dispose();
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
