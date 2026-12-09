import * as THREE from 'three';
import { WORLD_AREAS } from '../shared/areas';
import {
  ARENA_DISK_RADIUS,
  ARENA_LAYER_STEP_Y,
  ARENA_LAYERS_PER_WORLD,
  BRIDGE_INNER_RADIUS,
  BRIDGE_OUTER_RADIUS,
  BRIDGE_VISUAL_HALF_WIDTH,
  HUB_PLOT_LAYOUTS,
  HUB_RADIUS,
  PLOT_HALF_EXTENT,
  PLOT_STATION_LAYOUT,
  PLOT_WORLD_PORTAL_COORDS,
  plotLocalToWorld,
  type PlotSlotLayout,
} from '../shared/hubLayout';
import type { ArenaAreaId, InteractionPrompt } from '../shared/types';
import {
  createEquipmentStationModel,
  createGemStationModel,
  createHubSocialBenchAndRack,
  createLoadoutTomeModel,
  createPersonalStatueModel,
  createPortalGateModel,
  createRisingMiddleArenaModel,
  createRollAltarModel,
  createStylizedPlotTreeModel,
  createTrainingDummyModel,
  type PortalWorldStyle,
} from './models';
import type { ProceduralTextureSet } from './textures';

export interface InteractiveZone {
  id: string;
  type: InteractionPrompt['type'];
  label: string;
  actionHint: string;
  position: THREE.Vector3;
  radius: number;
  ownerSlotIndex?: number;
}

export interface PortalGateRef {
  areaId: ArenaAreaId;
  group: THREE.Group;
  core: THREE.Mesh;
  floorCore: THREE.Mesh;
  trimMat: THREE.MeshStandardMaterial;
  themeColor: number;
}

export interface PlotSceneObjects {
  slotIndex: number;
  layout: PlotSlotLayout;
  group: THREE.Group;
  dummyBody: THREE.Group;
  dummyPosition: THREE.Vector3;
  dummyWobble: number;
  altarCrystal: THREE.Mesh;
  altarRing: THREE.Mesh;
  altarRings: THREE.Mesh[];
  altarPedestals: THREE.Mesh[];
  tomeGroup: THREE.Group;
  forgeGlow: THREE.Mesh;
  gemCrystal: THREE.Mesh;
  statueBodyMat: THREE.MeshStandardMaterial;
  statueCrystalMat: THREE.MeshStandardMaterial;
  statueHalo: THREE.Mesh;
  statueSignMesh: THREE.Mesh;
  entranceSignMesh: THREE.Mesh;
  ownerBeaconGroup: THREE.Group;
  bridgeStripMat: THREE.MeshBasicMaterial;
}

export interface TowerSceneObjects {
  group: THREE.Group;
  zones: InteractiveZone[];
  plots: PlotSceneObjects[];
  portalGates: PortalGateRef[];
  brazierFlames: THREE.Mesh[];
  middleArena: {
    deckGroup: THREE.Group;
    layerColumnInst: THREE.InstancedMesh;
    milestoneCollarInst: THREE.InstancedMesh;
    barrierMesh: THREE.Mesh;
    liftRings: THREE.Mesh[];
    obeliskCrystals: THREE.Mesh[];
    ascensionCrownGroup: THREE.Group;
    spawnPoints: THREE.Vector3[];
    pedestalSignMesh: THREE.Mesh;
  };
  hubThemeMaterials: {
    stoneDeckMat: THREE.MeshStandardMaterial;
    plotTurfMat: THREE.MeshStandardMaterial;
    parapetStoneMat: THREE.MeshStandardMaterial;
    lanternMat: THREE.MeshStandardMaterial;
    brazierMat: THREE.MeshStandardMaterial;
    spireCrystalMat: THREE.MeshStandardMaterial;
    islandTopMat: THREE.MeshStandardMaterial;
    islandCrystalMat: THREE.MeshStandardMaterial;
  };
  floatingIslands: THREE.Group[];
  socialObstacles: { x: number; z: number; radius: number }[];
}

