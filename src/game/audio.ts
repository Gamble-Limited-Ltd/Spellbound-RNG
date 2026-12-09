import type { RarityTier } from '../shared/types';
import { RARITY_CONFIGS } from '../shared/rarities';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private volume = 0.45;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setSettings(volume: number, muted: boolean) {
    this.volume = Math.max(0, Math.min(1, volume));
    this.muted = muted;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);

    const scaledGain = Math.max(0.001, gainPeak * this.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playCast(rarity: RarityTier) {
    const order = RARITY_CONFIGS[rarity].order;
    const base = 320 + order * 38;
    this.playTone(base, base * 1.65, 0.16, 'triangle', 0.22);
    if (order >= 4) {
      this.playTone(base * 1.5, base * 2.2, 0.22, 'sine', 0.16, 0.03);
    }
  }

  public playHit(isCrit = false) {
    this.playTone(isCrit ? 260 : 180, 68, 0.12, isCrit ? 'sawtooth' : 'square', isCrit ? 0.24 : 0.15);
  }

  public playHeal() {
    this.playTone(440, 660, 0.2, 'sine', 0.18);
    this.playTone(554, 880, 0.25, 'triangle', 0.14, 0.07);
  }

  public playShield() {
    this.playTone(280, 520, 0.24, 'sine', 0.18);
  }

  public playDash() {
    this.playTone(240, 95, 0.14, 'triangle', 0.16);
  }

  public playRollTick(stepIndex: number) {
    const freq = 340 + (stepIndex % 8) * 35;
    this.playTone(freq, freq * 1.08, 0.06, 'sine', 0.11);
  }

  public playRollReveal(rarity: RarityTier) {
    const order = RARITY_CONFIGS[rarity].order;
    const root = 330 + order * 24;
    this.playTone(root, root, 0.28, 'triangle', 0.22, 0);
    this.playTone(root * 1.25, root * 1.25, 0.32, 'triangle', 0.2, 0.08);
    this.playTone(root * 1.5, root * 1.5, 0.45, 'sine', 0.24, 0.16);
    if (order >= 6) {
      this.playTone(root * 2, root * 2.02, 0.65, 'sine', 0.22, 0.24);
    }
  }

  public playWaveClear() {
    this.playTone(392, 392, 0.18, 'triangle', 0.2, 0);
    this.playTone(493.88, 493.88, 0.18, 'triangle', 0.2, 0.11);
    this.playTone(587.33, 587.33, 0.36, 'triangle', 0.24, 0.22);
  }

  public playPlayerHurt() {
    this.playTone(150, 55, 0.18, 'sawtooth', 0.22);
  }
}

export const soundEngine = new SoundEngine();
