import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import RiddleCard from '../../components/RiddleCard';
import RiddleNavigation from '../../components/RiddleNavigation';
import ScreenTitle from '../../components/ScreenTitle';
import { StreakBadge } from '../../components/StreakRewards';
import { ClawBadge } from '../../components/ClawMachine';
import { useRiddles } from '../../hooks/useRiddles';
import { useFavorites } from '../../hooks/useFavorites';
import { useRewards } from '../../hooks/useRewards';
import { Riddle } from '../../constants/types';

export default function HomeScreen() {
  const { getDailyRiddle, getRandomRiddle, totalCount } = useRiddles();
  const { toggleFavorite, isFavorite } = useFavorites();
  const { advanceRiddle, recordToday } = useRewards();
  const { top } = useSafeAreaInsets();

  const [history, setHistory] = useState<Riddle[]>([]);
  const [historyIndex, setHistoryIndex] = useState(0);

  useEffect(() => {
    setHistory([getDailyRiddle()]);
  }, [getDailyRiddle]);

  const currentRiddle = history[historyIndex];
  const canGoBack = historyIndex > 0;
  const position = (historyIndex % totalCount) + 1;

  const nextRiddle = useCallback(() => {
    if (!currentRiddle) return;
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
  }, [advanceRiddle, currentRiddle, getRandomRiddle, history, historyIndex, position, recordToday, totalCount]);

  const prevRiddle = useCallback(() => {
    if (canGoBack) setHistoryIndex(i => i - 1);
  }, [canGoBack]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={[styles.header, { paddingTop: top + 12 }]}>
        <ScreenTitle style={styles.title}>Connor's{'\n'}Riddle Maker</ScreenTitle>
        <StreakBadge />
      </View>

      <ClawBadge />
      {currentRiddle ? (
        <>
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
        </>
      ) : (
        <View style={styles.loading}>
          <Text style={styles.loadingText}>Loading today’s riddle…</Text>
        </View>
      )}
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
  loading: { minHeight: 240, alignItems: 'center', justifyContent: 'center' },
  loadingText: { color: '#4B5563', fontSize: 14 },
});
