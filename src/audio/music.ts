/**
 * Background music data, translated verbatim from columns.asm.
 *
 *   BGM_PITCHES: 32 MIDI note numbers (0 == rest)
 *   BGM_DURS:    all 375 ms
 *   played via MARS syscall 31 (instrument 0, volume 100)
 *
 * MIDI -> frequency conversion is handled by Tone.Frequency(n, "midi").
 */
export const BGM_PITCHES: readonly number[] = [
  69, 64, 72, 64, 71, 64, 69, 64,
  68, 64, 71, 64, 69, 64, 68, 64,
  67, 62, 71, 62, 69, 62, 67, 62,
  66, 62, 67, 62, 69, 62, 67, 62,
];

export const BGM_DURATION_MS = 375;
