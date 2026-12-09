import * as THREE from 'three';
import type { EnemyArchetype } from '../shared/types';
import type { ProceduralTextureSet } from './textures';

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

  // World-space floating health bar
  const isBoss =
    archetype === 'glade_warden' ||
    archetype === 'caldera_colossus' ||
    archetype === 'stormfrost_titan' ||
    archetype === 'apex_void_monarch';
  const barWidth = isBoss ? 3.0 : 1.4;
  const hpBarBg = new THREE.Mesh(
    new THREE.PlaneGeometry(barWidth, 0.2),
    new THREE.MeshBasicMaterial({ color: 0x090d1a, side: THREE.DoubleSide }),
  );
  hpBarBg.position.y = barHeight;

  const hpBarFill = new THREE.Mesh(
    new THREE.PlaneGeometry(barWidth - 0.08, 0.12),
    new THREE.MeshBasicMaterial({ color: isBoss ? 0xfacc15 : 0xef4444, side: THREE.DoubleSide }),
  );
  hpBarFill.position.set(0, barHeight, 0.01);

  root.add(hpBarBg, hpBarFill);

  return {
    root,
    body,
    leftLimb,
    rightLimb,
    coreMesh,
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
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.88 });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x818cf8,
    emissiveIntensity: 1.7,
    roughness: 0.08,
    metalness: 0.35,
  });

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 3.0, 0.38, 8), stoneMat);
  dais.position.y = 0.19;
  dais.receiveShadow = true;
  group.add(dais);

  const daisTrim = new THREE.Mesh(new THREE.TorusGeometry(2.72, 0.07, 6, 24), goldMat);
  daisTrim.rotation.x = Math.PI / 2;
  daisTrim.position.y = 0.38;
  group.add(daisTrim);

  // 4 mini rune pillars on altar dais
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.2, 0.32), stoneMat);
    p.position.set(Math.cos(a) * 1.9, 0.9, Math.sin(a) * 1.9);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), crystalMat);
    orb.position.set(Math.cos(a) * 1.9, 1.72, Math.sin(a) * 1.9);
    group.add(p, orb);
  }

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.95, 1.35, 8), stoneMat);
  pedestal.position.y = 1.05;
  pedestal.castShadow = true;
  group.add(pedestal);

  const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.16, 8), goldMat);
  trim.position.y = 1.74;
  group.add(trim);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), crystalMat);
  crystal.position.y = 2.9;
  crystal.castShadow = true;
  group.add(crystal);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.07, 8, 24), goldMat);
  ring.position.y = 2.9;
  group.add(ring);

  return { group, crystal, ring };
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

export function createPortalGateModel(
  colorHex: number,
  unlocked: boolean,
  pillarColorHex = 0x475569,
): { group: THREE.Group; core: THREE.Mesh } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: unlocked ? pillarColorHex : 0x1e293b,
    roughness: 0.7,
    metalness: 0.18,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: unlocked ? colorHex : 0x475569,
    emissive: unlocked ? colorHex : 0x000000,
    emissiveIntensity: unlocked ? 1.05 : 0,
    roughness: 0.25,
    metalness: 0.55,
  });

  const step = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.38, 2.0), stoneMat);
  step.position.y = 0.19;
  step.receiveShadow = true;
  group.add(step);

  const lPillar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 4.4, 0.98), stoneMat);
  lPillar.position.set(-1.72, 2.55, 0);
  lPillar.castShadow = true;
  const rPillar = lPillar.clone();
  rPillar.position.x = 1.72;

  const lRune = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.0, 1.04), trimMat);
  lRune.position.set(-1.72, 2.55, 0);
  const rRune = lRune.clone();
  rRune.position.x = 1.72;

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.82, 1.2), stoneMat);
  lintel.position.set(0, 4.95, 0);
  lintel.castShadow = true;

  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.54, 0), trimMat);
  crest.position.set(0, 5.72, 0);

  const core = new THREE.Mesh(
    new THREE.PlaneGeometry(2.68, 4.05),
    new THREE.MeshBasicMaterial({
      color: unlocked ? colorHex : 0x0f172a,
      transparent: true,
      opacity: unlocked ? 0.78 : 0.88,
      side: THREE.DoubleSide,
    }),
  );
  core.position.set(0, 2.55, 0);

  group.add(lPillar, rPillar, lRune, rRune, lintel, crest, core);
  return { group, core };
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
