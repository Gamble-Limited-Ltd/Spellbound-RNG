import { Settings, ShieldCheck, Sparkles, Trash2, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import type { AccountMode } from '../shared/storage';
import type { GameSettings } from '../shared/types';
import { ArcaneButton } from './ui/ArcaneButton';
import { ArcanePanel } from './ui/ArcanePanel';

interface SettingsModalProps {
  settings: GameSettings;
  accountMode: AccountMode;
  isDevAuthorized: boolean;
  devToolsEnabled: boolean;
  totalRolls: number;
  totalKills: number;
  highestWave: number;
  onChange: (next: GameSettings) => void;
  onAuthorizeDev: (secret: string) => Promise<{ ok: boolean; error?: string }>;
  onLogoutDev: () => Promise<void>;
  onSwitchAccountMode: (mode: AccountMode) => void;
  onRefillDevKit: () => void;
  onResetSave: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  accountMode,
  isDevAuthorized,
  devToolsEnabled,
  totalRolls,
  totalKills,
  highestWave,
  onChange,
  onAuthorizeDev,
  onLogoutDev,
  onSwitchAccountMode,
  onRefillDevKit,
  onResetSave,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [devSecretInput, setDevSecretInput] = useState('');
  const [devAuthBusy, setDevAuthBusy] = useState(false);
  const [devAuthError, setDevAuthError] = useState<string | null>(null);

  const handleDevVerify = async () => {
    setDevAuthError(null);
    if (!devSecretInput.trim()) {
      setDevAuthError('Enter the server Developer Admin Secret.');
      return;
    }
    setDevAuthBusy(true);
    try {
      const res = await onAuthorizeDev(devSecretInput.trim());
      if (!res.ok) {
        setDevAuthError(res.error ?? 'Authorization failed.');
      } else {
        setDevSecretInput('');
      }
    } finally {
      setDevAuthBusy(false);
    }
  };

  return (
    <ArcanePanel
      title="Settings & Save"
      subtitle="Camera, Audio, Keybinds & Save Profile"
      icon={<Settings className="h-5 w-5" />}
      size="sm"
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Sensitivity */}
        <div className="arcane-card rounded-2xl p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-200">
            <span className="font-semibold">Mouse Aim Sensitivity</span>
            <span className="font-mono-num font-bold text-[#35B9E8]">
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
            className="mt-2 w-full accent-[#35B9E8]"
          />
        </div>

        {/* FOV */}
        <div className="arcane-card rounded-2xl p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-200">
            <span className="font-semibold">Camera Field of View</span>
            <span className="font-mono-num font-bold text-[#35B9E8]">{settings.cameraFov}°</span>
          </div>
          <input
            type="range"
            min={55}
            max={90}
            step={1}
            value={settings.cameraFov}
            onChange={(e) => onChange({ ...settings, cameraFov: parseInt(e.target.value, 10) })}
            className="mt-2 w-full accent-[#35B9E8]"
          />
        </div>

        {/* Invert Y & Volume */}
        <div className="arcane-card space-y-3 rounded-2xl p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-200">Invert Vertical Aim</span>
            <ArcaneButton
              variant={settings.invertY ? 'blue' : 'slate'}
              size="xs"
              onClick={() => onChange({ ...settings, invertY: !settings.invertY })}
            >
              {settings.invertY ? 'Inverted' : 'Standard'}
            </ArcaneButton>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs text-slate-200">
              <span className="font-semibold">Sound Effects Volume</span>
              <button
                type="button"
                onClick={() => onChange({ ...settings, muted: !settings.muted })}
                className="flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#35B9E8] hover:underline"
              >
                {settings.muted ? (
                  <VolumeX className="h-3.5 w-3.5" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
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
              className="mt-2 w-full accent-[#35B9E8]"
            />
          </div>
        </div>

        {/* Controls Summary */}
        <div className="arcane-card rounded-2xl p-3.5 text-xs text-slate-300">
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
            <span className="font-mono-num text-right text-white">R B G U Q I M K T</span>
          </div>
        </div>

        {/* Developer Access */}
        {(devToolsEnabled || isDevAuthorized) && (
          <div className="arcane-card rounded-2xl p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-display flex items-center gap-1.5 text-sm font-bold text-[#F2C653]">
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {accountMode === 'dev'
                    ? 'Dev Sandbox Active'
                    : isDevAuthorized
                      ? 'Developer Verified'
                      : 'Developer Access'}
                </span>
              </span>
              <span className="font-mono-num text-[11px] font-bold text-slate-300">
                {accountMode === 'dev'
                  ? 'Sandbox Unlocked'
                  : isDevAuthorized
                    ? 'Authorized'
                    : 'Locked'}
              </span>
            </div>

            {!isDevAuthorized ? (
              <div className="mt-2.5 space-y-2">
                <p className="text-[11px] text-slate-400">
                  Authorized developers can unlock the sandbox profile and Apex Token minting by
                  verifying the server Dev Secret.
                </p>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={devSecretInput}
                    onChange={(e) => setDevSecretInput(e.target.value)}
                    placeholder="Developer Admin Secret..."
                    aria-label="Developer Admin Secret"
                    className="flex-1 rounded-xl border-2 border-[#090b1c] bg-[#0a0c1d] px-3 py-1.5 text-xs text-white outline-none focus:border-[#F2C653]"
                  />
                  <ArcaneButton
                    variant="purple"
                    size="xs"
                    disabled={devAuthBusy}
                    onClick={handleDevVerify}
                  >
                    {devAuthBusy ? 'Checking...' : 'Verify'}
                  </ArcaneButton>
                </div>
                {devAuthError && (
                  <div className="text-[11px] font-bold text-rose-300">{devAuthError}</div>
                )}
              </div>
            ) : (
              <>
                <p className="mt-1 text-[11px] text-slate-400">
                  {accountMode === 'dev'
                    ? 'Sandbox profile active (all spells, gear & worlds unlocked). Standard save remains separate.'
                    : 'Developer session verified. Switch to Dev Sandbox to test spells or mint gift codes.'}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {accountMode === 'standard' ? (
                    <ArcaneButton
                      variant="purple"
                      size="xs"
                      className="flex-1"
                      onClick={() => {
                        onSwitchAccountMode('dev');
                        onClose();
                      }}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Enter Dev Sandbox</span>
                    </ArcaneButton>
                  ) : (
                    <>
                      <ArcaneButton
                        variant="blue"
                        size="xs"
                        className="flex-1"
                        onClick={() => {
                          onSwitchAccountMode('standard');
                          onClose();
                        }}
                      >
                        Standard Save
                      </ArcaneButton>
                      <ArcaneButton
                        variant="gold"
                        size="xs"
                        className="flex-1"
                        onClick={onRefillDevKit}
                      >
                        Refill Dev Kit
                      </ArcaneButton>
                    </>
                  )}
                  <ArcaneButton
                    variant="slate"
                    size="xs"
                    onClick={async () => {
                      await onLogoutDev();
                    }}
                  >
                    Lock Dev
                  </ArcaneButton>
                </div>
              </>
            )}
          </div>
        )}

        {/* Browser Save Profile */}
        <div className="arcane-card rounded-2xl p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-display text-sm font-bold text-[#45D69A]">
              Browser Save Active
            </span>
            <span className="font-mono-num text-slate-300">
              Rolls {totalRolls} · Kills {totalKills} · Best W{highestWave}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Your spells, gear, gold, gems, quests, and upgrades automatically save locally in this
            browser.
          </p>

          {!confirmReset ? (
            <ArcaneButton
              variant="slate"
              size="sm"
              className="mt-3 w-full text-rose-200"
              onClick={() => setConfirmReset(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>
                {accountMode === 'dev' ? 'Reset Dev Account' : 'Reset Standard Save'}
              </span>
            </ArcaneButton>
          ) : (
            <div className="mt-3 flex gap-2">
              <ArcaneButton
                variant="red"
                size="sm"
                className="flex-1"
                onClick={() => {
                  onResetSave();
                  setConfirmReset(false);
                  onClose();
                }}
              >
                Confirm Wipe
              </ArcaneButton>
              <ArcaneButton
                variant="slate"
                size="sm"
                className="flex-1"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </ArcaneButton>
            </div>
          )}
        </div>
      </div>
    </ArcanePanel>
  );
}
