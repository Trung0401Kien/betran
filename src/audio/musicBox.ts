/**
 * Zero-dependency Web Audio API polyphonic music box + chime SFX.
 * Generates warm bell-like celesta/music-box tones with zero audio file bundle cost.
 */

interface NoteEvent {
  freq: number;
  beats: number;
  harmony?: number;
}

export interface Tune {
  id: string;
  title: string;
  bpm: number;
  notes: NoteEvent[];
}

// Note frequencies in Hz (C4-C6 range)
const N: Record<string, number> = {
  R: 0,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  Gs4: 415.3,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  Cs5: 554.37,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
};

const TUNES: Tune[] = [
  {
    id: 'merry-christmas',
    title: 'We Wish You a Merry Christmas',
    bpm: 132,
    notes: [
      { freq: N.D4, beats: 1, harmony: N.G4 },
      { freq: N.G4, beats: 1 },
      { freq: N.G4, beats: 0.5 },
      { freq: N.A4, beats: 0.5 },
      { freq: N.G4, beats: 0.5 },
      { freq: N.Fs4, beats: 0.5 },
      { freq: N.E4, beats: 1, harmony: N.C4 },
      { freq: N.E4, beats: 1 },
      { freq: N.E4, beats: 1 },
      { freq: N.A4, beats: 1, harmony: N.D4 },
      { freq: N.A4, beats: 0.5 },
      { freq: N.B4, beats: 0.5 },
      { freq: N.A4, beats: 0.5 },
      { freq: N.G4, beats: 0.5 },
      { freq: N.Fs4, beats: 1, harmony: N.D4 },
      { freq: N.D4, beats: 1 },
      { freq: N.D4, beats: 1 },
      { freq: N.B4, beats: 1, harmony: N.E4 },
      { freq: N.B4, beats: 0.5 },
      { freq: N.C5, beats: 0.5 },
      { freq: N.B4, beats: 0.5 },
      { freq: N.A4, beats: 0.5 },
      { freq: N.G4, beats: 1, harmony: N.C4 },
      { freq: N.E4, beats: 1 },
      { freq: N.D4, beats: 0.5 },
      { freq: N.D4, beats: 0.5 },
      { freq: N.E4, beats: 1, harmony: N.C4 },
      { freq: N.A4, beats: 1, harmony: N.D4 },
      { freq: N.Fs4, beats: 1 },
      { freq: N.G4, beats: 2, harmony: N.B4 },
    ],
  },
  {
    id: 'jingle-bells',
    title: 'Jingle Bells',
    bpm: 138,
    notes: [
      { freq: N.E5, beats: 1, harmony: N.C4 },
      { freq: N.E5, beats: 1 },
      { freq: N.E5, beats: 2, harmony: N.G4 },
      { freq: N.E5, beats: 1, harmony: N.C4 },
      { freq: N.E5, beats: 1 },
      { freq: N.E5, beats: 2, harmony: N.G4 },
      { freq: N.E5, beats: 1, harmony: N.C4 },
      { freq: N.G5, beats: 1 },
      { freq: N.C5, beats: 1.5, harmony: N.E4 },
      { freq: N.D5, beats: 0.5 },
      { freq: N.E5, beats: 3, harmony: N.G4 },
      { freq: N.R, beats: 1 },
      { freq: N.F5, beats: 1, harmony: N.F4 },
      { freq: N.F5, beats: 1 },
      { freq: N.F5, beats: 1.5 },
      { freq: N.F5, beats: 0.5 },
      { freq: N.F5, beats: 1, harmony: N.C4 },
      { freq: N.E5, beats: 1 },
      { freq: N.E5, beats: 1 },
      { freq: N.E5, beats: 0.5 },
      { freq: N.E5, beats: 0.5 },
      { freq: N.E5, beats: 1, harmony: N.G4 },
      { freq: N.D5, beats: 1 },
      { freq: N.D5, beats: 1 },
      { freq: N.E5, beats: 1 },
      { freq: N.D5, beats: 2, harmony: N.G4 },
      { freq: N.G5, beats: 2, harmony: N.B4 },
    ],
  },
  {
    id: 'silent-night',
    title: 'Silent Night',
    bpm: 96,
    notes: [
      { freq: N.G4, beats: 1.5, harmony: N.C4 },
      { freq: N.A4, beats: 0.5 },
      { freq: N.G4, beats: 1 },
      { freq: N.E4, beats: 3, harmony: N.C4 },
      { freq: N.G4, beats: 1.5, harmony: N.C4 },
      { freq: N.A4, beats: 0.5 },
      { freq: N.G4, beats: 1 },
      { freq: N.E4, beats: 3, harmony: N.C4 },
      { freq: N.D5, beats: 2, harmony: N.G4 },
      { freq: N.D5, beats: 1 },
      { freq: N.B4, beats: 3, harmony: N.G4 },
      { freq: N.C5, beats: 2, harmony: N.E4 },
      { freq: N.C5, beats: 1 },
      { freq: N.G4, beats: 3, harmony: N.E4 },
      { freq: N.A4, beats: 2, harmony: N.F4 },
      { freq: N.A4, beats: 1 },
      { freq: N.C5, beats: 1.5, harmony: N.F4 },
      { freq: N.B4, beats: 0.5 },
      { freq: N.A4, beats: 1 },
      { freq: N.G4, beats: 1.5, harmony: N.E4 },
      { freq: N.A4, beats: 0.5 },
      { freq: N.G4, beats: 1 },
      { freq: N.E4, beats: 3, harmony: N.C4 },
    ],
  },
];

