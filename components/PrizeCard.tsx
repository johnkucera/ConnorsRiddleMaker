import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { companions, isCompanion, prizes } from '../constants/Rewards';
import type { PrizeId, ShopPrize } from '../constants/Rewards';
import { useRewards } from '../hooks/useRewards';
import PrizeCompanion from './PrizeCompanion';

export default function PrizeCard({ id }: { id: PrizeId }) {
  const { rewards, ready, equipPrize } = useRewards();
  const prize: ShopPrize = prizes[id];
  const equipped = rewards.active === id || rewards.companion === id;
  const owned = rewards.owned.includes(id);
  const balance = prize.currency === 'tokens' ? rewards.tokens : rewards.balance;
  const currency = prize.currency === 'tokens' ? 'tokens' : 'pts';
  const affordable = balance >= prize.cost;
  const disabled = !ready || (!affordable && !owned);
  const action = owned ? 'Equip' : `Unlock · ${prize.cost.toLocaleString()} ${currency}`;
  const missing = prize.cost - balance;

  return (
    <View style={[styles.prize, equipped && styles.equippedPrize]}>
      <View style={styles.prizeHeader}>
        {isCompanion(id) ? (
          <PrizeCompanion companion={companions[id]} preview />
        ) : (
          <View style={[styles.preview, { backgroundColor: prize.background, borderColor: prize.accent ?? '#7C3AED' }]}>
            <Text style={styles.previewEmoji} aria-hidden>{prize.emoji}</Text>
          </View>
        )}
        <View style={styles.details}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{prize.name}</Text>
            {prize.rare && <Text style={styles.rare}>Rare</Text>}
          </View>
          <Text style={styles.description}>{prize.description}</Text>
        </View>
      </View>
      <View style={styles.prizeFooter}>
        {ready && !owned && !affordable && (
          <Text style={styles.cost}>
            {missing.toLocaleString()} more {prize.currency === 'tokens' ? (missing === 1 ? 'token' : 'tokens') : 'points'} needed
          </Text>
        )}
        {equipped ? (
          <Text style={styles.equippedLabel}>Equipped</Text>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${action} ${prize.name}`}
            disabled={disabled}
            onPress={() => { void equipPrize(id); }}
            style={[styles.action, disabled && styles.disabledAction]}
          >
            <Text style={[styles.actionText, disabled && styles.disabledText]}>{action}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  prize: {
    gap: 10, backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#E9E5F5', borderRadius: 18, padding: 12,
  },
  equippedPrize: { borderColor: '#A78BFA' },
  prizeHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  prizeFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 10 },
  preview: { width: 52, height: 52, borderWidth: 2, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  previewEmoji: { fontSize: 26 },
  details: { flex: 1, gap: 4 },
  nameRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  name: { color: '#1E1B4B', fontWeight: '800', fontSize: 16 },
  rare: { color: '#92400E', backgroundColor: '#FEF3C7', borderRadius: 8, fontSize: 11, fontWeight: '800', paddingHorizontal: 6, paddingVertical: 2 },
  description: { color: '#4B5563', fontSize: 13 },
  cost: { color: '#4B5563', fontSize: 12 },
  equippedLabel: { color: '#5B21B6', fontWeight: '800', fontSize: 13, paddingHorizontal: 10 },
  action: { minHeight: 44, justifyContent: 'center', backgroundColor: '#7C3AED', borderRadius: 14, paddingHorizontal: 10 },
  disabledAction: { backgroundColor: '#F3F0FB' },
  actionText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  disabledText: { color: '#6B647A' },
});
