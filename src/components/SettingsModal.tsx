import { Settings, ShieldCheck, Sparkles, Trash2, Volume2, VolumeX, X } from 'lucide-react';
import { useState } from 'react';
import type { AccountMode } from '../shared/storage';
import type { GameSettings } from '../shared/types';

interface SettingsModalProps {
  settings: GameSettings;
  accountMode: AccountMode;
  totalRolls: number;
  totalKills: number;
  highestWave: number;
  onChange: (next: GameSettings) => void;
  onSwitchAccountMode: (mode: AccountMode) => void;
  onRefillDevKit: () => void;
  onResetSave: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  accountMode,
  totalRolls,
  totalKills,
  highestWave,
  onChange,
  onSwitchAccountMode,
  onRefillDevKit,
  onResetSave,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="rbx-panel w-full max-w-md overflow-hidden rounded-2xl">
        {/* Roblox Ribbon Header */}
        <div className="flex items-center justify-between border-b-[3px] border-[#090d1a] bg-gradient-to-b from-slate-500 to-slate-700 px-5 py-3">
          <div className="flex items-center gap-2.5">
            <Settings className="h-5 w-5 text-white drop-shadow-[0_2px_0_#090d1a]" />
            <h2 className="rbx-text-outline font-display text-xl font-bold text-white">
              Settings &amp; Save
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="rbx-btn rbx-btn-red flex h-9 w-9 items-center justify-center rounded-xl cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="game-scroll max-h-[82vh] space-y-4 overflow-y-auto p-5">
          {/* Sensitivity */}
          <div className="rbx-card rounded-xl p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-200">
              <span className="font-semibold">Mouse Aim Sensitivity</span>
              <span className="font-mono-num font-bold text-sky-300">
                {settings.mouseSensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min={0.3}
              max={2.5}
              step={0.1}
              value={settings.mouseSensitivity}
              onChange={(e) =>
                onChange({ ...settings, mouseSensitivity: parseFloat(e.target.value) })
              }
              className="mt-2 w-full accent-sky-400"
            />
          </div>

          {/* FOV */}
          <div className="rbx-card rounded-xl p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-200">
              <span className="font-semibold">Camera Field of View</span>
              <span className="font-mono-num font-bold text-sky-300">{settings.cameraFov}°</span>
            </div>
            <input
              type="range"
              min={55}
              max={90}
              step={1}
              value={settings.cameraFov}
              onChange={(e) => onChange({ ...settings, cameraFov: parseInt(e.target.value, 10) })}
              className="mt-2 w-full accent-sky-400"
            />
          </div>

          {/* Invert Y & Volume */}
          <div className="rbx-card space-y-3 rounded-xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">Invert Vertical Aim</span>
              <button
                type="button"
                onClick={() => onChange({ ...settings, invertY: !settings.invertY })}
                className={`rbx-btn rounded-lg px-3 py-1 text-xs font-bold cursor-pointer ${
                  settings.invertY ? 'rbx-btn-blue' : 'rbx-btn-slate'
                }`}
              >
                {settings.invertY ? 'Inverted' : 'Standard'}
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-slate-200">
                <span className="font-semibold">Sound Effects Volume</span>
                <button
                  type="button"
                  onClick={() => onChange({ ...settings, muted: !settings.muted })}
                  className="flex items-center gap-1.5 text-xs font-bold text-sky-300 hover:underline cursor-pointer"
                >
                  {settings.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  <span>{settings.muted ? 'Muted' : `${Math.round(settings.audioVolume * 100)}%`}</span>
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.audioVolume}
                onChange={(e) =>
                  onChange({ ...settings, audioVolume: parseFloat(e.target.value), muted: false })
                }
                className="mt-2 w-full accent-sky-400"
              />
            </div>
          </div>

          {/* Controls Summary */}
          <div className="rbx-card rounded-xl p-3.5 text-xs text-slate-300">
            <div className="font-display text-sm font-bold text-white">Controls</div>
            <div className="mt-2 grid grid-cols-2 gap-y-1.5">
              <span className="text-slate-400">Move</span>
              <span className="font-mono-num text-right text-white">W A S D</span>
              <span className="text-slate-400">Aim</span>
              <span className="font-mono-num text-right text-white">Mouse / Right-Drag</span>
              <span className="text-slate-400">Cast Active Spell</span>
              <span className="font-mono-num text-right text-white">Left-Click or F</span>
              <span className="text-slate-400">Switch Spell</span>
              <span className="font-mono-num text-right text-white">1–6 or Wheel</span>
              <span className="text-slate-400">Jump / Dash</span>
              <span className="font-mono-num text-right text-white">Space / Shift</span>
              <span className="text-slate-400">Menus</span>
              <span className="font-mono-num text-right text-white">R · B · G · U · I · M · K · T</span>
            </div>
          </div>

          {/* Account Profile Switcher (Standard vs Dev Sandbox Account) */}
          <div className="rbx-card rounded-xl p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-display text-sm font-bold text-amber-300">
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {accountMode === 'dev' ? 'Dev Account Active' : 'Standard Player Account'}
                </span>
              </span>
              <span className="font-mono-num text-[11px] font-bold text-slate-300">
                {accountMode === 'dev' ? 'All Unlocked' : 'Normal Progression'}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {accountMode === 'dev'
                ? 'Includes all 90 spells, all gear, 6 slots, max upgrades, 9.99M gold, 999k gems, and all 4 world portals. Your Standard save stays separate.'
                : 'Switch to the Dev Account anytime to test all 90 spells, Apex gear, max stats, and all 4 worlds without touching your regular save.'}
            </p>

            <div className="mt-3 flex gap-2">
              {accountMode === 'standard' ? (
                <button
                  type="button"
                  onClick={() => {
                    onSwitchAccountMode('dev');
                    onClose();
                  }}
                  className="rbx-btn rbx-btn-purple flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span className="rbx-text-outline">Switch to Dev Account</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onSwitchAccountMode('standard');
                      onClose();
                    }}
                    className="rbx-btn rbx-btn-blue flex-1 rounded-xl py-2 text-xs font-bold cursor-pointer"
                  >
                    <span className="rbx-text-outline">Back to Standard Save</span>
                  </button>
                  <button
                    type="button"
                    onClick={onRefillDevKit}
                    className="rbx-btn rbx-btn-gold flex-1 rounded-xl py-2 text-xs font-bold text-amber-950 cursor-pointer"
                  >
                    Refill Dev Kit
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Browser Save Profile */}
          <div className="rbx-card rounded-xl p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-display text-sm font-bold text-emerald-300">
                Browser Save Active
              </span>
              <span className="font-mono-num text-slate-300">
                Rolls {totalRolls} · Kills {totalKills} · Best Wave {highestWave}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Your spells, gear, gold, gems, and upgrades automatically save locally in this browser.
            </p>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="rbx-btn rbx-btn-slate mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold text-rose-200 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>
                  {accountMode === 'dev' ? 'Reset Dev Account' : 'Reset Standard Save'}
                </span>
              </button>
            ) : (
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetSave();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="rbx-btn rbx-btn-red flex-1 rounded-xl py-2 text-xs font-bold cursor-pointer"
                >
                  Confirm Wipe
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rbx-btn rbx-btn-slate flex-1 rounded-xl py-2 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
