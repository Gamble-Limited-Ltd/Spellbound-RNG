import * as THREE from 'three';
import { WORLD_AREAS } from '../shared/areas';
import type { ArenaAreaId, InteractionPrompt } from '../shared/types';
import {
  createLoadoutTomeModel,
  createPortalGateModel,
  createRollAltarModel,
  createTrainingDummyModel,
} from './models';
import type { ProceduralTextureSet } from './textures';

export interface InteractiveZone {
  id: string;
  type: InteractionPrompt['type'];
  label: string;
  actionHint: string;
  position: THREE.Vector3;
  radius: number;
}

export interface PortalGateRef {
  areaId: ArenaAreaId;
  group: THREE.Group;
  core: THREE.Mesh;
  themeColor: number;
}

export interface TowerSceneObjects {
  group: THREE.Group;
  zones: InteractiveZone[];
  dummyBody: THREE.Group;
  dummyPosition: THREE.Vector3;
  altarCrystal: THREE.Mesh;
  altarRing: THREE.Mesh;
  tomeGroup: THREE.Group;
  portalGates: PortalGateRef[];
  brazierFlames: THREE.Mesh[];
  spireRings: THREE.Mesh[];
  floatingIslands: THREE.Group[];
}

export interface ArenaSceneObjects {
  areaId: ArenaAreaId;
  group: THREE.Group;
  zones: InteractiveZone[];
  portalCore: THREE.Mesh;
  spawnPoints: THREE.Vector3[];
  animatedProps: THREE.Object3D[];
}