function buildConnectingBridge(
  slot: PlotSlotLayout,
  stoneDeckMat: THREE.MeshStandardMaterial,
  parapetMat: THREE.MeshStandardMaterial,
  goldTrimMat: THREE.MeshStandardMaterial,
  rockMat: THREE.MeshStandardMaterial,
): { group: THREE.Group; bridgeStripMat: THREE.MeshBasicMaterial } {
  const bridgeGroup = new THREE.Group();
  bridgeGroup.rotation.y = Math.atan2(slot.dirX, slot.dirZ);

  const length = BRIDGE_OUTER_RADIUS - BRIDGE_INNER_RADIUS + 1.4;
  const midZ = (BRIDGE_INNER_RADIUS + BRIDGE_OUTER_RADIUS) * 0.5;
  const fullWidth = BRIDGE_VISUAL_HALF_WIDTH * 2;

  // Walkable stone slab deck (flush at y = 0)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(fullWidth, 0.72, length), stoneDeckMat);
  deck.position.set(0, -0.36, midZ);
  deck.receiveShadow = true;
  bridgeGroup.add(deck);

  // Subtle stepped under-arch rib
  const underRib = new THREE.Mesh(new THREE.BoxGeometry(fullWidth - 0.5, 0.7, length - 1.2), parapetMat);
  underRib.position.set(0, -1.0, midZ);
  bridgeGroup.add(underRib);

  // Glowing center rune runner strip along bridge
  const bridgeStripMat = new THREE.MeshBasicMaterial({
    color: slot.accentHex,
    transparent: true,
    opacity: 0.42,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.15, length - 0.8), bridgeStripMat);
  strip.rotation.x = -Math.PI / 2;
  strip.position.set(0, 0.025, midZ);
  bridgeGroup.add(strip);

  // Stone parapet curbs on both edges
  const curbGeo = new THREE.BoxGeometry(0.48, 0.82, length - 0.8);
  const curbL = new THREE.Mesh(curbGeo, parapetMat);
  curbL.position.set(-BRIDGE_VISUAL_HALF_WIDTH + 0.24, 0.41, midZ);
  curbL.castShadow = true;
  const curbR = curbL.clone();
  curbR.position.x = BRIDGE_VISUAL_HALF_WIDTH - 0.24;
  bridgeGroup.add(curbL, curbR);

  // Twin support pillars descending beneath bridge midpoint (matching reference image)
  const pierGeo = new THREE.CylinderGeometry(0.55, 0.75, 11, 8);
  for (const sx of [-BRIDGE_VISUAL_HALF_WIDTH + 0.45, BRIDGE_VISUAL_HALF_WIDTH - 0.45]) {
    const pier = new THREE.Mesh(pierGeo, rockMat);
    pier.position.set(sx, -6.2, midZ);
    bridgeGroup.add(pier);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.35, 0.68), parapetMat);
    post.position.set(sx, 0.68, midZ);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.16, 0.78), goldTrimMat);
    cap.position.set(sx, 1.4, midZ);
    bridgeGroup.add(post, cap);
  }

  return { group: bridgeGroup, bridgeStripMat };
}