export class MusicBox {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isPlaying = false;
  private isMutedByUser = false;
  private tuneIndex = 0;
  private noteIndex = 0;
  private timerId: number | null = null;
  private onStateChange?: (playing: boolean, tuneTitle: string) => void;

  constructor(onStateChange?: (playing: boolean, tuneTitle: string) => void) {
    this.onStateChange = onStateChange;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.24;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getCurrentTune(): Tune {
    return TUNES[this.tuneIndex];
  }

  public getPlaying(): boolean {
    return this.isPlaying;
  }

  /**
   * Starts automatically on the user's first gesture unless explicitly muted.
   */
  public startOnFirstGesture(): void {
    if (this.isPlaying || this.isMutedByUser) return;
    this.play();
  }

  public play(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.isMutedByUser = false;
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.emitState();
    this.scheduleNextNote();
  }

  public pause(explicitByUser = false): void {
    if (explicitByUser) {
      this.isMutedByUser = true;
    }
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.emitState();
  }

  public toggle(): void {
    if (this.isPlaying) {
      this.pause(true);
    } else {
      this.play();
    }
  }

  public nextTune(): void {
    this.tuneIndex = (this.tuneIndex + 1) % TUNES.length;
    this.noteIndex = 0;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.isPlaying) {
      this.scheduleNextNote();
    }
    this.playChime(880);
    this.emitState();
  }

  public playChime(baseFreq = 1046.5): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.triggerBellNote(ctx, baseFreq, 0.55, 0.14);
    this.triggerBellNote(ctx, baseFreq * 1.5, 0.45, 0.06, 0.035);
  }

  public playCelebrationArpeggio(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((freq, idx) => {
      this.triggerBellNote(ctx, freq, 0.9, 0.11, idx * 0.06);
    });
  }

  private scheduleNextNote(): void {
    if (!this.isPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const tune = TUNES[this.tuneIndex];
    const event = tune.notes[this.noteIndex];
    const beatMs = (60 / tune.bpm) * 1000;
    const durationMs = event.beats * beatMs;

    if (event.freq > 0) {
      const noteLenSec = Math.min(1.3, (durationMs / 1000) * 1.45);
      this.triggerBellNote(ctx, event.freq, noteLenSec, 0.22);
      if (event.harmony) {
        this.triggerBellNote(ctx, event.harmony, noteLenSec * 1.1, 0.11);
      }
    }

    this.noteIndex = (this.noteIndex + 1) % tune.notes.length;
    this.timerId = window.setTimeout(() => {
      this.scheduleNextNote();
    }, durationMs);
  }

  private triggerBellNote(
    ctx: AudioContext,
    freq: number,
    durationSec: number,
    peakGain: number,
    delaySec = 0,
  ): void {
    if (!this.masterGain) return;
    const startTime = ctx.currentTime + delaySec;

    const oscMain = ctx.createOscillator();
    const oscOvertone = ctx.createOscillator();
    const gain = ctx.createGain();

    oscMain.type = 'sine';
    oscMain.frequency.setValueAtTime(freq, startTime);

    oscOvertone.type = 'triangle';
    oscOvertone.frequency.setValueAtTime(freq * 2, startTime);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    oscMain.connect(gain);
    oscOvertone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.masterGain);

    oscMain.start(startTime);
    oscOvertone.start(startTime);
    oscMain.stop(startTime + durationSec + 0.03);
    oscOvertone.stop(startTime + durationSec + 0.03);
  }

  private emitState(): void {
    this.onStateChange?.(this.isPlaying, TUNES[this.tuneIndex].title);
  }
}
