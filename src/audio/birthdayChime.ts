/**
 * Lightweight Web Audio synthesizer for the birthday music-box chime and interaction sounds.
 * Requires no external audio assets and starts only on explicit user interaction.
 */

interface NoteStep {
  freq: number;
  beats: number;
}

// "Happy Birthday" melody in F major (Hz, beat length)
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
  private timers: number[] = [];
  private isPlaying = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(freq: number, startTime: number, duration: number, volume = 0.14): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
  }

  public playMelody(onEnded: () => void): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    this.stop();
    this.isPlaying = true;

    const beatSeconds = 0.42;
    let offset = 0.06;

    for (const step of MELODY_STEPS) {
      const noteTime = ctx.currentTime + offset;
      const duration = step.beats * beatSeconds;
      this.playTone(step.freq, noteTime, duration * 0.92, 0.14);
      // Soft octave shimmer
      this.playTone(step.freq * 2, noteTime, duration * 0.65, 0.035);
      offset += duration;
    }

    const endTimer = window.setTimeout(() => {
      if (this.isPlaying) {
        this.isPlaying = false;
        onEnded();
      }
    }, offset * 1000 + 120);
    this.timers.push(endTimer);

    return true;
  }

  public playSparkle(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, ctx.currentTime + idx * 0.065, 0.24, 0.09);
    });
  }

  public stop(): void {
    this.isPlaying = false;
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers = [];
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
