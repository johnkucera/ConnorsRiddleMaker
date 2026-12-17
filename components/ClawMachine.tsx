import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Link } from 'expo-router';
import { clawGoal, clawGrabCost, clawToyIds, clawToys } from '../constants/ClawToys';
import type { ClawToyId } from '../constants/ClawToys';
import { useRewards } from '../hooks/useRewards';
import ScreenTitle from './ScreenTitle';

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
  const [lane, setLane] = useState(1);
  const [picking, setPicking] = useState<{ id: ClawToyId; tray: ClawToyId[]; lane: number } | null>(null);
  const [message, setMessage] = useState('');
  const [trading, setTrading] = useState(false);
  const [tradeNotice, setTradeNotice] = useState('');
  const busy = useRef(false);
  const mounted = useRef(true);
  const sweep = useRef(new Animated.Value(0)).current;
  const available = clawToyIds.filter(id => !claw.toys.includes(id));
  const tray = picking?.tray ?? available.slice(0, 3);
  const targetLane = picking?.lane ?? Math.max(0, Math.min(lane, tray.length - 1));
  const target = tray[targetLane];
  const remaining = clawGoal - (claw.correctInRow % clawGoal);
  const canGrab = ready && !picking && !trading && claw.grabs > 0 && !!target;
  const hasMoreToBuy = claw.grabs < available.length;
  const canTrade = ready && !trading && !picking && hasMoreToBuy && tokens >= clawGrabCost;
  const travel = sweep.interpolate({ inputRange: [0, 0.44, 0.56, 1], outputRange: [0, 98, 98, 0] });
  const jaw = sweep.interpolate({ inputRange: [0, 0.44, 0.56, 1], outputRange: ['20deg', '20deg', '4deg', '4deg'] });
  const otherJaw = sweep.interpolate({ inputRange: [0, 0.44, 0.56, 1], outputRange: ['-20deg', '-20deg', '-4deg', '-4deg'] });
  const carried = sweep.interpolate({ inputRange: [0, 0.55, 0.56, 1], outputRange: [0, 0, 1, 1] });
  const onShelf = sweep.interpolate({ inputRange: [0, 0.55, 0.56, 1], outputRange: [1, 1, 0, 0] });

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
    setTradeNotice('');
    const status = await buyClawGrab();
    if (!mounted.current) return;
    busy.current = false;
    setTrading(false);
    if (status === 'saved') setTradeNotice('One grab added. Aim the claw at a toy and tap Grab Toy.');
    else if (status === 'failed') setTradeNotice('Couldn’t save the trade. Try again.');
  }

  async function grab() {
    if (busy.current || !canGrab || !target) return;
    busy.current = true;
    setMessage('');
    setTradeNotice('');
    sweep.setValue(0);
    setPicking({ id: target, tray, lane: targetLane });
    const status = await grabClawToy(target);
    if (!mounted.current) return;

    function finish() {
      if (!mounted.current) return;
      setPicking(null);
      busy.current = false;
      if (status === 'saved') setMessage(`You grabbed ${clawToys[target].name}! Tap your new toy for hints on riddles.`);
      else setMessage(status === 'failed' ? 'Couldn’t save your toy. Try grabbing again.' : 'That toy is no longer available.');
      sweep.setValue(0);
    }

    if (status !== 'saved' || await AccessibilityInfo.isReduceMotionEnabled().catch(() => true)) {
      finish();
      return;
    }
    if (!mounted.current) return;

    Animated.timing(sweep, {
      toValue: 1, duration: 1300, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web',
    }).start(finish);
  }

  let status = `${remaining} more correct in a row for a grab.`;
  if (claw.grabs > 0) status = `${claw.grabs} ${claw.grabs === 1 ? 'grab' : 'grabs'} ready`;
  if (available.length === 0) status = 'You collected every toy!';
  if (!ready) status = 'Loading your progress…';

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
        <View style={styles.glass}>
          <View pointerEvents="none" style={styles.glare} />
          <View pointerEvents="none" style={styles.rail} />
          <View style={styles.shelf} />
          <View style={styles.tray}>
            {tray.map((id, index) => (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityLabel={`${index === targetLane ? 'Claw aimed at' : 'Aim at'} ${clawToys[id].name}`}
                disabled={!canGrab}
                onPress={() => setLane(index)}
                style={[styles.slot, { backgroundColor: clawToys[id].color }, index === targetLane && styles.activeSlot]}
              >
                <Animated.Text aria-hidden style={[styles.miniToy, picking?.id === id && { opacity: onShelf }]}>
                  {clawToys[id].emoji}
                </Animated.Text>
              </Pressable>
            ))}
          </View>
          {target && (
            <View
              pointerEvents="none" aria-hidden
              style={[styles.carriage, { left: targetLane === 0 ? '0%' : targetLane === 1 ? '33.333%' : '66.666%' }]}
            >
              <Animated.View style={[styles.claw, { transform: [{ translateY: travel }] }]}>
                <View style={styles.cable} />
                <View style={styles.joint} />
                <View style={styles.jaws}>
                  <Animated.View style={[styles.finger, styles.leftFinger, { transform: [{ rotate: jaw }] }]} />
                  <Animated.View style={[styles.finger, styles.rightFinger, { transform: [{ rotate: otherJaw }] }]} />
                </View>
                {picking && (
                  <Animated.Text style={[styles.miniToy, styles.carried, { opacity: carried }]}>
                    {clawToys[picking.id].emoji}
                  </Animated.Text>
                )}
              </Animated.View>
            </View>
          )}
        </View>
        <View style={styles.controls}>
          <Pressable
            accessibilityRole="button" accessibilityLabel="Move claw left"
            disabled={!canGrab || targetLane === 0} onPress={() => setLane(targetLane - 1)}
            style={[styles.arrow, (!canGrab || targetLane === 0) && styles.disabled]}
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
            disabled={!canGrab || targetLane >= tray.length - 1} onPress={() => setLane(targetLane + 1)}
            style={[styles.arrow, (!canGrab || targetLane >= tray.length - 1) && styles.disabled]}
          >
            <FontAwesome name="chevron-right" size={16} color="#FFFFFF" aria-hidden />
          </Pressable>
        </View>
      </View>
      {!!message && <Text style={styles.notice} accessibilityLiveRegion="polite">{message}</Text>}
      {claw.toys.length > 0 && (
        <View style={styles.collection}>
          <Text accessibilityRole="header" style={styles.collectionTitle}>Your Hint Toys</Text>
          <Text style={styles.instructions}>Choose a toy to put it beside the hint button. Tap the same toy here to put it away.</Text>
          <View style={styles.toys}>
            {claw.toys.map(id => (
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
  content: { width: '100%', maxWidth: 540, alignSelf: 'center', paddingHorizontal: 20, gap: 10 },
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
  cabinet: { borderWidth: 3, borderColor: '#4338CA', borderRadius: 24, backgroundColor: '#312E81', padding: 9, gap: 7 },
  marquee: { backgroundColor: '#F4A8DA', minHeight: 40, justifyContent: 'center', borderRadius: 12, paddingHorizontal: 8 },
  status: { textAlign: 'center', color: '#4A1245', fontSize: 15, fontWeight: '800' },
  glass: { height: 204, overflow: 'hidden', backgroundColor: '#D9F7FF', borderRadius: 12, borderWidth: 2, borderColor: '#9CF0FF' },
  glare: {
    position: 'absolute', top: -48, left: '14%', width: 26, height: 285,
    backgroundColor: '#EFFBFF', transform: [{ rotate: '32deg' }],
  },
  rail: { position: 'absolute', top: 10, left: 8, right: 8, height: 8, borderRadius: 4, backgroundColor: '#64748B' },
  shelf: { position: 'absolute', bottom: 0, height: 22, width: '100%', backgroundColor: '#67B6DB' },
  tray: { position: 'absolute', bottom: 14, left: 0, right: 0, flexDirection: 'row' },
  slot: { width: '33.333%', height: 58, borderWidth: 2, borderColor: '#D9F7FF', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  activeSlot: { borderColor: '#4338CA' },
  miniToy: { fontSize: 32, lineHeight: 44, includeFontPadding: false },
  carriage: { position: 'absolute', top: 27, width: '33.333%', alignItems: 'center' },
  claw: { alignItems: 'center' },
  cable: { position: 'absolute', top: -120, width: 4, height: 124, borderRadius: 2, backgroundColor: '#475569' },
  joint: { width: 23, height: 11, borderRadius: 4, backgroundColor: '#4338CA' },
  jaws: { flexDirection: 'row', gap: 5 },
  finger: { width: 9, height: 23, borderColor: '#64748B', borderBottomWidth: 4, transformOrigin: '50% 0%' },
  leftFinger: { borderLeftWidth: 4, borderBottomLeftRadius: 9 },
  rightFinger: { borderRightWidth: 4, borderBottomRightRadius: 9 },
  carried: { position: 'absolute', top: 19 },
  controls: { flexDirection: 'row', gap: 8 },
  arrow: { width: 46, minHeight: 46, borderRadius: 12, backgroundColor: '#4F46E5', justifyContent: 'center', alignItems: 'center' },
  grabButton: { flex: 1, minHeight: 46, justifyContent: 'center', alignItems: 'center', borderRadius: 12, backgroundColor: '#FDE68A' },
  grabText: { color: '#2E2148', fontSize: 15, fontWeight: '800' },
  disabled: { backgroundColor: '#A5A6C5' },
  notice: { color: '#065F46', fontWeight: '800', lineHeight: 20 },
  collection: { marginTop: 4, gap: 8 },
  collectionTitle: { color: '#1E1B4B', fontSize: 20, fontWeight: '800' },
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