function buildPersonalPlayerPlot(
  slot: PlotSlotLayout,
  textures: ProceduralTextureSet,
  sharedMats: {
    stoneDeckMat: THREE.MeshStandardMaterial;
    plotTurfMat: THREE.MeshStandardMaterial;
    parapetStoneMat: THREE.MeshStandardMaterial;
    goldTrimMat: THREE.MeshStandardMaterial;
    rockMat: THREE.MeshStandardMaterial;
    woodMat: THREE.MeshStandardMaterial;
  },
  bridgeStripMat: THREE.MeshBasicMaterial,
): { plotObj: PlotSceneObjects; zones: InteractiveZone[] } {
  const plotGroup = new THREE.Group();
  plotGroup.position.set(slot.centerX, 0, slot.centerZ);
  plotGroup.rotation.y = slot.plotRotationY;

  const size = PLOT_HALF_EXTENT * 2;

  // 1. Floating Square Island Base & Cliff Belly
  const stoneSlab = new THREE.Mesh(new THREE.BoxGeometry(size, 1.4, size), sharedMats.stoneDeckMat);
  stoneSlab.position.y = -0.7;
  stoneSlab.receiveShadow = true;
  plotGroup.add(stoneSlab);

  const rockBelly = new THREE.Mesh(new THREE.ConeGeometry(PLOT_HALF_EXTENT * 1.18, 12.5, 4), sharedMats.rockMat);
  rockBelly.rotation.x = Math.PI;
  rockBelly.rotation.y = Math.PI / 4;
  rockBelly.position.y = -7.6;
  plotGroup.add(rockBelly);

  // 2. Four Grass / Biome Turf Quadrants + Stone Cross-Paths + Center Medallion
  const quadSize = 9.4;
  const quadGeo = new THREE.PlaneGeometry(quadSize, quadSize);
  for (const [qx, qz] of [
    [-6.6, -6.6],
    [6.6, -6.6],
    [-6.6, 6.6],
    [6.6, 6.6],
  ]) {
    const turf = new THREE.Mesh(quadGeo, sharedMats.plotTurfMat);
    turf.rotation.x = -Math.PI / 2;
    turf.position.set(qx, 0.02, qz);
    turf.receiveShadow = true;
    plotGroup.add(turf);
  }

  // Center circular rune medallion
  const slotAccentMat = new THREE.MeshStandardMaterial({
    color: slot.accentHex,
    emissive: slot.accentHex,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const medallionRing = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.75, 28), slotAccentMat);
  medallionRing.rotation.x = -Math.PI / 2;
  medallionRing.position.y = 0.035;
  plotGroup.add(medallionRing);

  const runeMedallion = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 4.8),
    new THREE.MeshBasicMaterial({
      map: textures.runeCircle,
      color: slot.accentHex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  runeMedallion.rotation.x = -Math.PI / 2;
  runeMedallion.position.y = 0.04;
  plotGroup.add(runeMedallion);

  // 3. Outer Parapet Walls with Wide Bridge Entrance Gap on +Z
  const wallH = 1.05;
  const wallT = 0.75;
  const half = PLOT_HALF_EXTENT - wallT * 0.5;

  // Back wall (-Z), Left (-X), Right (+X)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(size, wallH, wallT), sharedMats.parapetStoneMat);
  backWall.position.set(0, wallH * 0.5, -half);
  backWall.castShadow = true;
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, size), sharedMats.parapetStoneMat);
  leftWall.position.set(-half, wallH * 0.5, 0);
  leftWall.castShadow = true;
  const rightWall = leftWall.clone();
  rightWall.position.x = half;

  // Front entrance walls flanking the 6.2m gate opening (lx in [-3.1, +3.1])
  const wingLen = (size - 6.2) * 0.5;
  const frontWallL = new THREE.Mesh(new THREE.BoxGeometry(wingLen, wallH, wallT), sharedMats.parapetStoneMat);
  frontWallL.position.set(-half + wingLen * 0.5, wallH * 0.5, half);
  const frontWallR = frontWallL.clone();
  frontWallR.position.x = half - wingLen * 0.5;
  plotGroup.add(backWall, leftWall, rightWall, frontWallL, frontWallR);

  // Corner crystal posts
  for (const [cx, cz] of [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half],
  ]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.75, 1.15), sharedMats.parapetStoneMat);
    col.position.set(cx, 0.88, cz);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), slotAccentMat);
    gem.position.set(cx, 2.2, cz);
    plotGroup.add(col, gem);
  }

  // Entrance Archway facing the bridge (+Z)
  const gatePillarL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.8, 0.95), sharedMats.parapetStoneMat);
  gatePillarL.position.set(-3.25, 1.9, half);
  gatePillarL.castShadow = true;
  const gatePillarR = gatePillarL.clone();
  gatePillarR.position.x = 3.25;
  const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.8, 1.05), sharedMats.parapetStoneMat);
  gateBeam.position.set(0, 4.0, half);
  gateBeam.castShadow = true;
  const gateGemL = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), slotAccentMat);
  gateGemL.position.set(-3.25, 4.45, half);
  const gateGemR = gateGemL.clone();
  gateGemR.position.x = 3.25;

  // Entrance owner badge plane on front & back of gate lintel
  const entranceSignMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 1.22),
    new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide }),
  );
  entranceSignMesh.position.set(0, 4.1, half + 0.56);
  plotGroup.add(gatePillarL, gatePillarR, gateBeam, gateGemL, gateGemR, entranceSignMesh);

  // Owner Beacon (highlighted vertical pillar + entrance glow shown only on YOUR assigned slot)
  const ownerBeaconGroup = new THREE.Group();
  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.72, 16, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xf2c653,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beaconBeam.position.set(0, 12.2, half);
  const beaconCrown = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.65, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf2c653,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.0,
      roughness: 0.15,
    }),
  );
  beaconCrown.position.set(0, 5.2, half);
  ownerBeaconGroup.add(beaconBeam, beaconCrown);
  ownerBeaconGroup.visible = false;
  plotGroup.add(ownerBeaconGroup);

  // 4. Stylized Colorful Trees on outer corners
  for (let i = 0; i < 2; i++) {
    const tx = i === 0 ? -9.8 : 9.8;
    const tz = -9.6;
    const tree = createStylizedPlotTreeModel(slot.treeCanopyColors[i], sharedMats.woodMat);
    tree.group.position.set(tx, 0, tz);
    plotGroup.add(tree.group);
  }

  // 5. Functional Personal Stations (Consistent Coordinates across all 6 plots)
  const zones: InteractiveZone[] = [];

  // 5a. Spell-Rolling Station
  const rollSpec = PLOT_STATION_LAYOUT.roll_altar;
  const altar = createRollAltarModel();
  altar.group.position.set(rollSpec.localX, 0, rollSpec.localZ);
  altar.group.scale.setScalar(0.84);
  plotGroup.add(altar.group);
  const rollWorld = plotLocalToWorld(slot, rollSpec.localX, rollSpec.localZ);
  zones.push({
    id: `slot${slot.slotNumber}_roll_altar`,
    type: 'roll_altar',
    label: 'Spell-Rolling Station',
    actionHint: 'Press E to Roll Spells',
    position: new THREE.Vector3(rollWorld.x, 0, rollWorld.z),
    radius: rollSpec.interactRadius,
    ownerSlotIndex: slot.slotIndex,
  });

  // 5b. Equipment Station / Forge
  const equipSpec = PLOT_STATION_LAYOUT.equipment_station;
  const equipStation = createEquipmentStationModel(textures);
  equipStation.group.position.set(equipSpec.localX, 0, equipSpec.localZ);
  equipStation.group.rotation.y = equipSpec.rotationY;
  equipStation.group.scale.setScalar(0.86);
  plotGroup.add(equipStation.group);
  const equipWorld = plotLocalToWorld(slot, equipSpec.localX, equipSpec.localZ);
  zones.push({
    id: `slot${slot.slotNumber}_equipment_station`,
    type: 'equipment_station',
    label: 'Equipment Station',
    actionHint: 'Press E to Forge & Equip Gear',
    position: new THREE.Vector3(equipWorld.x, 0, equipWorld.z),
    radius: equipSpec.interactRadius,
    ownerSlotIndex: slot.slotIndex,
  });

  // 5c. Gem Station
  const gemSpec = PLOT_STATION_LAYOUT.gem_station;
  const gemStation = createGemStationModel(textures);
  gemStation.group.position.set(gemSpec.localX, 0, gemSpec.localZ);
  gemStation.group.rotation.y = gemSpec.rotationY;
  gemStation.group.scale.setScalar(0.88);
  plotGroup.add(gemStation.group);
  const gemWorld = plotLocalToWorld(slot, gemSpec.localX, gemSpec.localZ);
  zones.push({
    id: `slot${slot.slotNumber}_gem_station`,
    type: 'gem_station',
    label: 'Gem Station & Upgrades',
    actionHint: 'Press E for Permanent Upgrades',
    position: new THREE.Vector3(gemWorld.x, 0, gemWorld.z),
    radius: gemSpec.interactRadius,
    ownerSlotIndex: slot.slotIndex,
  });

  // 5d. Spellbook & Loadout Tome
  const tomeSpec = PLOT_STATION_LAYOUT.loadout_tome;
  const tome = createLoadoutTomeModel();
  tome.group.position.set(tomeSpec.localX, 0, tomeSpec.localZ);
  tome.group.scale.setScalar(0.85);
  plotGroup.add(tome.group);
  const tomeWorld = plotLocalToWorld(slot, tomeSpec.localX, tomeSpec.localZ);
  zones.push({
    id: `slot${slot.slotNumber}_loadout_tome`,
    type: 'loadout_tome',
    label: 'Spellbook & Loadout',
    actionHint: 'Press E to Equip Spells',
    position: new THREE.Vector3(tomeWorld.x, 0, tomeWorld.z),
    radius: tomeSpec.interactRadius,
    ownerSlotIndex: slot.slotIndex,
  });

  // 5e. Training Area + Interactive Dummy + Perimeter Posts
  const dummySpec = PLOT_STATION_LAYOUT.training_dummy;
  const dummy = createTrainingDummyModel(textures);
  dummy.group.position.set(dummySpec.localX, 0, dummySpec.localZ);
  dummy.group.rotation.y = dummySpec.rotationY;
  plotGroup.add(dummy.group);

  for (const [fx, fz] of [
    [dummySpec.localX - 2.6, dummySpec.localZ - 2.4],
    [dummySpec.localX + 2.6, dummySpec.localZ - 2.4],
    [dummySpec.localX + 2.6, dummySpec.localZ + 2.4],
    [dummySpec.localX - 2.6, dummySpec.localZ + 2.4],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.0, 0.22), sharedMats.woodMat);
    post.position.set(fx, 0.5, fz);
    plotGroup.add(post);
  }

  const dummyWorld = plotLocalToWorld(slot, dummySpec.localX, dummySpec.localZ);
  const dummyWorldVec = new THREE.Vector3(dummyWorld.x, 0, dummyWorld.z);
  zones.push({
    id: `slot${slot.slotNumber}_training_dummy`,
    type: 'training_dummy',
    label: 'Training Area',
    actionHint: 'Cast spells (Left-Click) to test damage!',
    position: dummyWorldVec.clone(),
    radius: dummySpec.interactRadius,
    ownerSlotIndex: slot.slotIndex,
  });

  // 5f. Personal Progression Wizard Statue
  const statueSpec = PLOT_STATION_LAYOUT.personal_statue;
  const statue = createPersonalStatueModel(slot.accentHex);
  statue.group.position.set(statueSpec.localX, 0, statueSpec.localZ);
  plotGroup.add(statue.group);

  return {
    zones,
    plotObj: {
      slotIndex: slot.slotIndex,
      layout: slot,
      group: plotGroup,
      dummyBody: dummy.dummyBody,
      dummyPosition: dummyWorldVec,
      dummyWobble: 0,
      altarCrystal: altar.crystal,
      altarRing: altar.ring,
      altarRings: altar.rings,
      altarPedestals: altar.pedestals,
      tomeGroup: tome.tome,
      forgeGlow: equipStation.forgeGlow,
      gemCrystal: gemStation.centerCrystal,
      statueBodyMat: statue.bodyMat,
      statueCrystalMat: statue.crystalMat,
      statueHalo: statue.haloMesh,
      statueSignMesh: statue.signMesh,
      entranceSignMesh,
      ownerBeaconGroup,
      bridgeStripMat,
    },
  };
}

