import { useAudioPlayer } from 'expo-audio';

export function useCompanionSound(source: number) {
  const player = useAudioPlayer(source);

  return async function playSound() {
    try {
      await player.seekTo(0);
      player.play();
    } catch {
      // Sound is optional, so playback failures shouldn't interrupt the reaction.
    }
  };
}
