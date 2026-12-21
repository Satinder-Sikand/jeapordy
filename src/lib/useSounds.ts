import { useCallback, useRef } from 'react';
import { playSynthSound, SOUND_FILES, unlockAudio, type SoundKey } from './sounds';

export function useSounds() {
  const customAudioFailed = useRef<Set<SoundKey>>(new Set());

  const playSound = useCallback((key: SoundKey) => {
    if (customAudioFailed.current.has(key)) {
      playSynthSound(key);
      return;
    }

    // Try custom MP3 in public/sounds/ first; fall back cleanly to built-in Web Audio synth.
    const url = `${import.meta.env.BASE_URL}${SOUND_FILES[key]}`;
    const audio = new Audio(url);
    audio.play().catch(() => {
      customAudioFailed.current.add(key);
      playSynthSound(key);
    });
  }, []);

  return { playSound, unlockAudio };
}
