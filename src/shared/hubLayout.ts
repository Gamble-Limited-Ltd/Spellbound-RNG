import type { PlayerProgressState } from './types';
import { computeWizardLevel } from './upgrades';

export const HUB_RADIUS = 23.0;
export const HUB_WALKABLE_RADIUS = 21.1;

export const BRIDGE_INNER_RADIUS = 21.5;
export const BRIDGE_OUTER_RADIUS = 37.8;
export const BRIDGE_VISUAL_HALF_WIDTH = 2.75;
export const BRIDGE_WALK_HALF_WIDTH = 2.15;

export const PLOT_CENTER_RADIUS = 49.5;
export const PLOT_HALF_EXTENT = 12.2;
export const PLOT_WALK_HALF_EXTENT = 11.1;

export const ARENA_DISK_RADIUS = 13.6;
export const ARENA_COMBAT_LIMIT_RADIUS = 12.6;
export const ARENA_RIM_RADIUS = 14.8;
export const ARENA_LAYER_STEP_Y = 0.44;
export const ARENA_LAYERS_PER_WORLD = 50;

export function getLayerTierInfo(towerLayer: number): {
  layer: number;
  completedFiftyTiers: number;
  visualSteps: number;
  elevationY: number;
} {
  const safeLayer = Math.max(0, Math.floor(towerLayer));
  if (safeLayer === 0) {
    return {
      layer: 0,
      completedFiftyTiers: 0,
      visualSteps: 0,
      elevationY: 0.16,
    };
  }
  const mod = safeLayer % ARENA_LAYERS_PER_WORLD;
  const visualSteps = mod === 0 ? ARENA_LAYERS_PER_WORLD : mod;
  const completedFiftyTiers = Math.floor((safeLayer - 1) / ARENA_LAYERS_PER_WORLD);
  return {
    layer: safeLayer,
    completedFiftyTiers,
    visualSteps,
    elevationY: 0.16 + visualSteps * ARENA_LAYER_STEP_Y,
  };
}

export type PlotVisitPolicy = 'friends' | 'public' | 'private';

export interface PlotSlotLayout {
  slotIndex: number;
  slotNumber: number;
  compassLabel: string;
  angleRad: number;
  dirX: number;
  dirZ: number;
  tangentX: number;
  tangentZ: number;
  centerX: number;
  centerZ: number;
  plotRotationY: number;
  bridgeMidRadius: number;
  bridgeLength: number;
  accentColor: string;
  accentHex: number;
  treeCanopyColors: [number, number];
}

export interface PlotProgressionSummary {
  wizardLevel: number;
  towerStage: 1 | 2 | 3 | 4;
  rollMultiplierLevel: number;
  luckLevel: number;
  rollSpeedLevel: number;
}

export interface HubPlotSlotState {
  slotIndex: number;
  slotNumber: number;
  label: string;
  accentColor: string;
  ownerId: string | null;
  ownerName: string | null;
  isLocalOwner: boolean;
  visitPolicy: PlotVisitPolicy;
  progressionSummary: PlotProgressionSummary | null;
}

export interface PlotStationLocalSpec {
  id: 'roll_altar' | 'equipment_station' | 'gem_station' | 'loadout_tome' | 'training_dummy' | 'personal_statue';
  localX: number;
  localZ: number;
  obstacleRadius: number;
  interactRadius: number;
  rotationY: number;
}

/**
 * Consistent local layout shared across all 6 Personal Player Areas.
 * Local +Z points back toward the connecting bridge entrance (+12.2).
 * Local -Z points toward the rear Personal Progression Monument (-9.6).
 */
export const PLOT_STATION_LAYOUT: Record<PlotStationLocalSpec['id'], PlotStationLocalSpec> = {
  roll_altar: {
    id: 'roll_altar',
    localX: -6.8,
    localZ: -5.4,
    obstacleRadius: 2.3,
    interactRadius: 4.1,
    rotationY: 0.45,
  },
  equipment_station: {
    id: 'equipment_station',
    localX: -6.8,
    localZ: 5.4,
    obstacleRadius: 2.0,
    interactRadius: 3.7,
    rotationY: 0.65,
  },
  gem_station: {
    id: 'gem_station',
    localX: 6.8,
    localZ: -5.4,
    obstacleRadius: 1.85,
    interactRadius: 3.7,
    rotationY: -0.65,
  },
  training_dummy: {
    id: 'training_dummy',
    localX: 6.8,
    localZ: 5.4,
    obstacleRadius: 1.25,
    interactRadius: 3.5,
    rotationY: -0.45,
  },
  loadout_tome: {
    id: 'loadout_tome',
    localX: 0,
    localZ: -4.9,
    obstacleRadius: 1.35,
    interactRadius: 3.4,
    rotationY: 0,
  },
  personal_statue: {
    id: 'personal_statue',
    localX: 0,
    localZ: -9.6,
    obstacleRadius: 1.8,
    interactRadius: 0,
    rotationY: 0,
  },
};

