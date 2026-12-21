/**
 * Built-in sound definitions.
 * Uses Web Audio API synthesis as a zero-dependency, offline-ready fallback so
 * sounds work immediately without downloading copyrighted audio files.
 *
 * Optional: drop custom MP3 files into `public/sounds/` with these exact names
 * to override any cue:
 *   correct.mp3, wrong.mp3, daily_double.mp3, final_think.mp3,
 *   time_up.mp3, page_transition.mp3, winner.mp3, tile_select.mp3
 */
export const SOUND_FILES = {
  correct: 'sounds/correct.mp3',
  wrong: 'sounds/wrong.mp3',
  dailyDouble: 'sounds/daily_double.mp3',
  finalThink: 'sounds/final_think.mp3',
  timeUp: 'sounds/time_up.mp3',
  pageTransition: 'sounds/page_transition.mp3',
  winner: 'sounds/winner.mp3',
  tileSelect: 'sounds/tile_select.mp3',
} as const;

export type SoundKey = keyof typeof SOUND_FILES;

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => undefined);
  }
  return sharedCtx;
}

export function unlockAudio(): void {
  getAudioContext();
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'triangle',
  gainValue = 0.16,
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);

  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(gainValue, ctx.currentTime + startOffset + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

export function playSynthSound(key: SoundKey): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  switch (key) {
    case 'tileSelect':
      playTone(ctx, 520, 0, 0.09, 'sine', 0.12);
      playTone(ctx, 780, 0.04, 0.1, 'sine', 0.1);
      break;
    case 'correct':
      playTone(ctx, 523.25, 0, 0.14, 'triangle', 0.18); // C5
      playTone(ctx, 659.25, 0.09, 0.14, 'triangle', 0.18); // E5
      playTone(ctx, 783.99, 0.18, 0.28, 'triangle', 0.2); // G5
      break;
    case 'wrong':
      playTone(ctx, 200, 0, 0.22, 'sawtooth', 0.12);
      playTone(ctx, 140, 0.18, 0.32, 'sawtooth', 0.14);
      break;
    case 'dailyDouble':
      playTone(ctx, 440, 0, 0.12, 'square', 0.1);
      playTone(ctx, 554.37, 0.09, 0.12, 'square', 0.1);
      playTone(ctx, 659.25, 0.18, 0.12, 'square', 0.1);
      playTone(ctx, 880, 0.27, 0.42, 'triangle', 0.18);
      break;
    case 'finalThink': {
      // Gentle ticking pulse for start of Final Jeopardy
      const pattern = [392, 493.88, 587.33, 493.88, 392, 329.63, 392, 440];
      pattern.forEach((f, i) => playTone(ctx, f, i * 0.42, 0.34, 'sine', 0.1));
      break;
    }
    case 'timeUp':
      playTone(ctx, 260, 0, 0.18, 'sawtooth', 0.12);
      playTone(ctx, 260, 0.22, 0.18, 'sawtooth', 0.12);
      playTone(ctx, 220, 0.44, 0.4, 'sawtooth', 0.14);
      break;
    case 'pageTransition':
      playTone(ctx, 330, 0, 0.14, 'sine', 0.12);
      playTone(ctx, 440, 0.08, 0.16, 'sine', 0.12);
      playTone(ctx, 660, 0.16, 0.26, 'sine', 0.14);
      break;
    case 'winner':
      playTone(ctx, 523.25, 0, 0.15, 'triangle', 0.18);
      playTone(ctx, 659.25, 0.12, 0.15, 'triangle', 0.18);
      playTone(ctx, 783.99, 0.24, 0.15, 'triangle', 0.18);
      playTone(ctx, 1046.5, 0.36, 0.55, 'triangle', 0.22);
      break;
  }
}
