import * as Tone from "tone";
import { BGM_DURATION_MS, BGM_PITCHES } from "./music";

/**
 * Audio via Tone.js. Replaces MARS syscall 31 (MIDI note playback):
 *  - the looping BGM is the BGM_PITCHES/BGM_DURS table scheduled on the
 *    Transport,
 *  - short SFX (move / rotate / lock / clear / game over) are additions for
 *    the web remake.
 *
 * Tone must be started from a user gesture (browser autoplay policy), so
 * init() is called on the first interaction.
 */
export class AudioManager {
  private ready = false;
  private bgm: Tone.PolySynth | null = null;
  private sfx: Tone.PolySynth | null = null;
  private repeatId: number | null = null;
  private index = 0;
  private muted = false;

  async init(): Promise<void> {
    if (this.ready) return;
    await Tone.start();

    this.bgm = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "triangle" },
      envelope: { attack: 0.01, decay: 0.2, sustain: 0.25, release: 0.25 },
    }).toDestination();
    this.bgm.volume.value = -14;

    this.sfx = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "square" },
      envelope: { attack: 0.005, decay: 0.08, sustain: 0, release: 0.05 },
    }).toDestination();
    this.sfx.volume.value = -12;

    Tone.getTransport().bpm.value = 120;
    this.ready = true;
  }

  /** Start (or restart) the looping background melody. */
  startMusic(): void {
    if (!this.ready || this.bgm === null) return;
    this.stopMusic();
    this.index = 0;

    const stepSec = BGM_DURATION_MS / 1000;
    this.repeatId = Tone.getTransport().scheduleRepeat((time) => {
      const pitch = BGM_PITCHES[this.index];
      if (pitch > 0 && this.bgm !== null) {
        const freq = Tone.Frequency(pitch, "midi").toFrequency();
        this.bgm.triggerAttackRelease(freq, stepSec * 0.9, time);
      }
      this.index = (this.index + 1) % BGM_PITCHES.length;
    }, stepSec);

    Tone.getTransport().start();
  }

  stopMusic(): void {
    if (this.repeatId !== null) {
      Tone.getTransport().clear(this.repeatId);
      this.repeatId = null;
    }
    Tone.getTransport().stop();
  }

  pauseMusic(): void {
    if (this.ready) Tone.getTransport().pause();
  }

  resumeMusic(): void {
    if (this.ready) Tone.getTransport().start();
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    Tone.getDestination().mute = this.muted;
    return this.muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  // ---- Sound effects ----
  move(): void {
    this.blip("C5", 0.05);
  }

  rotate(): void {
    this.blip("E5", 0.06);
  }

  lock(): void {
    this.blip("G3", 0.1);
  }

  clear(): void {
    this.arp(["C5", "E5", "G5", "C6"], 0.07);
  }

  gameOver(): void {
    this.arp(["G4", "E4", "C4", "G3"], 0.18);
  }

  private blip(note: string, dur: number): void {
    this.sfx?.triggerAttackRelease(note, dur);
  }

  private arp(notes: string[], step: number): void {
    if (this.sfx === null) return;
    const start = Tone.now();
    notes.forEach((note, i) => this.sfx?.triggerAttackRelease(note, step, start + i * step));
  }
}