export function buildWizardTowerEnvironment(textures: ProceduralTextureSet): TowerSceneObjects {
  const group = new THREE.Group();
  const zones: InteractiveZone[] = [];
  const plots: PlotSceneObjects[] = [];
  const portalGates: PortalGateRef[] = [];
  const brazierFlames: THREE.Mesh[] = [];
  const floatingIslands: THREE.Group[] = [];
  const socialObstacles: { x: number; z: number; radius: number }[] = [];

  // Shared hub & plot materials (updated cleanly across all 4 World Themes without altering layout)
  const stoneDeckMat = new THREE.MeshStandardMaterial({
    map: textures.stoneFloor,
    roughness: 0.72,
    metalness: 0.12,
  });
  const plotTurfMat = new THREE.MeshStandardMaterial({
    map: textures.grassFloor,
    color: 0xffffff,
    roughness: 0.8,
  });
  const parapetStoneMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.65,
    metalness: 0.2,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf2c653,
    roughness: 0.24,
    metalness: 0.85,
  });
  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.cliffRock,
    roughness: 0.88,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodPlank,
    roughness: 0.76,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0x35b9e8,
    emissive: 0x35b9e8,
    emissiveIntensity: 1.65,
    roughness: 0.16,
  });
  const brazierMat = new THREE.MeshStandardMaterial({
    color: 0x45d69a,
    emissive: 0x10b981,
    emissiveIntensity: 1.85,
    roughness: 0.16,
  });
  const spireCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x9b6dff,
    emissive: 0x7654d9,
    emissiveIntensity: 1.7,
    roughness: 0.15,
    metalness: 0.25,
  });

  // =====================================================================
  // 1. CENTRAL SHARED HUB (The Heart of the Game)
  // =====================================================================
  const hubFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(HUB_RADIUS, HUB_RADIUS + 1.4, 2.6, 48),
    stoneDeckMat,
  );
  hubFloor.position.y = -1.3;
  hubFloor.receiveShadow = true;
  group.add(hubFloor);

  // Under-citadel tapered floating rock base beneath Central Hub
  const hubBelly = new THREE.Mesh(new THREE.ConeGeometry(HUB_RADIUS * 0.92, 18, 12), rockMat);
  hubBelly.rotation.x = Math.PI;
  hubBelly.position.y = -11.6;
  group.add(hubBelly);

  // Raised golden ring curb along outer rim of Central Hub
  const outerRimTorus = new THREE.Mesh(new THREE.TorusGeometry(HUB_RADIUS - 0.35, 0.26, 8, 60), goldTrimMat);
  outerRimTorus.rotation.x = Math.PI / 2;
  outerRimTorus.position.y = 0.08;
  group.add(outerRimTorus);

  // Glowing Outer Hub Walkway Rune Ring Accent
  const hubRunePlane = new THREE.Mesh(
    new THREE.RingGeometry(ARENA_DISK_RADIUS + 0.3, ARENA_DISK_RADIUS + 3.8, 48),
    new THREE.MeshBasicMaterial({
      color: 0x35b9e8,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  hubRunePlane.rotation.x = -Math.PI / 2;
  hubRunePlane.position.y = 0.025;
  group.add(hubRunePlane);

  // Center Rising Middle Combat Arena (50-layer vertical climb in the heart of the Hub)
  const arenaModel = createRisingMiddleArenaModel(
    stoneDeckMat,
    parapetStoneMat,
    goldTrimMat,
    spireCrystalMat,
    textures,
    ARENA_DISK_RADIUS,
    ARENA_LAYER_STEP_Y,
    ARENA_LAYERS_PER_WORLD,
  );
  group.add(arenaModel.group);

  // South Arena Challenge Interactive Zone
  zones.push({
    id: 'arena_challenge',
    type: 'arena_challenge',
    label: 'Middle Combat Arena',
    actionHint: 'Press E to Start Wave Battle',
    position: new THREE.Vector3(0, 0, ARENA_DISK_RADIUS + 2.2),
    radius: 3.4,
  });
  socialObstacles.push({ x: 0, z: ARENA_DISK_RADIUS + 2.2, radius: 1.05 });

  // 4 Inner Rim Braziers tucked between bridges around the Outer Walkway Ring (r = 16.0m)
  for (const deg of [30, 150, 210, 330]) {
    const a = (deg * Math.PI) / 180;
    const bx = Math.cos(a) * 16.0;
    const bz = Math.sin(a) * 16.0;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 1.05, 6), parapetStoneMat);
    base.position.set(bx, 0.52, bz);
    base.castShadow = true;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.36, 0.3, 6), goldTrimMat);
    bowl.position.set(bx, 1.15, bz);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), brazierMat);
    flame.position.set(bx, 1.68, bz);
    group.add(base, bowl, flame);
    brazierFlames.push(flame);
    socialObstacles.push({ x: bx, z: bz, radius: 0.95 });
  }

  // 6 Bridge Gateway Pillar Pairs & Perimeter Crystal Pillars on Central Hub Rim
  for (const slot of HUB_PLOT_LAYOUTS) {
    const gateR = HUB_RADIUS - 0.85;
    const gateSpread = BRIDGE_VISUAL_HALF_WIDTH + 0.55;
    for (const side of [-1, 1]) {
      const px = slot.dirX * gateR + slot.tangentX * gateSpread * side;
      const pz = slot.dirZ * gateR + slot.tangentZ * gateSpread * side;

      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.35, 3.6, 1.35), parapetStoneMat);
      pillar.position.set(px, 1.8, pz);
      pillar.rotation.y = -slot.angleRad;
      pillar.castShadow = true;

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 1.6), goldTrimMat);
      cap.position.set(px, 3.68, pz);
      cap.rotation.y = -slot.angleRad;

      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), lanternMat);
      crystal.position.set(px, 4.45, pz);

      group.add(pillar, cap, crystal);
    }

    // Hanging Arcane Banner below each bridge gateway rim
    const bannerMat = new THREE.MeshStandardMaterial({ color: slot.accentHex, roughness: 0.55 });
    const banner = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.14), bannerMat);
    banner.position.set(slot.dirX * (HUB_RADIUS + 0.35), -1.35, slot.dirZ * (HUB_RADIUS + 0.35));
    banner.rotation.y = Math.atan2(slot.dirX, slot.dirZ);
    group.add(banner);
  }

  // Social Gathering Benches & Staff Racks placed cleanly between bridge sectors
  // (Placed at 30°, 90° South, 150°, 210°, 330°; 270° North is reserved for the 4 World Portals)
  for (const deg of [30, 90, 150, 210, 330]) {
    const rad = (deg * Math.PI) / 180;
    const bx = Math.cos(rad) * 19.2;
    const bz = Math.sin(rad) * 19.2;
    const socialGroup = createHubSocialBenchAndRack(woodMat, parapetStoneMat, spireCrystalMat);
    socialGroup.position.set(bx, 0, bz);
    socialGroup.rotation.y = Math.atan2(-bx, -bz);
    socialGroup.scale.setScalar(0.88);
    group.add(socialGroup);
    socialObstacles.push({ x: bx, z: bz, radius: 1.55 });

    // Crystal Finial Pillar flanking rim behind bench
    const px = Math.cos(rad) * (HUB_RADIUS - 0.8);
    const pz = Math.sin(rad) * (HUB_RADIUS - 0.8);
    const rimPillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.6, 1.15), parapetStoneMat);
    rimPillar.position.set(px, 1.3, pz);
    const rimCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), spireCrystalMat);
    rimCrystal.position.set(px, 3.15, pz);
    group.add(rimPillar, rimCrystal);
  }

  // North World Travel Portal Crescent (4 Swirling Portals integrated into Shared Hub)
  const portalMeta: {
    pillarHex: number;
    style: PortalWorldStyle;
    type: InteractionPrompt['type'];
  }[] = [
    { pillarHex: 0x3f6212, style: 'forest', type: 'portal_area1' },
    { pillarHex: 0x475569, style: 'ruins', type: 'portal_area2' },
    { pillarHex: 0x1e1b4b, style: 'space', type: 'portal_area3' },
    { pillarHex: 0xe2e8f0, style: 'heaven', type: 'portal_area4' },
  ];

  // Golden Grand Arch Crest behind the 4 World Portals on North Arc
  const northCrestL = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6.2, 1.2), parapetStoneMat);
  northCrestL.position.set(-7.6, 3.1, -21.2);
  const northCrestR = northCrestL.clone();
  northCrestR.position.x = 7.6;
  const northCrestTop = new THREE.Mesh(new THREE.BoxGeometry(16.4, 1.1, 1.4), parapetStoneMat);
  northCrestTop.position.set(0, 6.5, -21.2);
  const northCrestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), goldTrimMat);
  northCrestGem.position.set(0, 7.6, -21.2);
  group.add(northCrestL, northCrestR, northCrestTop, northCrestGem);

  WORLD_AREAS.forEach((area, idx) => {
    const coord = PLOT_WORLD_PORTAL_COORDS[idx];
    const meta = portalMeta[idx];
    const colorNum = parseInt(area.themeColor.replace('#', ''), 16);
    const portal = createPortalGateModel(colorNum, true, meta.pillarHex, meta.style, textures);
    portal.group.position.set(coord.x, 0, coord.z);
    portal.group.rotation.y = coord.rotY;
    portal.group.scale.setScalar(0.68);
    group.add(portal.group);

    portalGates.push({
      areaId: area.id,
      group: portal.group,
      core: portal.core,
      floorCore: portal.floorCore,
      trimMat: portal.trimMat,
      themeColor: colorNum,
    });

    zones.push({
      id: meta.type,
      type: meta.type,
      label: area.name,
      actionHint: `Press E to Enter ${area.name}`,
      position: new THREE.Vector3(coord.x, 0, coord.z),
      radius: 3.1,
    });
  });

  // =====================================================================
  // 2. SIX RADIAL BRIDGES + SIX INDIVIDUAL PLAYER AREAS
  // =====================================================================
  for (const slot of HUB_PLOT_LAYOUTS) {
    const bridge = buildConnectingBridge(slot, stoneDeckMat, parapetStoneMat, goldTrimMat, rockMat);
    group.add(bridge.group);

    const plotBuilt = buildPersonalPlayerPlot(
      slot,
      textures,
      {
        stoneDeckMat,
        plotTurfMat,
        parapetStoneMat,
        goldTrimMat,
        rockMat,
        woodMat,
      },
      bridge.bridgeStripMat,
    );
    group.add(plotBuilt.plotObj.group);
    plots.push(plotBuilt.plotObj);
    zones.push(...plotBuilt.zones);
  }

  // =====================================================================
  // 3. DISTANT DECORATIVE FLOATING SKY ISLANDS (Outer Scenic Horizon)
  // =====================================================================
  const islandTopMat = new THREE.MeshStandardMaterial({ color: 0x45d69a, roughness: 0.78 });
  const islandCrystalMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  for (const [ix, iy, iz, scale] of [
    [-76, 8, -44, 1.4],
    [78, 11, -46, 1.55],
    [-74, 2, 48, 1.25],
    [76, 6, 46, 1.35],
    [0, 14, -84, 1.65],
    [0, -4, 82, 1.3],
  ]) {
    const island = new THREE.Group();
    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2 * scale, 6.2 * scale, 1.8 * scale, 7),
      islandTopMat,
    );
    const belly = new THREE.Mesh(new THREE.ConeGeometry(6.2 * scale, 8.6 * scale, 7), rockMat);
    belly.rotation.x = Math.PI;
    belly.position.y = -4.8 * scale;
    const shard = new THREE.Mesh(new THREE.ConeGeometry(1.1 * scale, 4.2 * scale, 5), islandCrystalMat);
    shard.position.set(0, 2.8 * scale, 0);
    island.add(top, belly, shard);
    island.position.set(ix, iy, iz);
    group.add(island);
    floatingIslands.push(island);
  }

  return {
    group,
    zones,
    plots,
    portalGates,
    brazierFlames,
    middleArena: {
      deckGroup: arenaModel.arenaDeckGroup,
      layerColumnInst: arenaModel.layerColumnInst,
      milestoneCollarInst: arenaModel.milestoneCollarInst,
      barrierMesh: arenaModel.barrierMesh,
      liftRings: arenaModel.liftRings,
      obeliskCrystals: arenaModel.obeliskCrystals,
      ascensionCrownGroup: arenaModel.ascensionCrownGroup,
      spawnPoints: arenaModel.arenaSpawnPoints,
      pedestalSignMesh: arenaModel.pedestalSignMesh,
    },
    hubThemeMaterials: {
      stoneDeckMat,
      plotTurfMat,
      parapetStoneMat,
      lanternMat,
      brazierMat,
      spireCrystalMat,
      islandTopMat,
      islandCrystalMat,
    },
    floatingIslands,
    socialObstacles,
  };
}