export const PLOT_WORLD_PORTAL_COORDS: {
  x: number;
  z: number;
  rotY: number;
}[] = (() => {
  // 4 compact World Portals spaced evenly on the northern outer walkway ring (r = 18.6m)
  // Keeping the 13.6m Middle Combat Arena and the 240°/300° bridge openings clear.
  const anglesDeg = [249, 263, 277, 291];
  const r = 18.6;
  return anglesDeg.map((deg) => {
    const rad = (deg * Math.PI) / 180;
    const x = Math.cos(rad) * r;
    const z = Math.sin(rad) * r;
    const rotY = Math.atan2(-x, -z);
    return { x, z, rotY };
  });
})();

const SLOT_METADATA: {
  deg: number;
  compassLabel: string;
  accentColor: string;
  accentHex: number;
  trees: [number, number];
}[] = [
  {
    deg: 300, // North-East (visible right-ahead from South Hub spawn)
    compassLabel: 'NE Sanctum',
    accentColor: '#7654D9',
    accentHex: 0x7654d9,
    trees: [0x22c55e, 0xe879f9],
  },
  {
    deg: 0, // East
    compassLabel: 'East Sanctum',
    accentColor: '#35B9E8',
    accentHex: 0x35b9e8,
    trees: [0x10b981, 0x38bdf8],
  },
  {
    deg: 60, // South-East
    compassLabel: 'SE Sanctum',
    accentColor: '#45D69A',
    accentHex: 0x45d69a,
    trees: [0x22c55e, 0xfacc15],
  },
  {
    deg: 120, // South-West
    compassLabel: 'SW Sanctum',
    accentColor: '#F2C653',
    accentHex: 0xf2c653,
    trees: [0x16a34a, 0xfb923c],
  },
  {
    deg: 180, // West
    compassLabel: 'West Sanctum',
    accentColor: '#F17DBB',
    accentHex: 0xf17dbb,
    trees: [0x22c55e, 0xf472b6],
  },
  {
    deg: 240, // North-West (visible left-ahead from South Hub spawn)
    compassLabel: 'NW Sanctum',
    accentColor: '#A855F7',
    accentHex: 0xa855f7,
    trees: [0x10b981, 0xc084fc],
  },
];

export const HUB_PLOT_LAYOUTS: PlotSlotLayout[] = SLOT_METADATA.map((meta, slotIndex) => {
  const angleRad = (meta.deg * Math.PI) / 180;
  const dirX = Math.cos(angleRad);
  const dirZ = Math.sin(angleRad);
  const tangentX = -dirZ;
  const tangentZ = dirX;
  const centerX = dirX * PLOT_CENTER_RADIUS;
  const centerZ = dirZ * PLOT_CENTER_RADIUS;
  // Local +Z faces back toward Central Hub (-dir)
  const plotRotationY = Math.atan2(-dirX, -dirZ);
  const bridgeLength = BRIDGE_OUTER_RADIUS - BRIDGE_INNER_RADIUS;
  const bridgeMidRadius = (BRIDGE_INNER_RADIUS + BRIDGE_OUTER_RADIUS) * 0.5;

  return {
    slotIndex,
    slotNumber: slotIndex + 1,
    compassLabel: meta.compassLabel,
    angleRad,
    dirX,
    dirZ,
    tangentX,
    tangentZ,
    centerX,
    centerZ,
    plotRotationY,
    bridgeMidRadius,
    bridgeLength,
    accentColor: meta.accentColor,
    accentHex: meta.accentHex,
    treeCanopyColors: meta.trees,
  };
});

export function plotLocalToWorld(
  slot: PlotSlotLayout,
  localX: number,
  localZ: number,
): { x: number; z: number } {
  const cos = Math.cos(slot.plotRotationY);
  const sin = Math.sin(slot.plotRotationY);
  return {
    x: slot.centerX + localX * cos + localZ * sin,
    z: slot.centerZ - localX * sin + localZ * cos,
  };
}

export function worldToPlotLocal(
  slot: PlotSlotLayout,
  worldX: number,
  worldZ: number,
): { localX: number; localZ: number } {
  const dx = worldX - slot.centerX;
  const dz = worldZ - slot.centerZ;
  const cos = Math.cos(slot.plotRotationY);
  const sin = Math.sin(slot.plotRotationY);
  return {
    localX: dx * cos - dz * sin,
    localZ: dx * sin + dz * cos,
  };
}