export function buildWizardTowerEnvironment(textures: ProceduralTextureSet): TowerSceneObjects {
  const group = new THREE.Group();
  const zones: InteractiveZone[] = [];
  const portalGates: PortalGateRef[] = [];
  const brazierFlames: THREE.Mesh[] = [];
  const spireRings: THREE.Mesh[] = [];
  const floatingIslands: THREE.Group[] = [];

  // Stepped Courtyard Circular Stone Floor + Golden Outer Curb
  const floorGeo = new THREE.CylinderGeometry(28.5, 29.8, 2.2, 32);
  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.stoneFloor,
    roughness: 0.74,
    metalness: 0.1,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.y = -1.1;
  floor.receiveShadow = true;
  group.add(floor);

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.25,
    metalness: 0.85,
  });
  const outerCurb = new THREE.Mesh(new THREE.TorusGeometry(28.4, 0.28, 6, 48), goldTrimMat);
  outerCurb.rotation.x = Math.PI / 2;
  outerCurb.position.y = 0.05;
  group.add(outerCurb);

  // Glowing arcane rune mosaic on floor (offset +0.03 to prevent Z-fighting)
  const runeMat = new THREE.MeshBasicMaterial({
    map: textures.runeCircle,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const runePlane = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), runeMat);
  runePlane.rotation.x = -Math.PI / 2;
  runePlane.position.set(0, 0.03, -4.5);
  group.add(runePlane);

  // Perimeter stone parapet pillars, walls & crystal lanterns
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.68, metalness: 0.18 });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78, metalness: 0.14 });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.65,
    roughness: 0.16,
  });

  const pillarCount = 16;
  for (let i = 0; i < pillarCount; i++) {
    const angle = (i / pillarCount) * Math.PI * 2;
    const px = Math.cos(angle) * 27.0;
    const pz = Math.sin(angle) * 27.0;

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.65, 3.1, 1.65), pillarMat);
    pillar.position.set(px, 1.55, pz);
    pillar.lookAt(0, 1.55, 0);
    pillar.castShadow = true;
    group.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.25, 1.95), goldTrimMat);
    cap.position.set(px, 3.15, pz);
    cap.lookAt(0, 3.15, 0);
    group.add(cap);

    if (i % 2 === 0) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), lanternMat);
      crystal.position.set(px, 3.85, pz);
      group.add(crystal);
    }
  }

  // 4 Arcane Braziers framing the Courtyard Center
  const brazierMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.9,
    roughness: 0.15,
  });
  const brazierCoords = [
    [-7.5, -9.2],
    [7.5, -9.2],
    [-8.5, 3.5],
    [8.5, 3.5],
  ];
  for (const [bx, bz] of brazierCoords) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 1.2, 6), darkStoneMat);
    base.position.set(bx, 0.6, bz);
    base.castShadow = true;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.42, 0.35, 6), goldTrimMat);
    bowl.position.set(bx, 1.35, bz);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), brazierMat);
    flame.position.set(bx, 1.9, bz);
    group.add(base, bowl, flame);
    brazierFlames.push(flame);
  }

  // Grand Stone Archway framing the Portal Promenade
  const archL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 12, 2.6), darkStoneMat);
  archL.position.set(-16, 6, -15);
  archL.castShadow = true;
  const archR = archL.clone();
  archR.position.x = 16;
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(34.6, 2.2, 2.8), pillarMat);
  archTop.position.set(0, 12.6, -15);
  const archCrest = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), goldTrimMat);
  archCrest.position.set(0, 14.5, -15);
  group.add(archL, archR, archTop, archCrest);

  // Overhauled Wizard Tower Citadel Spire (north backdrop)
  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 9.4, 24, 8), pillarMat);
  spireBase.position.set(0, 12, -34);
  spireBase.castShadow = true;
  const spireBand = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 1.1, 8), goldTrimMat);
  spireBand.position.set(0, 18, -34);
  const spireRoof = new THREE.Mesh(
    new THREE.ConeGeometry(9.8, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.48, metalness: 0.24 }),
  );
  spireRoof.position.set(0, 29.5, -34);

  // Glowing tower windows
  for (let w = 0; w < 3; w++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.8, 0.4), lanternMat);
    win.position.set((w - 1) * 3.4, 13.5, -26.2);
    group.add(win);
  }

  const spireOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(2.1, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.6,
      roughness: 0.14,
    }),
  );
  spireOrb.position.set(0, 38.2, -34);

  const astrolabe1 = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.18, 8, 28), goldTrimMat);
  astrolabe1.position.set(0, 38.2, -34);
  const astrolabe2 = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.14, 8, 28), lanternMat);
  astrolabe2.position.set(0, 38.2, -34);
  astrolabe2.rotation.x = Math.PI / 3;
  spireRings.push(astrolabe1, astrolabe2);
  group.add(spireBase, spireBand, spireRoof, spireOrb, astrolabe1, astrolabe2);

  // Distant floating blocky sky islands with glowing rune crystals
  const grassMat = new THREE.MeshStandardMaterial({ map: textures.grassFloor, roughness: 0.84 });
  const rockMat = new THREE.MeshStandardMaterial({ map: textures.cliffRock, roughness: 0.88 });
  const crystalGlow = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const islandOffsets = [
    [-46, 6.5, -24, 1.25],
    [48, 9.5, -28, 1.45],
    [-43, -2.5, 27, 1.05],
    [44, 4.5, 24, 1.2],
  ];
  for (const [ix, iy, iz, scale] of islandOffsets) {
    const island = new THREE.Group();
    const top = new THREE.Mesh(new THREE.CylinderGeometry(7.2 * scale, 6.2 * scale, 1.8 * scale, 7), grassMat);
    const belly = new THREE.Mesh(new THREE.ConeGeometry(6.2 * scale, 8.6 * scale, 7), rockMat);
    belly.rotation.x = Math.PI;
    belly.position.y = -4.8 * scale;
    const shard = new THREE.Mesh(new THREE.ConeGeometry(1.1 * scale, 4.2 * scale, 5), crystalGlow);
    shard.position.set(0, 2.8 * scale, 0);
    island.add(top, belly, shard);
    island.position.set(ix, iy, iz);
    group.add(island);
    floatingIslands.push(island);
  }

  // 1. Spell Rolling Altar (center)
  const altar = createRollAltarModel();
  altar.group.position.set(0, 0, -4.5);
  group.add(altar.group);
  zones.push({
    id: 'roll_altar',
    type: 'roll_altar',
    label: 'Spell Rolling Altar',
    actionHint: 'Press E to Roll Spells',
    position: new THREE.Vector3(0, 0, -4.5),
    radius: 4.2,
  });

  // 2. Loadout & Upgrades Tome (west)
  const tome = createLoadoutTomeModel();
  tome.group.position.set(-8.8, 0, -2.5);
  group.add(tome.group);
  zones.push({
    id: 'loadout_tome',
    type: 'loadout_tome',
    label: 'Spellbook & Upgrades',
    actionHint: 'Press E to Open Loadout & Upgrades',
    position: new THREE.Vector3(-8.8, 0, -2.5),
    radius: 3.6,
  });

  // 3. Training Dummy (east)
  const dummy = createTrainingDummyModel(textures);
  const dummyPos = new THREE.Vector3(9.6, 0, -2.5);
  dummy.group.position.copy(dummyPos);
  dummy.group.rotation.y = -0.45;
  group.add(dummy.group);
  zones.push({
    id: 'training_dummy',
    type: 'training_dummy',
    label: 'Arcane Training Dummy',
    actionHint: 'Cast spells (Left-Click) to test damage!',
    position: dummyPos.clone(),
    radius: 3.4,
  });

  // 4. Four Themed World Portals along north arc
  const portalPlacements = [
    { x: -11.2, z: -15.8, rotY: 0.34, pillarHex: 0x3f6212, type: 'portal_area1' as const },
    { x: -3.8, z: -19.0, rotY: 0.11, pillarHex: 0x292524, type: 'portal_area2' as const },
    { x: 3.8, z: -19.0, rotY: -0.11, pillarHex: 0x0369a1, type: 'portal_area3' as const },
    { x: 11.2, z: -15.8, rotY: -0.34, pillarHex: 0x312e81, type: 'portal_area4' as const },
  ];

  WORLD_AREAS.forEach((area, idx) => {
    const placement = portalPlacements[idx];
    const colorNum = parseInt(area.themeColor.replace('#', ''), 16);
    const portal = createPortalGateModel(colorNum, true, placement.pillarHex);
    portal.group.position.set(placement.x, 0, placement.z);
    portal.group.rotation.y = placement.rotY;
    group.add(portal.group);
    portalGates.push({
      areaId: area.id,
      group: portal.group,
      core: portal.core,
      themeColor: colorNum,
    });

    zones.push({
      id: placement.type,
      type: placement.type,
      label: `${area.name}`,
      actionHint: `Press E to Enter ${area.name}`,
      position: new THREE.Vector3(placement.x, 0, placement.z),
      radius: 3.8,
    });
  });

  return {
    group,
    zones,
    dummyBody: dummy.dummyBody,
    dummyPosition: dummyPos,
    altarCrystal: altar.crystal,
    altarRing: altar.ring,
    tomeGroup: tome.tome,
    portalGates,
    brazierFlames,
    spireRings,
    floatingIslands,
  };
}

