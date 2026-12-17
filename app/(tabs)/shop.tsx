import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import PrizeCard from '../../components/PrizeCard';
import RiddleKeychain from '../../components/RiddleKeychain';
import ScreenTitle from '../../components/ScreenTitle';
import { StreakFreezeCard } from '../../components/StreakRewards';
import { companionIds, companions, decorationIds, riddlePoints, tokenPrizeIds } from '../../constants/Rewards';
import { useRewards } from '../../hooks/useRewards';

const sections = [
  {
    title: 'Companions',
    ids: companionIds.filter(id => !tokenPrizeIds.includes(id)).sort((a, b) => companions[a].cost - companions[b].cost),
  },
  { title: 'Card styles', ids: decorationIds.filter(id => !tokenPrizeIds.includes(id)) },
];

export default function ShopScreen() {
  const { top } = useSafeAreaInsets();
  const { rewards, ready, saveFailed, playground, hideCompanion } = useRewards();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: playground ? 12 : top + 12 }]}>
      <View style={styles.header}>
        <ScreenTitle style={styles.title}>Prize Shop</ScreenTitle>
        <View style={styles.balance}>
          <FontAwesome name="star" size={15} color="#92400E" aria-hidden />
          <Text accessibilityLiveRegion="polite" style={styles.balanceText}>
            {ready ? `${rewards.balance.toLocaleString()} points` : 'Loading points…'}
          </Text>
        </View>
      </View>
      <Text style={styles.instructions}>Solve a riddle before revealing its answer to earn points once.</Text>
      <View style={styles.rates}>
        <Text style={styles.rate}>Easy +{riddlePoints.easy}</Text>
        <Text style={styles.rate}>Medium +{riddlePoints.medium}</Text>
        <Text style={styles.rate}>Tricky +{riddlePoints.tricky}</Text>
      </View>
      {saveFailed && (
        <Text accessibilityRole="alert" style={styles.error}>Your changes couldn’t be saved. Try again.</Text>
      )}
      <View style={styles.section}><StreakFreezeCard /></View>

      {sections.map(({ title, ids }) => (
        <View key={title} style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
            {title === 'Companions' && rewards.companion && (
              <Pressable accessibilityRole="button" style={styles.hideButton} onPress={() => { void hideCompanion(); }}>
                <Text style={styles.hideLabel}>Hide companion</Text>
              </Pressable>
            )}
          </View>
          {title === 'Companions' && <Text style={styles.companionHelp}>Tap a charm to see it move and hear its sound.</Text>}
          {title === 'Companions' && playground && rewards.companion && (
            <View style={styles.testKeychain}>
              <Text style={styles.sectionTitle}>Try your keychain</Text>
              <RiddleKeychain key={rewards.companion} companion={companions[rewards.companion]} />
            </View>
          )}
          {ids.map(id => <PrizeCard key={id} id={id} />)}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8F7FF' },
  content: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 24 },
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flexShrink: 1 },
  balance: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#FEF3C7', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8,
  },
  balanceText: { color: '#92400E', fontWeight: '800', fontSize: 14 },
  instructions: { color: '#4B5563', fontSize: 14, marginTop: 10 },
  rates: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, marginBottom: 16 },
  rate: {
    backgroundColor: '#EDE9FE', color: '#5B21B6', fontWeight: '700', fontSize: 13,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12,
  },
  section: { gap: 10, marginBottom: 20 },
  sectionHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { color: '#1E1B4B', fontSize: 20, fontWeight: '800' },
  companionHelp: { color: '#4B5563', fontSize: 13 },
  testKeychain: { padding: 12, gap: 12, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#E9E5F5' },
  hideButton: { minHeight: 44, justifyContent: 'center' },
  hideLabel: { color: '#6B21A8', fontSize: 13, fontWeight: '700' },
  error: { color: '#9F1239', fontSize: 14, marginBottom: 10 },
});
