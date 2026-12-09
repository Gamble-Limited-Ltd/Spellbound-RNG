import * as THREE from 'three';

export interface ProceduralTextureSet {
  stoneFloor: THREE.CanvasTexture;
  grassFloor: THREE.CanvasTexture;
  volcanicFloor: THREE.CanvasTexture;
  skyRuinFloor: THREE.CanvasTexture;
  frostFloor: THREE.CanvasTexture;
  spaceFloor: THREE.CanvasTexture;
  astralFloor: THREE.CanvasTexture;
  heavenFloor: THREE.CanvasTexture;
  runeCircle: THREE.CanvasTexture;
  hubRuneRing: THREE.CanvasTexture;
  portalVortex: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  cliffRock: THREE.CanvasTexture;
  basaltRock: THREE.CanvasTexture;
  targetShield: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Stone floor tiles (Wizard Tower)
  const [stoneCanvas, stoneCtx] = makeCanvas(256);
  stoneCtx.fillStyle = '#334155';
  stoneCtx.fillRect(0, 0, 256, 256);
  const tiles = 4;
  const tileSize = 256 / tiles;
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const shade = 70 + ((x * 13 + y * 29) % 24);
      stoneCtx.fillStyle = `rgb(${shade}, ${shade + 10}, ${shade + 26})`;
      stoneCtx.fillRect(x * tileSize + 3, y * tileSize + 3, tileSize - 6, tileSize - 6);
      stoneCtx.fillStyle = 'rgba(255,255,255,0.09)';
      stoneCtx.fillRect(x * tileSize + 4, y * tileSize + 4, tileSize - 8, 5);
      stoneCtx.fillStyle = 'rgba(15,23,42,0.22)';
      stoneCtx.fillRect(x * tileSize + 4, (y + 1) * tileSize - 7, tileSize - 8, 4);
    }
  }
  const stoneFloor = finalizeTexture(stoneCanvas, maxAnisotropy, 12, 12);

  // 2. Vibrant blocky grass floor (Area 1: Whispering Glade)
  const [grassCanvas, grassCtx] = makeCanvas(256);
  grassCtx.fillStyle = '#22c55e';
  grassCtx.fillRect(0, 0, 256, 256);
  const patchSize = 16;
  for (let py = 0; py < 256; py += patchSize) {
    for (let px = 0; px < 256; px += patchSize) {
      const n = ((px * 31 + py * 17) % 38) - 14;
      const r = Math.min(255, Math.max(0, 50 + n));
      const g = Math.min(255, Math.max(0, 188 + n));
      const b = Math.min(255, Math.max(0, 84 + Math.floor(n * 0.5)));
      grassCtx.fillStyle = `rgb(${r},${g},${b})`;
      grassCtx.fillRect(px, py, patchSize, patchSize);
      if ((px + py * 3) % 64 === 0) {
        grassCtx.fillStyle = '#bef264';
        grassCtx.fillRect(px + 5, py + 5, 4, 4);
      }
    }
  }
  const grassFloor = finalizeTexture(grassCanvas, maxAnisotropy, 18, 18);

  // 3. Volcanic cracked basalt floor (Area 2: Ember Caldera)
  const [volcCanvas, volcCtx] = makeCanvas(256);
  volcCtx.fillStyle = '#ea580c';
  volcCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const dark = 36 + ((x * 19 + y * 37) % 24);
      volcCtx.fillStyle = `rgb(${dark + 8}, ${dark}, ${dark - 2})`;
      const gap = (x + y) % 5 === 0 ? 4 : 2;
      volcCtx.fillRect(x * 32 + gap, y * 32 + gap, 32 - gap * 2, 32 - gap * 2);
    }
  }
  const volcanicFloor = finalizeTexture(volcCanvas, maxAnisotropy, 14, 14);

  // 4. Arctic snow & frost tile floor (Area 3: Stormspire Ruins)
  const [frostCanvas, frostCtx] = makeCanvas(256);
  frostCtx.fillStyle = '#bae6fd';
  frostCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const v = 205 + ((x * 23 + y * 13) % 36);
      frostCtx.fillStyle = `rgb(${v - 18}, ${v}, 255)`;
      frostCtx.fillRect(x * 32 + 1, y * 32 + 1, 30, 30);
      if ((x + y) % 4 === 0) {
        frostCtx.fillStyle = 'rgba(56, 189, 248, 0.25)';
        frostCtx.fillRect(x * 32 + 6, y * 32 + 6, 20, 20);
      }
    }
  }
  const frostFloor = finalizeTexture(frostCanvas, maxAnisotropy, 14, 14);

  // 5. Cosmic Star-Marble Floor (Area 4: Astral Abyss)
  const [astralCanvas, astralCtx] = makeCanvas(256);
  astralCtx.fillStyle = '#0f172a';
  astralCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const v = 28 + ((x * 17 + y * 29) % 18);
      astralCtx.fillStyle = `rgb(${v}, ${v - 2}, ${v + 38})`;
      astralCtx.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
      astralCtx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
      astralCtx.lineWidth = 2;
      astralCtx.strokeRect(x * 64 + 3, y * 64 + 3, 58, 58);
    }
  }
  // Twinkling cosmic flecks
  for (let i = 0; i < 36; i++) {
    const sx = (i * 73 + 19) % 248;
    const sy = (i * 41 + 31) % 248;
    astralCtx.fillStyle = i % 3 === 0 ? '#fef08a' : '#c084fc';
    astralCtx.fillRect(sx, sy, 3, 3);
  }
  const astralFloor = finalizeTexture(astralCanvas, maxAnisotropy, 12, 12);

  // 6. Arcane Rune Circle decal (Wizard Tower centerpiece)
  const [runeCanvas, runeCtx] = makeCanvas(512);
  runeCtx.clearRect(0, 0, 512, 512);
  runeCtx.strokeStyle = '#38bdf8';
  runeCtx.lineWidth = 9;
  runeCtx.beginPath();
  runeCtx.arc(256, 256, 232, 0, Math.PI * 2);
  runeCtx.stroke();

  runeCtx.strokeStyle = '#c084fc';
  runeCtx.lineWidth = 5;
  runeCtx.beginPath();
  runeCtx.arc(256, 256, 186, 0, Math.PI * 2);
  runeCtx.stroke();

  runeCtx.strokeStyle = '#fde047';
  runeCtx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const x1 = 256 + Math.cos(a) * 186;
    const y1 = 256 + Math.sin(a) * 186;
    const a2 = a + (Math.PI * 3) / 4;
    const x2 = 256 + Math.cos(a2) * 186;
    const y2 = 256 + Math.sin(a2) * 186;
    runeCtx.beginPath();
    runeCtx.moveTo(x1, y1);
    runeCtx.lineTo(x2, y2);
    runeCtx.stroke();

    runeCtx.fillStyle = '#38bdf8';
    runeCtx.beginPath();
    runeCtx.arc(256 + Math.cos(a) * 209, 256 + Math.sin(a) * 209, 10, 0, Math.PI * 2);
    runeCtx.fill();
  }
  const runeCircle = finalizeTexture(runeCanvas, maxAnisotropy);

  // 6b. Large Central Hub Concentric Rune Ring (purple/cyan/gold simulator deck)
  const [hubRuneCanvas, hubCtx] = makeCanvas(512);
  hubCtx.clearRect(0, 0, 512, 512);
  hubCtx.strokeStyle = 'rgba(242, 198, 83, 0.85)';
  hubCtx.lineWidth = 5;
  hubCtx.beginPath();
  hubCtx.arc(256, 256, 238, 0, Math.PI * 2);
  hubCtx.stroke();

  hubCtx.strokeStyle = 'rgba(118, 84, 217, 0.9)';
  hubCtx.lineWidth = 22;
  hubCtx.beginPath();
  hubCtx.arc(256, 256, 206, 0, Math.PI * 2);
  hubCtx.stroke();

  hubCtx.strokeStyle = 'rgba(53, 185, 232, 0.85)';
  hubCtx.lineWidth = 10;
  hubCtx.beginPath();
  hubCtx.arc(256, 256, 152, 0, Math.PI * 2);
  hubCtx.stroke();

  hubCtx.strokeStyle = '#f2c653';
  hubCtx.lineWidth = 4;
  hubCtx.beginPath();
  hubCtx.arc(256, 256, 128, 0, Math.PI * 2);
  hubCtx.stroke();

  // Glowing arcane glyphs around the purple band
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const gx = 256 + Math.cos(a) * 206;
    const gy = 256 + Math.sin(a) * 206;
    hubCtx.save();
    hubCtx.translate(gx, gy);
    hubCtx.rotate(a + Math.PI / 2);
    hubCtx.strokeStyle = i % 2 === 0 ? '#f0abfc' : '#7dd3fc';
    hubCtx.lineWidth = 3;
    hubCtx.beginPath();
    hubCtx.moveTo(-6, -8);
    hubCtx.lineTo(0, 8);
    hubCtx.lineTo(6, -8);
    hubCtx.moveTo(-5, 0);
    hubCtx.lineTo(5, 0);
    hubCtx.stroke();
    hubCtx.restore();
  }
  const hubRuneRing = finalizeTexture(hubRuneCanvas, maxAnisotropy);

  // 7. Wood Plank
  const [woodCanvas, woodCtx] = makeCanvas(256);
  woodCtx.fillStyle = '#7c4a26';
  woodCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    woodCtx.fillStyle = i % 2 === 0 ? '#8c552d' : '#6e401f';
    woodCtx.fillRect(0, i * 32, 256, 29);
    woodCtx.fillStyle = '#472812';
    woodCtx.fillRect(0, i * 32 + 29, 256, 3);
  }
  const woodPlank = finalizeTexture(woodCanvas, maxAnisotropy, 2, 2);

  // 8. Cliff Rock
  const [rockCanvas, rockCtx] = makeCanvas(256);
  rockCtx.fillStyle = '#64748b';
  rockCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const v = 86 + ((x * 19 + y * 43) % 34);
      rockCtx.fillStyle = `rgb(${v}, ${v + 6}, ${v + 16})`;
      rockCtx.fillRect(x, y, 31, 31);
    }
  }
  const cliffRock = finalizeTexture(rockCanvas, maxAnisotropy, 4, 2);

  // 9. Basalt Volcanic Rock
  const [basaltCanvas, basaltCtx] = makeCanvas(256);
  basaltCtx.fillStyle = '#292524';
  basaltCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const v = 32 + ((x * 23 + y * 37) % 24);
      basaltCtx.fillStyle = `rgb(${v + 8}, ${v}, ${v})`;
      basaltCtx.fillRect(x + 1, y + 1, 30, 30);
    }
  }
  const basaltRock = finalizeTexture(basaltCanvas, maxAnisotropy, 4, 2);

  // 10. Training Dummy Bullseye
  const [targetCanvas, targetCtx] = makeCanvas(256);
  targetCtx.fillStyle = '#fef3c7';
  targetCtx.fillRect(0, 0, 256, 256);
  targetCtx.fillStyle = '#ef4444';
  targetCtx.beginPath();
  targetCtx.arc(128, 128, 96, 0, Math.PI * 2);
  targetCtx.fill();
  targetCtx.fillStyle = '#ffffff';
  targetCtx.beginPath();
  targetCtx.arc(128, 128, 62, 0, Math.PI * 2);
  targetCtx.fill();
  targetCtx.fillStyle = '#ef4444';
  targetCtx.beginPath();
  targetCtx.arc(128, 128, 30, 0, Math.PI * 2);
  targetCtx.fill();
  const targetShield = finalizeTexture(targetCanvas, maxAnisotropy);

  // 11. Floating Island Ruins Stone & Moss Floor
  const [skyRuinCanvas, skyRuinCtx] = makeCanvas(256);
  skyRuinCtx.fillStyle = '#64748b';
  skyRuinCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const shade = 148 + ((x * 23 + y * 31) % 34);
      skyRuinCtx.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 18})`;
      skyRuinCtx.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
      if ((x + y * 2) % 3 === 0) {
        skyRuinCtx.fillStyle = 'rgba(74, 222, 128, 0.38)';
        skyRuinCtx.fillRect(x * 64 + 6, y * 64 + 6, 18, 12);
      }
      skyRuinCtx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      skyRuinCtx.lineWidth = 2;
      skyRuinCtx.strokeRect(x * 64 + 3, y * 64 + 3, 58, 58);
    }
  }
  const skyRuinFloor = finalizeTexture(skyRuinCanvas, maxAnisotropy, 12, 12);

  // 12. Space Cosmic Nebula Ground
  const [spaceCanvas, spaceCtx] = makeCanvas(256);
  spaceCtx.fillStyle = '#090b1c';
  spaceCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const v = 22 + ((x * 13 + y * 29) % 18);
      spaceCtx.fillStyle = `rgb(${v + 4}, ${v}, ${v + 34})`;
      spaceCtx.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
      spaceCtx.strokeStyle = 'rgba(139, 92, 246, 0.45)';
      spaceCtx.lineWidth = 2;
      spaceCtx.strokeRect(x * 64 + 2, y * 64 + 2, 60, 60);
    }
  }
  for (let i = 0; i < 48; i++) {
    const sx = (i * 61 + 13) % 248;
    const sy = (i * 37 + 23) % 248;
    spaceCtx.fillStyle = i % 3 === 0 ? '#e879f9' : i % 2 === 0 ? '#38bdf8' : '#fef08a';
    spaceCtx.fillRect(sx, sy, i % 4 === 0 ? 4 : 2, i % 4 === 0 ? 4 : 2);
  }
  const spaceFloor = finalizeTexture(spaceCanvas, maxAnisotropy, 12, 12);

  // 13. Heaven Celestial Pearl-Gold Marble Floor
  const [heavenCanvas, heavenCtx] = makeCanvas(256);
  heavenCtx.fillStyle = '#fef3c7';
  heavenCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const bright = 236 + ((x * 17 + y * 11) % 18);
      heavenCtx.fillStyle = `rgb(255, ${bright}, ${bright - 16})`;
      heavenCtx.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
      heavenCtx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
      heavenCtx.lineWidth = 2;
      heavenCtx.strokeRect(x * 64 + 3, y * 64 + 3, 58, 58);
    }
  }
  for (let i = 0; i < 20; i++) {
    heavenCtx.fillStyle = 'rgba(255,255,255,0.65)';
    heavenCtx.fillRect((i * 53 + 11) % 248, (i * 29 + 7) % 248, 5, 5);
  }
  const heavenFloor = finalizeTexture(heavenCanvas, maxAnisotropy, 12, 12);

  // 14. Swirling Circular Portal Vortex (White/silver grayscale for dynamic world tinting)
  const [vortexCanvas, vortexCtx] = makeCanvas(256);
  vortexCtx.clearRect(0, 0, 256, 256);
  const radGrad = vortexCtx.createRadialGradient(128, 128, 8, 128, 128, 122);
  radGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  radGrad.addColorStop(0.35, 'rgba(245, 245, 255, 0.92)');
  radGrad.addColorStop(0.72, 'rgba(200, 220, 255, 0.72)');
  radGrad.addColorStop(1, 'rgba(120, 160, 255, 0)');
  vortexCtx.fillStyle = radGrad;
  vortexCtx.beginPath();
  vortexCtx.arc(128, 128, 122, 0, Math.PI * 2);
  vortexCtx.fill();

  for (let arm = 0; arm < 5; arm++) {
    const baseAngle = (arm * Math.PI * 2) / 5;
    vortexCtx.strokeStyle = arm % 2 === 0 ? 'rgba(255,255,255,0.92)' : 'rgba(15,23,42,0.28)';
    vortexCtx.lineWidth = arm % 2 === 0 ? 10 : 7;
    vortexCtx.lineCap = 'round';
    vortexCtx.beginPath();
    for (let step = 0; step <= 26; step++) {
      const t = step / 26;
      const angle = baseAngle + t * Math.PI * 2.1;
      const r = 10 + t * 98;
      const px = 128 + Math.cos(angle) * r;
      const py = 128 + Math.sin(angle) * r;
      if (step === 0) vortexCtx.moveTo(px, py);
      else vortexCtx.lineTo(px, py);
    }
    vortexCtx.stroke();
  }
  const portalVortex = finalizeTexture(vortexCanvas, maxAnisotropy);

  return {
    stoneFloor,
    grassFloor,
    volcanicFloor,
    skyRuinFloor,
    frostFloor,
    spaceFloor,
    astralFloor,
    heavenFloor,
    runeCircle,
    hubRuneRing,
    portalVortex,
    woodPlank,
    cliffRock,
    basaltRock,
    targetShield,
    dispose: () => {
      stoneFloor.dispose();
      grassFloor.dispose();
      volcanicFloor.dispose();
      skyRuinFloor.dispose();
      frostFloor.dispose();
      spaceFloor.dispose();
      astralFloor.dispose();
      heavenFloor.dispose();
      runeCircle.dispose();
      hubRuneRing.dispose();
      portalVortex.dispose();
      woodPlank.dispose();
      cliffRock.dispose();
      basaltRock.dispose();
      targetShield.dispose();
    },
  };
}
