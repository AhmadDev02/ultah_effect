/**
 * Web Audio synthesizer for the birthday melody and interactive game sound effects.
 * Uses zero external audio files and starts cleanly on user interaction.
 */

interface NoteStep {
  freq: number;
  beats: number;
}

const MELODY_STEPS: NoteStep[] = [
  { freq: 261.63, beats: 0.75 },
  { freq: 261.63, beats: 0.25 },
  { freq: 293.66, beats: 1.0 },
  { freq: 261.63, beats: 1.0 },
  { freq: 349.23, beats: 1.0 },
  { freq: 329.63, beats: 2.0 },

  { freq: 261.63, beats: 0.75 },
  { freq: 261.63, beats: 0.25 },
  { freq: 293.66, beats: 1.0 },
  { freq: 261.63, beats: 1.0 },
  { freq: 392.0, beats: 1.0 },
  { freq: 349.23, beats: 2.0 },

  { freq: 261.63, beats: 0.75 },
  { freq: 261.63, beats: 0.25 },
  { freq: 523.25, beats: 1.0 },
  { freq: 440.0, beats: 1.0 },
  { freq: 349.23, beats: 1.0 },
  { freq: 329.63, beats: 1.0 },
  { freq: 293.66, beats: 1.5 },

  { freq: 466.16, beats: 0.75 },
  { freq: 466.16, beats: 0.25 },
  { freq: 440.0, beats: 1.0 },
  { freq: 349.23, beats: 1.0 },
  { freq: 392.0, beats: 1.0 },
  { freq: 349.23, beats: 2.2 },
];

export class BirthdayAudioPlayer {
  private ctx: AudioContext | null = null;
  private musicTimers: number[] = [];
  private isPlayingMusic = false;
  private sfxMuted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    startTime: number,
    duration: number,
    volume = 0.12,
    type: OscillatorType = 'triangle',
    endFreq?: number
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
  }

  public setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
  }

  public playJump(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(260, ctx.currentTime, 0.16, 0.08, 'sine', 520);
  }

  public playBounce(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(320, ctx.currentTime, 0.24, 0.1, 'triangle', 760);
  }

  public playCollect(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(587.33, ctx.currentTime, 0.11, 0.1, 'triangle');
    this.playTone(880, ctx.currentTime + 0.07, 0.18, 0.1, 'triangle');
  }

  public playSparkle(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, ctx.currentTime + idx * 0.065, 0.24, 0.09);
    });
  }

  public playVictory(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const fanfare = [
      { f: 523.25, t: 0, d: 0.14 },
      { f: 659.25, t: 0.13, d: 0.14 },
      { f: 783.99, t: 0.26, d: 0.14 },
      { f: 1046.5, t: 0.4, d: 0.45 },
    ];
    for (const n of fanfare) {
      this.playTone(n.f, ctx.currentTime + n.t, n.d, 0.12, 'triangle');
    }
  }

  public playMelody(onEnded: () => void): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    this.stopMusic();
    this.isPlayingMusic = true;

    const beatSeconds = 0.4;
    let offset = 0.06;

    for (const step of MELODY_STEPS) {
      const noteTime = ctx.currentTime + offset;
      const duration = step.beats * beatSeconds;
      this.playTone(step.freq, noteTime, duration * 0.92, 0.11, 'triangle');
      this.playTone(step.freq * 2, noteTime, duration * 0.65, 0.028, 'sine');
      offset += duration;
    }

    const endTimer = window.setTimeout(() => {
      if (this.isPlayingMusic) {
        this.isPlayingMusic = false;
        onEnded();
      }
    }, offset * 1000 + 120);
    this.musicTimers.push(endTimer);

    return true;
  }

  public stopMusic(): void {
    this.isPlayingMusic = false;
    for (const id of this.musicTimers) {
      window.clearTimeout(id);
    }
    this.musicTimers = [];
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
