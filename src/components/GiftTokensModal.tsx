import { Check, Copy, Gift, Send, Sparkles, Star, Ticket } from 'lucide-react';
import { useState } from 'react';
import type { AccountMode } from '../shared/storage';
import type { PlayerProgressState } from '../shared/types';
import { ArcaneButton } from './ui/ArcaneButton';
import { ArcanePanel } from './ui/ArcanePanel';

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

const REDEEMER_ID_KEY = 'spellbound_rng_redeemer_id_v1';

function getOrCreateRedeemerId(): string {
  try {
    const existing = localStorage.getItem(REDEEMER_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `player_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(REDEEMER_ID_KEY, created);
    return created;
  } catch {
    return `session_${Math.random().toString(36).slice(2, 12)}`;
  }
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
      // Clipboard blocked in some iframe contexts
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
        body: JSON.stringify({ code, clientId: getOrCreateRedeemerId() }),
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
    <ArcanePanel
      title="Apex Tokens & Gift Codes"
      subtitle="Redeem developer gift codes or mint shareable rewards"
      icon={<Star className="h-5 w-5 fill-[#F2C653] text-[#F2C653]" />}
      size="md"
      onClose={onClose}
      headerRight={
        <div className="arcane-card flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs">
          <Star className="h-4 w-4 fill-[#F17DBB] text-[#F17DBB]" />
          <span className="font-mono-num arcane-outline text-sm font-bold text-[#F17DBB]">
            {(progress.apexTokens ?? 0).toLocaleString()} Tokens
          </span>
        </div>
      }
    >
      <div className="space-y-4">
        {isDev ? (
          <section className="arcane-card rounded-2xl border-[#F17DBB]/65 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display arcane-outline flex items-center gap-2 text-base font-bold text-[#F17DBB]">
                <Gift className="h-5 w-5 text-[#F2C653]" />
                <span>Dev Gift Mint Console</span>
              </h3>
              <span className="font-mono-num text-[11px] font-bold text-[#F2C653]">
                DEV EXCLUSIVE
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Apex Tokens never drop from enemies or waves — only authorized Dev Accounts can mint
              and gift them.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {[5, 25, 100, 500].map((amt) => (
                <ArcaneButton
                  key={amt}
                  variant={giftAmount === amt ? 'gold' : 'slate'}
                  size="xs"
                  onClick={() => setGiftAmount(amt)}
                >
                  {amt} Tokens
                </ArcaneButton>
              ))}
              <input
                type="number"
                min={1}
                max={100000}
                value={giftAmount}
                onChange={(e) => setGiftAmount(Math.max(1, parseInt(e.target.value || '1', 10)))}
                aria-label="Custom Apex Token gift amount"
                className="font-mono-num w-28 rounded-xl border-2 border-[#090b1c] bg-[#0a0c1d] px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-[#F17DBB]"
              />
            </div>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                maxLength={60}
                value={giftNote}
                onChange={(e) => setGiftNote(e.target.value)}
                placeholder="Optional gift message..."
                className="flex-1 rounded-xl border-2 border-[#090b1c] bg-[#0a0c1d] px-3 py-2 text-xs text-white outline-none focus:border-[#F17DBB]"
              />
              <ArcaneButton
                variant={multiUse ? 'blue' : 'slate'}
                size="sm"
                onClick={() => setMultiUse((v) => !v)}
              >
                {multiUse ? 'Multi-Use (25x)' : 'Single-Use (1x)'}
              </ArcaneButton>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <ArcaneButton variant="green" size="sm" onClick={handleDirectGift}>
                <Send className="h-4 w-4" />
                <span>Gift to Standard Save</span>
              </ArcaneButton>

              <ArcaneButton
                variant="purple"
                size="sm"
                disabled={minting}
                onClick={handleMintCode}
              >
                <Ticket className="h-4 w-4" />
                <span>{minting ? 'Minting...' : 'Generate Gift Code'}</span>
              </ArcaneButton>
            </div>

            {mintedCode && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#F2C653]/70 bg-[#0a0c1d] px-3.5 py-2.5">
                <div>
                  <div className="text-[11px] font-semibold text-[#F2C653]">
                    Share Code ({mintedCode.amount.toLocaleString()} Tokens · {mintedCode.maxUses}x
                    uses)
                  </div>
                  <div className="font-mono-num text-base font-extrabold tracking-wider text-white">
                    {mintedCode.code}
                  </div>
                </div>
                <ArcaneButton variant="gold" size="xs" onClick={handleCopyCode}>
                  {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedCode ? 'Copied!' : 'Copy'}</span>
                </ArcaneButton>
              </div>
            )}

            {devFeedback && (
              <div className="mt-2.5 text-xs font-bold text-[#45D69A]">{devFeedback}</div>
            )}
            {devError && <div className="mt-2.5 text-xs font-bold text-rose-300">{devError}</div>}
          </section>
        ) : (
          <section className="arcane-card rounded-2xl p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#F17DBB]">
              <Sparkles className="h-4 w-4 text-[#F2C653]" />
              <span className="font-display">Dev-Exclusive Currency</span>
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Apex Tokens can only be minted and gifted by authorized Apexeal developers. Enter a
              Dev Gift Code below to claim tokens into your save.
            </p>
          </section>
        )}

        {/* Redeem Code Box */}
        <section className="arcane-card rounded-2xl p-4">
          <h3 className="font-display text-base font-bold text-white">Redeem Dev Gift Code</h3>
          <p className="mt-0.5 text-xs text-slate-300">
            Enter a code minted by the Dev Account to claim Apex Tokens into this save.
          </p>
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={redeemInput}
              onChange={(e) => setRedeemInput(e.target.value.toUpperCase())}
              placeholder="APEX-XXXX-YYYY"
              className="font-mono-num flex-1 rounded-xl border-2 border-[#090b1c] bg-[#0a0c1d] px-3.5 py-2 text-sm font-bold tracking-wider text-white outline-none focus:border-[#F17DBB]"
            />
            <ArcaneButton variant="blue" size="md" disabled={redeeming} onClick={handleRedeem}>
              {redeeming ? 'Claiming...' : 'Claim'}
            </ArcaneButton>
          </div>
          {redeemMessage && (
            <div className="mt-2 text-xs font-bold text-[#45D69A]">{redeemMessage}</div>
          )}
          {redeemError && <div className="mt-2 text-xs font-bold text-rose-300">{redeemError}</div>}
        </section>

        {/* Spend Shortcuts */}
        <section className="arcane-card rounded-2xl p-4">
          <div className="font-display text-sm font-bold text-[#F2C653]">
            Spend Gifted Apex Tokens
          </div>
          <p className="mt-1 text-xs text-slate-300">
            Visit the Apex Token Store to unlock permanent Gamepasses, Exclusive Gear, and Boost
            Packs!
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <ArcaneButton
              variant="green"
              size="sm"
              className="w-full"
              onClick={() => {
                onClose();
                onOpenShop();
              }}
            >
              Open Apex Store (K)
            </ArcaneButton>
            <ArcaneButton
              variant="gold"
              size="sm"
              className="w-full"
              onClick={() => {
                onClose();
                onOpenGear();
              }}
            >
              Armory Exclusive Gear
            </ArcaneButton>
          </div>
        </section>
      </div>
    </ArcanePanel>
  );
}
