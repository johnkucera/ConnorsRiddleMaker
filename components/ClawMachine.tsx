import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo, Animated, Easing, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Link } from 'expo-router';
import { clawGoal, clawGrabCost, clawToyIds, clawToys, uncollectedClawToys } from '../constants/ClawToys';
import type { ClawToyId } from '../constants/ClawToys';
import { useRewards } from '../hooks/useRewards';
import ScreenTitle from './ScreenTitle';

const railInset = 0.12;
const railSpan = 1 - 2 * railInset;
const arrowStep = 0.125;

export function ClawBadge() {
  const { rewards: { claw } } = useRewards();
  const { correctInRow, grabs } = claw;

  return (
    <View style={styles.badgeWrap}>
      <Link href="/claw" asChild>
        <Pressable accessibilityRole="link" style={styles.badge}>
          <Text style={styles.badgeCount}>{correctInRow} in a row</Text>
          <Text style={styles.badgeLink}>{grabs > 0 ? 'Grab a toy ›' : 'Claw Machine ›'}</Text>
        </Pressable>
      </Link>
    </View>
  );
}

export function ClawMachine() {
  const { rewards: { claw, tokens }, ready, playground, grabClawToy, buyClawGrab, equipClawToy } = useRewards();
  const { top, bottom } = useSafeAreaInsets();
  const [position, setPosition] = useState(0.5);
  const [picking, setPicking] = useState<{ owned: ClawToyId[]; toy?: ClawToyId } | null>(null);
  const [message, setMessage] = useState('');
  const [trading, setTrading] = useState(false);
  const [tradeNotice, setTradeNotice] = useState('');
  const busy = useRef(false);
  const mounted = useRef(true);
  const sweep = useRef(new Animated.Value(0)).current;
  const currentPosition = useRef(0.5);
  const glassWidth = useRef(0);
  const dragStart = useRef({ x: 0, position: 0.5 });
  const canDrag = useRef(false);
  const available = uncollectedClawToys(claw.toys);
  const visibleToys = picking?.owned ?? claw.toys;
  const stock = (picking ? uncollectedClawToys(visibleToys) : available).slice(0, 8);
  const remaining = clawGoal - (claw.correctInRow % clawGoal);
  const canAim = ready && !picking && !trading && stock.length > 0;
  const canGrab = canAim && claw.grabs > 0;
  const hasMoreToBuy = claw.grabs < available.length;
  const canTrade = ready && !trading && !picking && hasMoreToBuy && tokens >= clawGrabCost;
  const travel = sweep.interpolate({ inputRange: [0, 0.42, 0.58, 1], outputRange: [0, 204, 204, 0] });
  const jaw = sweep.interpolate({ inputRange: [0, 0.42, 0.58, 1], outputRange: ['23deg', '23deg', '3deg', '3deg'] });
  const otherJaw = sweep.interpolate({ inputRange: [0, 0.42, 0.58, 1], outputRange: ['-23deg', '-23deg', '-3deg', '-3deg'] });
  const carried = sweep.interpolate({ inputRange: [0, 0.57, 0.64, 1], outputRange: [0, 0, 1, 1] });

  const moveClaw = useCallback((next: number) => {
    const clamped = Math.min(1, Math.max(0, next));
    currentPosition.current = clamped;
    setPosition(clamped);
  }, []);

  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponderCapture: event => {
      dragStart.current = { x: event.nativeEvent.pageX, position: currentPosition.current };
      return false;
    },
    onMoveShouldSetPanResponderCapture: (_, { dx, dy }) =>
      canDrag.current && !busy.current && Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy),
    onPanResponderMove: event => {
      const { x, position: start } = dragStart.current;
      if (!busy.current && glassWidth.current > 0) {
        moveClaw(start + (event.nativeEvent.pageX - x) / (glassWidth.current * railSpan));
      }
    },
  }), [moveClaw]);

  useEffect(() => { canDrag.current = canAim; }, [canAim]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      sweep.stopAnimation();
    };
  }, [sweep]);

  async function trade() {
    if (busy.current || !canTrade) return;
    busy.current = true;
    setTrading(true);
    setMessage('');
    setTradeNotice('');
    const status = await buyClawGrab();
    if (!mounted.current) return;
    busy.current = false;
    setTrading(false);
    if (status === 'saved') setTradeNotice('One grab added. Move the claw and tap Grab Toy.');
    else if (status === 'failed') setTradeNotice('Couldn’t save the trade. Try again.');
  }

  async function grab() {
    if (busy.current || !canGrab) return;
    busy.current = true;
    setMessage('');
    setTradeNotice('');
    sweep.setValue(0);
    setPicking({ owned: claw.toys });
    const result = await grabClawToy();
    if (!mounted.current) return;

    function finish() {
      if (!mounted.current) return;
      setPicking(null);
      busy.current = false;
      if (result.status === 'saved') setMessage(`You grabbed ${clawToys[result.toy].name}!`);
      else setMessage(result.status === 'failed' ? 'Couldn’t save your toy. Try grabbing again.' : 'No grabs are available right now.');
      sweep.setValue(0);
    }

    if (result.status !== 'saved' || await AccessibilityInfo.isReduceMotionEnabled().catch(() => true)) {
      finish();
      return;
    }
    if (!mounted.current) return;

    setPicking({ owned: claw.toys, toy: result.toy });
    Animated.timing(sweep, {
      toValue: 1, duration: 1500, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web',
    }).start(finish);
  }

  let status = `${remaining} more correct in a row for a grab.`;
  if (claw.grabs > 0) status = `${claw.grabs} ${claw.grabs === 1 ? 'grab' : 'grabs'} ready`;
  if (available.length === 0) status = 'You collected every toy!';
  if (!ready) status = 'Loading your progress…';
  if (picking) status = 'Grabbing a mystery toy…';

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: playground ? 6 : top + 12, paddingBottom: bottom + 24 }]}
    >
      <View style={styles.headingRow}>
        <ScreenTitle style={styles.title}>Claw Machine</ScreenTitle>
        <View style={styles.wallet}>
          <FontAwesome name="ticket" color="#92400E" size={15} aria-hidden />
          <Text style={styles.walletText} accessibilityLiveRegion="polite">
            {ready ? `${tokens.toLocaleString()} ${tokens === 1 ? 'token' : 'tokens'}` : 'Loading…'}
          </Text>
        </View>
      </View>
      <Text style={styles.instructions}>
        Get {clawGoal} new riddles right in a row to earn a grab. A wrong guess or reveal on a new riddle resets the count.
      </Text>
      {available.length > 0 && (
        <View style={styles.trade}>
          <Pressable
            accessibilityRole="button" disabled={!canTrade}
            style={[styles.tradeButton, !canTrade && styles.tradeDisabled]}
            onPress={() => { void trade(); }}
          >
            <Text style={[styles.tradeText, !canTrade && styles.tradeTextDisabled]}>
              {trading ? 'Trading…' : `Trade ${clawGrabCost} Tokens for 1 Grab`}
            </Text>
          </Pressable>
          {ready && !hasMoreToBuy && (
            <Text style={styles.instructions}>You have enough grabs for every remaining toy.</Text>
          )}
          {ready && hasMoreToBuy && tokens < clawGrabCost && (
            <Text style={styles.instructions}>
              {clawGrabCost - tokens} more {clawGrabCost - tokens === 1 ? 'token' : 'tokens'} needed.
            </Text>
          )}
          {!!tradeNotice && <Text style={styles.notice} accessibilityLiveRegion="polite">{tradeNotice}</Text>}
        </View>
      )}
      <View style={styles.cabinet}>
        <View style={styles.marquee}>
          <Text style={styles.status} accessibilityLiveRegion="polite">{status}</Text>
        </View>
        <Text style={styles.howTo}>Drag the claw or use the arrows. Every grab wins a random toy you still need.</Text>
        <View
          {...pan.panHandlers}
          onLayout={event => { glassWidth.current = event.nativeEvent.layout.width; }}
          style={styles.glass}
        >
          <View pointerEvents="none" style={styles.glare} />
          <View pointerEvents="none" style={styles.rail} />
          <View pointerEvents="none" style={styles.shelf} />
          <View pointerEvents="none" aria-hidden style={styles.tray}>
            {stock.map(id => (
              <View key={id} style={[styles.slot, { backgroundColor: clawToys[id].color }]}>
                <Text style={styles.miniToy}>{clawToys[id].emoji}</Text>
              </View>
            ))}
          </View>
          {stock.length > 0 && (
            <View
              pointerEvents="none" accessible accessibilityRole="image" accessibilityLabel="Claw grabber"
              style={[styles.carriage, { left: `${(railInset + position * railSpan) * 100}%` }]}
            >
              <Animated.View style={[styles.claw, { transform: [{ translateY: travel }] }]}>
                <View style={styles.cable} />
                <View style={styles.joint} />
                <View style={styles.jaws}>
                  <Animated.View style={[styles.finger, styles.leftFinger, { transform: [{ rotate: jaw }] }]} />
                  <Animated.View style={[styles.finger, styles.rightFinger, { transform: [{ rotate: otherJaw }] }]} />
                </View>
                {picking?.toy && (
                  <Animated.View style={[styles.carried, { opacity: carried, backgroundColor: clawToys[picking.toy].color }]}>
                    <Text style={styles.miniToy}>{clawToys[picking.toy].emoji}</Text>
                  </Animated.View>
                )}
              </Animated.View>
            </View>
          )}
        </View>
        <View style={styles.controls}>
          <Pressable
            accessibilityRole="button" accessibilityLabel="Move claw left"
            disabled={!canAim || position === 0} onPress={() => moveClaw(currentPosition.current - arrowStep)}
            style={[styles.arrow, (!canAim || position === 0) && styles.disabled]}
          >
            <FontAwesome name="chevron-left" size={16} color="#FFFFFF" aria-hidden />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={!canGrab} onPress={() => { void grab(); }}
            style={[styles.grabButton, !canGrab && styles.disabled]}
          >
            <Text style={styles.grabText}>{picking ? 'Grabbing…' : 'Grab Toy'}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button" accessibilityLabel="Move claw right"
            disabled={!canAim || position === 1} onPress={() => moveClaw(currentPosition.current + arrowStep)}
            style={[styles.arrow, (!canAim || position === 1) && styles.disabled]}
          >
            <FontAwesome name="chevron-right" size={16} color="#FFFFFF" aria-hidden />
          </Pressable>
        </View>
      </View>
      {!!message && <Text style={styles.notice} accessibilityLiveRegion="polite">{message}</Text>}
      {visibleToys.length > 0 && (
        <View style={styles.collection}>
          <View style={styles.headingRow}>
            <Text accessibilityRole="header" style={styles.collectionTitle}>Your Hint Toys</Text>
            <Text style={styles.collectionCount}>{visibleToys.length} of {clawToyIds.length}</Text>
          </View>
          <Text style={styles.instructions}>Choose a toy to put it beside the hint button. Tap the same toy here to put it away.</Text>
          <View style={styles.toys}>
            {visibleToys.map(id => (
              <Pressable
                key={id} accessibilityRole="button" accessibilityLabel={`${claw.helper === id ? 'Put away' : 'Use'} ${clawToys[id].name}`}
                disabled={!!picking}
                style={[styles.toyTile, claw.helper === id && styles.toySelected]}
                onPress={() => { void equipClawToy(id); }}
              >
                <Text aria-hidden style={styles.collectionToy}>{clawToys[id].emoji}</Text>
                <Text style={styles.toyName}>{clawToys[id].name}</Text>
                {claw.helper === id && <Text style={styles.helperStatus}>Hint helper</Text>}
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  badgeWrap: { alignSelf: 'center', width: '100%', maxWidth: 600, paddingHorizontal: 20 },
  badge: {
    minHeight: 44,
    paddingHorizontal: 16, marginBottom: 4, borderRadius: 14,
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 4,
    backgroundColor: '#D1FAE5',
  },
  badgeCount: { color: '#064E3B', fontSize: 14, fontWeight: '800' },
  badgeLink: { color: '#065F46', fontSize: 13, fontWeight: '800' },
  screen: { flex: 1, backgroundColor: '#F8F7FF' },
  content: { width: '100%', maxWidth: 660, alignSelf: 'center', paddingHorizontal: 16, gap: 10 },
  headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { flexShrink: 1 },
  wallet: {
    flexDirection: 'row', gap: 6, alignItems: 'center',
    backgroundColor: '#FEF3C7', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14,
  },
  walletText: { color: '#92400E', fontSize: 13, fontWeight: '800' },
  instructions: { color: '#4B5563', fontSize: 13, lineHeight: 19 },
  trade: { gap: 4 },
  tradeButton: {
    backgroundColor: '#6D28D9', borderRadius: 14, minHeight: 44,
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6,
  },
  tradeText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800', textAlign: 'center' },
  tradeDisabled: { backgroundColor: '#EDE9FE' },
  tradeTextDisabled: { color: '#5C517A' },
  cabinet: { borderWidth: 3, borderColor: '#5B43C2', borderRadius: 24, backgroundColor: '#241B57', padding: 9, gap: 8 },
  marquee: { backgroundColor: '#FFD1EA', minHeight: 42, justifyContent: 'center', borderRadius: 12, paddingHorizontal: 8 },
  status: { textAlign: 'center', color: '#4A1245', fontSize: 16, fontWeight: '800' },
  howTo: { color: '#F0E9FF', textAlign: 'center', fontSize: 13, lineHeight: 18, paddingHorizontal: 8 },
  glass: {
    height: 314, overflow: 'hidden', backgroundColor: '#DBF4FF', borderRadius: 12, borderWidth: 2, borderColor: '#9CF0FF',
    ...Platform.select({ web: { touchAction: 'pan-y' } }),
  },
  glare: {
    position: 'absolute', top: -58, left: '20%', width: 38, height: 405,
    backgroundColor: '#EFFBFF', transform: [{ rotate: '33deg' }],
  },
  rail: { position: 'absolute', top: 13, left: 10, right: 10, height: 10, zIndex: 1, borderRadius: 5, backgroundColor: '#4D5680' },
  shelf: { position: 'absolute', bottom: 0, height: 24, width: '100%', backgroundColor: '#86BCDF' },
  tray: {
    position: 'absolute', bottom: 13, left: 6, right: 6,
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4,
  },
  slot: { width: '23%', height: 56, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  miniToy: { fontSize: 35, lineHeight: 45, includeFontPadding: false },
  carriage: { position: 'absolute', top: 31, width: 60, marginLeft: -30, alignItems: 'center' },
  claw: { alignItems: 'center' },
  cable: { position: 'absolute', top: -237, width: 5, height: 242, borderRadius: 2, backgroundColor: '#4D5680' },
  joint: { width: 31, height: 14, borderRadius: 5, backgroundColor: '#5B21B6' },
  jaws: { flexDirection: 'row', gap: 6, zIndex: 1 },
  finger: { width: 12, height: 33, borderColor: '#6C76A2', borderBottomWidth: 5, transformOrigin: '50% 0%' },
  leftFinger: { borderLeftWidth: 5, borderBottomLeftRadius: 11 },
  rightFinger: { borderRightWidth: 5, borderBottomRightRadius: 11 },
  carried: {
    position: 'absolute', top: 29, width: 48, height: 48, borderRadius: 19,
    alignItems: 'center', justifyContent: 'center',
  },
  controls: { flexDirection: 'row', gap: 8 },
  arrow: { width: 52, minHeight: 50, borderRadius: 12, backgroundColor: '#4F46E5', justifyContent: 'center', alignItems: 'center' },
  grabButton: { flex: 1, minHeight: 50, justifyContent: 'center', alignItems: 'center', borderRadius: 12, backgroundColor: '#FDE68A' },
  grabText: { color: '#2E2148', fontSize: 15, fontWeight: '800' },
  disabled: { backgroundColor: '#A5A6C5' },
  notice: { color: '#065F46', fontWeight: '800', lineHeight: 20 },
  collection: { marginTop: 4, gap: 8 },
  collectionTitle: { color: '#1E1B4B', fontSize: 20, fontWeight: '800' },
  collectionCount: { color: '#5B21B6', fontSize: 13, fontWeight: '800' },
  toys: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  toyTile: {
    width: '30%', flexGrow: 1, minHeight: 86, padding: 6, alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 14, borderWidth: 2, borderColor: '#DDD6FE',
  },
  toySelected: { backgroundColor: '#EDE9FE', borderColor: '#7C3AED' },
  collectionToy: { fontSize: 27, lineHeight: 36 },
  toyName: { textAlign: 'center', color: '#1E1B4B', fontSize: 12, fontWeight: '800' },
  helperStatus: { color: '#5B21B6', fontWeight: '700', fontSize: 11, textAlign: 'center' },
});
