import * as THREE from 'three';
import { ENEMY_DEFINITIONS } from '../shared/enemies';
import type { EnemyArchetype } from '../shared/types';
import type { ProceduralTextureSet } from './textures';

const enemyNameplateCache = new Map<string, THREE.CanvasTexture>();

function getEnemyNameplateTexture(label: string, isBoss: boolean): THREE.CanvasTexture {
  const key = `${isBoss ? 'B' : 'M'}:${label}`;
  const existing = enemyNameplateCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.font = `800 ${isBoss ? 30 : 28}px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#090b1c';
  ctx.strokeText(label, canvas.width / 2, canvas.height / 2);
  ctx.fillStyle = isBoss ? '#F2C653' : '#f8fafc';
  ctx.fillText(label, canvas.width / 2, canvas.height / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  enemyNameplateCache.set(key, tex);
  return tex;
}

const plotSignCache = new Map<string, THREE.CanvasTexture>();

export function getPlotSignTexture(
  title: string,
  subtitle: string,
  accentColor: string,
  highlighted: boolean,
): THREE.CanvasTexture {
  const key = `${title}|${subtitle}|${accentColor}|${highlighted ? '1' : '0'}`;
  const existing = plotSignCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Chunky wooden/arcane signboard
  ctx.fillStyle = highlighted ? '#1e1b4b' : '#111530';
  ctx.strokeStyle = highlighted ? '#F2C653' : accentColor;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(10, 10, canvas.width - 20, canvas.height - 20, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  ctx.font = '800 38px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#090b1c';
  ctx.strokeText(title, canvas.width / 2, 52);
  ctx.fillStyle = highlighted ? '#F2C653' : '#f8fafc';
  ctx.fillText(title, canvas.width / 2, 52);

  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeText(subtitle, canvas.width / 2, 102);
  ctx.fillStyle = highlighted ? '#45D69A' : '#cbd5e1';
  ctx.fillText(subtitle, canvas.width / 2, 102);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  plotSignCache.set(key, tex);
  return tex;
}

export function disposeSharedModelCaches() {
  enemyNameplateCache.forEach((tex) => tex.dispose());
  enemyNameplateCache.clear();
  plotSignCache.forEach((tex) => tex.dispose());
  plotSignCache.clear();
}

export interface WizardRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArmGroup: THREE.Group;
  staffOrb: THREE.Mesh;
  shieldBubble: THREE.Mesh;
  hatGroup: THREE.Group;
  relicHalo: THREE.Mesh;
  robeMat: THREE.MeshStandardMaterial;
  capeMat: THREE.MeshStandardMaterial;
  hatMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  staffRingMat: THREE.MeshStandardMaterial;
  relicMat: THREE.MeshStandardMaterial;
}

export function createWizardRig(): WizardRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const bootMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.72, metalness: 0.12 });
  const robeMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.58, metalness: 0.08 });
  const capeMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.56, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfcd5b5, roughness: 0.58, metalness: 0.04 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.5,
    roughness: 0.18,
  });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.55, metalness: 0.14 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75, metalness: 0.08 });
  const staffRingMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.88 });
  const orbMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: 0x3b82f6,
    emissiveIntensity: 2.1,
    roughness: 0.1,
    metalness: 0.25,
  });
  const relicMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xfacc15,
    emissiveIntensity: 1.5,
    roughness: 0.18,
    metalness: 0.65,
  });

  // Booted legs with gold cuff trims
  const legGeo = new THREE.BoxGeometry(0.32, 0.72, 0.34);
  const cuffGeo = new THREE.BoxGeometry(0.36, 0.11, 0.38);
  const leftLeg = new THREE.Mesh(legGeo, bootMat);
  leftLeg.position.set(-0.2, 0.36, 0);
  leftLeg.castShadow = true;
  const lCuff = new THREE.Mesh(cuffGeo, trimMat);
  lCuff.position.y = 0.26;
  leftLeg.add(lCuff);
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, bootMat);
  rightLeg.position.set(0.2, 0.36, 0);
  rightLeg.castShadow = true;
  const rCuff = new THREE.Mesh(cuffGeo, trimMat);
  rCuff.position.y = 0.26;
  rightLeg.add(rCuff);
  bodyGroup.add(rightLeg);

  // Layered Robe Torso + Gold Collar + Sash
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.94, 0.54), robeMat);
  torso.position.set(0, 1.18, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const frontTabard = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.88, 0.58), capeMat);
  frontTabard.position.set(0, 1.15, 0.01);
  bodyGroup.add(frontTabard);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.14, 0.62), trimMat);
  collar.position.set(0, 1.62, 0);
  bodyGroup.add(collar);

  // Shoulder Pauldrons
  const pauldronGeo = new THREE.BoxGeometry(0.38, 0.22, 0.42);
  const lPauldron = new THREE.Mesh(pauldronGeo, trimMat);
  lPauldron.position.set(-0.58, 1.64, 0);
  lPauldron.rotation.z = 0.22;
  const rPauldron = lPauldron.clone();
  rPauldron.position.x = 0.58;
  rPauldron.rotation.z = -0.22;
  bodyGroup.add(lPauldron, rPauldron);

  // Belt & ornate gem buckle
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.15, 0.58), bootMat);
  belt.position.set(0, 0.82, 0);
  bodyGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.08), trimMat);
  buckle.position.set(0, 0.82, 0.29);
  bodyGroup.add(buckle);

  // Layered Cape + Gold Clasp Studs
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.12, 0.11), capeMat);
  cape.position.set(0, 1.1, -0.32);
  cape.rotation.x = 0.12;
  cape.castShadow = true;
  const capeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.12), trimMat);
  capeTrim.position.set(0, 0.58, -0.38);
  capeTrim.rotation.x = 0.12;
  bodyGroup.add(cape, capeTrim);

  // Head + Expressive Eyes
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.66, 0.66), skinMat);
  head.position.set(0, 1.98, 0);
  head.castShadow = true;
  bodyGroup.add(head);

  const eyeGeo = new THREE.BoxGeometry(0.13, 0.13, 0.06);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.15, 2.01, 0.33);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.15, 2.01, 0.33);
  bodyGroup.add(leftEye, rightEye);

  // Overhauled Archmage Wizard Hat (Double-tier Brim + Gilded Band + Star Crest + Bent Cone)
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 2.32, 0);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.9, 0.1, 8), hatMat);
  brim.castShadow = true;
  const brimRim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.035, 6, 16), trimMat);
  brimRim.rotation.x = Math.PI / 2;
  brimRim.position.y = 0.02;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.16, 8), trimMat);
  band.position.y = 0.13;
  const crestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), orbMat);
  crestGem.position.set(0, 0.16, 0.48);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.95, 8), hatMat);
  cone.position.set(0, 0.58, -0.08);
  cone.rotation.x = -0.18;
  cone.castShadow = true;
  hatGroup.add(brim, brimRim, band, crestGem, cone);
  bodyGroup.add(hatGroup);

  // Floating Relic Crown / Aura Halo
  const relicHalo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 6, 16), relicMat);
  relicHalo.position.set(0, 3.28, -0.05);
  relicHalo.rotation.x = Math.PI / 2;
  relicHalo.visible = false;
  bodyGroup.add(relicHalo);

  // Left Arm
  const armGeo = new THREE.BoxGeometry(0.26, 0.78, 0.28);
  const leftArm = new THREE.Mesh(armGeo, robeMat);
  leftArm.position.set(-0.58, 1.24, 0);
  leftArm.castShadow = true;
  bodyGroup.add(leftArm);

  // Right Arm + Overhauled Arcane Staff Group
  const rightArmGroup = new THREE.Group();
  rightArmGroup.position.set(0.58, 1.52, 0);
  const rightArmMesh = new THREE.Mesh(armGeo, robeMat);
  rightArmMesh.position.set(0, -0.28, 0);
  rightArmMesh.castShadow = true;
  rightArmGroup.add(rightArmMesh);

  const staffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 2.25, 6), woodMat);
  staffShaft.position.set(0.06, -0.1, 0.45);
  staffShaft.rotation.x = Math.PI / 2.8;
  staffShaft.castShadow = true;
  rightArmGroup.add(staffShaft);

  // Forked Gold Cradle Prongs at Staff Tip
  const staffCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.18, 6), staffRingMat);
  staffCollar.position.set(0.06, 0.24, 1.22);
  staffCollar.rotation.x = Math.PI / 2.8;
  rightArmGroup.add(staffCollar);

  const staffRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 6, 12), staffRingMat);
  staffRing.position.set(0.06, 0.38, 1.44);
  rightArmGroup.add(staffRing);

  const staffOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), orbMat);
  staffOrb.position.set(0.06, 0.38, 1.44);
  rightArmGroup.add(staffOrb);

  bodyGroup.add(rightArmGroup);

  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(1.48, 18, 14),
    new THREE.MeshPhysicalMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.26,
      roughness: 0.15,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  shieldBubble.position.y = 1.25;
  shieldBubble.visible = false;
  root.add(shieldBubble);

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArmGroup,
    staffOrb,
    shieldBubble,
    hatGroup,
    relicHalo,
    robeMat,
    capeMat,
    hatMat,
    trimMat,
    staffRingMat,
    relicMat,
  };
}

export interface EnemyRig {
  root: THREE.Group;
  body: THREE.Group;
  leftLimb?: THREE.Mesh;
  rightLimb?: THREE.Mesh;
  coreMesh?: THREE.Mesh;
  hpBarGroup: THREE.Group;
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  hitMaterials: THREE.MeshStandardMaterial[];
}

export function createEnemyRig(archetype: EnemyArchetype): EnemyRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const hitMaterials: THREE.MeshStandardMaterial[] = [];

  const reg = (mat: THREE.MeshStandardMaterial) => {
    hitMaterials.push(mat);
    return mat;
  };

  let leftLimb: THREE.Mesh | undefined;
  let rightLimb: THREE.Mesh | undefined;
  let coreMesh: THREE.Mesh | undefined;
  let barHeight = 2.1;

  // Helper to build blocky humanoid/brute/boss rigs cleanly
  const buildHumanoid = (
    skinHex: number,
    armorHex: number,
    accentHex: number,
    scale = 1,
    hasStaff = false,
    hasHorns = false,
  ) => {
    const skinMat = reg(new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.62 }));
    const armorMat = reg(new THREE.MeshStandardMaterial({ color: armorHex, roughness: 0.55, metalness: 0.2 }));
    const accentMat = reg(
      new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      }),
    );

    leftLimb = new THREE.Mesh(new THREE.BoxGeometry(0.28 * scale, 0.58 * scale, 0.3 * scale), armorMat);
    leftLimb.position.set(-0.18 * scale, 0.29 * scale, 0);
    rightLimb = leftLimb.clone();
    rightLimb.position.x = 0.18 * scale;

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72 * scale, 0.78 * scale, 0.46 * scale), armorMat);
    torso.position.y = 0.92 * scale;
    torso.castShadow = true;

    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42 * scale, 0.42 * scale, 0.5 * scale), accentMat);
    chestPlate.position.y = 0.98 * scale;

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.58 * scale, 0.54 * scale, 0.56 * scale), skinMat);
    head.position.y = 1.58 * scale;
    head.castShadow = true;

    const lEye = new THREE.Mesh(new THREE.BoxGeometry(0.11 * scale, 0.1 * scale, 0.06 * scale), accentMat);
    lEye.position.set(-0.14 * scale, 1.6 * scale, 0.29 * scale);
    const rEye = lEye.clone();
    rEye.position.x = 0.14 * scale;

    const lPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.3 * scale, 0.22 * scale, 0.36 * scale), accentMat);
    lPauldron.position.set(-0.48 * scale, 1.24 * scale, 0);
    const rPauldron = lPauldron.clone();
    rPauldron.position.x = 0.48 * scale;

    body.add(leftLimb, rightLimb, torso, chestPlate, head, lEye, rEye, lPauldron, rPauldron);

    if (hasHorns) {
      const hornGeo = new THREE.ConeGeometry(0.11 * scale, 0.42 * scale, 5);
      const lHorn = new THREE.Mesh(hornGeo, accentMat);
      lHorn.position.set(-0.24 * scale, 1.96 * scale, 0);
      lHorn.rotation.z = 0.35;
      const rHorn = new THREE.Mesh(hornGeo, accentMat);
      rHorn.position.set(0.24 * scale, 1.96 * scale, 0);
      rHorn.rotation.z = -0.35;
      body.add(lHorn, rHorn);
    }

    if (hasStaff) {
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045 * scale, 0.04 * scale, 1.2 * scale, 5),
        new THREE.MeshStandardMaterial({ color: 0x451a03 }),
      );
      rod.position.set(0.52 * scale, 1.05 * scale, 0.48 * scale);
      rod.rotation.x = Math.PI / 3.2;
      coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.16 * scale, 0), accentMat);
      coreMesh.position.set(0.52 * scale, 1.38 * scale, 0.94 * scale);
      body.add(rod, coreMesh);
    } else {
      coreMesh = chestPlate;
    }
  };

  if (archetype === 'slime_sprout' || archetype === 'magma_imp' || archetype === 'frost_wisp' || archetype === 'void_stalker') {
    // Agile Swarm Creatures (Overhauled per-area silhouettes!)
    barHeight = 1.65;
    if (archetype === 'slime_sprout') {
      const outerMat = reg(
        new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.18, transparent: true, opacity: 0.86 }),
      );
      const coreMat = reg(
        new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x22c55e, emissiveIntensity: 0.75 }),
      );
      const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
      const outer = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 1.15), outerMat);
      outer.position.y = 0.48;
      outer.castShadow = true;
      coreMesh = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.62), coreMat);
      coreMesh.position.y = 0.48;
      const leafL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.18), coreMat);
      leafL.position.set(-0.18, 1.06, 0);
      leafL.rotation.z = 0.4;
      const leafR = leafL.clone();
      leafR.position.x = 0.18;
      leafR.rotation.z = -0.4;
      const lEye = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.08), eyeMat);
      lEye.position.set(-0.24, 0.56, 0.58);
      const rEye = lEye.clone();
      rEye.position.x = 0.24;
      body.add(outer, coreMesh, leafL, leafR, lEye, rEye);
    } else if (archetype === 'magma_imp') {
      buildHumanoid(0xf97316, 0x7c2d12, 0xfde047, 0.82, false, true);
    } else if (archetype === 'frost_wisp') {
      const iceMat = reg(
        new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 1.2, roughness: 0.15 }),
      );
      const crystalMat = reg(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xbae6fd, emissiveIntensity: 1.4 }));
      coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), iceMat);
      coreMesh.position.y = 0.95;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.07, 5, 12), crystalMat);
      ring.position.y = 0.95;
      ring.rotation.x = Math.PI / 2.6;
      body.add(coreMesh, ring);
    } else {
      // void_stalker
      buildHumanoid(0x581c87, 0x1e1b4b, 0xf472b6, 0.88, false, true);
    }
  } else if (
    archetype === 'goblin_hexer' ||
    archetype === 'ash_cultist' ||
    archetype === 'storm_acolyte' ||
    archetype === 'astral_mage'
  ) {
    // Ranged Casters across Areas 1-4
    barHeight = 2.45;
    if (archetype === 'goblin_hexer') {
      buildHumanoid(0x84cc16, 0x6b21a8, 0xc084fc, 1.0, true, false);
    } else if (archetype === 'ash_cultist') {
      buildHumanoid(0x450a0a, 0x991b1b, 0xfb923c, 1.04, true, true);
    } else if (archetype === 'storm_acolyte') {
      buildHumanoid(0xe0f2fe, 0x0369a1, 0xfef08a, 1.06, true, false);
    } else {
      buildHumanoid(0x312e81, 0x1e1b4b, 0xfef08a, 1.1, true, true);
    }
  } else if (
    archetype === 'moss_golem' ||
    archetype === 'obsidian_brute' ||
    archetype === 'glacial_sentinel' ||
    archetype === 'chronos_knight'
  ) {
    // Heavy Brutes across Areas 1-4
    barHeight = 3.2;
    const primary =
      archetype === 'moss_golem'
        ? 0x64748b
        : archetype === 'obsidian_brute'
          ? 0x292524
          : archetype === 'glacial_sentinel'
            ? 0x7dd3fc
            : 0x312e81;
    const accent =
      archetype === 'moss_golem'
        ? 0x34d399
        : archetype === 'obsidian_brute'
          ? 0xf97316
          : archetype === 'glacial_sentinel'
            ? 0x0284c7
            : 0xfacc15;
    buildHumanoid(primary, primary, accent, 1.48, false, archetype !== 'moss_golem');
  } else {
    // AREA BOSSES (Wave 5, 10, 15...)
    barHeight = 4.9;
    const bossBark =
      archetype === 'glade_warden'
        ? 0x78350f
        : archetype === 'caldera_colossus'
          ? 0x292524
          : archetype === 'stormfrost_titan'
            ? 0x0c4a6e
            : 0x1e1b4b;
    const bossArmor =
      archetype === 'glade_warden'
        ? 0x15803d
        : archetype === 'caldera_colossus'
          ? 0x991b1b
          : archetype === 'stormfrost_titan'
            ? 0x38bdf8
            : 0x4c1d95;
    const bossGlow =
      archetype === 'glade_warden'
        ? 0xfacc15
        : archetype === 'caldera_colossus'
          ? 0xfb923c
          : archetype === 'stormfrost_titan'
            ? 0x5eead4
            : 0xfef08a;

    const bodyMat = reg(new THREE.MeshStandardMaterial({ color: bossBark, roughness: 0.75 }));
    const armorMat = reg(new THREE.MeshStandardMaterial({ color: bossArmor, roughness: 0.55, metalness: 0.25 }));
    const glowMat = reg(
      new THREE.MeshStandardMaterial({ color: bossGlow, emissive: bossGlow, emissiveIntensity: 1.9, roughness: 0.15 }),
    );

    leftLimb = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.45, 0.74), bodyMat);
    leftLimb.position.set(-0.65, 0.72, 0);
    leftLimb.castShadow = true;
    rightLimb = leftLimb.clone();
    rightLimb.position.x = 0.65;

    const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.1, 1.4), bodyMat);
    trunk.position.y = 2.2;
    trunk.castShadow = true;

    const shoulderArmorL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 1.3), armorMat);
    shoulderArmorL.position.set(-1.35, 3.05, 0);
    const shoulderArmorR = shoulderArmorL.clone();
    shoulderArmorR.position.x = 1.35;

    const crown1 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.7, 2.0), armorMat);
    crown1.position.y = 3.55;
    const crown2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), glowMat);
    crown2.position.y = 4.35;

    const lEye = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.14), glowMat);
    lEye.position.set(-0.4, 2.7, 0.72);
    const rEye = lEye.clone();
    rEye.position.x = 0.4;

    coreMesh = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.11, 6, 18), glowMat);
    coreMesh.position.set(0, 2.35, 0);
    coreMesh.rotation.x = Math.PI / 2;

    const lClub = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.95, 0.6), bodyMat);
    lClub.position.set(-1.38, 1.95, 0.25);
    lClub.castShadow = true;
    const rClub = lClub.clone();
    rClub.position.x = 1.38;

    body.add(
      leftLimb,
      rightLimb,
      trunk,
      shoulderArmorL,
      shoulderArmorR,
      crown1,
      crown2,
      lEye,
      rEye,
      coreMesh,
      lClub,
      rClub,
    );
  }

  // World-space floating nameplate + left-anchored health bar
  const def = ENEMY_DEFINITIONS[archetype];
  const isBoss = def.isBoss;
  const barWidth = isBoss ? 3.2 : 1.55;
  const barInnerWidth = barWidth - 0.1;

  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.y = barHeight;

  const hpBarBg = new THREE.Mesh(
    new THREE.PlaneGeometry(barWidth, isBoss ? 0.26 : 0.2),
    new THREE.MeshBasicMaterial({ color: 0x090d1a, side: THREE.DoubleSide }),
  );

  const fillGeo = new THREE.PlaneGeometry(barInnerWidth, isBoss ? 0.16 : 0.12);
  fillGeo.translate(barInnerWidth / 2, 0, 0);
  const hpBarFill = new THREE.Mesh(
    fillGeo,
    new THREE.MeshBasicMaterial({ color: isBoss ? 0xf97316 : 0x45d69a, side: THREE.DoubleSide }),
  );
  hpBarFill.position.set(-barInnerWidth / 2, 0, 0.012);

  const nameTex = getEnemyNameplateTexture(def.name, isBoss);
  const namePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(isBoss ? 3.4 : 2.1, isBoss ? 0.68 : 0.42),
    new THREE.MeshBasicMaterial({
      map: nameTex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  namePlane.position.set(0, isBoss ? 0.36 : 0.25, 0.015);
  namePlane.renderOrder = 15;

  hpBarGroup.add(hpBarBg, hpBarFill, namePlane);
  root.add(hpBarGroup);

  return {
    root,
    body,
    leftLimb,
    rightLimb,
    coreMesh,
    hpBarGroup,
    hpBarBg,
    hpBarFill,
    hitMaterials,
  };
}

export function createTrainingDummyModel(textures: ProceduralTextureSet): {
  group: THREE.Group;
  dummyBody: THREE.Group;
} {
  const group = new THREE.Group();
  const dummyBody = new THREE.Group();
  group.add(dummyBody);

  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.72 });
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.8 });
  const targetMat = new THREE.MeshStandardMaterial({ map: textures.targetShield, roughness: 0.4 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 0.24, 8), woodMat);
  base.position.y = 0.12;
  base.receiveShadow = true;
  const baseTrim = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.05, 6, 16), goldMat);
  baseTrim.rotation.x = Math.PI / 2;
  baseTrim.position.y = 0.24;
  group.add(base, baseTrim);

  const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.9, 0.26), woodMat);
  post.position.y = 1.0;
  post.castShadow = true;
  dummyBody.add(post);

  const cross = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.24, 0.24), woodMat);
  cross.position.y = 1.48;
  dummyBody.add(cross);

  // Armored shoulders on dummy
  const padL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.34), goldMat);
  padL.position.set(-0.72, 1.54, 0);
  const padR = padL.clone();
  padR.position.x = 0.72;
  dummyBody.add(padL, padR);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.0, 0.64), hayMat);
  torso.position.y = 1.48;
  torso.castShadow = true;
  dummyBody.add(torso);

  const bullseye = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.09, 16), targetMat);
  bullseye.rotation.x = Math.PI / 2;
  bullseye.position.set(0, 1.48, 0.35);
  dummyBody.add(bullseye);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.58), hayMat);
  head.position.y = 2.3;
  dummyBody.add(head);

  const practiceHat = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.8, 6), hatMat);
  practiceHat.position.y = 2.94;
  dummyBody.add(practiceHat);

  return { group, dummyBody };
}

export function createRollAltarModel(): {
  group: THREE.Group;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
  rings: THREE.Mesh[];
  pedestals: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2c653, roughness: 0.22, metalness: 0.85 });
  const purpleMat = new THREE.MeshStandardMaterial({
    color: 0x7654d9,
    emissive: 0x7654d9,
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.35,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x35b9e8,
    emissive: 0x7654d9,
    emissiveIntensity: 1.85,
    roughness: 0.08,
    metalness: 0.35,
  });

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.2, 0.4, 8), stoneMat);
  dais.position.y = 0.2;
  dais.receiveShadow = true;
  group.add(dais);

  const daisTrim = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.08, 6, 28), goldMat);
  daisTrim.rotation.x = Math.PI / 2;
  daisTrim.position.y = 0.4;
  group.add(daisTrim);

  // 8 surrounding Roll Multiplier pedestals
  const pedestals: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const pedGroup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.95, 6), stoneMat);
    pedGroup.position.set(Math.cos(a) * 2.35, 0.85, Math.sin(a) * 2.35);
    pedGroup.castShadow = true;
    const pedGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), crystalMat);
    pedGem.position.set(0, 0.65, 0);
    pedGroup.add(pedGem);
    group.add(pedGroup);
    pedestals.push(pedGroup);
  }

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.98, 1.38, 8), stoneMat);
  pedestal.position.y = 1.08;
  pedestal.castShadow = true;
  group.add(pedestal);

  const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.16, 8), goldMat);
  trim.position.y = 1.78;
  group.add(trim);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), crystalMat);
  crystal.position.y = 2.95;
  crystal.castShadow = true;
  group.add(crystal);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.07, 8, 28), goldMat);
  ring.position.y = 2.95;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.055, 8, 28), purpleMat);
  ring2.position.y = 2.95;
  ring2.rotation.x = Math.PI / 3;
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.05, 8, 28), crystalMat);
  ring3.position.y = 2.95;
  ring3.rotation.y = Math.PI / 4;
  group.add(ring, ring2, ring3);

  return { group, crystal, ring, rings: [ring, ring2, ring3], pedestals };
}

export function createLoadoutTomeModel(): {
  group: THREE.Group;
  tome: THREE.Group;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.62 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.88 });
  const coverMat = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.42, metalness: 0.22 });
  const pageMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.35 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, 0.3, 8), stoneMat);
  base.position.y = 0.15;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.05, 6, 20), goldMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.3;
  group.add(base, ring);

  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.3, 0.76), stoneMat);
  pillar.position.y = 0.95;
  pillar.castShadow = true;
  group.add(pillar);

  const tome = new THREE.Group();
  tome.position.set(0, 2.08, 0);
  tome.rotation.x = 0.35;

  const leftCover = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.09, 0.86), coverMat);
  leftCover.position.set(-0.33, 0, 0);
  leftCover.rotation.z = -0.18;
  const rightCover = leftCover.clone();
  rightCover.position.x = 0.33;
  rightCover.rotation.z = 0.18;

  const pages = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.1, 0.78), pageMat);
  pages.position.y = 0.05;

  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), goldMat);
  emblem.position.set(0, 0.44, 0);

  tome.add(leftCover, rightCover, pages, emblem);
  group.add(tome);

  return { group, tome };
}

export function createEquipmentStationModel(textures: ProceduralTextureSet): {
  group: THREE.Group;
  forgeGlow: THREE.Mesh;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.76 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.56 });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xf97316,
    emissiveIntensity: 1.75,
    roughness: 0.25,
  });

  const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.24, 8), stoneMat);
  floor.position.y = 0.12;
  floor.receiveShadow = true;
  group.add(floor);

  // Timber Forge Awning
  for (const [px, pz] of [
    [-1.4, -1.2],
    [1.4, -1.2],
    [-1.4, 1.2],
    [1.4, 1.2],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.7, 0.24), woodMat);
    post.position.set(px, 1.45, pz);
    post.castShadow = true;
    group.add(post);
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.65, 1.25, 4), roofMat);
  roof.position.y = 3.4;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  group.add(roof);

  // Hearth & Glowing Forge Fire
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.15, 0.9), stoneMat);
  hearth.position.set(-0.75, 0.78, -0.55);
  hearth.castShadow = true;
  const forgeGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), emberMat);
  forgeGlow.position.set(-0.75, 1.5, -0.55);
  group.add(hearth, forgeGlow);

  // Anvil + Hammer
  const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.55), woodMat);
  anvilBase.position.set(0.65, 0.45, 0.4);
  const anvilTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.48), steelMat);
  anvilTop.position.set(0.65, 0.88, 0.4);
  anvilTop.castShadow = true;
  group.add(anvilBase, anvilTop);

  // Armor Stand beside Anvil
  const standPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.7, 6), woodMat);
  standPost.position.set(1.0, 1.0, -0.65);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.75, 0.34), steelMat);
  chest.position.set(1.0, 1.45, -0.65);
  group.add(standPost, chest);

  return { group, forgeGlow };
}

export function createGemStationModel(textures: ProceduralTextureSet): {
  group: THREE.Group;
  centerCrystal: THREE.Mesh;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.74 });
  const awningMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.48 });
  const sapphireMat = new THREE.MeshStandardMaterial({
    color: 0x35b9e8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.55,
    roughness: 0.12,
    metalness: 0.35,
  });
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: 0x45d69a,
    emissive: 0x10b981,
    emissiveIntensity: 1.2,
    roughness: 0.15,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.45, 0.24, 8), stoneMat);
  base.position.y = 0.12;
  base.receiveShadow = true;
  group.add(base);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.05, 1.25), woodMat);
  counter.position.set(0, 0.72, 0.1);
  counter.castShadow = true;
  group.add(counter);

  for (const px of [-1.05, 1.05]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.35, 0.18), woodMat);
    post.position.set(px, 1.7, -0.35);
    group.add(post);
  }

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.22, 1.65), awningMat);
  canopy.position.set(0, 2.88, -0.05);
  canopy.rotation.x = 0.14;
  canopy.castShadow = true;
  group.add(canopy);

  const centerCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), sapphireMat);
  centerCrystal.position.set(0, 1.92, 0.15);
  centerCrystal.castShadow = true;
  group.add(centerCrystal);

  const sideGemL = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 5), emeraldMat);
  sideGemL.position.set(-0.76, 1.52, 0.2);
  sideGemL.rotation.z = 0.2;
  const sideGemR = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.56, 5), sapphireMat);
  sideGemR.position.set(0.76, 1.5, 0.2);
  sideGemR.rotation.z = -0.2;
  group.add(sideGemL, sideGemR);

  return { group, centerCrystal };
}

export function createAscensionPlatformModel(): {
  group: THREE.Group;
  ring: THREE.Mesh;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.52, metalness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf2c653,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.8,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x35b9e8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.6,
    roughness: 0.15,
  });

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.8, 0.55, 8), stoneMat);
  deck.position.y = -0.275;
  deck.receiveShadow = true;
  group.add(deck);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(5.15, 0.16, 8, 32), goldMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.04;
  group.add(ring);

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.1, 0.42), stoneMat);
    pillar.position.set(Math.cos(a) * 4.4, 0.55, Math.sin(a) * 4.4);
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), glowMat);
    beacon.position.set(Math.cos(a) * 4.4, 1.35, Math.sin(a) * 4.4);
    group.add(pillar, beacon);
  }

  return { group, ring };
}

export type PortalWorldStyle = 'forest' | 'ruins' | 'space' | 'heaven' | 'tower';

export function createPortalGateModel(
  colorHex: number,
  unlocked: boolean,
  pillarColorHex = 0x475569,
  style: PortalWorldStyle = 'tower',
  textures?: ProceduralTextureSet,
): { group: THREE.Group; core: THREE.Mesh; floorCore: THREE.Mesh; trimMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: unlocked ? pillarColorHex : 0x1e293b,
    roughness: 0.68,
    metalness: 0.22,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: unlocked ? colorHex : 0x475569,
    emissive: unlocked ? colorHex : 0x000000,
    emissiveIntensity: unlocked ? 1.15 : 0,
    roughness: 0.22,
    metalness: 0.5,
  });

  // Circular stone plinth & ground vortex pool
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.9, 0.34, 16), stoneMat);
  plinth.position.y = 0.17;
  plinth.receiveShadow = true;
  group.add(plinth);

  const coreMat = new THREE.MeshBasicMaterial({
    map: textures?.portalVortex,
    color: unlocked ? colorHex : 0x1e293b,
    transparent: true,
    opacity: unlocked ? 0.92 : 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const floorCore = new THREE.Mesh(
    new THREE.CircleGeometry(2.2, 24),
    new THREE.MeshBasicMaterial({
      map: textures?.portalVortex,
      color: unlocked ? colorHex : 0x1e293b,
      transparent: true,
      opacity: unlocked ? 0.78 : 0.35,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  floorCore.rotation.x = -Math.PI / 2;
  floorCore.position.y = 0.36;
  group.add(floorCore);

  // Circular Ring Gate
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.32, 10, 32), stoneMat);
  outerRing.position.set(0, 2.85, 0);
  outerRing.castShadow = true;
  const innerAccentRing = new THREE.Mesh(new THREE.TorusGeometry(2.14, 0.11, 8, 32), trimMat);
  innerAccentRing.position.set(0, 2.85, 0);
  group.add(outerRing, innerAccentRing);

  // Side support pedestals for ring stability
  const lSup = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.35, 0.8), stoneMat);
  lSup.position.set(-2.1, 0.85, 0);
  const rSup = lSup.clone();
  rSup.position.x = 2.1;
  group.add(lSup, rSup);

  // World-Specific Ornaments around Circular Frame
  if (style === 'forest') {
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
    const bloomMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 0.4 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.45), leafMat);
      leaf.position.set(Math.cos(a) * 2.48, 2.85 + Math.sin(a) * 2.48, 0.15);
      leaf.rotation.z = a;
      group.add(leaf);
      if (i % 2 === 0) {
        const flower = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), bloomMat);
        flower.position.set(Math.cos(a) * 2.66, 2.85 + Math.sin(a) * 2.66, 0.32);
        group.add(flower);
      }
    }
  } else if (style === 'ruins') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.2;
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.58), stoneMat);
      block.position.set(Math.cos(a) * 2.65, 2.85 + Math.sin(a) * 2.65, 0);
      block.rotation.z = a * 0.7;
      group.add(block);
    }
  } else if (style === 'space') {
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), trimMat);
      gem.position.set(Math.cos(a) * 2.55, 2.85 + Math.sin(a) * 2.55, 0);
      group.add(gem);
    }
  } else if (style === 'heaven') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.78, 4), trimMat);
      ray.position.set(Math.cos(a) * 2.75, 2.85 + Math.sin(a) * 2.75, 0);
      ray.rotation.z = a - Math.PI / 2;
      group.add(ray);
    }
  } else {
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), trimMat);
    crest.position.set(0, 5.42, 0);
    group.add(crest);
  }

  // Spinning Vortex Core
  const core = new THREE.Mesh(new THREE.CircleGeometry(2.08, 28), coreMat);
  core.position.set(0, 2.85, 0);
  group.add(core);

  return { group, core, floorCore, trimMat };
}

export function createSummonRig(colorHex: string, accentHex: string): THREE.Group {
  const group = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    emissive: new THREE.Color(colorHex),
    emissiveIntensity: 0.95,
    roughness: 0.2,
    metalness: 0.25,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.65,
    roughness: 0.12,
  });

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), mainMat);
  core.castShadow = true;
  group.add(core);

  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), accentMat);
  crown.position.y = 0.68;
  group.add(crown);

  const haloOuter = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 6, 18), accentMat);
  haloOuter.rotation.x = Math.PI / 2;
  group.add(haloOuter);

  const haloInner = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 6, 14), mainMat);
  haloInner.rotation.y = Math.PI / 3;
  group.add(haloInner);

  const lWing = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.18, 0.24), accentMat);
  lWing.position.set(-0.68, 0.12, 0);
  lWing.rotation.z = 0.38;
  const rWing = lWing.clone();
  rWing.position.x = 0.68;
  rWing.rotation.z = -0.38;
  group.add(lWing, rWing);

  return group;
}

export function createOrbitalBladeMesh(colorHex: string, accentHex: string): THREE.Group {
  const group = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    emissive: new THREE.Color(colorHex),
    emissiveIntensity: 1.5,
    roughness: 0.16,
    metalness: 0.55,
  });
  const gemMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.9,
  });

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 1.05), bladeMat);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.35, 4), gemMat);
  tip.rotation.x = Math.PI / 2;
  tip.position.z = 0.68;
  const hilt = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), gemMat);
  group.add(blade, tip, hilt);
  return group;
}

export function createRisingMiddleArenaModel(
  stoneDeckMat: THREE.MeshStandardMaterial,
  parapetMat: THREE.MeshStandardMaterial,
  goldMat: THREE.MeshStandardMaterial,
  crystalMat: THREE.MeshStandardMaterial,
  textures: ProceduralTextureSet,
  arenaRadius = 13.6,
  layerStepY = 0.44,
  maxLayersPerTier = 50,
): {
  group: THREE.Group;
  arenaDeckGroup: THREE.Group;
  layerColumnInst: THREE.InstancedMesh;
  milestoneCollarInst: THREE.InstancedMesh;
  barrierMesh: THREE.Mesh;
  liftRings: THREE.Mesh[];
  obeliskCrystals: THREE.Mesh[];
  ascensionCrownGroup: THREE.Group;
  arenaSpawnPoints: THREE.Vector3[];
  pedestalSignMesh: THREE.Mesh;
} {
  const group = new THREE.Group();
  const liftRings: THREE.Mesh[] = [];
  const obeliskCrystals: THREE.Mesh[] = [];

  // 1. Stationary Base Collar Ring at y = 0 separating Outer Hub Walkway from Middle Arena
  const outerCollar = new THREE.Mesh(
    new THREE.RingGeometry(arenaRadius - 0.1, arenaRadius + 1.15, 48),
    parapetMat,
  );
  outerCollar.rotation.x = -Math.PI / 2;
  outerCollar.position.y = 0.02;
  outerCollar.receiveShadow = true;
  group.add(outerCollar);

  const goldBaseBorder = new THREE.Mesh(
    new THREE.TorusGeometry(arenaRadius + 1.1, 0.16, 8, 48),
    goldMat,
  );
  goldBaseBorder.rotation.x = Math.PI / 2;
  goldBaseBorder.position.y = 0.08;
  group.add(goldBaseBorder);

  // 2. Instanced 50-Layer Stone Shaft + Boss/Milestone Collars (only 2 draw calls!)
  const colGeo = new THREE.CylinderGeometry(arenaRadius - 0.9, arenaRadius - 0.72, layerStepY * 0.96, 32);
  const layerColumnInst = new THREE.InstancedMesh(colGeo, parapetMat, maxLayersPerTier);
  layerColumnInst.receiveShadow = true;

  const collarCount = Math.floor(maxLayersPerTier / 5);
  const collarGeo = new THREE.CylinderGeometry(arenaRadius - 0.52, arenaRadius - 0.52, layerStepY * 0.42, 32);
  const milestoneCollarInst = new THREE.InstancedMesh(collarGeo, goldMat, collarCount);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < maxLayersPerTier; i++) {
    const scaleJitter = i % 2 === 0 ? 1.0 : 0.985;
    dummy.position.set(0, (i + 0.5) * layerStepY, 0);
    dummy.rotation.set(0, i * 0.12, 0);
    dummy.scale.set(scaleJitter, 1, scaleJitter);
    dummy.updateMatrix();
    layerColumnInst.setMatrixAt(i, dummy.matrix);

    if ((i + 1) % 5 === 0) {
      const cIdx = Math.floor((i + 1) / 5) - 1;
      dummy.position.set(0, (i + 0.85) * layerStepY, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      milestoneCollarInst.setMatrixAt(cIdx, dummy.matrix);
    }
  }
  layerColumnInst.instanceMatrix.needsUpdate = true;
  milestoneCollarInst.instanceMatrix.needsUpdate = true;
  layerColumnInst.computeBoundingSphere();
  milestoneCollarInst.computeBoundingSphere();
  layerColumnInst.count = 0;
  milestoneCollarInst.count = 0;
  group.add(layerColumnInst, milestoneCollarInst);

  // 3. Elevated Moving Combat Platform Deck (top surface at local y = 0)
  const arenaDeckGroup = new THREE.Group();
  arenaDeckGroup.position.y = 0.16;

  const battleSlab = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaRadius, arenaRadius - 0.45, 0.85, 48),
    stoneDeckMat,
  );
  battleSlab.position.y = -0.425;
  battleSlab.receiveShadow = true;
  battleSlab.castShadow = true;
  arenaDeckGroup.add(battleSlab);

  const deckRim = new THREE.Mesh(new THREE.TorusGeometry(arenaRadius - 0.1, 0.2, 8, 48), goldMat);
  deckRim.rotation.x = Math.PI / 2;
  deckRim.position.y = 0.04;
  arenaDeckGroup.add(deckRim);

  // Glowing Concentric Rune Arena Circle on Combat Surface
  const runeFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(arenaRadius * 1.72, arenaRadius * 1.72),
    new THREE.MeshBasicMaterial({
      map: textures.hubRuneRing,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  runeFloor.rotation.x = -Math.PI / 2;
  runeFloor.position.y = 0.03;
  arenaDeckGroup.add(runeFloor);

  // Subtle Arcane Arena Forcefield Ring (lights up brighter during active wave combat)
  const barrierMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaRadius - 0.25, arenaRadius - 0.25, 1.85, 48, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x35b9e8,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  barrierMesh.position.y = 0.92;
  arenaDeckGroup.add(barrierMesh);

  // 4 Enemy Spawn Obelisks around the elevated arena perimeter
  const arenaSpawnPoints: THREE.Vector3[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const sx = Math.cos(a) * (arenaRadius - 3.0);
    const sz = Math.sin(a) * (arenaRadius - 3.0);
    arenaSpawnPoints.push(new THREE.Vector3(sx, 0, sz));

    const px = Math.cos(a) * (arenaRadius - 1.35);
    const pz = Math.sin(a) * (arenaRadius - 1.35);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.2, 0.95), parapetMat);
    pillar.position.set(px, 1.1, pz);
    pillar.rotation.y = -a;
    pillar.castShadow = true;

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.2, 1.15), goldMat);
    cap.position.set(px, 2.28, pz);
    cap.rotation.y = -a;

    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), crystalMat);
    crystal.position.set(px, 2.95, pz);

    arenaDeckGroup.add(pillar, cap, crystal);
    obeliskCrystals.push(crystal);
  }

  // Ascension Crown Halo (shown once player unlocks World 2+ at 50+ layers)
  const ascensionCrownGroup = new THREE.Group();
  const underHalo = new THREE.Mesh(new THREE.TorusGeometry(arenaRadius + 0.55, 0.18, 8, 48), crystalMat);
  underHalo.rotation.x = Math.PI / 2;
  underHalo.position.y = -0.75;
  ascensionCrownGroup.add(underHalo);
  ascensionCrownGroup.visible = false;
  arenaDeckGroup.add(ascensionCrownGroup);

  group.add(arenaDeckGroup);

  // 4. Four Cardinal Arcane Lift Pads on Outer Hub Rim (N/S/E/W)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const lx = Math.cos(a) * (arenaRadius + 1.45);
    const lz = Math.sin(a) * (arenaRadius + 1.45);

    const padBase = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.65, 0.24, 16), parapetMat);
    padBase.position.set(lx, 0.12, lz);
    const padRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.25, 0.1, 6, 24),
      crystalMat,
    );
    padRing.rotation.x = Math.PI / 2;
    padRing.position.set(lx, 0.35, lz);
    group.add(padBase, padRing);
    liftRings.push(padRing);
  }

  // 5. South Arena Challenge Pedestal (facing South Hub Spawn at z = 15.8)
  const chalGroup = new THREE.Group();
  chalGroup.position.set(0, 0, arenaRadius + 2.2);
  const chalPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 1.2), parapetMat);
  chalPlinth.position.y = 0.55;
  chalPlinth.castShadow = true;
  const chalCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), goldMat);
  chalCrest.position.y = 1.65;
  const signTex = getPlotSignTexture('MIDDLE COMBAT ARENA', 'Beat Waves · Climb 50 Layers/Area', '#F2C653', true);
  const pedestalSignMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.9),
    new THREE.MeshBasicMaterial({ map: signTex, transparent: true, side: THREE.DoubleSide }),
  );
  pedestalSignMesh.position.set(0, 2.5, 0);
  chalGroup.add(chalPlinth, chalCrest, pedestalSignMesh);
  group.add(chalGroup);

  return {
    group,
    arenaDeckGroup,
    layerColumnInst,
    milestoneCollarInst,
    barrierMesh,
    liftRings,
    obeliskCrystals,
    ascensionCrownGroup,
    arenaSpawnPoints,
    pedestalSignMesh,
  };
}

export function createPersonalStatueModel(accentHex: number): {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  crystalMat: THREE.MeshStandardMaterial;
  haloMesh: THREE.Mesh;
  signMesh: THREE.Mesh;
} {
  const group = new THREE.Group();
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.2 });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.45,
    metalness: 0.3,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.35,
    roughness: 0.18,
  });

  // Stepped statue plinth
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.0, 0.55, 8), plinthMat);
  base.position.y = 0.275;
  base.receiveShadow = true;
  const col = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 1.5), plinthMat);
  col.position.y = 0.95;
  col.castShadow = true;
  group.add(base, col);

  // Cloaked Wizard Statue Sculpture
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.85, 1.65, 8), bodyMat);
  robe.position.y = 2.2;
  robe.castShadow = true;

  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.34, 0.72), bodyMat);
  shoulders.position.y = 2.88;

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.58), bodyMat);
  head.position.y = 3.38;

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.1, 8), bodyMat);
  brim.position.y = 3.68;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 8), bodyMat);
  cone.position.set(0, 4.15, -0.05);
  cone.rotation.x = -0.15;

  const staffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), bodyMat);
  staffShaft.position.set(0.72, 2.55, 0.35);
  const staffOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), crystalMat);
  staffOrb.position.set(0.72, 3.95, 0.35);

  const haloMesh = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 6, 24), crystalMat);
  haloMesh.position.set(0, 3.65, -0.2);
  haloMesh.visible = false;

  // Owner Plaque on front of pedestal
  const signTex = getPlotSignTexture('UNCLAIMED SLOT', 'Multiplayer Ready', '#94a3b8', false);
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 0.7),
    new THREE.MeshBasicMaterial({ map: signTex, transparent: true }),
  );
  signMesh.position.set(0, 0.95, 0.78);

  group.add(robe, shoulders, head, brim, cone, staffShaft, staffOrb, haloMesh, signMesh);

  return { group, bodyMat, crystalMat, haloMesh, signMesh };
}

export function createStylizedPlotTreeModel(
  canopyHex: number,
  woodMat: THREE.MeshStandardMaterial,
): { group: THREE.Group; canopyMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const canopyMat = new THREE.MeshStandardMaterial({ color: canopyHex, roughness: 0.65 });

  const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.5, 0.75), woodMat);
  trunk.position.y = 1.25;
  trunk.castShadow = true;

  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 0), canopyMat);
  c1.position.set(0, 3.05, 0);
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), canopyMat);
  c2.position.set(0.65, 2.55, 0.45);
  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.98, 0), canopyMat);
  c3.position.set(-0.58, 2.65, -0.4);

  group.add(trunk, c1, c2, c3);
  return { group, canopyMat };
}

export function createHubSocialBenchAndRack(
  woodMat: THREE.MeshStandardMaterial,
  stoneMat: THREE.MeshStandardMaterial,
  crystalMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const group = new THREE.Group();

  // Wooden Bench
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.75), woodMat);
  seat.position.set(-1.3, 0.56, 0);
  seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 0.14), woodMat);
  back.position.set(-1.3, 0.96, -0.32);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.68), stoneMat);
  legL.position.set(-2.25, 0.28, 0);
  const legR = legL.clone();
  legR.position.x = -0.35;

  // Staff / Wand Rack beside bench
  const rackPostL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.55, 0.16), woodMat);
  rackPostL.position.set(0.65, 0.78, 0);
  const rackPostR = rackPostL.clone();
  rackPostR.position.x = 1.95;
  const rackBar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 0.16), woodMat);
  rackBar.position.set(1.3, 1.38, 0);
  group.add(seat, back, legL, legR, rackPostL, rackPostR, rackBar);

  for (let i = 0; i < 3; i++) {
    const sx = 0.92 + i * 0.38;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.65, 5), woodMat);
    rod.position.set(sx, 0.85, 0.12);
    rod.rotation.x = -0.14;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), crystalMat);
    gem.position.set(sx, 1.72, 0.22);
    group.add(rod, gem);
  }

  return group;
}

