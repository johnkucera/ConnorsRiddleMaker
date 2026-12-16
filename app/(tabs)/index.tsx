import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import RiddleCard from '../../components/RiddleCard';
import RiddleNavigation from '../../components/RiddleNavigation';
import ScreenTitle from '../../components/ScreenTitle';
import { useRiddles } from '../../hooks/useRiddles';
import { useFavorites } from '../../hooks/useFavorites';
import { useStreak } from '../../hooks/useStreak';
import { useRewards } from '../../hooks/useRewards';
import { Riddle } from '../../constants/types';

export default function HomeScreen() {
  const { getDailyRiddle, getRandomRiddle, totalCount } = useRiddles();
  const { toggleFavorite, isFavorite } = useFavorites();
  const { streak, recordToday } = useStreak();
  const { advanceRiddle } = useRewards();
  const { top } = useSafeAreaInsets();

  const dailyRiddle = getDailyRiddle();
  const [history, setHistory] = useState<Riddle[]>([dailyRiddle]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const currentRiddle = history[historyIndex];
  const canGoBack = historyIndex > 0;
  const position = (historyIndex % totalCount) + 1;

  const nextRiddle = useCallback(() => {
    recordToday();
    void advanceRiddle(currentRiddle.id);
    const roundStart = historyIndex + 1 - position;
    const round = history.slice(roundStart, roundStart + totalCount);
    let next: Riddle;
    if (position === totalCount) {
      next = getRandomRiddle([currentRiddle.id]);
    } else if (round.length === totalCount) {
      next = history[historyIndex + 1];
    } else {
      next = getRandomRiddle(round.map(riddle => riddle.id));
    }

    // If we're in the middle of history, truncate forward and add new
    const newHistory = [...history.slice(0, historyIndex + 1), next];
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [advanceRiddle, currentRiddle.id, getRandomRiddle, history, historyIndex, position, recordToday, totalCount]);

  const prevRiddle = useCallback(() => {
    if (canGoBack) setHistoryIndex(i => i - 1);
  }, [canGoBack]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={[styles.header, { paddingTop: top + 12 }]}>
        <ScreenTitle style={styles.title}>Connor's{'\n'}Riddle Maker</ScreenTitle>
        <View style={styles.streakBox}>
          <Text style={styles.streakEmoji}>🔥</Text>
          <Text style={styles.streakNum}>{streak}</Text>
          <Text style={styles.streakLabel}>day streak</Text>
        </View>
      </View>

      <RiddleCard
        key={currentRiddle.id}
        riddle={currentRiddle}
        onFavorite={() => toggleFavorite(currentRiddle.id)}
        isFavorite={isFavorite(currentRiddle.id)}
        onReveal={recordToday}
      />

      <RiddleNavigation
        nextLabel="Next Riddle 🎲"
        onNext={nextRiddle}
        onPrevious={canGoBack ? prevRiddle : undefined}
        position={position}
        total={totalCount}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F7FF' },
  content: { paddingBottom: 40 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  title: { flexShrink: 1 },
  streakBox: {
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderRadius: 16,
    padding: 12,
    minWidth: 70,
  },
  streakEmoji: { fontSize: 24 },
  streakNum: { fontSize: 24, fontWeight: '800', color: '#92400E' },
  streakLabel: { fontSize: 10, color: '#92400E', fontWeight: '600' },
});
