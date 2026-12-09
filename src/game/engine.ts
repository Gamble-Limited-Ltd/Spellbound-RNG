import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AREA_MAP, isAreaUnlocked } from '../shared/areas';
import { buildWavePlan, ENEMY_DEFINITIONS } from '../shared/enemies';
import { getEquipmentById } from '../shared/equipment';
import { getSpellById } from '../shared/spells';
import { computeEffectiveStats, type ComputedPlayerStats } from '../shared/upgrades';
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
  buildArenaEnvironment,
  buildWizardTowerEnvironment,
  type ArenaSceneObjects,
  type InteractiveZone,
  type TowerSceneObjects,
} from './environments';
import {
  createEnemyRig,
  createOrbitalBladeMesh,
  createSummonRig,
  createWizardRig,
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
  ) => void;
}

const _moveVec = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _toTarget = new THREE.Vector3();
const _tmpVec = new THREE.Vector3();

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
  private arenaEnvs: Record<ArenaAreaId, ArenaSceneObjects>;

  private sceneId: SceneId = 'wizard_tower';
  private playerPos = new THREE.Vector3(0, 0, 8);
  private playerVelY = 0;
  private isGrounded = true;
  private playerFacingYaw = Math.PI;
  private castAnimTimer = 0;
  private dummyHitWobble = 0;
  private walkTime = 0;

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
      220,
    );

    // 3-Point Warm/Cool Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x334155, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
    this.keyLight.position.set(24, 42, 22);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.left = -38;
    this.keyLight.shadow.camera.right = 38;
    this.keyLight.shadow.camera.top = 38;
    this.keyLight.shadow.camera.bottom = -38;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 110;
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
    this.arenaEnvs = {
      whispering_glade: buildArenaEnvironment('whispering_glade', this.textures),
      ember_caldera: buildArenaEnvironment('ember_caldera', this.textures),
      stormspire_ruins: buildArenaEnvironment('stormspire_ruins', this.textures),
      astral_abyss: buildArenaEnvironment('astral_abyss', this.textures),
    };
    this.scene.add(this.towerEnv.group);
    for (const arena of Object.values(this.arenaEnvs)) {
      this.scene.add(arena.group);
    }

    this.camCtrl = new ThirdPersonCameraController(
      this.renderer.domElement,
      this.settings,
      () => this.emitHudSnapshot(),
      () => this.handlePrimaryCast(),
    );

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

    // Update Wizard Tower portal gate visuals based on area unlock progress
    for (const gate of this.towerEnv.portalGates) {
      const unlocked = isAreaUnlocked(gate.areaId, this.progress);
      const mat = gate.core.material as THREE.MeshBasicMaterial;
      mat.color.setHex(unlocked ? gate.themeColor : 0x0f172a);
      mat.opacity = unlocked ? 0.8 : 0.92;
    }
  }

  private isArenaScene(): boolean {
    return this.sceneId !== 'wizard_tower';
  }

  private getActiveArenaEnv(): ArenaSceneObjects | null {
    return this.sceneId === 'wizard_tower' ? null : this.arenaEnvs[this.sceneId];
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

    this.towerEnv.group.visible = target === 'wizard_tower';
    for (const [id, env] of Object.entries(this.arenaEnvs)) {
      env.group.visible = id === target;
    }

    if (target === 'wizard_tower') {
      this.scene.background = new THREE.Color(0x0f172a);
      this.scene.fog = new THREE.FogExp2(0x1e293b, 0.0085);
      this.hemiLight.color.setHex(0xbae6fd);
      this.hemiLight.groundColor.setHex(0x1e293b);
      this.playerPos.set(0, 0, 9.5);
      this.camCtrl.yaw = 0;
      this.wave = 0;
      this.waveStatus = 'idle';
    } else {
      const area = AREA_MAP[target];
      this.scene.background = new THREE.Color(area.skyColor);
      this.scene.fog = new THREE.FogExp2(area.fogColor, target === 'astral_abyss' ? 0.0082 : 0.0105);
      this.hemiLight.color.set(
        target === 'ember_caldera'
          ? 0xfdba74
          : target === 'astral_abyss'
            ? 0xe9d5ff
            : 0xbae6fd,
      );
      this.hemiLight.groundColor.set(
        target === 'ember_caldera'
          ? 0x431407
          : target === 'stormspire_ruins'
            ? 0x0c4a6e
            : target === 'astral_abyss'
              ? 0x1e1b4b
              : 0x15803d,
      );
      this.playerPos.set(0, 0, 18);
      this.camCtrl.yaw = 0;
      this.startWave(1);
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
    this.spawnTimer = 0.4;
    this.vfx.spawnFloatingText(
      this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0)),
      plan.isBossWave ? `BOSS WAVE ${waveNum}!` : `Wave ${waveNum}`,
      plan.isBossWave ? '#facc15' : '#38bdf8',
      true,
    );
    this.emitHudSnapshot();
  }

  private spawnEnemy(archetype: EnemyArchetype) {
    const arenaEnv = this.getActiveArenaEnv();
    if (!arenaEnv) return;
    const def = ENEMY_DEFINITIONS[archetype];
    const rig = createEnemyRig(archetype);
    const sp = arenaEnv.spawnPoints[Math.floor(Math.random() * arenaEnv.spawnPoints.length)];
    const jitterX = (Math.random() - 0.5) * 4;
    const jitterZ = (Math.random() - 0.5) * 4;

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
      position: new THREE.Vector3(sp.x + jitterX, 0, sp.z + jitterZ),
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

  private clearEnemies() {
    for (const e of this.enemies) {
      this.scene.remove(e.rig.root);
      e.rig.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
          else m.material.dispose();
        }
      });
    }
    this.enemies = [];
    this.pendingSpawns = [];
  }

  private clearSummonsAndOrbitals() {
    for (const s of this.summons) {
      this.scene.remove(s.mesh);
      s.mesh.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
          else m.material.dispose();
        }
      });
    }
    this.summons = [];

    for (const grp of this.orbitals) {
      for (const b of grp.blades) {
        this.scene.remove(b);
        b.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.geometry.dispose();
            if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
            else m.material.dispose();
          }
        });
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
      } else if (this.nearbyPrompt.type === 'portal_tower') {
        this.switchScene('wizard_tower');
      } else {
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
    this.castAnimTimer = 0.25;

    // Face camera direction on cast
    this.playerFacingYaw = this.camCtrl.yaw + Math.PI;
    soundEngine.playCast(spell.rarity);

    const dmg = Math.round(spell.baseDamage * this.getDamageMultiplier());
    const staffPos = new THREE.Vector3();
    this.wizard.staffOrb.getWorldPosition(staffPos);

    // Collect raycast targets (enemies or training dummy in Tower)
    const rayTargets: THREE.Object3D[] = [];
    if (this.isArenaScene()) {
      for (const e of this.enemies) rayTargets.push(e.rig.body);
    } else {
      rayTargets.push(this.towerEnv.dummyBody);
    }

    const aimPoint = this.camCtrl.computeAimPoint(this.camera, rayTargets, spell.range);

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
        const shAmt = Math.round(spell.shieldAmount * (1 + (this.progress.spellPowerLevel - 1) * 0.1));
        this.shield = Math.min(this.maxShield, this.shield + shAmt);
      }
    } else if (spell.castType === 'summon' && spell.summonProfile) {
      this.spawnSummon(spell);
      if (spell.healAmount) {
        this.hp = Math.min(this.maxHp, this.hp + spell.healAmount);
        this.vfx.spawnFloatingText(this.playerPos, `+${spell.healAmount}`, '#34d399', true);
      }
      if (spell.shieldAmount) {
        this.shield = Math.min(this.maxShield, this.shield + spell.shieldAmount);
      }
      if (spell.orbitCount) {
        this.spawnOrbitalGroup(spell, dmg);
      }
    } else if (spell.castType === 'vortex') {
      const targetGround = new THREE.Vector3(aimPoint.x, 0, aimPoint.z);
      const pullRad = spell.pullRadius ?? 10;
      const dmgRad = spell.aoeRadius ?? 8;
      this.vfx.spawnRing(targetGround, pullRad, spell.secondaryColor, 0.55, true);
      this.vfx.spawnRing(targetGround, dmgRad, spell.primaryColor, 0.5, false);
      this.vfx.spawnBurst(targetGround.clone().add(new THREE.Vector3(0, 1.0, 0)), spell.primaryColor, 24, 10);
      this.applyVortexPull(targetGround, pullRad);
      this.applyAoeDamage(targetGround, dmgRad, dmg, spell);
      if (spell.healAmount) {
        const hAmt = Math.round(spell.healAmount * (1 + (this.progress.spellPowerLevel - 1) * 0.1));
        this.hp = Math.min(this.maxHp, this.hp + hAmt);
        this.vfx.spawnFloatingText(this.playerPos, `+${hAmt}`, '#34d399', true);
      }
    } else if (spell.castType === 'heal') {
      const healAmt = Math.round((spell.healAmount ?? 35) * (1 + (this.progress.spellPowerLevel - 1) * 0.1));
      this.hp = Math.min(this.maxHp, this.hp + healAmt);
      this.vfx.spawnFloatingText(this.playerPos, `+${healAmt}`, '#34d399', true);
      this.vfx.spawnRing(this.playerPos, spell.aoeRadius ?? 4.5, spell.primaryColor, 0.55);
      soundEngine.playHeal();
      if (spell.shieldAmount) {
        this.shield = Math.min(this.maxShield, this.shield + spell.shieldAmount);
      }
      if (dmg > 0 && spell.aoeRadius) {
        this.applyAoeDamage(this.playerPos, spell.aoeRadius, dmg, spell);
      }
    } else if (spell.castType === 'shield') {
      const shAmt = Math.round((spell.shieldAmount ?? 50) * (1 + (this.progress.spellPowerLevel - 1) * 0.1));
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
        this.shield = Math.min(this.maxShield, this.shield + spell.shieldAmount);
      }
      this.applyAoeDamage(this.playerPos, rad, dmg, spell);
      if (spell.chainCount) {
        this.applyChainLightning(this.playerPos, Math.round(dmg * 0.45), spell.chainCount, spell);
      }
    } else if (spell.castType === 'meteor') {
      const targetGround = new THREE.Vector3(aimPoint.x, 0, aimPoint.z);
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
      this.scene.remove(oldest.mesh);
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
      const dist = center.distanceTo(this.towerEnv.dummyPosition);
      if (dist <= radius + 1.2) {
        this.hitTrainingDummy(dmg, spell.primaryColor);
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
      const dummyTop = this.towerEnv.dummyPosition.clone().add(new THREE.Vector3(0, 1.4, 0));
      if (origin.distanceTo(dummyTop) <= spell.range + 2) {
        this.vfx.spawnBeam(origin, dummyTop, spell.primaryColor);
        this.hitTrainingDummy(dmg, spell.primaryColor);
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

  private hitTrainingDummy(dmg: number, color: string) {
    this.dummyHitWobble = 0.45;
    this.vfx.spawnFloatingText(this.towerEnv.dummyPosition, `${dmg}`, color, dmg >= 90);
    this.vfx.spawnBurst(
      this.towerEnv.dummyPosition.clone().add(new THREE.Vector3(0, 1.5, 0)),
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
    this.scene.remove(enemy.rig.root);
    enemy.rig.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
        else m.material.dispose();
      }
    });

    const goldEarned = Math.max(1, Math.round(enemy.rewardGold * this.computedStats.goldMultiplier));
    const gemDrop = Math.random() < enemy.gemChance * this.computedStats.gemChanceMultiplier ? 1 : 0;
    this.vfx.spawnFloatingText(
      enemy.position.clone().add(new THREE.Vector3(0, 0.4, 0)),
      gemDrop ? `+${goldEarned}g  +1 Gem` : `+${goldEarned}g`,
      gemDrop ? '#38bdf8' : '#facc15',
    );
    this.callbacks.onRewardEarned(goldEarned, gemDrop, 1);

    if (this.enemies.length === 0 && this.pendingSpawns.length === 0 && this.waveStatus === 'active') {
      const activeArea = this.sceneId === 'wizard_tower' ? undefined : this.sceneId;
      const waveBonus = Math.round((25 + this.wave * 15) * this.computedStats.goldMultiplier);
      const bonusGem = this.wave % 5 === 0 ? 2 : 0;
      this.callbacks.onRewardEarned(waveBonus, bonusGem, 0, this.wave, activeArea);
      soundEngine.playWaveClear();
      this.waveStatus = 'intermission';
      this.intermissionTimer = 3.2;
      const unlockedBanner =
        this.wave === 5 && activeArea && activeArea !== 'astral_abyss'
          ? ' — Next World Portal Unlocked!'
          : '';
      this.vfx.spawnFloatingText(
        this.playerPos.clone().add(new THREE.Vector3(0, 1.5, 0)),
        `Wave ${this.wave} Clear! +${waveBonus}g${unlockedBanner}`,
        '#22c55e',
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

  private clampPlayerToArena() {
    const maxR = this.sceneId === 'wizard_tower' ? 24.5 : 32.5;
    const lenSq = this.playerPos.x * this.playerPos.x + this.playerPos.z * this.playerPos.z;
    if (lenSq > maxR * maxR) {
      const len = Math.sqrt(lenSq);
      this.playerPos.x = (this.playerPos.x / len) * maxR;
      this.playerPos.z = (this.playerPos.z / len) * maxR;
    }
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

    // Jump & gravity
    if (!this.isGrounded) {
      this.playerVelY -= 24 * dt;
      this.playerPos.y += this.playerVelY * dt;
      if (this.playerPos.y <= 0) {
        this.playerPos.y = 0;
        this.playerVelY = 0;
        this.isGrounded = true;
      }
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

    // Nearby interactive zone check
    const zones: InteractiveZone[] =
      this.sceneId === 'wizard_tower' ? this.towerEnv.zones : this.getActiveArenaEnv()?.zones ?? [];
    let found: InteractiveZone | null = null;
    let minDist = Infinity;
    for (const z of zones) {
      const d = this.playerPos.distanceTo(z.position);
      if (d <= z.radius && d < minDist) {
        minDist = d;
        found = z;
      }
    }
    if (found) {
      const portalMap: Partial<Record<InteractionPrompt['type'], ArenaAreaId>> = {
        portal_area1: 'whispering_glade',
        portal_area2: 'ember_caldera',
        portal_area3: 'stormspire_ruins',
        portal_area4: 'astral_abyss',
      };
      const portalArea = portalMap[found.type];
      let actionHint = found.actionHint;
      if (portalArea && !isAreaUnlocked(portalArea, this.progress)) {
        actionHint = `Locked · ${AREA_MAP[portalArea].unlockRequirementText}`;
      }
      this.nearbyPrompt = { id: found.id, label: found.label, actionHint, type: found.type };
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
        _tmpVec.copy(this.playerPos).setY(1.25).sub(p.position);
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

      if (p.position.y <= 0.1 && !p.isBoomerang) {
        p.active = false;
        p.mesh.visible = false;
        if (!p.isEnemy && p.aoeRadius > 0) {
          this.vfx.spawnRing(p.position, p.aoeRadius, `#${p.color.toString(16).padStart(6, '0')}`);
          this.applyAoeDamage(p.position, p.aoeRadius, p.damage, {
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
            primaryColor: `#${p.color.toString(16).padStart(6, '0')}`,
            secondaryColor: '#ffffff',
            unlockNote: '',
          });
        }
        continue;
      }

      if (p.isEnemy) {
        _tmpVec.copy(this.playerPos).setY(1.15);
        if (p.position.distanceTo(_tmpVec) <= 1.05) {
          p.active = false;
          p.mesh.visible = false;
          this.damagePlayer(p.damage);
          this.vfx.spawnBurst(p.position, '#a855f7', 6, 4);
        }
      } else if (this.sceneId === 'wizard_tower') {
        _tmpVec.copy(this.towerEnv.dummyPosition).setY(1.45);
        if (p.position.distanceTo(_tmpVec) <= 1.25 && !p.hitIds.has('dummy')) {
          p.hitIds.add('dummy');
          this.hitTrainingDummy(p.damage, `#${p.color.toString(16).padStart(6, '0')}`);
          if (!p.isBoomerang) {
            p.active = false;
            p.mesh.visible = false;
          }
        }
      } else {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const enemy = this.enemies[i];
          if (p.hitIds.has(enemy.id)) continue;
          _tmpVec.copy(enemy.position).setY(1.0);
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
                const newDir = nextTarget.position.clone().setY(1.0).sub(p.position).normalize();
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
        this.scene.remove(s.mesh);
        this.summons.splice(i, 1);
        continue;
      }

      const orbitAngle = this.elapsed * 1.4 + i * 2.1;
      const desiredX = this.playerPos.x + Math.cos(orbitAngle) * 2.2;
      const desiredZ = this.playerPos.z + Math.sin(orbitAngle) * 2.2;
      const desiredY = 2.0 + Math.sin(this.elapsed * 3 + i) * 0.28;

      s.position.x = THREE.MathUtils.damp(s.position.x, desiredX, 6, dt);
      s.position.y = THREE.MathUtils.damp(s.position.y, desiredY, 6, dt);
      s.position.z = THREE.MathUtils.damp(s.position.z, desiredZ, 6, dt);
      s.mesh.position.copy(s.position);
      s.mesh.rotation.y += dt * 1.6;

      s.attackTimer -= dt;
      if (s.attackTimer <= 0) {
        if (this.sceneId === 'wizard_tower') {
          if (s.position.distanceTo(this.towerEnv.dummyPosition) <= s.range) {
            s.attackTimer = s.attackInterval;
            const dir = this.towerEnv.dummyPosition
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
            const dir = nearest.position.clone().setY(1.0).sub(s.position).normalize();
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
        for (const b of grp.blades) this.scene.remove(b);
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
        blade.position.set(bx, 1.25, bz);
        blade.rotation.y = -a;

        if (this.sceneId === 'wizard_tower') {
          if (
            blade.position.distanceTo(this.towerEnv.dummyPosition.clone().setY(1.25)) <= 1.5 &&
            !grp.hitCooldowns.has('dummy')
          ) {
            grp.hitCooldowns.set('dummy', 0.45);
            this.hitTrainingDummy(grp.damage, grp.color);
          }
        } else {
          for (let eIdx = this.enemies.length - 1; eIdx >= 0; eIdx--) {
            const enemy = this.enemies[eIdx];
            if (grp.hitCooldowns.has(enemy.id)) continue;
            _tmpVec.copy(enemy.position).setY(1.25);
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
            const dir = this.playerPos.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(origin).normalize();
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
          } else {
            this.damagePlayer(e.damage);
          }
        }
      }

      // Clamp enemy inside glade
      const lenSq = e.position.x * e.position.x + e.position.z * e.position.z;
      if (lenSq > 33 * 33) {
        const len = Math.sqrt(lenSq);
        e.position.x = (e.position.x / len) * 33;
        e.position.z = (e.position.z / len) * 33;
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

      // Billboard HP bar toward camera
      e.rig.hpBarBg.quaternion.copy(this.camera.quaternion);
      e.rig.hpBarFill.quaternion.copy(this.camera.quaternion);
      const hpRatio = Math.max(0.01, e.hp / e.maxHp);
      e.rig.hpBarFill.scale.x = hpRatio;
    }
  }

  private updateAmbientAnimations(dt: number) {
    if (this.sceneId === 'wizard_tower') {
      this.towerEnv.altarCrystal.rotation.y += dt * 1.4;
      this.towerEnv.altarCrystal.position.y = 2.75 + Math.sin(this.elapsed * 2.2) * 0.14;
      this.towerEnv.altarRing.rotation.x = Math.sin(this.elapsed * 1.3) * 0.5;
      this.towerEnv.altarRing.rotation.y -= dt * 1.8;
      this.towerEnv.tomeGroup.position.y = 2.0 + Math.sin(this.elapsed * 2.5) * 0.1;
      this.towerEnv.tomeGroup.rotation.y += dt * 0.7;

      for (let i = 0; i < this.towerEnv.brazierFlames.length; i++) {
        const f = this.towerEnv.brazierFlames[i];
        f.rotation.y += dt * 2.2;
        f.position.y = 1.9 + Math.sin(this.elapsed * 3.5 + i) * 0.08;
      }
      for (let i = 0; i < this.towerEnv.spireRings.length; i++) {
        this.towerEnv.spireRings[i].rotation.y += dt * (i === 0 ? 0.5 : -0.7);
      }
      for (let i = 0; i < this.towerEnv.floatingIslands.length; i++) {
        this.towerEnv.floatingIslands[i].position.y += Math.sin(this.elapsed * 0.9 + i * 1.6) * dt * 0.18;
      }

      if (this.dummyHitWobble > 0) {
        this.dummyHitWobble = Math.max(0, this.dummyHitWobble - dt * 1.4);
        this.towerEnv.dummyBody.rotation.x = Math.sin(this.elapsed * 28) * this.dummyHitWobble * 0.35;
        this.towerEnv.dummyBody.rotation.z = Math.cos(this.elapsed * 24) * this.dummyHitWobble * 0.25;
      } else {
        this.towerEnv.dummyBody.rotation.set(0, 0, 0);
      }
    } else {
      const arenaEnv = this.getActiveArenaEnv();
      if (arenaEnv) {
        for (let i = 0; i < arenaEnv.animatedProps.length; i++) {
          arenaEnv.animatedProps[i].rotation.y += dt * (0.45 + (i % 3) * 0.35);
        }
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
