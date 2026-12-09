import { Compass, Lock, MapPin, Swords, Trophy, X } from 'lucide-react';
import { getAreaBestWave, isAreaUnlocked, WORLD_AREAS } from '../shared/areas';
import type { ArenaAreaId, PlayerProgressState, SceneId } from '../shared/types';

interface TravelModalProps {
  progress: PlayerProgressState;
  currentScene: SceneId;
  onTravel: (areaId: ArenaAreaId) => void;
  onClose: () => void;
}

export function TravelModal({
  progress,
  currentScene,
  onTravel,
  onClose,
}: TravelModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="rbx-panel flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl">
        {/* Roblox Ribbon Header */}
        <div className="flex items-center justify-between border-b-[3px] border-[#090d1a] bg-gradient-to-b from-emerald-400 to-green-600 px-5 py-3">
          <div className="flex items-center gap-2.5">
            <Compass className="h-5 w-5 text-white drop-shadow-[0_2px_0_#090d1a]" />
            <h2 className="rbx-text-outline font-display text-xl font-bold text-white">
              World Portals &amp; Arenas
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close World Map"
            className="rbx-btn rbx-btn-red flex h-9 w-9 items-center justify-center rounded-xl cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="game-scroll flex-1 overflow-y-auto p-5">
          <p className="mb-4 text-xs font-medium text-slate-300">
            Defeat the <span className="font-bold text-amber-300">Wave 5 Boss</span> in each arena
            to unlock the next world portal and earn dramatically higher gold and gem rewards.
          </p>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {WORLD_AREAS.map((area) => {
              const unlocked = isAreaUnlocked(area.id, progress);
              const bestWave = getAreaBestWave(area.id, progress);
              const isCurrent = currentScene === area.id;

              return (
                <div
                  key={area.id}
                  className="rbx-card flex flex-col justify-between rounded-2xl p-4"
                  style={{
                    borderColor: unlocked ? area.themeColor : '#1f2947',
                  }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div
                          className="font-display text-xs font-bold"
                          style={{ color: unlocked ? area.themeColor : '#64748b' }}
                        >
                          {area.subtitle}
                        </div>
                        <h3 className="rbx-text-outline mt-0.5 font-display text-xl font-bold text-white">
                          {area.name}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1 rounded-lg border-2 border-[#090d1a] bg-[#0d1224] px-2.5 py-1 text-xs font-bold">
                        <Trophy className="h-3.5 w-3.5 text-amber-300" />
                        <span className="font-mono-num text-amber-200">Best W{bestWave}</span>
                      </div>
                    </div>

                    <div className="mt-2.5 text-xs font-bold text-sky-300">
                      {area.difficultyLabel}
                    </div>

                    <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-300">
                      {unlocked ? (
                        <>
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          <span>{area.unlockRequirementText}</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                          <span className="font-semibold text-rose-300">
                            {area.unlockRequirementText}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="mt-4">
                    {isCurrent ? (
                      <button
                        type="button"
                        disabled
                        className="rbx-btn rbx-btn-slate w-full rounded-xl py-2.5 font-display text-sm font-bold opacity-80 cursor-not-allowed"
                      >
                        Currently Inside Arena
                      </button>
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          onTravel(area.id);
                          onClose();
                        }}
                        className="rbx-btn rbx-btn-green flex w-full items-center justify-center gap-2 rounded-xl py-2.5 font-display text-sm font-bold cursor-pointer"
                      >
                        <Swords className="h-4 w-4 drop-shadow-[0_2px_0_#090d1a]" />
                        <span className="rbx-text-outline">Teleport to {area.name}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="rbx-btn rbx-btn-slate flex w-full items-center justify-center gap-2 rounded-xl py-2.5 font-display text-sm font-bold opacity-65 cursor-not-allowed"
                      >
                        <Lock className="h-4 w-4" />
                        <span>Locked</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