export function buildArenaEnvironment(
  areaId: ArenaAreaId,
  textures: ProceduralTextureSet,
): ArenaSceneObjects {
  const group = new THREE.Group();
  const zones: InteractiveZone[] = [];
  const animatedProps: THREE.Object3D[] = [];
  const dummyObj = new THREE.Object3D();

  // Select ground texture & accent colors per area
  const floorTex =
    areaId === 'whispering_glade'
      ? textures.grassFloor
      : areaId === 'ember_caldera'
        ? textures.volcanicFloor
        : areaId === 'stormspire_ruins'
          ? textures.frostFloor
          : textures.astralFloor;

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(145, 48),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: areaId === 'stormspire_ruins' ? 0.55 : 0.85,
      metalness: areaId === 'astral_abyss' ? 0.25 : 0.05,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const ringColor =
    areaId === 'whispering_glade'
      ? 0xa3e635
      : areaId === 'ember_caldera'
        ? 0xf97316
        : areaId === 'stormspire_ruins'
          ? 0x38bdf8
          : 0xc084fc;

  const ringPath = new THREE.Mesh(
    new THREE.RingGeometry(33.2, 35.0, 48),
    new THREE.MeshStandardMaterial({
      color: ringColor,
      emissive: areaId === 'ember_caldera' || areaId === 'astral_abyss' ? ringColor : 0x000000,
      emissiveIntensity: areaId === 'ember_caldera' ? 1.2 : areaId === 'astral_abyss' ? 0.75 : 0,
      roughness: 0.7,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  ringPath.rotation.x = -Math.PI / 2;
  ringPath.position.y = 0.03;
  group.add(ringPath);

  // Outer stepped cliff ring (distinct rock material per area)
  const cliffMat =
    areaId === 'ember_caldera'
      ? new THREE.MeshStandardMaterial({ map: textures.basaltRock, roughness: 0.9 })
      : areaId === 'stormspire_ruins'
        ? new THREE.MeshStandardMaterial({ color: 0x0c4a6e, roughness: 0.6, metalness: 0.15 })
        : areaId === 'astral_abyss'
          ? new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.55, metalness: 0.35 })
          : new THREE.MeshStandardMaterial({ map: textures.cliffRock, roughness: 0.9 });

  const cliffCount = 36;
  const cliffInst = new THREE.InstancedMesh(new THREE.BoxGeometry(7.8, 8.6, 6.8), cliffMat, cliffCount);
  for (let i = 0; i < cliffCount; i++) {
    const a = (i / cliffCount) * Math.PI * 2;
    const dist = 42 + (i % 3) * 2.6;
    dummyObj.position.set(Math.cos(a) * dist, 3.0 + (i % 2) * 1.5, Math.sin(a) * dist);
    dummyObj.rotation.set(0, -a + (i % 5) * 0.14, 0);
    const s = 0.85 + (i % 4) * 0.16;
    dummyObj.scale.set(s, s * (0.9 + (i % 3) * 0.22), s);
    dummyObj.updateMatrix();
    cliffInst.setMatrixAt(i, dummyObj.matrix);
  }
  cliffInst.instanceMatrix.needsUpdate = true;
  cliffInst.computeBoundingSphere();
  cliffInst.receiveShadow = true;
  group.add(cliffInst);

  // Area-specific 3D Biomes & Landmarks
  if (areaId === 'whispering_glade') {
    const treeCount = 48;
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    const trunkInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.15, 4.4, 1.15), trunkMat, treeCount);
    const canopyInst = new THREE.InstancedMesh(new THREE.BoxGeometry(4.0, 3.8, 4.0), canopyMat, treeCount);
    const tint = new THREE.Color();

    for (let i = 0; i < treeCount; i++) {
      const a = (i / treeCount) * Math.PI * 2 + 0.06;
      const dist = 37 + (i % 3) * 3.8;
      const scale = 0.85 + ((i * 7) % 30) / 100;
      const tx = Math.cos(a) * dist;
      const tz = Math.sin(a) * dist;

      dummyObj.position.set(tx, 2.2 * scale, tz);
      dummyObj.rotation.set(0, a, 0);
      dummyObj.scale.setScalar(scale);
      dummyObj.updateMatrix();
      trunkInst.setMatrixAt(i, dummyObj.matrix);

      dummyObj.position.set(tx, 5.2 * scale, tz);
      dummyObj.rotation.set(0, a + 0.4, 0);
      dummyObj.updateMatrix();
      canopyInst.setMatrixAt(i, dummyObj.matrix);

      tint.setHSL(0.32 + (i % 5) * 0.018, 0.72, 0.44 + (i % 3) * 0.06);
      canopyInst.setColorAt(i, tint);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    canopyInst.computeBoundingSphere();
    trunkInst.castShadow = true;
    canopyInst.castShadow = true;
    group.add(trunkInst, canopyInst);

    // Glowing Giant Mushrooms
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.0,
      roughness: 0.3,
    });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
    for (const [mx, mz] of [[-18, -14], [20, -12], [-21, 12], [19, 14]]) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 1.4, 6), stemMat);
      stem.position.set(mx, 0.7, mz);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.8, 7), capMat);
      cap.position.set(mx, 1.68, mz);
      group.add(stem, cap);
    }
  } else if (areaId === 'ember_caldera') {
    // Glowing outer lava moat
    const lavaMoat = new THREE.Mesh(
      new THREE.RingGeometry(35.0, 41.2, 48),
      new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide }),
    );
    lavaMoat.rotation.x = -Math.PI / 2;
    lavaMoat.position.y = 0.04;
    group.add(lavaMoat);

    // Jagged obsidian basalt spires (InstancedMesh)
    const spireCount = 36;
    const spireMat = new THREE.MeshStandardMaterial({ map: textures.basaltRock, roughness: 0.75 });
    const spireInst = new THREE.InstancedMesh(new THREE.ConeGeometry(2.2, 11.5, 5), spireMat, spireCount);
    for (let i = 0; i < spireCount; i++) {
      const a = (i / spireCount) * Math.PI * 2 + 0.08;
      const dist = 37.5 + (i % 3) * 3.0;
      const s = 0.8 + (i % 4) * 0.25;
      dummyObj.position.set(Math.cos(a) * dist, 5.2 * s, Math.sin(a) * dist);
      dummyObj.rotation.set((i % 2 === 0 ? 1 : -1) * 0.12, a, 0.08);
      dummyObj.scale.set(s, s * 1.1, s);
      dummyObj.updateMatrix();
      spireInst.setMatrixAt(i, dummyObj.matrix);
    }
    spireInst.instanceMatrix.needsUpdate = true;
    spireInst.computeBoundingSphere();
    spireInst.castShadow = true;
    group.add(spireInst);

    // Glowing magma vents inside outer edges
    const magmaMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf97316,
      emissiveIntensity: 1.85,
      roughness: 0.2,
    });
    for (const [vx, vz] of [[-19, -14], [19, -13], [-21, 12], [20, 13]]) {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.9, 0.7, 6), spireMat);
      rim.position.set(vx, 0.35, vz);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.2, 6), magmaMat);
      core.position.set(vx, 0.65, vz);
      group.add(rim, core);
    }
  } else if (areaId === 'stormspire_ruins') {
    // Tall Ice Crystal Spires around the perimeter
    const iceCount = 40;
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.7,
      roughness: 0.15,
      metalness: 0.25,
    });
    const iceInst = new THREE.InstancedMesh(new THREE.ConeGeometry(1.7, 10.5, 6), iceMat, iceCount);
    for (let i = 0; i < iceCount; i++) {
      const a = (i / iceCount) * Math.PI * 2;
      const dist = 36.8 + (i % 3) * 3.2;
      const s = 0.8 + (i % 4) * 0.24;
      dummyObj.position.set(Math.cos(a) * dist, 4.8 * s, Math.sin(a) * dist);
      dummyObj.rotation.set(0.08, a, -0.06);
      dummyObj.scale.setScalar(s);
      dummyObj.updateMatrix();
      iceInst.setMatrixAt(i, dummyObj.matrix);
    }
    iceInst.instanceMatrix.needsUpdate = true;
    iceInst.computeBoundingSphere();
    group.add(iceInst);

    // 4 Thunder Conductor Pylons with spinning electric orbs
    const pylonStone = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5, metalness: 0.3 });
    const voltMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.9,
      roughness: 0.15,
    });
    for (const [px, pz] of [[-18, -15], [18, -15], [-20, 12], [20, 12]]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.2, 1.6), pylonStone);
      base.position.set(px, 2.6, pz);
      base.castShadow = true;
      const coil = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.14, 6, 16), iceMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(px, 4.8, pz);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), voltMat);
      orb.position.set(px, 6.2, pz);
      group.add(base, coil, orb);
      animatedProps.push(orb);
    }
  } else {
    // Astral Abyss: Amethyst Crystal Monoliths + Orbiting Celestial Rings Overhead
    const crystalCount = 34;
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.35,
    });
    const crystalInst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(2.3, 0), crystalMat, crystalCount);
    for (let i = 0; i < crystalCount; i++) {
      const a = (i / crystalCount) * Math.PI * 2;
      const dist = 37.2 + (i % 3) * 3.5;
      const s = 0.85 + (i % 4) * 0.25;
      dummyObj.position.set(Math.cos(a) * dist, 4.5 + (i % 3) * 1.4, Math.sin(a) * dist);
      dummyObj.rotation.set(i * 0.2, a, i * 0.15);
      dummyObj.scale.set(s * 0.8, s * 1.6, s * 0.8);
      dummyObj.updateMatrix();
      crystalInst.setMatrixAt(i, dummyObj.matrix);
    }
    crystalInst.instanceMatrix.needsUpdate = true;
    crystalInst.computeBoundingSphere();
    group.add(crystalInst);

    // Giant Celestial Sky Rings Overhead
    const ringMatGold = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    const ringMatViolet = new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xc026d3,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const skyRing1 = new THREE.Mesh(new THREE.TorusGeometry(28, 0.45, 8, 48), ringMatGold);
    skyRing1.position.set(0, 26, 0);
    skyRing1.rotation.x = Math.PI / 2.6;
    const skyRing2 = new THREE.Mesh(new THREE.TorusGeometry(21, 0.38, 8, 48), ringMatViolet);
    skyRing2.position.set(0, 26, 0);
    skyRing2.rotation.y = Math.PI / 3;
    group.add(skyRing1, skyRing2);
    animatedProps.push(skyRing1, skyRing2);
  }

  // Return to Wizard Tower portal (South edge)
  const returnPortal = createPortalGateModel(0x60a5fa, true, 0x334155);
  returnPortal.group.position.set(0, 0, 27);
  group.add(returnPortal.group);
  zones.push({
    id: 'portal_tower',
    type: 'portal_tower',
    label: 'Return to Wizard Tower',
    actionHint: 'Press E to Return to Wizard Tower',
    position: new THREE.Vector3(0, 0, 27),
    radius: 3.8,
  });

  // Enemy Spawn Monoliths along North / East / West perimeter
  const spawnPoints = [
    new THREE.Vector3(-22, 0, -22),
    new THREE.Vector3(0, 0, -27),
    new THREE.Vector3(22, 0, -22),
    new THREE.Vector3(-26, 0, 2),
    new THREE.Vector3(26, 0, 2),
  ];

  const monolithStoneColor =
    areaId === 'ember_caldera'
      ? 0x292524
      : areaId === 'stormspire_ruins'
        ? 0x0c4a6e
        : areaId === 'astral_abyss'
          ? 0x1e1b4b
          : 0x475569;
  const monolithMat = new THREE.MeshStandardMaterial({ color: monolithStoneColor, roughness: 0.78 });
  const runeTopMat = new THREE.MeshStandardMaterial({
    color: ringColor,
    emissive: ringColor,
    emissiveIntensity: 1.5,
  });

  for (const sp of spawnPoints) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.7, 1.35), monolithMat);
    pillar.position.set(sp.x, 1.35, sp.z);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), runeTopMat);
    crystal.position.set(sp.x, 3.3, sp.z);
    group.add(pillar, crystal);
    animatedProps.push(crystal);
  }

  return {
    areaId,
    group,
    zones,
    portalCore: returnPortal.core,
    spawnPoints,
    animatedProps,
  };
}
