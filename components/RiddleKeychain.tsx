import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { CompanionPrize } from '../constants/Rewards';
import { useRewards } from '../hooks/useRewards';
import { keychainCooldown, keychainDropDuration, keychainPrizes } from '../utils/keychainDrops';
import PrizeCompanion from './PrizeCompanion';

const slideDistance = 48;

export default function RiddleKeychain({ companion }: { companion: CompanionPrize }) {
  const { rewards: { keychainDrop }, ready, slideKeychain, claimKeychainDrop } = useRewards();
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [, updateClock] = useState(0);
  const pending = useRef(false);
  const drag = useRef(new Animated.Value(0)).current;
  const startX = useRef(0);
  const offset = useRef(0);
  const handleSlide = useRef<(moved: boolean) => void>(() => {});
  const { offeredAt, prize } = keychainDrop;
  const now = Date.now();
  const nextDropAt = offeredAt === null ? 0 : offeredAt + keychainCooldown;
  const expiresAt = offeredAt === null ? 0 : offeredAt + keychainDropDuration;
  const claimable = prize && now < expiresAt ? keychainPrizes[prize] : null;
  const cooling = now < nextDropAt;
  const refreshAt = claimable ? expiresAt : cooling ? nextDropAt : 0;

  useEffect(() => {
    if (!refreshAt) return;
    const id = setTimeout(() => updateClock(n => n + 1), Math.max(0, refreshAt - Date.now()));
    return () => clearTimeout(id);
  }, [refreshAt]);

  useEffect(() => {
    let mounted = true;
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (mounted) setReduceMotion(reduced);
    }, () => {});
    return () => {
      mounted = false;
      motion.remove();
      drag.stopAnimation();
    };
  }, [drag]);

  function resetPosition() {
    if (reduceMotion) {
      drag.setValue(0);
      return;
    }
    Animated.timing(drag, {
      toValue: 0, duration: 160, useNativeDriver: Platform.OS !== 'web',
    }).start();
  }

  async function slide(moved: boolean) {
    if (!moved && ready && !cooling && !reduceMotion) {
      Animated.timing(drag, {
        toValue: -slideDistance, duration: 140, useNativeDriver: Platform.OS !== 'web',
      }).start(({ finished }) => { if (finished) resetPosition(); });
    } else {
      resetPosition();
    }
    if (!ready || cooling || pending.current) return;
    pending.current = true;
    setSaving(true);
    setNotice('');
    const status = await slideKeychain();
    if (status === 'failed') setNotice('Couldn’t open the reward. Try again.');
    pending.current = false;
    setSaving(false);
  }

  useEffect(() => {
    handleSlide.current = moved => { void slide(moved); };
  });

  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponderCapture: event => {
      startX.current = event.nativeEvent.pageX;
      offset.current = 0;
      return false;
    },
    onMoveShouldSetPanResponderCapture: (_, { dx, dy }) => dx < -7 && -dx > Math.abs(dy),
    onPanResponderGrant: () => drag.stopAnimation(),
    onPanResponderMove: event => {
      offset.current = event.nativeEvent.pageX - startX.current;
      drag.setValue(Math.max(-slideDistance, Math.min(0, offset.current)));
    },
    onPanResponderRelease: () => {
      if (offset.current <= -30) handleSlide.current(true);
      else drag.setValue(0);
    },
    onPanResponderTerminate: () => drag.setValue(0),
  }), [drag]);

  async function collect() {
    if (offeredAt === null || !claimable || pending.current) return;
    pending.current = true;
    setSaving(true);
    const status = await claimKeychainDrop(offeredAt);
    if (status === 'saved') setNotice(`Collected ${claimable.label}!`);
    else setNotice(status === 'failed' ? 'Couldn’t save the reward. Tap again to retry.' : 'That reward is no longer available.');
    pending.current = false;
    setSaving(false);
  }

  return (
    <View style={styles.area}>
      <View style={styles.rewardSpace}>
        {claimable ? (
          <Pressable
            accessibilityRole="button" disabled={saving} onPress={() => { void collect(); }}
            style={styles.claim}
          >
            <Text style={styles.claimText} accessibilityLiveRegion="polite">Claim {claimable.label}</Text>
            <Text style={styles.claimDetail}>Tap within 5 seconds</Text>
          </Pressable>
        ) : cooling ? (
          <View style={styles.recharge}>
            <Text style={styles.rechargeTitle}>Reward recharging</Text>
            <Text style={styles.detail}>Next drop at {new Date(nextDropAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</Text>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button" accessibilityLabel="Slide keychain for a reward"
            disabled={!ready || saving} onPress={() => { void slide(false); }} style={styles.slideButton}
          >
            <Text style={styles.slideText}>Slide for a reward</Text>
            <Text style={styles.detail}>Swipe the charm left or tap here.</Text>
          </Pressable>
        )}
        {!!notice && <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text>}
      </View>
      <View style={styles.rail}>
        <View pointerEvents="none" aria-hidden style={styles.track} />
        <Animated.View {...pan.panHandlers} style={[styles.handle, { transform: [{ translateX: drag }] }]}>
          <PrizeCompanion companion={companion} />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  area: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: 8, paddingHorizontal: 12, marginTop: -8, zIndex: 7,
  },
  rewardSpace: { flex: 1, gap: 4, minWidth: 0, paddingVertical: 10 },
  slideButton: {
    minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center',
    paddingVertical: 5, paddingHorizontal: 10, backgroundColor: '#EDE9FE', borderRadius: 12,
  },
  slideText: { color: '#5B21B6', fontSize: 13, fontWeight: '800' },
  claim: {
    minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center',
    backgroundColor: '#FDE68A', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5,
  },
  claimText: { color: '#78350F', fontWeight: '800', fontSize: 14 },
  claimDetail: { color: '#78350F', fontSize: 11 },
  recharge: { paddingHorizontal: 10, paddingVertical: 5 },
  rechargeTitle: { color: '#433D58', fontWeight: '800', fontSize: 13 },
  detail: { color: '#4B5563', fontSize: 11, lineHeight: 15 },
  notice: { color: '#1E1B4B', fontSize: 12, fontWeight: '700', paddingLeft: 10 },
  rail: { width: 112, alignItems: 'flex-end', alignSelf: 'flex-start' },
  track: { position: 'absolute', left: 17, right: 23, top: 4, height: 5, borderRadius: 3, backgroundColor: '#C18E44' },
  handle: {
    ...Platform.select({ web: { touchAction: 'pan-y' } }),
  },
});
