import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Link } from 'expo-router';
import PrizeCard from '../../components/PrizeCard';
import ScreenTitle from '../../components/ScreenTitle';
import { jackpotOdds, jackpotPoints, tokenPrizeIds, wheelPoints } from '../../constants/Rewards';
import { clawGrabCost } from '../../constants/ClawToys';
import { useRewards } from '../../hooks/useRewards';

const colors = ['#FEF3C7', '#BBF7D0', '#BFDBFE', '#E9D5FF', '#FBCFE8', '#FED7AA'];
const jackpotWidth = 360 / jackpotOdds;
const step = (360 - jackpotWidth) / wheelPoints.length;
const center = 108;
const markerRadius = 74;
const wheelSectors = [
  { points: jackpotPoints, angle: 0, width: jackpotWidth, color: '#EBA620' },
  ...wheelPoints.map((points, index) => ({
    points, angle: jackpotWidth / 2 + step * (index + 0.5), width: step, color: colors[index],
  })),
];

function prizeAngle(points: number | null) {
  const sector = wheelSectors.find(slice => slice.points === points);
  return (360 - (sector?.angle ?? wheelSectors[1].angle)) % 360;
}

export default function TokensScreen() {
  const { top } = useSafeAreaInsets();
  const { rewards, ready, saveFailed, playground, spinWheel } = useRewards();
  const angle = useRef(new Animated.Value(0)).current;
  const mounted = useRef(true);
  const locked = useRef(false);
  const [spinning, setSpinning] = useState(false);
  const canSpin = rewards.freeSpins > 0 || rewards.tokens > 0;
  const wheelRotation = angle.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] });
  const labelRotation = angle.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '-360deg'] });

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      angle.stopAnimation();
    };
  }, [angle]);

  useEffect(() => {
    if (!spinning) angle.setValue(prizeAngle(rewards.lastSpin));
  }, [angle, rewards.lastSpin, spinning]);

  async function spin(testJackpot = false) {
    if (!ready || !canSpin || locked.current) return;
    locked.current = true;
    setSpinning(true);

    const points = await spinWheel(testJackpot);
    if (!mounted.current) return;

    const finish = () => {
      if (!mounted.current) return;
      locked.current = false;
      setSpinning(false);
    };
    if (points === null) {
      finish();
      return;
    }

    const reduceMotion = await AccessibilityInfo.isReduceMotionEnabled().catch(() => true);
    if (!mounted.current) return;
    if (reduceMotion) {
      finish();
      return;
    }

    Animated.timing(angle, {
      toValue: 1440 + prizeAngle(points),
      duration: 1900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start(finish);
  }

  const disabled = !ready || spinning || !canSpin;
  const spinLabel = rewards.freeSpins > 0 ? 'Use Free Spin' : 'Spin for 1 Token';
  let result = 'Every spin wins points.';
  if (rewards.lastSpin === jackpotPoints) {
    result = `Jackpot! You won ${jackpotPoints} points and a free spin.`;
  } else if (rewards.lastSpin !== null) {
    result = `Last spin won ${rewards.lastSpin} points`;
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: playground ? 12 : top + 12 }]}>
      <View style={styles.header}>
        <ScreenTitle style={styles.title}>Token Wheel</ScreenTitle>
        <Text accessibilityLiveRegion="polite" style={styles.balance}>
          {ready ? `${rewards.tokens.toLocaleString()} ${rewards.tokens === 1 ? 'token' : 'tokens'}` : 'Loading tokens…'}
        </Text>
      </View>
      <Text style={styles.instructions}>Solve surprise challenges to earn tokens. Spend one to spin for points, or save up for a prize.</Text>
      {!playground && (
        <Link href="/claw" asChild>
          <Pressable style={styles.clawLink} accessibilityRole="link">
            <FontAwesome name="gamepad" size={18} color="#5B21B6" aria-hidden />
            <Text style={styles.clawLinkText}>Claw Machine · {clawGrabCost} tokens per grab ›</Text>
          </Pressable>
        </Link>
      )}

      <View style={styles.wheelCard}>
        <Text style={styles.jackpotLabel}>★ Jackpot · 1 in {jackpotOdds}</Text>
        <Text style={styles.jackpotDetail}>{jackpotPoints} points + a free spin</Text>
        <View style={styles.wheelWrap}>
          <Animated.View
            accessibilityLabel={`Wheel prizes in points. ${wheelPoints.join(', ')}. Jackpot ${jackpotPoints} points and a free spin.`}
            accessible
            style={[styles.wheel, { transform: [{ rotate: wheelRotation }] }]}
          >
            {wheelSectors.map(({ points, angle: sectorAngle, width, color }) => {
              const halfWidth = Math.tan(width * Math.PI / 360) * center;
              return (
                <View key={points} style={[styles.wedgeFrame, { transform: [{ rotate: `${sectorAngle}deg` }] }]}>
                  <View style={{
                    borderTopWidth: center, borderTopColor: color,
                    borderLeftWidth: halfWidth, borderRightWidth: halfWidth,
                    borderLeftColor: 'transparent', borderRightColor: 'transparent',
                  }} />
                </View>
              );
            })}
            {wheelSectors.map(({ points, angle: sectorAngle }) => {
              const radians = sectorAngle * Math.PI / 180;
              return (
                <Animated.View key={points} style={[styles.segment, {
                  left: center - 24 + Math.sin(radians) * markerRadius,
                  top: center - 19 - Math.cos(radians) * markerRadius,
                  transform: [{ rotate: labelRotation }],
                }]}>
                  <Text style={styles.segmentText}>{points === jackpotPoints ? '★' : points}</Text>
                </Animated.View>
              );
            })}
            <View style={styles.hub}><Text style={styles.hubText} aria-hidden>★</Text></View>
          </Animated.View>
          <View style={styles.pointer} aria-hidden>
            <FontAwesome name="long-arrow-down" size={26} color="#1E1B4B" aria-hidden />
          </View>
        </View>
        <Text accessibilityLiveRegion="polite" style={styles.result}>
          {spinning ? 'Spinning…' : result}
        </Text>
        <Pressable
          accessibilityRole="button"
          disabled={disabled}
          style={[styles.spin, disabled && styles.disabled]}
          onPress={() => { void spin(); }}
        >
          <Text style={styles.spinText}>{spinning ? 'Spinning…' : spinLabel}</Text>
        </Pressable>
        {playground && (
          <Pressable
            accessibilityRole="button"
            disabled={disabled}
            style={styles.testSpin}
            onPress={() => { void spin(true); }}
          >
            <Text style={[styles.testSpinText, disabled && styles.disabledTestText]}>Test Jackpot</Text>
          </Pressable>
        )}
      </View>
      {saveFailed && <Text accessibilityRole="alert" style={styles.error}>Couldn’t save your changes. Try again.</Text>}

      <Text accessibilityRole="header" style={styles.prizesTitle}>Token Prizes</Text>
      <View style={styles.prizes}>{tokenPrizeIds.map(id => <PrizeCard key={id} id={id} />)}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8F7FF' },
  content: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  title: { flexShrink: 1 },
  balance: {
    backgroundColor: '#FEF3C7', color: '#92400E', fontWeight: '800',
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16,
  },
  instructions: { marginTop: 8, marginBottom: 16, color: '#4B5563', fontSize: 14, lineHeight: 21 },
  clawLink: {
    minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8,
    borderRadius: 14, paddingHorizontal: 12, marginBottom: 12, backgroundColor: '#EDE9FE',
  },
  clawLinkText: { flexShrink: 1, color: '#5B21B6', fontSize: 14, fontWeight: '800' },
  wheelCard: {
    alignItems: 'center', gap: 12, borderRadius: 20, backgroundColor: '#FFFFFF',
    borderWidth: 2, borderColor: '#E9E5F5', padding: 12,
  },
  jackpotLabel: { color: '#78350F', fontWeight: '800', fontSize: 16 },
  jackpotDetail: { color: '#4B5563', fontSize: 14, marginTop: -8 },
  wheelWrap: { paddingTop: 18 },
  wheel: {
    width: 224, height: 224, borderWidth: 4, borderColor: '#6D28D9', borderRadius: 112,
    backgroundColor: '#F3E8FF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  wedgeFrame: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center' },
  segment: { position: 'absolute', width: 48, height: 38, alignItems: 'center', justifyContent: 'center' },
  segmentText: { color: '#1E1B4B', fontSize: 16, fontWeight: '800' },
  hub: { width: 46, height: 46, backgroundColor: '#5B21B6', borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  hubText: { fontSize: 26, color: '#FDE68A' },
  pointer: {
    position: 'absolute', alignSelf: 'center', top: 0, backgroundColor: '#FFFFFF',
    borderWidth: 2, borderColor: '#1E1B4B', borderRadius: 18, width: 34, height: 34,
    alignItems: 'center', justifyContent: 'center',
  },
  result: { color: '#4C1D95', fontWeight: '800', fontSize: 15, textAlign: 'center' },
  spin: { minHeight: 44, paddingHorizontal: 18, justifyContent: 'center', borderRadius: 22, backgroundColor: '#7C3AED' },
  disabled: { backgroundColor: '#6B647A' },
  spinText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  testSpin: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  testSpinText: { color: '#6D28D9', fontSize: 14, fontWeight: '800' },
  disabledTestText: { color: '#6B647A' },
  prizesTitle: { color: '#1E1B4B', fontSize: 20, fontWeight: '800', marginTop: 20, marginBottom: 10 },
  prizes: { gap: 10 },
  error: { color: '#9F1239', marginTop: 8 },
});
