import {
  BookOpen,
  Coins,
  Compass,
  Crown,
  Flame,
  Gift,
  Heart,
  Library,
  LogOut,
  ScrollText,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
  Swords,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { GAMEPASS_CATALOG } from '../shared/apexShop';
import { AREA_MAP } from '../shared/areas';
import { evaluateQuest, QUEST_CATALOG } from '../shared/quests';
import { RARITY_CONFIGS } from '../shared/rarities';
import { getSpellById, SPELL_DATABASE } from '../shared/spells';
import type { AccountMode } from '../shared/storage';
import type { HudSnapshot, PlayerProgressState } from '../shared/types';
import {
  computeEffectiveStats,
  computeWizardLevel,
  getEffectiveRollCount,
  getEffectiveRollDurationMs,
} from '../shared/upgrades';
import { SpellEmblem } from './SpellEmblem';
import { ArcaneButton } from './ui/ArcaneButton';
import { CurrencyBar } from './ui/CurrencyBar';

interface GameHUDProps {
  hud: HudSnapshot;
  progress: PlayerProgressState;
  accountMode: AccountMode;
  onSelectSlot: (slotIndex: number) => void;
  onOpenRoll: () => void;
  onOpenLoadout: (tab: 'loadout' | 'index') => void;
  onOpenGear: () => void;
  onOpenUpgrades: () => void;
  onOpenQuests: () => void;
  onOpenShop: () => void;
  onOpenTokens: () => void;
  onOpenSettings: () => void;
  onSwitchScene: () => void;
  onTeleportHubZone: (target: 'center' | 'own_plot') => void;
  onStartMiddleCombat: () => void;
  onReviveToTower: () => void;
  onLockPointer: () => void;
}

export function GameHUD({
  hud,
  progress,
  accountMode,
  onSelectSlot,
  onOpenRoll,
  onOpenLoadout,
  onOpenGear,
  onOpenUpgrades,
  onOpenQuests,
  onOpenShop,
  onOpenTokens,
  onOpenSettings,
  onSwitchScene,
  onTeleportHubZone,
  onStartMiddleCombat,
  onReviveToTower,
  onLockPointer,
}: GameHUDProps) {
  const hpPercent = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const shieldPercent = Math.max(0, Math.min(100, (hud.shield / Math.max(1, hud.maxShield)) * 100));

  const wizardInfo = computeWizardLevel(progress);
  const effectiveStats = computeEffectiveStats(progress);
  const rollDurationMs = getEffectiveRollDurationMs(progress);
  const rollCount = getEffectiveRollCount(progress);

  const claimableQuests = QUEST_CATALOG.filter((q) => evaluateQuest(q, progress).claimable).length;
  const pendingUnpurchased = (progress.pendingRollOffers ?? []).filter((o) => !o.purchased).length;
  const activePasses = GAMEPASS_CATALOG.filter((p) => (progress.ownedPassIds ?? []).includes(p.id));

  const hubWorld = progress.selectedHubWorld
    ? AREA_MAP[progress.selectedHubWorld]
    : AREA_MAP.whispering_glade;
  const activeArea = hud.sceneId === 'wizard_tower' ? null : AREA_MAP[hud.sceneId];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* ===================== TOP HUD BAR ===================== */}
      <div className="flex flex-col items-center gap-2">
        <div className="flex w-full items-start justify-between gap-3">
          {/* Top-Left: Game Crest + Wizard Level + Currencies */}
          <div className="arcane-panel pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-2xl px-3 py-2">
            <div className="flex items-center gap-2 pr-1">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#090b1c] bg-gradient-to-b from-[#9878f0] via-[#7654D9] to-[#4f2ca8] text-[#F2C653] shadow-[0_3px_0_#090b1c,inset_0_1px_0_rgba(255,255,255,0.3)]">
                <Sparkles className="h-4.5 w-4.5" />
              </div>
              <div className="hidden leading-tight xl:block">
                <div className="font-display arcane-outline text-sm font-bold tracking-wide text-white">
                  Spellbound RNG
                </div>
                {accountMode === 'dev' ? (
                  <span className="font-mono-num text-[10px] font-extrabold text-[#F2C653] uppercase">
                    Developer Mode
                  </span>
                ) : (
                  <span className="text-[10px] font-semibold text-sky-300/85">
                    Arcane Simulator
                  </span>
                )}
              </div>
            </div>

            <CurrencyBar
              gold={progress.gold}
              gems={progress.gems}
              apexTokens={progress.apexTokens ?? 0}
              wizardLevel={wizardInfo.level}
              nextWorldLevel={wizardInfo.nextWorldLevel}
              towerLayer={hud.towerLayer}
              nextAreaLayer={hud.nextAreaLayer}
              onTokensClick={onOpenShop}
            />
          </div>

          {/* Top-Right: Active World/Area + Travel / Exit Arena + Settings */}
          <div className="arcane-panel pointer-events-auto flex items-center gap-2 rounded-2xl px-3 py-2">
            <div className="flex items-center gap-2 pr-1 text-right">
              <span
                className="h-3 w-3 shrink-0 rounded-sm border border-[#090b1c]"
                style={{ backgroundColor: activeArea ? activeArea.themeColor : hubWorld.themeColor }}
              />
              <div className="leading-tight">
                <div className="text-[10px] font-bold tracking-wider text-slate-300 uppercase">
                  {activeArea
                    ? `World ${activeArea.order} · Layer ${hud.towerLayer}`
                    : `Hub · ${hubWorld.name}`}
                </div>
                <div className="font-display arcane-outline text-sm font-bold text-white whitespace-nowrap">
                  {activeArea ? activeArea.name : hud.hubLocationLabel}
                </div>
              </div>
            </div>

            <ArcaneButton
              variant={hud.sceneId === 'wizard_tower' ? 'green' : 'blue'}
              size="sm"
              onClick={onSwitchScene}
            >
              {hud.sceneId === 'wizard_tower' ? (
                <>
                  <Compass className="h-4 w-4" />
                  <span>Worlds (M)</span>
                </>
              ) : (
                <>
                  <LogOut className="h-4 w-4" />
                  <span>Exit Arena</span>
                </>
              )}
            </ArcaneButton>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open Settings"
              title="Settings"
              className="arcane-btn arcane-btn-slate inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-white"
            >
              <Settings className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Dramatic Boss Banner or Clean Top-Center Wave Plaque */}
        {hud.boss ? (
          <div className="arcane-panel pointer-events-none w-full max-w-md rounded-2xl border-rose-400/80 px-4 py-2.5">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="font-display arcane-outline truncate text-sm font-bold text-[#F2C653]">
                BOSS · {hud.boss.name}
              </span>
              <span className="font-mono-num arcane-outline shrink-0 text-xs font-bold text-white">
                {hud.boss.hp.toLocaleString()} / {hud.boss.maxHp.toLocaleString()}
              </span>
            </div>
            <div className="h-3.5 w-full overflow-hidden rounded-lg border-2 border-[#090b1c] bg-[#0a0c1d]">
              <div
                className="arcane-bar-gloss h-full bg-gradient-to-r from-[#fb7185] via-[#e11d48] to-[#f97316] transition-[width] duration-150"
                style={{
                  width: `${Math.max(0, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100)}%`,
                }}
              />
            </div>
          </div>
        ) : hud.sceneId !== 'wizard_tower' && hud.wave > 0 ? (
          hud.waveStatus === 'intermission' && hud.towerLayer > 0 && hud.towerLayer % 50 === 0 ? (
            <div className="arcane-panel pointer-events-none flex items-center gap-2.5 rounded-xl border-[#F2C653] px-4 py-1.5">
              <Sparkles className="h-4 w-4 text-[#F2C653]" />
              <span className="font-display arcane-outline text-sm font-bold tracking-wide text-[#F2C653] uppercase">
                Layer {hud.towerLayer} Reached · New World Unlocked!
              </span>
              <span className="font-mono-num text-xs font-bold text-sky-200">
                {hud.intermissionTimer.toFixed(1)}s
              </span>
            </div>
          ) : hud.wave % 5 === 0 && hud.waveStatus === 'intermission' ? (
            <div className="arcane-panel pointer-events-none flex items-center gap-2.5 rounded-xl border-[#F2C653] px-4 py-1.5">
              <Sparkles className="h-4 w-4 text-[#F2C653]" />
              <span className="font-display arcane-outline text-sm font-bold tracking-wide text-[#F2C653] uppercase">
                Boss Defeated · Layer {hud.towerLayer} Raised!
              </span>
              <span className="font-mono-num text-xs font-bold text-sky-200">
                {hud.intermissionTimer.toFixed(1)}s
              </span>
            </div>
          ) : (
            <div className="arcane-panel pointer-events-none flex items-center gap-2.5 rounded-xl px-4 py-1.5">
              <span className="font-display arcane-outline text-sm font-bold tracking-wider text-emerald-300 uppercase">
                Layer <span className="font-mono-num text-white">{hud.towerLayer}</span>
              </span>
              <span className="text-slate-400" aria-hidden="true">
                ·
              </span>
              <span className="font-display arcane-outline text-sm font-bold tracking-wider text-white uppercase">
                Wave <span className="font-mono-num text-[#F2C653]">{hud.wave}</span>
              </span>
              <span className="text-slate-400" aria-hidden="true">
                ·
              </span>
              <span className="font-mono-num text-xs font-bold text-[#35B9E8]">
                {hud.waveStatus === 'intermission'
                  ? `Next in ${hud.intermissionTimer.toFixed(1)}s`
                  : `${hud.enemiesRemaining} Enemies`}
              </span>
            </div>
          )
        ) : null}
      </div>

      {/* ===================== LEFT SIDEBAR NAV ===================== */}
      <nav
        aria-label="Game Menus"
        className="arcane-panel pointer-events-auto fixed left-3 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-1.5 rounded-2xl p-1.5 sm:left-4"
      >
        <button
          type="button"
          onClick={() => onOpenLoadout('index')}
          title="Spell Index (I)"
          className="arcane-btn arcane-btn-purple arcane-outline relative flex h-[50px] w-[60px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl"
        >
          <Library className="h-4 w-4" />
          <span className="font-display text-[10px] leading-none font-bold">Index</span>
          <span className="font-mono-num text-[9px] leading-none text-amber-200">
            {progress.discoveredSpellIds.length}/{SPELL_DATABASE.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenLoadout('loadout')}
          title="Inventory & Hotbar (B)"
          className="arcane-btn arcane-btn-blue arcane-outline flex h-[50px] w-[60px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl"
        >
          <BookOpen className="h-4 w-4" />
          <span className="font-display text-[10px] leading-none font-bold">Spells</span>
        </button>

        <button
          type="button"
          onClick={onOpenGear}
          title="Equipment Forge (G)"
          className="arcane-btn arcane-btn-gold flex h-[50px] w-[60px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl"
        >
          <Crown className="h-4 w-4 text-[#281904]" />
          <span className="font-display text-[10px] leading-none font-bold text-[#281904]">
            Gear
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenUpgrades}
          title="Upgrades & Gem Shrine (U)"
          className="arcane-btn arcane-btn-green arcane-outline flex h-[50px] w-[60px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl"
        >
          <TrendingUp className="h-4 w-4" />
          <span className="font-display text-[10px] leading-none font-bold">Upgrades</span>
        </button>

        <button
          type="button"
          onClick={onOpenQuests}
          title="Quests (Q)"
          className="arcane-btn arcane-btn-slate arcane-outline relative flex h-[50px] w-[60px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl"
        >
          {claimableQuests > 0 && (
            <span
              className="absolute top-1 right-1 h-2.5 w-2.5 rounded-full border border-[#090b1c] bg-[#45D69A]"
              aria-label={`${claimableQuests} quests ready to claim`}
            />
          )}
          <ScrollText className="h-4 w-4 text-[#35B9E8]" />
          <span className="font-display text-[10px] leading-none font-bold">Quests</span>
        </button>

        <button
          type="button"
          onClick={onOpenShop}
          title="Apex Shop (K)"
          className="arcane-btn arcane-btn-pink arcane-outline flex h-[50px] w-[60px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl"
        >
          <ShoppingBag className="h-4 w-4" />
          <span className="font-display text-[10px] leading-none font-bold">Shop</span>
        </button>

        <button
          type="button"
          onClick={onOpenTokens}
          title={accountMode === 'dev' ? 'Gift Tokens (T)' : 'Redeem Token Code (T)'}
          className="arcane-btn arcane-btn-slate arcane-outline flex h-[50px] w-[60px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl"
        >
          {accountMode === 'dev' ? (
            <Gift className="h-4 w-4 text-[#F2C653]" />
          ) : (
            <Star className="h-4 w-4 fill-[#F2C653] text-[#F2C653]" />
          )}
          <span className="font-display text-[10px] leading-none font-bold">
            {accountMode === 'dev' ? 'Gift' : 'Tokens'}
          </span>
        </button>
      </nav>

      {/* ===================== RIGHT SIDE PANEL ===================== */}
      <aside className="pointer-events-auto fixed right-3 top-1/2 z-10 hidden w-56 -translate-y-1/2 flex-col gap-2.5 md:flex sm:right-4">
        {hud.sceneId === 'wizard_tower' ? (
          <>
            <div className="arcane-panel flex flex-col items-center rounded-2xl p-3 text-center">
              <div className="text-[10px] font-bold tracking-wider text-sky-300 uppercase">
                Summoning Circle
              </div>

              <button
                type="button"
                onClick={onOpenRoll}
                className="arcane-btn arcane-btn-purple mt-2 flex h-22 w-22 cursor-pointer flex-col items-center justify-center rounded-full border-[3px] border-[#090b1c] shadow-[0_5px_0_#090b1c,0_0_24px_rgba(118,84,217,0.55),inset_0_2px_0_rgba(255,255,255,0.4)]"
              >
                <Sparkles className="h-5.5 w-5.5 text-[#F2C653]" />
                <span className="font-display arcane-outline mt-1 text-sm leading-tight font-bold text-white">
                  ROLL
                </span>
                <span className="font-mono-num text-[10px] font-bold text-sky-200">(Key R)</span>
              </button>

              {pendingUnpurchased > 0 && (
                <button
                  type="button"
                  onClick={onOpenRoll}
                  className="mt-2 w-full cursor-pointer rounded-lg border border-[#F2C653]/70 bg-[#2a201b] px-2 py-1 text-[11px] font-bold text-[#F2C653] hover:brightness-110"
                >
                  {pendingUnpurchased} Offer{pendingUnpurchased === 1 ? '' : 's'} on Pedestals
                </button>
              )}

              <div className="arcane-card mt-2.5 w-full space-y-1.5 rounded-xl p-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Luck Bonus</span>
                  <span className="font-mono-num font-bold text-[#45D69A]">
                    Lv.{hud.effectiveLuck}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Roll Multi</span>
                  <span className="font-mono-num font-bold text-[#F2C653]">{rollCount}x</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Cast Time</span>
                  <span className="font-mono-num font-bold text-[#35B9E8]">
                    {(rollDurationMs / 1000).toFixed(1)}s
                  </span>
                </div>
              </div>

              <ArcaneButton
                variant="green"
                size="sm"
                className="mt-2.5 w-full"
                onClick={onStartMiddleCombat}
              >
                <Swords className="h-4 w-4" />
                <span>Fight Wave {hud.towerLayer + 1}</span>
              </ArcaneButton>

              <div className="mt-1.5 flex w-full items-center justify-between px-1 text-[10px] font-semibold text-slate-300">
                <span>Layer {hud.towerLayer}</span>
                <span className="font-mono-num text-sky-300">
                  {hud.nextAreaLayer ? `Next Area: L${hud.nextAreaLayer}` : 'All Areas Open'}
                </span>
              </div>

              <div className="mt-2 grid w-full grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onTeleportHubZone('center')}
                  className="arcane-btn arcane-btn-slate cursor-pointer rounded-lg px-2 py-1.5 text-[11px] font-bold text-white"
                >
                  Middle Arena
                </button>
                <button
                  type="button"
                  onClick={() => onTeleportHubZone('own_plot')}
                  className="arcane-btn arcane-btn-gold cursor-pointer rounded-lg px-2 py-1.5 text-[11px] font-bold text-[#281904]"
                >
                  My Plot
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="arcane-panel rounded-2xl p-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
                Middle Arena · Layer {hud.towerLayer}
              </span>
              <Swords className="h-3.5 w-3.5 text-[#F2C653]" />
            </div>

            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="font-display arcane-outline text-xl font-bold text-white">
                Wave <span className="font-mono-num text-[#F2C653]">{hud.wave}</span>
              </span>
              {hud.waveStatus === 'intermission' ? (
                <span className="font-mono-num text-xs font-bold text-[#45D69A]">
                  Next {hud.intermissionTimer.toFixed(1)}s
                </span>
              ) : (
                <span className="font-mono-num text-xs font-bold text-[#35B9E8]">
                  {hud.enemiesRemaining} Left
                </span>
              )}
            </div>

            {activeArea && (
              <div className="arcane-card mt-2 space-y-1 rounded-xl p-2 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Next Area</span>
                  <span className="font-mono-num font-bold text-sky-300">
                    {hud.nextAreaLayer ? `Layer ${hud.nextAreaLayer}` : 'Max Realm'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">World Multi</span>
                  <span className="font-mono-num font-bold text-[#F2C653]">
                    {activeArea.rewardMultiplier}x
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Gold Rate</span>
                  <span className="font-mono-num font-bold text-[#45D69A]">
                    {effectiveStats.goldMultiplier.toFixed(2)}x
                  </span>
                </div>
              </div>
            )}

            <ArcaneButton
              variant="blue"
              size="sm"
              className="mt-2.5 w-full"
              onClick={onSwitchScene}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Exit Arena</span>
            </ArcaneButton>
          </div>
        )}

        {/* Active Boosts & Combat Bonuses */}
        <div className="arcane-panel rounded-2xl p-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold tracking-wider text-pink-300 uppercase">
              Active Boosts
            </span>
            <Zap className="h-3.5 w-3.5 text-[#F17DBB]" />
          </div>

          <div className="mt-2 space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between text-slate-200">
              <span className="inline-flex items-center gap-1 text-slate-300">
                <Flame className="h-3 w-3 text-[#F2C653]" />
                Spell Power
              </span>
              <span className="font-mono-num font-bold text-[#F2C653]">
                +{hud.effectiveDamagePct}%
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-200">
              <span className="inline-flex items-center gap-1 text-slate-300">
                <Sparkles className="h-3 w-3 text-[#35B9E8]" />
                Crit / CDR
              </span>
              <span className="font-mono-num font-bold text-[#35B9E8]">
                {hud.effectiveCritPct}% / {hud.effectiveCdrPct}%
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-200">
              <span className="inline-flex items-center gap-1 text-slate-300">
                <Coins className="h-3 w-3 text-[#45D69A]" />
                Gold Multi
              </span>
              <span className="font-mono-num font-bold text-[#45D69A]">
                {effectiveStats.goldMultiplier.toFixed(2)}x
              </span>
            </div>
          </div>

          {activePasses.length > 0 && (
            <div className="mt-2.5 border-t border-white/10 pt-2">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Owned Passes</div>
              <div className="mt-1 space-y-1">
                {activePasses.map((pass) => (
                  <div
                    key={pass.id}
                    className="flex items-center justify-between rounded-md bg-[#0e1127] px-2 py-1 text-[10px] font-bold text-emerald-300"
                  >
                    <span className="truncate">{pass.name}</span>
                    <span className="shrink-0 text-[#45D69A]">ON</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* ===================== CENTER AIM CROSSHAIR ===================== */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
        <div className="relative h-6 w-6">
          <span className="absolute left-1/2 top-0 h-1.5 w-0.5 -translate-x-1/2 bg-white drop-shadow-[0_1px_1px_#000]" />
          <span className="absolute bottom-0 left-1/2 h-1.5 w-0.5 -translate-x-1/2 bg-white drop-shadow-[0_1px_1px_#000]" />
          <span className="absolute left-0 top-1/2 h-0.5 w-1.5 -translate-y-1/2 bg-white drop-shadow-[0_1px_1px_#000]" />
          <span className="absolute right-0 top-1/2 h-0.5 w-1.5 -translate-y-1/2 bg-white drop-shadow-[0_1px_1px_#000]" />
          <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#090b1c] bg-[#F2C653]" />
        </div>
      </div>

      {/* ===================== DEFEAT OVERLAY ===================== */}
      {hud.waveStatus === 'defeat' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#060814]/78 p-4">
          <div className="arcane-panel w-full max-w-sm overflow-hidden rounded-3xl text-center">
            <div className="border-b-[2.5px] border-[#090b1c] bg-gradient-to-b from-rose-500 to-red-700 px-5 py-3.5">
              <h2 className="font-display arcane-outline text-2xl font-bold text-white">
                Knocked Out on Wave {hud.wave}!
              </h2>
            </div>
            <div className="p-6">
              <p className="text-sm leading-relaxed text-slate-200">
                You kept every Gold coin, Gem, piece of gear, and discovered spell earned in{' '}
                {activeArea ? activeArea.name : 'the arena'}.
              </p>
              <ArcaneButton
                variant="blue"
                size="lg"
                className="mt-5 w-full"
                onClick={onReviveToTower}
              >
                Return to The Wizard Tower
              </ArcaneButton>
            </div>
          </div>
        </div>
      )}

      {/* ===================== BOTTOM CENTER: HP + HOTBAR ===================== */}
      <div className="flex flex-col items-center gap-2">
        {hud.nearbyPrompt && (
          <div
            className={`arcane-panel rounded-xl px-4 py-1.5 text-center ${
              hud.nearbyPrompt.isOwnerLocked ? 'border-rose-400/85' : 'border-[#F2C653]/85'
            }`}
          >
            <span
              className={`font-display arcane-outline text-sm font-bold ${
                hud.nearbyPrompt.isOwnerLocked ? 'text-rose-300' : 'text-[#F2C653]'
              }`}
            >
              {hud.nearbyPrompt.label}
            </span>
            <span className="mx-2 text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-semibold text-white">{hud.nearbyPrompt.actionHint}</span>
          </div>
        )}

        {!hud.pointerLocked && hud.waveStatus !== 'defeat' && (
          <button
            type="button"
            onClick={onLockPointer}
            className="arcane-panel pointer-events-auto cursor-pointer rounded-xl px-3.5 py-1 text-xs font-semibold text-sky-200 transition-colors hover:text-white"
          >
            Click canvas to lock mouse aim · Right-drag also rotates camera
          </button>
        )}

        {/* Traditional Health Bar (+ Arcane Shield when active) */}
        <div className="arcane-panel pointer-events-auto flex w-full max-w-[490px] items-center gap-2.5 rounded-2xl px-3 py-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#090b1c] bg-gradient-to-b from-[#fb7185] to-[#be123c] text-white">
            <Heart className="h-4 w-4 fill-current" />
          </div>

          <div className="relative h-5 flex-1 overflow-hidden rounded-lg border-2 border-[#090b1c] bg-[#0a0c1d]">
            <div
              className="arcane-bar-gloss h-full bg-gradient-to-r from-[#f43f5e] via-[#fb7185] to-[#ef4444] transition-[width] duration-150"
              style={{ width: `${hpPercent}%` }}
            />
            <div className="font-mono-num arcane-outline absolute inset-0 flex items-center justify-center text-xs font-extrabold text-white">
              {hud.hp} / {hud.maxHp} HP
            </div>
          </div>

          {hud.shield > 0 && (
            <div className="relative flex h-5 w-32 shrink-0 items-center overflow-hidden rounded-lg border-2 border-[#090b1c] bg-[#0a0c1d]">
              <div
                className="arcane-bar-gloss h-full bg-gradient-to-r from-[#35B9E8] to-[#F2C653] transition-[width] duration-150"
                style={{ width: `${shieldPercent}%` }}
              />
              <div className="font-mono-num arcane-outline absolute inset-0 flex items-center justify-center gap-1 text-[11px] font-extrabold text-white">
                <Shield className="h-3 w-3" />
                {hud.shield}
              </div>
            </div>
          )}
        </div>

        {/* Equipped Spell Hotbar (Slots 1-6 + Shift Dash) */}
        <div className="arcane-panel pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl p-2">
          {[0, 1, 2, 3, 4, 5].map((slotIdx) => {
            const unlocked = slotIdx < progress.unlockedSlots;
            const spellId = progress.equippedSpellIds[slotIdx];
            const spell = spellId ? getSpellById(spellId) : null;
            const rarityCfg = spell ? RARITY_CONFIGS[spell.rarity] : null;
            const cd = hud.cooldowns[slotIdx] ?? 0;
            const maxCd = hud.maxCooldowns[slotIdx] ?? 1;
            const isActive = hud.activeSlot === slotIdx;

            return (
              <button
                key={slotIdx}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && onSelectSlot(slotIdx)}
                className={`relative flex h-19 w-19 flex-col items-center justify-between overflow-hidden rounded-xl border-[2.5px] p-1.5 transition-transform sm:w-21 ${
                  !unlocked
                    ? 'cursor-not-allowed border-[#090b1c] bg-[#0b0e1f] text-slate-500 opacity-65'
                    : isActive
                      ? '-translate-y-1.5 cursor-pointer border-[#F2C653] bg-[#242b59] shadow-[0_5px_0_#090b1c,0_0_14px_rgba(242,198,83,0.4)]'
                      : 'cursor-pointer border-[#090b1c] bg-[#141836] shadow-[0_3px_0_#090b1c] hover:bg-[#1d234a]'
                }`}
              >
                <div className="flex w-full items-center justify-between text-[10px]">
                  <span className="font-mono-num arcane-outline font-bold text-white">
                    {slotIdx + 1}
                  </span>
                  {rarityCfg && (
                    <span
                      className="h-2 w-2 rotate-45 border border-[#090b1c]"
                      style={{ backgroundColor: rarityCfg.color }}
                    />
                  )}
                </div>

                {unlocked && spell ? (
                  <SpellEmblem spell={spell} size="sm" showCastGlyph={false} />
                ) : (
                  <div className="text-[11px] font-bold text-slate-500">
                    {unlocked ? 'Empty' : 'Locked'}
                  </div>
                )}

                <div className="font-display w-full truncate text-center text-[10px] leading-tight font-bold text-white">
                  {!unlocked ? 'Locked' : spell ? spell.name : 'Empty'}
                </div>

                {unlocked && cd > 0 && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#070917]/84">
                    <span className="font-mono-num arcane-outline text-sm font-bold text-[#35B9E8]">
                      {cd.toFixed(1)}s
                    </span>
                    <div
                      className="absolute bottom-0 left-0 h-1.5 bg-[#35B9E8]"
                      style={{ width: `${Math.min(100, (cd / Math.max(0.1, maxCd)) * 100)}%` }}
                    />
                  </div>
                )}
              </button>
            );
          })}

          {/* Shift Dash */}
          <div className="flex h-19 w-15 flex-col items-center justify-between rounded-xl border-[2.5px] border-[#090b1c] bg-[#111530] p-1.5 shadow-[0_3px_0_#090b1c]">
            <span className="font-mono-num arcane-outline text-[10px] font-bold text-[#35B9E8]">
              Shift
            </span>
            <span className="font-display arcane-outline text-xs font-bold text-white">
              {hud.dashCooldown > 0 ? (
                <span className="font-mono-num text-[#F2C653]">{hud.dashCooldown.toFixed(1)}s</span>
              ) : (
                'Dash'
              )}
            </span>
            <span className="text-[10px] text-slate-400">Dodge</span>
          </div>
        </div>

        {/* Quiet Single-Line Controls Legend */}
        <div className="arcane-outline flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-slate-200">
          <span>WASD Move</span>
          <span aria-hidden="true">·</span>
          <span>Space Jump</span>
          <span aria-hidden="true">·</span>
          <span>Click / F Cast</span>
          <span aria-hidden="true">·</span>
          <span>1–6 Switch</span>
          <span aria-hidden="true">·</span>
          <span>E Interact</span>
          {hud.activeSummonCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#F2C653]">
                {hud.activeSummonCount} {hud.activeSummonCount === 1 ? 'Summon' : 'Summons'} Active
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
