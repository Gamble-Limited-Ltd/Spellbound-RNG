import {
  BookOpen,
  Coins,
  Crown,
  Gem,
  Gift,
  Library,
  LogOut,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Swords,
  TrendingUp,
} from 'lucide-react';
import { AREA_MAP } from '../shared/areas';
import { RARITY_CONFIGS } from '../shared/rarities';
import { getSpellById, SPELL_DATABASE } from '../shared/spells';
import type { AccountMode } from '../shared/storage';
import type { HudSnapshot, PlayerProgressState } from '../shared/types';
import { SpellEmblem } from './SpellEmblem';

interface GameHUDProps {
  hud: HudSnapshot;
  progress: PlayerProgressState;
  accountMode: AccountMode;
  onSelectSlot: (slotIndex: number) => void;
  onOpenRoll: () => void;
  onOpenLoadout: (tab: 'loadout' | 'index') => void;
  onOpenGear: () => void;
  onOpenUpgrades: () => void;
  onOpenShop: () => void;
  onOpenTokens: () => void;
  onOpenSettings: () => void;
  onSwitchScene: () => void;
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
  onOpenShop,
  onOpenTokens,
  onOpenSettings,
  onSwitchScene,
  onReviveToTower,
  onLockPointer,
}: GameHUDProps) {
  const hpPercent = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const shieldPercent = Math.max(0, Math.min(100, (hud.shield / Math.max(1, hud.maxShield)) * 100));

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4">
      {/* Top Row */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Roblox Player Card & Glossy Health Bar */}
        <div className="rbx-panel pointer-events-auto w-76 rounded-2xl p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-[2.5px] border-[#090d1a] bg-gradient-to-b from-sky-400 to-blue-600 shadow-[inset_0_2px_0_rgba(255,255,255,0.4)]">
              <Sparkles className="h-5 w-5 text-white drop-shadow-[0_2px_0_#090d1a]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="rbx-text-outline truncate font-display text-base font-bold text-white">
                {hud.sceneId === 'wizard_tower' ? 'The Wizard Tower' : AREA_MAP[hud.sceneId].name}
              </div>
              <div className="text-[11px] font-semibold text-sky-200">
                {accountMode === 'dev' && (
                  <span className="mr-1.5 font-extrabold text-amber-300">DEV ·</span>
                )}
                DMG +{hud.effectiveDamagePct}% · Luck Lv.{hud.effectiveLuck} · Crit {hud.effectiveCritPct}%
              </div>
            </div>
          </div>

          {/* Chunky Roblox Green HP Bar */}
          <div className="relative mt-2.5 h-6 w-full overflow-hidden rounded-xl border-[2.5px] border-[#090d1a] bg-[#0b1020]">
            <div
              className="rbx-bar-gloss h-full bg-gradient-to-b from-lime-400 to-emerald-600 transition-[width] duration-150"
              style={{ width: `${hpPercent}%` }}
            />
            <div className="rbx-text-outline absolute inset-0 flex items-center justify-center font-mono-num text-xs font-bold text-white">
              HP {hud.hp} / {hud.maxHp}
            </div>
          </div>

          {/* Arcane Shield Bar when active */}
          {hud.shield > 0 && (
            <div className="relative mt-1.5 h-4 w-full overflow-hidden rounded-lg border-[2px] border-[#090d1a] bg-[#0b1020]">
              <div
                className="rbx-bar-gloss h-full bg-gradient-to-b from-amber-300 to-amber-500 transition-[width] duration-150"
                style={{ width: `${shieldPercent}%` }}
              />
              <div className="rbx-text-outline absolute inset-0 flex items-center justify-center font-mono-num text-[11px] font-bold text-white">
                SHIELD {hud.shield}
              </div>
            </div>
          )}
        </div>

        {/* Top-Center: Wave / Boss Banner */}
        {hud.sceneId !== 'wizard_tower' && (
          <div className="flex flex-col items-center gap-2">
            <div className="rbx-panel rounded-2xl px-6 py-2 text-center">
              <div className="flex items-center justify-center gap-3 text-xs">
                <span className="rbx-text-outline font-display text-lg font-bold text-white">
                  Wave <span className="font-mono-num text-amber-300">{hud.wave}</span>
                </span>
                <span className="text-slate-500" aria-hidden="true">·</span>
                {hud.waveStatus === 'intermission' ? (
                  <span className="rbx-text-outline font-mono-num text-sm font-bold text-lime-300">
                    Next Wave {hud.intermissionTimer.toFixed(1)}s
                  </span>
                ) : (
                  <span className="rbx-text-outline font-mono-num text-sm font-bold text-sky-300">
                    {hud.enemiesRemaining} {hud.enemiesRemaining === 1 ? 'Enemy' : 'Enemies'} Left
                  </span>
                )}
              </div>
            </div>

            {hud.boss && (
              <div className="rbx-panel w-88 rounded-2xl p-2.5">
                <div className="mb-1 flex items-center justify-between px-1">
                  <span className="rbx-text-outline font-display text-sm font-bold text-amber-300">
                    BOSS: {hud.boss.name}
                  </span>
                  <span className="rbx-text-outline font-mono-num text-xs font-bold text-white">
                    {hud.boss.hp} / {hud.boss.maxHp}
                  </span>
                </div>
                <div className="h-4 w-full overflow-hidden rounded-xl border-[2.5px] border-[#090d1a] bg-[#0b1020]">
                  <div
                    className="rbx-bar-gloss h-full bg-gradient-to-b from-rose-400 to-red-600 transition-[width] duration-150"
                    style={{
                      width: `${Math.max(0, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Top-Right: Roblox Currency Meters + Portal Travel & Settings */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            {/* Gold Meter */}
            <div className="rbx-panel flex items-center gap-2 rounded-2xl px-3.5 py-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#090d1a] bg-gradient-to-b from-yellow-300 to-amber-500">
                <Coins className="h-4 w-4 text-amber-950" />
              </div>
              <span className="rbx-text-outline font-mono-num text-base font-bold text-amber-300">
                {progress.gold.toLocaleString()}
              </span>
            </div>

            {/* Gems Meter */}
            <div className="rbx-panel flex items-center gap-2 rounded-2xl px-3.5 py-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#090d1a] bg-gradient-to-b from-cyan-300 to-sky-500">
                <Gem className="h-4 w-4 text-sky-950" />
              </div>
              <span className="rbx-text-outline font-mono-num text-base font-bold text-cyan-300">
                {progress.gems.toLocaleString()}
              </span>
            </div>

            {/* Apex Tokens Meter (Opens Robux-Style Apex Store) */}
            <button
              type="button"
              onClick={onOpenShop}
              title="Open Apex Token Store (K)"
              className="rbx-panel flex items-center gap-2 rounded-2xl px-3.5 py-2 transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#090d1a] bg-gradient-to-b from-fuchsia-400 to-purple-600">
                <Star className="h-4 w-4 fill-amber-200 text-amber-100" />
              </div>
              <span className="rbx-text-outline font-mono-num text-base font-bold text-fuchsia-200">
                {(progress.apexTokens ?? 0).toLocaleString()}
              </span>
            </button>

            {/* Settings Gear Button */}
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Settings"
              className="rbx-btn rbx-btn-slate flex h-11 w-11 items-center justify-center rounded-2xl cursor-pointer"
            >
              <Settings className="h-5 w-5 drop-shadow-[0_2px_0_#090d1a]" />
            </button>
          </div>

          {/* Primary Area Portal Button */}
          <button
            type="button"
            onClick={onSwitchScene}
            className={`rbx-btn flex items-center gap-2 rounded-xl px-4 py-2 font-display text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer ${
              hud.sceneId === 'wizard_tower' ? 'rbx-btn-green' : 'rbx-btn-blue'
            }`}
          >
            {hud.sceneId === 'wizard_tower' ? (
              <>
                <Swords className="h-4 w-4 drop-shadow-[0_2px_0_#090d1a]" />
                <span className="rbx-text-outline">Worlds (M)</span>
              </>
            ) : (
              <>
                <LogOut className="h-4 w-4 drop-shadow-[0_2px_0_#090d1a]" />
                <span className="rbx-text-outline">Return to Tower</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Left Vertical Roblox Simulator Side-Rail */}
      <div className="pointer-events-auto fixed left-4 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-2.5">
        {hud.sceneId === 'wizard_tower' && (
          <button
            type="button"
            onClick={onOpenRoll}
            className="rbx-btn rbx-btn-purple flex h-15 w-16 flex-col items-center justify-center gap-0.5 rounded-2xl cursor-pointer"
          >
            <Sparkles className="h-5 w-5 drop-shadow-[0_2px_0_#090d1a]" />
            <span className="rbx-text-outline font-display text-[11px] font-bold leading-none">
              Roll (R)
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onOpenLoadout('loadout')}
          className="rbx-btn rbx-btn-blue flex h-15 w-16 flex-col items-center justify-center gap-0.5 rounded-2xl cursor-pointer"
        >
          <BookOpen className="h-5 w-5 drop-shadow-[0_2px_0_#090d1a]" />
          <span className="rbx-text-outline font-display text-[11px] font-bold leading-none">
            Spells (B)
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenGear}
          className="rbx-btn rbx-btn-gold flex h-15 w-16 flex-col items-center justify-center gap-0.5 rounded-2xl cursor-pointer"
        >
          <Crown className="h-5 w-5 text-amber-950" />
          <span className="font-display text-[11px] font-bold leading-none text-amber-950">
            Gear (G)
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenUpgrades}
          className="rbx-btn rbx-btn-green flex h-15 w-16 flex-col items-center justify-center gap-0.5 rounded-2xl cursor-pointer"
        >
          <TrendingUp className="h-5 w-5 drop-shadow-[0_2px_0_#090d1a]" />
          <span className="rbx-text-outline font-display text-[11px] font-bold leading-none">
            Stats (U)
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenLoadout('index')}
          className="rbx-btn rbx-btn-red flex h-15 w-16 flex-col items-center justify-center gap-0.5 rounded-2xl cursor-pointer"
        >
          <Library className="h-5 w-5 drop-shadow-[0_2px_0_#090d1a]" />
          <span className="rbx-text-outline font-display text-[11px] font-bold leading-none">
            {progress.discoveredSpellIds.length}/{SPELL_DATABASE.length}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenShop}
          className="rbx-btn rbx-btn-green flex h-15 w-16 flex-col items-center justify-center gap-0.5 rounded-2xl cursor-pointer"
        >
          <ShoppingBag className="h-5 w-5 drop-shadow-[0_2px_0_#090d1a]" />
          <span className="rbx-text-outline font-display text-[11px] font-bold leading-none">
            Shop (K)
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenTokens}
          className="rbx-btn rbx-btn-purple flex h-15 w-16 flex-col items-center justify-center gap-0.5 rounded-2xl cursor-pointer"
        >
          {accountMode === 'dev' ? (
            <Gift className="h-5 w-5 drop-shadow-[0_2px_0_#090d1a]" />
          ) : (
            <Star className="h-5 w-5 fill-amber-200 text-amber-100 drop-shadow-[0_2px_0_#090d1a]" />
          )}
          <span className="rbx-text-outline font-display text-[11px] font-bold leading-none">
            {accountMode === 'dev' ? 'Gift (T)' : 'Tokens (T)'}
          </span>
        </button>
      </div>

      {/* Aiming Crosshair */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
        <div className="relative h-6 w-6">
          <span className="absolute left-1/2 top-0 h-1.5 w-0.5 -translate-x-1/2 bg-white drop-shadow-[0_1px_1px_#000]" />
          <span className="absolute bottom-0 left-1/2 h-1.5 w-0.5 -translate-x-1/2 bg-white drop-shadow-[0_1px_1px_#000]" />
          <span className="absolute left-0 top-1/2 h-0.5 w-1.5 -translate-y-1/2 bg-white drop-shadow-[0_1px_1px_#000]" />
          <span className="absolute right-0 top-1/2 h-0.5 w-1.5 -translate-y-1/2 bg-white drop-shadow-[0_1px_1px_#000]" />
          <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#090d1a] bg-amber-300" />
        </div>
      </div>

      {/* Defeat Overlay */}
      {hud.waveStatus === 'defeat' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="rbx-panel w-96 overflow-hidden rounded-2xl text-center">
            <div className="border-b-[3px] border-[#090d1a] bg-gradient-to-b from-rose-500 to-red-700 px-5 py-3">
              <h2 className="rbx-text-outline font-display text-2xl font-bold text-white">
                Knocked Out in Wave {hud.wave}!
              </h2>
            </div>
            <div className="p-6">
              <p className="text-sm text-slate-200">
                You kept all gold, gems, gear, and discovered spells earned in{' '}
                {hud.sceneId === 'wizard_tower' ? 'the arena' : AREA_MAP[hud.sceneId].name}.
              </p>
              <button
                type="button"
                onClick={onReviveToTower}
                className="rbx-btn rbx-btn-blue mt-5 w-full rounded-xl py-3 font-display text-base font-bold cursor-pointer"
              >
                <span className="rbx-text-outline">Return to The Wizard Tower</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Zone: Interaction Prompt + Aim Helper + Roblox Spell Backpack Hotbar */}
      <div className="flex flex-col items-center gap-2">
        {hud.nearbyPrompt && (
          <div className="rbx-panel rounded-2xl border-amber-300 px-5 py-2 text-center">
            <span className="rbx-text-outline font-display text-sm font-bold text-amber-300">
              {hud.nearbyPrompt.label}
            </span>
            <span className="mx-2 text-slate-500" aria-hidden="true">·</span>
            <span className="text-xs font-semibold text-white">{hud.nearbyPrompt.actionHint}</span>
          </div>
        )}

        {!hud.pointerLocked && hud.waveStatus !== 'defeat' && (
          <button
            type="button"
            onClick={onLockPointer}
            className="rbx-panel pointer-events-auto rounded-xl px-4 py-1.5 text-xs font-semibold text-sky-200 transition-colors hover:text-white cursor-pointer"
          >
            Click canvas to lock mouse aim · Right-drag also rotates camera
          </button>
        )}

        {/* Roblox Backpack Hotbar (Slots 1-6 + Shift Dash) */}
        <div className="rbx-panel pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl p-2">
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
                className={`relative flex h-20 w-20 flex-col items-center justify-between overflow-hidden rounded-xl border-[3px] p-1.5 transition-transform sm:w-22 ${
                  !unlocked
                    ? 'border-[#090d1a] bg-[#0e1324] text-slate-600 cursor-not-allowed opacity-70'
                    : isActive
                      ? '-translate-y-1.5 border-amber-300 bg-[#25325c] shadow-[0_6px_0_#090d1a] cursor-pointer'
                      : 'border-[#090d1a] bg-[#161e38] shadow-[0_3px_0_#090d1a] hover:bg-[#1e294a] cursor-pointer'
                }`}
              >
                {/* Key number corner */}
                <div className="flex w-full items-center justify-between text-[10px]">
                  <span className="rbx-text-outline font-mono-num font-bold text-white">
                    {slotIdx + 1}
                  </span>
                  {rarityCfg && (
                    <span
                      className="h-2 w-2 rounded-sm border border-[#090d1a]"
                      style={{ backgroundColor: rarityCfg.color }}
                    />
                  )}
                </div>

                {/* Emblem */}
                {unlocked && spell ? (
                  <SpellEmblem spell={spell} size="sm" />
                ) : (
                  <div className="text-[11px] font-bold text-slate-500">
                    {unlocked ? 'Empty' : 'Locked'}
                  </div>
                )}

                {/* Spell Name */}
                <div className="w-full truncate text-center font-display text-[11px] font-bold leading-tight text-white">
                  {!unlocked ? 'Locked' : spell ? spell.name : 'Empty'}
                </div>

                {unlocked && cd > 0 && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/82">
                    <span className="rbx-text-outline font-mono-num text-base font-bold text-sky-300">
                      {cd.toFixed(1)}s
                    </span>
                    <div
                      className="absolute bottom-0 left-0 h-1.5 bg-sky-400"
                      style={{ width: `${Math.min(100, (cd / Math.max(0.1, maxCd)) * 100)}%` }}
                    />
                  </div>
                )}
              </button>
            );
          })}

          {/* Dash Slot */}
          <div className="flex h-20 w-16 flex-col items-center justify-between rounded-xl border-[3px] border-[#090d1a] bg-[#131a30] p-1.5 shadow-[0_3px_0_#090d1a]">
            <span className="rbx-text-outline font-mono-num text-[10px] font-bold text-sky-300">
              Shift
            </span>
            <span className="rbx-text-outline font-display text-xs font-bold text-white">
              {hud.dashCooldown > 0 ? (
                <span className="font-mono-num text-amber-300">{hud.dashCooldown.toFixed(1)}s</span>
              ) : (
                'Dash'
              )}
            </span>
            <span className="text-[10px] text-slate-400">Dodge</span>
          </div>
        </div>

        {/* Quiet controls footer line */}
        <div className="rbx-text-outline flex items-center gap-2 text-[11px] font-semibold text-white">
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
              <span className="text-amber-300">
                {hud.activeSummonCount} {hud.activeSummonCount === 1 ? 'Summon' : 'Summons'} Active
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
