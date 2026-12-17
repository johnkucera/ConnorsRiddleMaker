import React, { useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenTitle from '../components/ScreenTitle';
import { ClawMachine } from '../components/ClawMachine';
import { RewardsProvider, useRewards } from '../hooks/useRewards';
import ShopScreen from './(tabs)/shop';
import TokensScreen from './(tabs)/tokens';

const sections = [
  { id: 'shop', label: 'Test Shop' },
  { id: 'wheel', label: 'Test Wheel' },
  { id: 'claw', label: 'Test Claw' },
] as const;

function Playground() {
  const { top, bottom } = useSafeAreaInsets();
  const { rewards, ready, resetPlayground } = useRewards();
  const [section, setSection] = useState<(typeof sections)[number]['id']>('shop');
  const [resetting, setResetting] = useState(false);
  const [round, setRound] = useState(0);

  async function reset() {
    setResetting(true);
    if (await resetPlayground() === 'saved') setRound(value => value + 1);
    setResetting(false);
  }

  return (
    <View style={[styles.screen, { paddingTop: top + 12, paddingBottom: bottom }]}>
      <View style={styles.header}>
        <View style={styles.headingRow}>
          <ScreenTitle style={styles.title}>Testing Playground</ScreenTitle>
          <Link href="/" style={styles.exit}>Exit</Link>
        </View>
        <View style={styles.headingRow}>
          <Text accessibilityLiveRegion="polite" style={styles.balance}>
            {ready ? `${rewards.tokens.toLocaleString()} tokens · ${rewards.balance.toLocaleString()} points` : 'Loading test balance…'}
          </Text>
          <Pressable
            accessibilityRole="button"
            disabled={!ready || resetting}
            style={styles.reset}
            onPress={() => { void reset(); }}
          >
            <Text style={styles.resetText}>{resetting ? 'Resetting…' : 'Reset Test Balance'}</Text>
          </Pressable>
        </View>
        <Text style={styles.description}>Reset clears test prizes and restores 10 tokens, 3,000 points, and one claw grab.</Text>
        <View style={styles.sections}>
          {sections.map(item => {
            const selected = section === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => setSection(item.id)}
                style={[styles.section, selected && styles.activeSection]}
              >
                <Text style={[styles.sectionText, selected && styles.activeText]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      {section === 'shop' && <ShopScreen key={round} />}
      {section === 'wheel' && <TokensScreen key={round} />}
      {section === 'claw' && <ClawMachine key={round} />}
    </View>
  );
}

export default function PlaygroundScreen() {
  return (
    <RewardsProvider playground>
      <Playground />
    </RewardsProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8F7FF' },
  header: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 8, gap: 6 },
  headingRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { flexShrink: 1 },
  exit: { color: '#6D28D9', fontSize: 14, fontWeight: '800', paddingVertical: 12 },
  balance: { color: '#92400E', backgroundColor: '#FEF3C7', borderRadius: 13, fontWeight: '800', paddingHorizontal: 10, paddingVertical: 7 },
  reset: { minHeight: 44, justifyContent: 'center' },
  resetText: { color: '#6D28D9', fontSize: 13, fontWeight: '800' },
  description: { color: '#4B5563', fontSize: 13, lineHeight: 19 },
  sections: { flexDirection: 'row', gap: 8, marginTop: 4 },
  section: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#EDE9FE' },
  activeSection: { backgroundColor: '#6D28D9' },
  sectionText: { color: '#4C1D95', fontWeight: '800' },
  activeText: { color: '#FFFFFF' },
});