export function getPlotSpawnPoint(slotIndex: number): { x: number; z: number; yaw: number } {
  const safeIdx = Math.max(0, Math.min(5, Math.floor(slotIndex)));
  const slot = HUB_PLOT_LAYOUTS[safeIdx];
  const worldPt = plotLocalToWorld(slot, 0, 8.6);
  // Facing inward toward center of personal plot (-dir direction in Three.js camera yaw where 0 = -Z)
  const yaw = Math.atan2(-slot.dirX, -slot.dirZ);
  return { x: worldPt.x, z: worldPt.z, yaw };
}

export function getLocalAssignedSlotIndex(progress: PlayerProgressState): number {
  const raw = progress.assignedPlotSlot ?? 0;
  if (!Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(5, Math.floor(raw)));
}

export function buildHubSlotStates(
  progress: PlayerProgressState,
  localPlayerId = 'local_player',
): HubPlotSlotState[] {
  const assignedIdx = getLocalAssignedSlotIndex(progress);
  const wizardInfo = computeWizardLevel(progress);
  const policy: PlotVisitPolicy = progress.plotVisitPolicy ?? 'friends';

  return HUB_PLOT_LAYOUTS.map((layout) => {
    const isOwner = layout.slotIndex === assignedIdx;
    return {
      slotIndex: layout.slotIndex,
      slotNumber: layout.slotNumber,
      label: isOwner ? `Your Plot · Slot ${layout.slotNumber}` : `Slot ${layout.slotNumber} (${layout.compassLabel})`,
      accentColor: layout.accentColor,
      ownerId: isOwner ? localPlayerId : null,
      ownerName: isOwner ? 'You' : null,
      isLocalOwner: isOwner,
      visitPolicy: isOwner ? policy : 'friends',
      progressionSummary: isOwner
        ? {
            wizardLevel: wizardInfo.level,
            towerStage: wizardInfo.towerStage,
            rollMultiplierLevel: progress.rollMultiplierLevel,
            luckLevel: progress.luckLevel,
            rollSpeedLevel: progress.rollSpeedLevel,
          }
        : null,
    };
  });
}

export function canModifyPlotStation(
  slot: HubPlotSlotState | undefined,
  localPlayerId = 'local_player',
): { allowed: boolean; reason?: string } {
  if (!slot) {
    return { allowed: false, reason: 'Invalid player plot slot.' };
  }
  if (slot.isLocalOwner && slot.ownerId === localPlayerId) {
    return { allowed: true };
  }
  if (!slot.ownerId) {
    return {
      allowed: false,
      reason: `Slot ${slot.slotNumber} is unclaimed. Use your own plot to modify stations.`,
    };
  }
  return {
    allowed: false,
    reason: `Belongs to ${slot.ownerName ?? 'another player'}. You cannot alter their stations.`,
  };
}

export function describeHubLocationAtPosition(
  x: number,
  z: number,
  slots: HubPlotSlotState[],
  towerLayer = 0,
): { zoneName: string; slotIndex: number | null; isOwnerPlot: boolean } {
  const distSq = x * x + z * z;
  if (distSq <= ARENA_DISK_RADIUS * ARENA_DISK_RADIUS) {
    return {
      zoneName: `Middle Combat Arena · Layer ${towerLayer}`,
      slotIndex: null,
      isOwnerPlot: false,
    };
  }
  if (distSq <= HUB_RADIUS * HUB_RADIUS) {
    return { zoneName: 'Central Shared Hub', slotIndex: null, isOwnerPlot: false };
  }

  for (const layout of HUB_PLOT_LAYOUTS) {
    const { localX, localZ } = worldToPlotLocal(layout, x, z);
    if (Math.abs(localX) <= PLOT_HALF_EXTENT && Math.abs(localZ) <= PLOT_HALF_EXTENT) {
      const slot = slots[layout.slotIndex];
      return {
        zoneName: slot?.isLocalOwner
          ? `Your Sanctum · Slot ${layout.slotNumber}`
          : `Visiting Slot ${layout.slotNumber} (${slot?.ownerName ?? 'Unclaimed'})`,
        slotIndex: layout.slotIndex,
        isOwnerPlot: Boolean(slot?.isLocalOwner),
      };
    }

    const rProj = x * layout.dirX + z * layout.dirZ;
    const tProj = x * layout.tangentX + z * layout.tangentZ;
    if (
      rProj >= BRIDGE_INNER_RADIUS - 1 &&
      rProj <= BRIDGE_OUTER_RADIUS + 1 &&
      Math.abs(tProj) <= BRIDGE_VISUAL_HALF_WIDTH + 0.5
    ) {
      const slot = slots[layout.slotIndex];
      return {
        zoneName: slot?.isLocalOwner
          ? `Bridge to Your Plot (Slot ${layout.slotNumber})`
          : `Bridge to Slot ${layout.slotNumber}`,
        slotIndex: layout.slotIndex,
        isOwnerPlot: Boolean(slot?.isLocalOwner),
      };
    }
  }

  return { zoneName: 'Central Shared Hub', slotIndex: null, isOwnerPlot: false };
}

