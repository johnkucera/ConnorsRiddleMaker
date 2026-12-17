import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { CompanionPrize } from '../constants/Rewards';
import { useCompanionSound } from '../hooks/useCompanionSound';

const sounds: Record<CompanionPrize['sound'], number> = {
  squeak: require('../assets/sounds/teddy-squeak.wav'),
  chirps: require('../assets/sounds/bunny-chirps.wav'),
  bark: require('../assets/sounds/puppy-bark.wav'),
  chime: require('../assets/sounds/moth-chime.wav'),
  croak: require('../assets/sounds/frog-ribbit.wav'),
  peep: require('../assets/sounds/penguin-peep.wav'),
  splash: require('../assets/sounds/otter-splash.wav'),
  meow: require('../assets/sounds/kitten-meow.wav'),
};

const motionFrames = [0, 0.22, 0.46, 0.72, 1];
const motions = {
  bounce: { lift: [0, -16, -5, 2, 0], swing: [0, -6, 5, -2, 0], stretch: [1, 1.08, 1.02, 0.94, 1] },
  hop: { lift: [0, -17, 0, -10, 0], swing: [0, -7, 0, 5, 0], stretch: [1, 1.1, 0.91, 1.06, 1] },
  wiggle: { lift: [0, -3, 0, -2, 0], swing: [0, -17, 17, -9, 0], stretch: [1, 1, 1, 1, 1] },
  flutter: { lift: [0, -10, -15, -7, 0], swing: [0, 13, -13, 9, 0], stretch: [1, 0.9, 1.06, 0.95, 1] },
  waddle: { lift: [0, -4, 0, -4, 0], swing: [0, -12, 10, -7, 0], stretch: [1, 0.95, 1, 0.95, 1] },
  stretch: { lift: [0, 1, 5, 2, 0], swing: [0, -4, -8, 3, 0], stretch: [1, 1.06, 1.16, 1.09, 1] },
} satisfies Record<CompanionPrize['motion'], { lift: number[]; swing: number[]; stretch: number[] }>;

interface Props {
  companion: CompanionPrize;
  preview?: boolean;
}

export default function PrizeCompanion({ companion, preview = false }: Props) {
  const playSound = useCompanionSound(sounds[companion.sound]);
  const progress = useRef(new Animated.Value(0)).current;
  const reset = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [reacting, setReacting] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(true);
  const motion = motions[companion.motion];

  useEffect(() => {
    let mounted = true;
    let preferenceChanged = false;
    const settings = AccessibilityInfo.addEventListener('reduceMotionChanged', enabled => {
      preferenceChanged = true;
      setReduceMotion(enabled);
      if (enabled) progress.setValue(0);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (mounted && !preferenceChanged) setReduceMotion(enabled);
    }, () => {});
    return () => {
      mounted = false;
      settings.remove();
      if (reset.current) clearTimeout(reset.current);
      progress.stopAnimation();
    };
  }, [progress]);

  function play() {
    void playSound();
    if (reset.current) clearTimeout(reset.current);
    setReacting(true);
    reset.current = setTimeout(() => setReacting(false), 1100);

    if (reduceMotion) return;
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 640,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }

  return (
    <View style={[styles.companion, preview && styles.preview]}>
      <Animated.View style={[
        styles.chain,
        { transform: [{ rotate: progress.interpolate({ inputRange: motionFrames, outputRange: motion.swing.map(angle => `${angle}deg`) }) }] },
      ]}>
        <View aria-hidden style={[styles.link, styles.upperLink]} />
        <View aria-hidden style={[styles.link, styles.lowerLink]} />
        <Animated.View style={{
          transform: [
            { translateY: progress.interpolate({ inputRange: motionFrames, outputRange: motion.lift }) },
            { scaleY: progress.interpolate({ inputRange: motionFrames, outputRange: motion.stretch }) },
          ],
        }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${preview ? 'Preview' : 'Play with'} ${companion.name}`}
            onPress={play}
            style={[
              styles.charm,
              preview && styles.previewCharm,
              { backgroundColor: companion.background, borderColor: companion.accent ?? '#7C3AED' },
            ]}
          >
            <Text style={[styles.emoji, preview && styles.previewEmoji]} aria-hidden>{companion.emoji}</Text>
          </Pressable>
        </Animated.View>
      </Animated.View>
      <View pointerEvents="none" aria-hidden style={styles.ring} />
      {reacting && (
        <Text
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          style={[styles.reaction, preview ? styles.previewReaction : styles.cardReaction]}
        >
          {companion.reaction}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  companion: { alignItems: 'center', paddingTop: 5, paddingBottom: 8 },
  preview: { paddingBottom: 23 },
  chain: { alignItems: 'center', transformOrigin: '50% 0%' },
  ring: {
    position: 'absolute', top: 0, width: 15, height: 15, zIndex: 1,
    borderColor: '#9F691D', borderWidth: 3, borderRadius: 8, backgroundColor: '#FFF3CF',
  },
  link: { width: 8, borderColor: '#9F691D', borderWidth: 2, borderRadius: 5, backgroundColor: '#F6DD99' },
  upperLink: { height: 13 },
  lowerLink: { height: 12, marginTop: -4, marginBottom: -3 },
  charm: {
    width: 64, height: 64, alignItems: 'center', justifyContent: 'center',
    borderRadius: 23, borderWidth: 2,
  },
  previewCharm: { width: 84, height: 84, borderRadius: 28 },
  emoji: { fontSize: 40, lineHeight: 56, includeFontPadding: false },
  previewEmoji: { fontSize: 53, lineHeight: 72, includeFontPadding: false },
  reaction: {
    position: 'absolute', width: 72, textAlign: 'center',
    paddingHorizontal: 5, paddingVertical: 2, borderRadius: 12,
    backgroundColor: '#F3E8FF', color: '#4C1D95', fontSize: 12, fontWeight: '800',
  },
  previewReaction: { alignSelf: 'center', bottom: 0 },
  cardReaction: { right: '100%', marginRight: 12, bottom: 19 },
});
