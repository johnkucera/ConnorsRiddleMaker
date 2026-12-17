import React, { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRewards } from '../hooks/useRewards';
import { activeStreak, claimableStreakTokens, streakFreezeCost, streakMilestones, streakTokenInterval } from '../utils/streaks';
import type { StreakRewardId } from '../utils/streaks';
import ScreenTitle from './ScreenTitle';

export function StreakBadge() {
  const { rewards } = useRewards();
  const [open, setOpen] = useState(false);
  const { streak } = rewards;
  const days = activeStreak(streak);
  const rewardReady = claimableStreakTokens(streak) > 0
    || streakMilestones.some(milestone => streak.best >= milestone.days && !streak.claimedDays.includes(milestone.days));

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${days}-day streak. ${rewardReady ? 'Claim a streak reward' : 'Open streak rewards'}`}
        onPress={() => setOpen(true)}
        style={styles.badge}
      >
        <Text style={styles.badgeEmoji} aria-hidden>🔥</Text>
        <Text style={styles.badgeDays}>{days}</Text>
        <Text style={styles.badgeLabel}>{rewardReady ? 'Claim reward ›' : 'day streak ›'}</Text>
      </Pressable>
      {open && <StreakPanel onClose={() => setOpen(false)} />}
    </>
  );
}

export function StreakFreezeCard() {
  const { rewards, ready, buyStreakFreeze } = useRewards();
  const [buying, setBuying] = useState(false);
  const disabled = !ready || buying || rewards.balance < streakFreezeCost;

  async function buy() {
    setBuying(true);
    try {
      await buyStreakFreeze();
    } finally {
      setBuying(false);
    }
  }

  return (
    <View style={styles.freezeCard}>
      <View style={styles.row}>
        <Text style={styles.cardTitle}>❄️ Streak Freeze</Text>
        <Text accessibilityLiveRegion="polite" style={styles.freezeCount}>{rewards.streak.freezes} saved</Text>
      </View>
      <Text style={styles.detail}>One freeze covers one missed day and is used automatically when you return.</Text>
      <View style={styles.row}>
        {ready && rewards.balance < streakFreezeCost && (
          <Text style={styles.detail}>{streakFreezeCost - rewards.balance} more points needed</Text>
        )}
        <Pressable
          accessibilityRole="button"
          disabled={disabled}
          style={[styles.action, disabled && styles.disabled]}
          onPress={() => { void buy(); }}
        >
          <Text style={styles.actionText}>Buy Freeze · {streakFreezeCost} pts</Text>
        </Pressable>
      </View>
    </View>
  );
}

function StreakPanel({ onClose }: { onClose: () => void }) {
  const { top, bottom } = useSafeAreaInsets();
  const { rewards, ready, saveFailed, claimStreakReward } = useRewards();
  const claiming = useRef(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const { streak } = rewards;
  const tokens = claimableStreakTokens(streak);

  async function claim(id: StreakRewardId, label: string) {
    if (claiming.current) return;
    claiming.current = true;
    setBusy(true);
    setNotice('');
    try {
      if (await claimStreakReward(id) === 'saved') setNotice(`Claimed ${label}!`);
    } finally {
      claiming.current = false;
      setBusy(false);
    }
  }

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: top + 12, paddingBottom: bottom + 24 }]}>
        <View style={styles.row}>
          <ScreenTitle style={styles.title}>Streak Rewards</ScreenTitle>
          <Pressable style={styles.close} accessibilityRole="button" onPress={onClose}>
            <Text style={styles.closeText}>Done</Text>
          </Pressable>
        </View>
        <Text style={styles.summary}>🔥 {activeStreak(streak)}-day streak · Best {streak.best} days · {rewards.balance.toLocaleString()} points</Text>
        <StreakFreezeCard />
        {saveFailed && <Text accessibilityRole="alert" style={styles.error}>Couldn’t save your changes. Try again.</Text>}
        {!!notice && <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text>}

        <Text accessibilityRole="header" style={styles.heading}>Milestone Rewards</Text>
        <Text style={styles.detail}>Play on different days to build your streak. Each milestone pays once.</Text>
        {streakMilestones.map(({ days, kind, amount }) => {
          const claimed = streak.claimedDays.includes(days);
          const available = ready && streak.best >= days && !claimed;
          const label = kind === 'freeze' ? '1 streak freeze' : `${amount} points`;
          return (
            <View key={days} style={[styles.reward, styles.row]}>
              <View style={styles.rewardCopy}>
                <Text style={styles.cardTitle}>Day {days}</Text>
                <Text style={styles.detail}>{label}</Text>
              </View>
              {available ? (
                <Pressable
                  accessibilityRole="button" accessibilityLabel={`Claim day ${days} reward`}
                  disabled={busy} style={[styles.action, busy && styles.disabled]}
                  onPress={() => { void claim(days, label); }}
                >
                  <Text style={styles.actionText}>Claim</Text>
                </Pressable>
              ) : <Text style={styles.status}>{claimed ? 'Claimed' : 'Locked'}</Text>}
            </View>
          );
        })}
        <View style={[styles.reward, styles.row]}>
          <View style={styles.rewardCopy}>
            <Text style={styles.cardTitle}>Every {streakTokenInterval} days</Text>
            <Text style={styles.detail}>1 token · Next at day {(Math.floor(streak.best / streakTokenInterval) + 1) * streakTokenInterval}</Text>
          </View>
          {ready && tokens > 0 ? (
            <Pressable
              accessibilityRole="button" disabled={busy} style={[styles.action, busy && styles.disabled]}
              onPress={() => { void claim('tokens', `${tokens} ${tokens === 1 ? 'token' : 'tokens'}`); }}
            >
              <Text style={styles.actionText}>Claim {tokens} {tokens === 1 ? 'Token' : 'Tokens'}</Text>
            </Pressable>
          ) : <Text style={styles.status}>{streak.claimedTokenMilestones ? 'In progress' : 'Locked'}</Text>}
        </View>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', backgroundColor: '#FEF3C7', borderRadius: 16, padding: 10, minWidth: 76 },
  badgeEmoji: { fontSize: 24 },
  badgeDays: { fontSize: 24, fontWeight: '800', color: '#92400E' },
  badgeLabel: { fontSize: 11, fontWeight: '800', color: '#92400E' },
  screen: { flex: 1, backgroundColor: '#F8F7FF' },
  content: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 20, gap: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flexShrink: 1 },
  close: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  closeText: { color: '#6D28D9', fontWeight: '800', fontSize: 15 },
  summary: { color: '#92400E', fontWeight: '700', fontSize: 14 },
  freezeCard: { backgroundColor: '#E0F2FE', padding: 14, borderRadius: 18, gap: 8 },
  freezeCount: { color: '#075985', fontWeight: '800', fontSize: 13 },
  cardTitle: { color: '#1E1B4B', fontWeight: '800', fontSize: 16 },
  detail: { color: '#4B5563', fontSize: 13, lineHeight: 19 },
  heading: { color: '#1E1B4B', fontSize: 20, fontWeight: '800', marginTop: 6 },
  reward: { backgroundColor: '#FFFFFF', padding: 12, borderRadius: 14, borderWidth: 1, borderColor: '#E9E5F5' },
  rewardCopy: { flex: 1, minWidth: 90 },
  status: { color: '#6B647A', fontSize: 13, fontWeight: '700' },
  action: { backgroundColor: '#6D28D9', borderRadius: 14, minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  disabled: { backgroundColor: '#6B647A' },
  actionText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  notice: { color: '#166534', fontSize: 14, fontWeight: '700' },
  error: { color: '#9F1239', fontSize: 14 },
});