/**
 * Exact continuous containment clamp over:
 *   Central Hub Circle ∪ 6 Radial Bridge Rectangles ∪ 6 Oriented Plot Squares.
 * Overlap between hub/bridges/plots guarantees seamless crossing without catching on seams.
 */
export function clampToRadialHubWalkable(pos: { x: number; z: number }): void {
  const x = pos.x;
  const z = pos.z;

  // 1. Central Hub Circle check
  const centerDistSq = x * x + z * z;
  if (centerDistSq <= HUB_WALKABLE_RADIUS * HUB_WALKABLE_RADIUS) {
    return;
  }

  // 2. Inside any bridge or any plot?
  for (let i = 0; i < HUB_PLOT_LAYOUTS.length; i++) {
    const slot = HUB_PLOT_LAYOUTS[i];
    const rProj = x * slot.dirX + z * slot.dirZ;
    const tProj = x * slot.tangentX + z * slot.tangentZ;
    if (
      rProj >= BRIDGE_INNER_RADIUS - 2.0 &&
      rProj <= BRIDGE_OUTER_RADIUS + 1.5 &&
      Math.abs(tProj) <= BRIDGE_WALK_HALF_WIDTH
    ) {
      return;
    }

    const { localX, localZ } = worldToPlotLocal(slot, x, z);
    if (Math.abs(localX) <= PLOT_WALK_HALF_EXTENT && Math.abs(localZ) <= PLOT_WALK_HALF_EXTENT) {
      return;
    }
  }

  // 3. Outside the walkable union: project onto closest point across all 13 shapes
  let bestX = x;
  let bestZ = z;
  let bestDistSq = Infinity;

  // Candidate: Central Hub Circle boundary
  const centerDist = Math.sqrt(centerDistSq);
  if (centerDist > 0.0001) {
    const cx = (x / centerDist) * HUB_WALKABLE_RADIUS;
    const cz = (z / centerDist) * HUB_WALKABLE_RADIUS;
    const dSq = (x - cx) * (x - cx) + (z - cz) * (z - cz);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = cx;
      bestZ = cz;
    }
  }

  // Candidates: Each bridge rectangle and plot square
  for (let i = 0; i < HUB_PLOT_LAYOUTS.length; i++) {
    const slot = HUB_PLOT_LAYOUTS[i];

    // Bridge projection
    const rProj = x * slot.dirX + z * slot.dirZ;
    const tProj = x * slot.tangentX + z * slot.tangentZ;
    const clampedR = Math.max(BRIDGE_INNER_RADIUS - 2.0, Math.min(BRIDGE_OUTER_RADIUS + 1.5, rProj));
    const clampedT = Math.max(-BRIDGE_WALK_HALF_WIDTH, Math.min(BRIDGE_WALK_HALF_WIDTH, tProj));
    const bx = slot.dirX * clampedR + slot.tangentX * clampedT;
    const bz = slot.dirZ * clampedR + slot.tangentZ * clampedT;
    const bDistSq = (x - bx) * (x - bx) + (z - bz) * (z - bz);
    if (bDistSq < bestDistSq) {
      bestDistSq = bDistSq;
      bestX = bx;
      bestZ = bz;
    }

    // Plot square projection
    const { localX, localZ } = worldToPlotLocal(slot, x, z);
    const clampedLX = Math.max(-PLOT_WALK_HALF_EXTENT, Math.min(PLOT_WALK_HALF_EXTENT, localX));
    const clampedLZ = Math.max(-PLOT_WALK_HALF_EXTENT, Math.min(PLOT_WALK_HALF_EXTENT, localZ));
    const pw = plotLocalToWorld(slot, clampedLX, clampedLZ);
    const pDistSq = (x - pw.x) * (x - pw.x) + (z - pw.z) * (z - pw.z);
    if (pDistSq < bestDistSq) {
      bestDistSq = pDistSq;
      bestX = pw.x;
      bestZ = pw.z;
    }
  }

  pos.x = bestX;
  pos.z = bestZ;
}
