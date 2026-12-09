import { CheckCircle2, Coins, Gem, ScrollText } from 'lucide-react';
import { evaluateQuest, QUEST_CATALOG } from '../shared/quests';
import type { PlayerProgressState } from '../shared/types';
import { ArcaneButton } from './ui/ArcaneButton';
import { ArcanePanel } from './ui/ArcanePanel';

interface QuestsModalProps {
  progress: PlayerProgressState;
  onClaimQuest: (questId: string) => void;
  onClose: () => void;
}

export function QuestsModal({ progress, onClaimQuest, onClose }: QuestsModalProps) {
  const claimedCount = QUEST_CATALOG.filter((q) => evaluateQuest(q, progress).claimed).length;

  return (
    <ArcanePanel
      title="Arcane Quests"
      subtitle={`Milestone rewards · ${claimedCount}/${QUEST_CATALOG.length} claimed`}
      icon={<ScrollText className="h-5 w-5" />}
      size="lg"
      onClose={onClose}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {QUEST_CATALOG.map((quest) => {
          const status = evaluateQuest(quest, progress);
          return (
            <div
              key={quest.id}
              className={`arcane-card flex flex-col justify-between gap-3 rounded-2xl p-4 ${
                status.claimable
                  ? 'border-emerald-400/85 bg-[#122630]/92'
                  : status.claimed
                    ? 'opacity-75'
                    : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-display text-[11px] font-bold tracking-wider text-sky-300 uppercase">
                      {quest.category}
                    </span>
                    <h3 className="font-display arcane-outline text-base font-bold text-white">
                      {quest.title}
                    </h3>
                  </div>
                  <span className="font-mono-num shrink-0 text-xs font-bold text-slate-300">
                    {status.current}/{quest.target}
                  </span>
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{quest.description}</p>

                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-lg border border-[#090b1c] bg-[#090c1c]">
                  <div
                    className={`arcane-bar-gloss h-full transition-all duration-300 ${
                      status.completed
                        ? 'bg-gradient-to-r from-[#45D69A] to-[#35B9E8]'
                        : 'bg-gradient-to-r from-[#7654D9] to-[#35B9E8]'
                    }`}
                    style={{ width: `${status.pct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                <div className="flex items-center gap-3 text-xs font-bold">
                  <span className="font-mono-num inline-flex items-center gap-1 text-[#F2C653]">
                    <Coins className="h-3.5 w-3.5" />+{quest.rewardGold.toLocaleString()}
                  </span>
                  <span className="font-mono-num inline-flex items-center gap-1 text-[#35B9E8]">
                    <Gem className="h-3.5 w-3.5" />+{quest.rewardGems}
                  </span>
                </div>

                {status.claimed ? (
                  <span className="font-display inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    Claimed
                  </span>
                ) : (
                  <ArcaneButton
                    variant={status.claimable ? 'green' : 'slate'}
                    size="xs"
                    disabled={!status.claimable}
                    onClick={() => onClaimQuest(quest.id)}
                  >
                    {status.claimable ? 'Claim Reward' : 'In Progress'}
                  </ArcaneButton>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ArcanePanel>
  );
}
