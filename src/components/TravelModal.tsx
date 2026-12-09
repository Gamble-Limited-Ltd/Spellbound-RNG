import { Check, Compass, Home, Lock, MapPin, ShieldCheck, Sparkles, Swords, Trophy, Users } from 'lucide-react';
import { getAreaBestWave, getNextLockedArea, isAreaUnlocked, WORLD_AREAS } from '../shared/areas';
import { buildHubSlotStates, HUB_PLOT_LAYOUTS, type PlotVisitPolicy } from '../shared/hubLayout';
import type { ArenaAreaId, PlayerProgressState, SceneId } from '../shared/types';
import { ArcaneButton } from './ui/ArcaneButton';
import { ArcanePanel } from './ui/ArcanePanel';

interface TravelModalProps {
  progress: PlayerProgressState;
  currentScene: SceneId;
  onTravel: (areaId: ArenaAreaId) => void;
  onSelectHubWorld: (areaId: ArenaAreaId) => void;
  onSelectPlotSlot: (slotIndex: number) => void;
  onTeleportHubZone: (target: 'center' | 'own_plot' | number) => void;
  onChangeVisitPolicy: (policy: PlotVisitPolicy) => void;
  onClose: () => void;
}

export function TravelModal({
  progress,
  currentScene,
  onTravel,
  onSelectHubWorld,
  onSelectPlotSlot,
  onTeleportHubZone,
  onChangeVisitPolicy,
  onClose,
}: TravelModalProps) {
  const towerLayer = progress.towerLayer ?? 0;
  const nextLockedArea = getNextLockedArea(progress);
  const currentHubTheme = progress.selectedHubWorld ?? 'whispering_glade';
  const hubSlots = buildHubSlotStates(progress);
  const visitPolicy = progress.plotVisitPolicy ?? 'friends';

  return (
    <ArcanePanel
      title="World Portals & Middle Arena"
      subtitle={`Middle Arena: Layer ${towerLayer} · Unlock a New Area every +50 Layers (50, 100, 150)`}
      icon={<Compass className="h-5 w-5" />}
      size="lg"
      onClose={onClose}
      headerRight={
        nextLockedArea ? (
          <div className="arcane-card hidden items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs sm:flex">
            <Sparkles className="h-3.5 w-3.5 text-[#35B9E8]" />
            <span className="font-mono-num font-bold text-sky-200">
              Next Area: Layer {nextLockedArea.requiredLayer}
            </span>
          </div>
        ) : null
      }
    >
      <p className="mb-4 text-xs font-medium text-slate-300">
        Defeat waves in the Middle Combat Arena to raise it +1 layer per wave. Every +50 layers
        unlocks a new World tier with higher Gold &amp; Gem multipliers and a matching Hub theme.
      </p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {WORLD_AREAS.map((area) => {
          const unlocked = isAreaUnlocked(area.id, progress);
          const bestWave = getAreaBestWave(area.id, progress);
          const isCurrent = currentScene === area.id;
          const isHubTheme = currentHubTheme === area.id;

          return (
            <div
              key={area.id}
              className="arcane-card flex flex-col justify-between rounded-2xl p-4"
              style={{
                borderColor: unlocked ? area.themeColor : '#252b54',
                boxShadow: unlocked
                  ? `0 4px 0 #090b1c, 0 0 18px ${area.themeColor}26`
                  : undefined,
              }}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div
                      className="font-display text-xs font-bold tracking-wider uppercase"
                      style={{ color: unlocked ? area.themeColor : '#64748b' }}
                    >
                      {area.subtitle}
                    </div>
                    <h3 className="font-display arcane-outline mt-0.5 text-xl font-bold text-white">
                      {area.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 rounded-lg border-2 border-[#090b1c] bg-[#0b0e20] px-2.5 py-1 text-xs font-bold">
                    <Trophy className="h-3.5 w-3.5 text-[#F2C653]" />
                    <span className="font-mono-num text-[#F2C653]">Best W{bestWave}</span>
                  </div>
                </div>

                <div className="mt-2.5 text-xs font-bold text-[#35B9E8]">
                  {area.difficultyLabel}
                </div>

                <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-300">
                  {unlocked ? (
                    <>
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#45D69A]" />
                      <span>{area.unlockRequirementText}</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                      <span className="font-semibold text-rose-300">
                        {area.unlockRequirementText} (Current Layer {towerLayer})
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {isCurrent ? (
                  <ArcaneButton variant="slate" size="md" className="flex-1" disabled>
                    Fighting Here Now
                  </ArcaneButton>
                ) : unlocked ? (
                  <ArcaneButton
                    variant="green"
                    size="md"
                    className="flex-1"
                    onClick={() => {
                      onTravel(area.id);
                      onClose();
                    }}
                  >
                    <Swords className="h-4 w-4" />
                    <span>Fight Here</span>
                  </ArcaneButton>
                ) : (
                  <ArcaneButton variant="slate" size="md" className="w-full" disabled>
                    <Lock className="h-4 w-4" />
                    <span>Unlocks at Layer {area.requiredLayer}</span>
                  </ArcaneButton>
                )}

                {unlocked && (
                  <ArcaneButton
                    variant={isHubTheme ? 'purple' : 'blue'}
                    size="md"
                    disabled={isHubTheme}
                    onClick={() => onSelectHubWorld(area.id)}
                    title="Apply this world's theme across the Central Hub & 6 Plots"
                  >
                    {isHubTheme ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>Hub Active</span>
                      </>
                    ) : (
                      <>
                        <Home className="h-4 w-4" />
                        <span>Hub Theme</span>
                      </>
                    )}
                  </ArcaneButton>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Six-Player Radial Hub Plot Ownership & Quick Navigation */}
      <div className="arcane-card mt-5 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#F2C653]" />
              <h3 className="font-display arcane-outline text-base font-bold text-white">
                Six-Player Radial Hub Plots
              </h3>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-300">
              Your personal stations are owner-protected. Other slots remain read-only until live multiplayer server rooms are connected.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#45D69A]" />
            <span className="text-[11px] font-bold text-slate-300">Visitors:</span>
            {(['friends', 'public', 'private'] as PlotVisitPolicy[]).map((pol) => (
              <button
                key={pol}
                type="button"
                onClick={() => onChangeVisitPolicy(pol)}
                className={`cursor-pointer rounded-lg border border-[#090b1c] px-2 py-1 text-[10px] font-bold uppercase ${
                  visitPolicy === pol
                    ? 'bg-[#7654D9] text-white'
                    : 'bg-[#0e1127] text-slate-400 hover:text-white'
                }`}
              >
                {pol}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {hubSlots.map((slot) => {
            const layout = HUB_PLOT_LAYOUTS[slot.slotIndex];
            return (
              <div
                key={slot.slotIndex}
                className="flex flex-col justify-between rounded-xl border-2 border-[#090b1c] bg-[#0e1127] p-2.5"
                style={{
                  borderColor: slot.isLocalOwner ? '#F2C653' : '#1f2652',
                }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-display text-xs font-bold text-white">
                    Slot {slot.slotNumber} · {layout.compassLabel}
                  </span>
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: slot.accentColor }}
                  />
                </div>
                <div className="mt-1 text-[10px] font-semibold text-slate-300">
                  {slot.isLocalOwner ? 'Owned by You (Active)' : 'Unclaimed (Read-Only)'}
                </div>
                <div className="mt-2 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onTeleportHubZone(slot.slotIndex);
                      onClose();
                    }}
                    className="arcane-btn arcane-btn-blue flex-1 cursor-pointer rounded-lg py-1 text-[10px] font-bold text-white"
                  >
                    Visit
                  </button>
                  {!slot.isLocalOwner && (
                    <button
                      type="button"
                      onClick={() => onSelectPlotSlot(slot.slotIndex)}
                      className="arcane-btn arcane-btn-gold cursor-pointer rounded-lg px-2 py-1 text-[10px] font-bold text-[#281904]"
                    >
                      Claim
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </ArcanePanel>
  );
}

