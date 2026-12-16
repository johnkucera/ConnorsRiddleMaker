import { useEffect, useRef } from 'react';
import { Asset } from 'expo-asset';

export function useCompanionSound(source: number) {
  const player = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio(Asset.fromModule(source).uri);
    audio.preload = 'auto';
    player.current = audio;
    return () => {
      player.current = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    };
  }, [source]);

  return function playSound() {
    const audio = player.current;
    if (!audio) return;

    if (audio.currentTime > 0) audio.currentTime = 0;
    // Keep play() in the tap handler so Safari sees the user gesture.
    void audio.play().catch(() => {});
  };
}
