import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { CompanionPrize } from '../constants/Rewards';
import { useCompanionSound } from '../hooks/useCompanionSound';

const sounds: Record<CompanionPrize['sound'], number> = {
  squeak: require('../assets/sounds/teddy-squeak.wav'),
  chirps: require('../assets/sounds/bunny-chirps.wav'),
  bark: require('../assets/sounds/puppy-bark.wav'),
  chime: require('../assets/sounds/moth-chime.wav'),
};

interface Props {
  companion: CompanionPrize;
  preview?: boolean;
}

export default function PrizeCompanion({ companion, preview }: Props) {
  const playSound = useCompanionSound(sounds[companion.sound]);
  const lift = useRef(new Animated.Value(0)).current;
  const reset = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [reacting, setReacting] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(
      enabled => { if (mounted) setReduceMotion(enabled); },
      () => { if (mounted) setReduceMotion(true); },
    );
    return () => {
      mounted = false;
      if (reset.current) clearTimeout(reset.current);
      lift.stopAnimation();
    };
  }, [lift]);

  function play() {
    void playSound();
    if (reset.current) clearTimeout(reset.current);
    setReacting(true);
    reset.current = setTimeout(() => setReacting(false), 1100);

    if (!reduceMotion) {
      lift.stopAnimation();
      lift.setValue(0);
      const useNativeDriver = Platform.OS !== 'web';
      Animated.sequence([
        Animated.timing(lift, { toValue: -9, duration: 140, useNativeDriver }),
        Animated.timing(lift, { toValue: 0, duration: 220, useNativeDriver }),
      ]).start();
    }
  }

  return (
    <View style={styles.companion}>
      {reacting && (
        <Text accessibilityLiveRegion="polite" style={styles.reaction}>
          {companion.reaction}
        </Text>
      )}
      <Animated.View style={{ transform: [{ translateY: lift }] }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${preview ? 'Preview' : 'Play with'} ${companion.name}`}
          onPress={play}
          style={[styles.button, { backgroundColor: companion.background, borderColor: companion.accent ?? '#7C3AED' }]}
        >
          <Text style={styles.emoji} aria-hidden>{companion.emoji}</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  companion: { alignItems: 'center', zIndex: 2 },
  button: {
    width: 52, height: 52, alignItems: 'center', justifyContent: 'center',
    borderRadius: 18, borderWidth: 2,
  },
  emoji: { fontSize: 28 },
  reaction: {
    position: 'absolute', bottom: 62, minWidth: 48, textAlign: 'center',
    paddingHorizontal: 5, paddingVertical: 3, borderRadius: 12,
    backgroundColor: '#FFFFFF', color: '#4C1D95', fontSize: 12, fontWeight: '800',
  },
});
