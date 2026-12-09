import { Check, Copy, Gift, Send, Sparkles, Star, Ticket, X } from 'lucide-react';
import { useState } from 'react';
import type { AccountMode } from '../shared/storage';
import type { PlayerProgressState } from '../shared/types';

interface GiftTokensModalProps {
  progress: PlayerProgressState;
  accountMode: AccountMode;
  onGiftToStandardSave: (amount: number) => number | null;
  onMintGiftCodeSuccess: (amount: number) => void;
  onClaimGiftTokens: (amount: number) => void;
  onOpenShop: () => void;
  onOpenGear: () => void;
  onClose: () => void;
}

interface MintedCodeInfo {
  code: string;
  amount: number;
  note: string;
  maxUses: number;
}

export function GiftTokensModal({
  progress,
  accountMode,
  onGiftToStandardSave,
  onMintGiftCodeSuccess,
  onClaimGiftTokens,
  onOpenShop,
  onOpenGear,
  onClose,
}: GiftTokensModalProps) {
  const [giftAmount, setGiftAmount] = useState<number>(25);
  const [giftNote, setGiftNote] = useState<string>('Dev Gift from Apexeal');
  const [multiUse, setMultiUse] = useState<boolean>(false);
  const [minting, setMinting] = useState<boolean>(false);
  const [mintedCode, setMintedCode] = useState<MintedCodeInfo | null>(null);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [devFeedback, setDevFeedback] = useState<string | null>(null);
  const [devError, setDevError] = useState<string | null>(null);

  const [redeemInput, setRedeemInput] = useState<string>('');
  const [redeeming, setRedeeming] = useState<boolean>(false);
  const [redeemMessage, setRedeemMessage] = useState<string | null>(null);
  const [redeemError, setRedeemError] = useState<string | null>(null);

  const isDev = accountMode === 'dev';

  const handleDirectGift = () => {
    setDevError(null);
    setDevFeedback(null);
    const clean = Math.floor(giftAmount);
    if (!Number.isFinite(clean) || clean < 1) {
      setDevError('Enter at least 1 Apex Token to send.');
      return;
    }
    if ((progress.apexTokens ?? 0) < clean) {
      setDevError('Not enough Apex Tokens — refill Dev Kit in Settings if needed.');
      return;
    }
    const newStdTotal = onGiftToStandardSave(clean);
    if (newStdTotal === null) {
      setDevError('Only the Dev Account can send Apex Tokens.');
      return;
    }
    setDevFeedback(
      `Gifted ${clean.toLocaleString()} Apex Tokens to your Standard Save! (Standard balance: ${newStdTotal.toLocaleString()})`,
    );
  };

  const handleMintCode = async () => {
    setDevError(null);
    setDevFeedback(null);
    const clean = Math.floor(giftAmount);
    if (!Number.isFinite(clean) || clean < 1 || clean > 100_000) {
      setDevError('Gift amount must be between 1 and 100,000 Apex Tokens.');
      return;
    }
    if ((progress.apexTokens ?? 0) < clean) {
      setDevError('Not enough Apex Tokens — refill Dev Kit in Settings if needed.');
      return;
    }

    setMinting(true);
    try {
      const resp = await fetch('/api/dev-gifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isDevAccount: isDev,
          amount: clean,
          note: giftNote,
          multiUse,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setDevError(data?.error ?? 'Failed to create gift code.');
      } else {
        onMintGiftCodeSuccess(clean);
        setMintedCode(data as MintedCodeInfo);
        setCopiedCode(false);
        setDevFeedback(`Created gift code ${data.code} for ${clean.toLocaleString()} Apex Tokens!`);
      }
    } catch {
      setDevError('Network error reaching gift server.');
    } finally {
      setMinting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!mintedCode) return;
    try {
      await navigator.clipboard.writeText(mintedCode.code);
      setCopiedCode(true);
    } catch {
      // Clipboard blocked in some iframe contexts; user can still read/copy code directly
    }
  };

  const handleRedeem = async () => {
    setRedeemError(null);
    setRedeemMessage(null);
    const code = redeemInput.trim().toUpperCase();
    if (!code) {
      setRedeemError('Paste a Dev Gift Code like APEX-XXXX-YYYY.');
      return;
    }

    setRedeeming(true);
    try {
      const resp = await fetch('/api/dev-gifts/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setRedeemError(data?.error ?? 'Could not claim gift code.');
      } else {
        const amt = Number(data.amount) || 0;
        onClaimGiftTokens(amt);
        setRedeemMessage(`+${amt.toLocaleString()} Apex Tokens received! (${data.note})`);
        setRedeemInput('');
      }
    } catch {
      setRedeemError('Network error reaching gift server.');
    } finally {
      setRedeeming(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="rbx-panel flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl">
        {/* Roblox Ribbon Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#090d1a] bg-gradient-to-b from-fuchsia-500 to-purple-700 px-5 py-3">
          <div className="flex items-center gap-2.5">
            <Star className="h-6 w-6 fill-amber-300 text-amber-200 drop-shadow-[0_2px_0_#090d1a]" />
            <h2 className="rbx-text-outline font-display text-xl font-bold text-white">
              Apex Tokens &amp; Dev Gifting
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="rbx-card flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs">
              <Star className="h-4 w-4 fill-fuchsia-300 text-fuchsia-200" />
              <span className="rbx-text-outline font-mono-num text-sm font-bold text-fuchsia-200">
                {(progress.apexTokens ?? 0).toLocaleString()} Apex Tokens
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Apex Tokens"
              className="rbx-btn rbx-btn-red flex h-9 w-9 items-center justify-center rounded-xl cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="game-scroll flex-1 space-y-4 overflow-y-auto p-5">
          {/* Dev-Only Mint & Gifting Console */}
          {isDev ? (
            <section className="rbx-card rounded-2xl border-fuchsia-400/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="rbx-text-outline flex items-center gap-2 font-display text-base font-bold text-fuchsia-200">
                  <Gift className="h-5 w-5 text-amber-300" />
                  <span>Dev Gift Mint Console</span>
                </h3>
                <span className="font-mono-num text-[11px] font-bold text-amber-300">
                  DEV EXCLUSIVE
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-300">
                Apex Tokens never drop from enemies or waves — only the Dev Account can mint and gift them to players.
              </p>

              {/* Preset Amount Buttons + Custom Input */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {[5, 25, 100, 500].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setGiftAmount(amt)}
                    className={`rbx-btn rounded-xl px-3 py-1.5 font-mono-num text-xs font-bold cursor-pointer ${
                      giftAmount === amt ? 'rbx-btn-gold text-amber-950' : 'rbx-btn-slate'
                    }`}
                  >
                    {amt} Tokens
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={giftAmount}
                  onChange={(e) => setGiftAmount(Math.max(1, parseInt(e.target.value || '1', 10)))}
                  aria-label="Custom Apex Token gift amount"
                  className="w-28 rounded-xl border-[2.5px] border-[#090d1a] bg-[#0b1020] px-3 py-1.5 font-mono-num text-xs font-bold text-white outline-none focus:border-fuchsia-400"
                />
              </div>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="text"
                  maxLength={60}
                  value={giftNote}
                  onChange={(e) => setGiftNote(e.target.value)}
                  placeholder="Optional gift message..."
                  className="flex-1 rounded-xl border-[2.5px] border-[#090d1a] bg-[#0b1020] px-3 py-2 text-xs text-white outline-none focus:border-fuchsia-400"
                />
                <button
                  type="button"
                  onClick={() => setMultiUse((v) => !v)}
                  className={`rbx-btn rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap cursor-pointer ${
                    multiUse ? 'rbx-btn-blue' : 'rbx-btn-slate'
                  }`}
                >
                  {multiUse ? 'Multi-Use (25x)' : 'Single-Use (1x)'}
                </button>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleDirectGift}
                  className="rbx-btn rbx-btn-green flex items-center justify-center gap-2 rounded-xl py-2.5 font-display text-xs font-bold cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span className="rbx-text-outline">Gift to My Standard Save</span>
                </button>

                <button
                  type="button"
                  disabled={minting}
                  onClick={handleMintCode}
                  className="rbx-btn rbx-btn-purple flex items-center justify-center gap-2 rounded-xl py-2.5 font-display text-xs font-bold cursor-pointer"
                >
                  <Ticket className="h-4 w-4" />
                  <span className="rbx-text-outline">
                    {minting ? 'Minting...' : 'Generate Shareable Code'}
                  </span>
                </button>
              </div>

              {mintedCode && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-amber-300/70 bg-[#0b1020] px-3.5 py-2.5">
                  <div>
                    <div className="text-[11px] font-semibold text-amber-200">
                      Share Code ({mintedCode.amount.toLocaleString()} Tokens · {mintedCode.maxUses}x uses)
                    </div>
                    <div className="font-mono-num text-base font-extrabold tracking-wider text-white">
                      {mintedCode.code}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="rbx-btn rbx-btn-gold flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-amber-950 cursor-pointer"
                  >
                    {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedCode ? 'Copied!' : 'Copy'}</span>
                  </button>
                </div>
              )}

              {devFeedback && (
                <div className="mt-2.5 text-xs font-bold text-emerald-300">{devFeedback}</div>
              )}
              {devError && (
                <div className="mt-2.5 text-xs font-bold text-rose-300">{devError}</div>
              )}
            </section>
          ) : (
            <section className="rbx-card rounded-2xl p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-fuchsia-200">
                <Sparkles className="h-4 w-4 text-amber-300" />
                <span className="font-display">Dev-Exclusive Currency</span>
              </div>
              <p className="mt-1 text-xs text-slate-300">
                Apex Tokens can only be minted and gifted by the <span className="font-bold text-amber-300">Dev Account</span>. Ask a developer for a Gift Code below, or switch to the Dev Account in Settings to send tokens to your Standard save!
              </p>
            </section>
          )}

          {/* Redeem Code Box (Available to All Players) */}
          <section className="rbx-card rounded-2xl p-4">
            <h3 className="font-display text-base font-bold text-white">
              Redeem Dev Gift Code
            </h3>
            <p className="mt-0.5 text-xs text-slate-300">
              Enter a code minted by the Dev Account to claim Apex Tokens into this save.
            </p>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={redeemInput}
                onChange={(e) => setRedeemInput(e.target.value.toUpperCase())}
                placeholder="APEX-XXXX-YYYY"
                className="flex-1 rounded-xl border-[2.5px] border-[#090d1a] bg-[#0b1020] px-3.5 py-2 font-mono-num text-sm font-bold tracking-wider text-white outline-none focus:border-fuchsia-400"
              />
              <button
                type="button"
                disabled={redeeming}
                onClick={handleRedeem}
                className="rbx-btn rbx-btn-blue rounded-xl px-5 py-2 font-display text-sm font-bold cursor-pointer"
              >
                <span className="rbx-text-outline">{redeeming ? 'Claiming...' : 'Claim'}</span>
              </button>
            </div>
            {redeemMessage && (
              <div className="mt-2 text-xs font-bold text-emerald-300">{redeemMessage}</div>
            )}
            {redeemError && (
              <div className="mt-2 text-xs font-bold text-rose-300">{redeemError}</div>
            )}
          </section>

          {/* Where to Spend Apex Tokens */}
          <section className="rbx-card rounded-2xl p-4">
            <div className="font-display text-sm font-bold text-amber-300">
              Spend Gifted Apex Tokens
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Visit the Apex Token Store to unlock permanent Gamepasses, Mystery Spell Crates, Exclusive Gear, and Boost Packs!
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenShop();
                }}
                className="rbx-btn rbx-btn-green rounded-xl py-2 font-display text-xs font-bold cursor-pointer"
              >
                <span className="rbx-text-outline">Open Apex Token Store (K)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGear();
                }}
                className="rbx-btn rbx-btn-gold rounded-xl py-2 font-display text-xs font-bold text-amber-950 cursor-pointer"
              >
                Armory Exclusive Gear
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
