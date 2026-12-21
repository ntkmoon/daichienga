class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.12,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  slash() {
    this.playTone(420, 140, 0.11, 'sawtooth', 0.08);
  }

  throwBlade() {
    this.playTone(920, 260, 0.12, 'triangle', 0.11);
    this.playTone(1380, 520, 0.08, 'sine', 0.06, 0.015);
  }

  blueStrike() {
    this.playTone(260, 820, 0.18, 'sawtooth', 0.14);
    this.playTone(540, 120, 0.28, 'triangle', 0.14, 0.04);
  }

  hit(crit = false) {
    if (crit) {
      this.playTone(220, 75, 0.16, 'square', 0.14);
      this.playTone(680, 320, 0.12, 'triangle', 0.1);
    } else {
      this.playTone(170, 65, 0.1, 'triangle', 0.11);
    }
  }

  playerHurt() {
    this.playTone(160, 55, 0.2, 'sawtooth', 0.15);
  }

  dodge() {
    this.playTone(300, 620, 0.12, 'sine', 0.08);
  }

  explosion() {
    this.playTone(130, 32, 0.34, 'sawtooth', 0.18);
    this.playTone(90, 28, 0.4, 'square', 0.12);
  }

  heal() {
    this.playTone(440, 660, 0.16, 'sine', 0.1);
    this.playTone(660, 880, 0.22, 'sine', 0.1, 0.09);
  }

  skillSpin() {
    this.playTone(280, 560, 0.22, 'sawtooth', 0.12);
    this.playTone(560, 220, 0.22, 'triangle', 0.1, 0.1);
  }

  skillTornado() {
    this.playTone(200, 480, 0.35, 'sine', 0.13);
    this.playTone(320, 180, 0.4, 'triangle', 0.09, 0.12);
  }

  skillShuriken() {
    for (let i = 0; i < 4; i++) {
      this.playTone(760 + i * 60, 320, 0.08, 'triangle', 0.07, i * 0.05);
    }
  }

  weaponSwap() {
    this.playTone(360, 720, 0.12, 'triangle', 0.12, 0);
    this.playTone(720, 1080, 0.18, 'sine', 0.11, 0.07);
  }

  pickup(isNegative: boolean) {
    if (isNegative) {
      this.playTone(310, 110, 0.26, 'sawtooth', 0.13);
    } else {
      this.playTone(523, 784, 0.14, 'triangle', 0.11);
      this.playTone(784, 1046, 0.18, 'triangle', 0.1, 0.08);
    }
  }

  stageClear() {
    this.playTone(523, 523, 0.12, 'triangle', 0.12, 0);
    this.playTone(659, 659, 0.12, 'triangle', 0.12, 0.11);
    this.playTone(784, 784, 0.14, 'triangle', 0.12, 0.22);
    this.playTone(1046, 1046, 0.35, 'triangle', 0.14, 0.34);
  }

  gameOver() {
    this.playTone(320, 240, 0.22, 'sawtooth', 0.12, 0);
    this.playTone(240, 140, 0.38, 'sawtooth', 0.12, 0.2);
  }
}

export const sound = new SoundEngine();
