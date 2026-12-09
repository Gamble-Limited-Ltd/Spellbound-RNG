import * as THREE from 'three';

export interface ProceduralTextureSet {
  stoneFloor: THREE.CanvasTexture;
  grassFloor: THREE.CanvasTexture;
  volcanicFloor: THREE.CanvasTexture;
  frostFloor: THREE.CanvasTexture;
  astralFloor: THREE.CanvasTexture;
  runeCircle: THREE.CanvasTexture;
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

  return {
    stoneFloor,
    grassFloor,
    volcanicFloor,
    frostFloor,
    astralFloor,
    runeCircle,
    woodPlank,
    cliffRock,
    basaltRock,
    targetShield,
    dispose: () => {
      stoneFloor.dispose();
      grassFloor.dispose();
      volcanicFloor.dispose();
      frostFloor.dispose();
      astralFloor.dispose();
      runeCircle.dispose();
      woodPlank.dispose();
      cliffRock.dispose();
      basaltRock.dispose();
      targetShield.dispose();
    },
  };
}
