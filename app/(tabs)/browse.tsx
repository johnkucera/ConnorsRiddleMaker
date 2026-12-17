import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import RiddleCard from '../../components/RiddleCard';
import RiddleNavigation from '../../components/RiddleNavigation';
import ScreenTitle from '../../components/ScreenTitle';
import { ClawBadge } from '../../components/ClawMachine';
import { useRiddles } from '../../hooks/useRiddles';
import { useFavorites } from '../../hooks/useFavorites';
import { useRewards } from '../../hooks/useRewards';
import { Category, Difficulty } from '../../constants/types';
import { categoryColors, categoryIcons } from '../../constants/Colors';

const DIFFICULTIES: (Difficulty | null)[] = [null, 'easy', 'medium', 'tricky'];
const DIFF_LABELS: Record<string, string> = {
  null: 'All',
  easy: 'Easy',
  medium: 'Medium',
  tricky: 'Tricky',
};
const DIFF_COLORS: Record<string, string> = {
  null: '#7C3AED',
  easy: '#22C55E',
  medium: '#F59E0B',
  tricky: '#EF4444',
};

export default function BrowseScreen() {
  const {
    riddles,
    categories,
    categoryFilter,
    setCategoryFilter,
    difficultyFilter,
    setDifficultyFilter,
  } = useRiddles();
  const { toggleFavorite, isFavorite } = useFavorites();
  const { advanceRiddle, recordToday } = useRewards();
  const { top } = useSafeAreaInsets();
  const cardScroll = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const currentRiddle = riddles[currentIndex];
  const canNavigate = riddles.length > 1;

  function moveRiddle(direction: -1 | 1) {
    recordToday();
    if (direction === 1 && currentRiddle) void advanceRiddle(currentRiddle.id);
    setCurrentIndex(index => (index + direction + riddles.length) % riddles.length);
    cardScroll.current?.scrollTo({ y: 0, animated: false });
  }

  function selectCategory(category: Category | null) {
    if (category === categoryFilter) return;
    setCategoryFilter(category);
    setCurrentIndex(0);
    cardScroll.current?.scrollTo({ y: 0, animated: false });
  }

  function selectDifficulty(difficulty: Difficulty | null) {
    if (difficulty === difficultyFilter) return;
    setDifficultyFilter(difficulty);
    setCurrentIndex(0);
    cardScroll.current?.scrollTo({ y: 0, animated: false });
  }

  return (
    <View style={[styles.container, { paddingTop: top + 12 }]}>
      <ScreenTitle style={styles.title}>Browse Riddles</ScreenTitle>

      {/* Category pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryScroll}
        contentContainerStyle={styles.pills}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="All categories"
          accessibilityState={{ selected: !categoryFilter }}
          style={[
            styles.pill,
            !categoryFilter && styles.pillActive,
          ]}
          onPress={() => selectCategory(null)}
        >
          <Text style={[styles.pillText, !categoryFilter && styles.pillTextActive]}>
            All
          </Text>
        </Pressable>
        {categories.map(cat => (
          <Pressable
            key={cat}
            accessibilityRole="button"
            accessibilityState={{ selected: categoryFilter === cat }}
            style={[
              styles.pill,
              categoryFilter === cat && {
                backgroundColor: categoryColors[cat],
                borderColor: categoryColors[cat],
              },
            ]}
            onPress={() => selectCategory(cat)}
          >
            <Text
              style={[
                styles.pillText,
                categoryFilter === cat && styles.pillTextActive,
              ]}
            >
              {categoryIcons[cat]} {cat}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Difficulty filter */}
      <View style={styles.diffRow}>
        {DIFFICULTIES.map(d => {
          const key = String(d);
          const active = difficultyFilter === d;
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={d === null ? 'All difficulties' : DIFF_LABELS[key]}
              accessibilityState={{ selected: active }}
              style={[
                styles.diffPill,
                active && { backgroundColor: DIFF_COLORS[key], borderColor: DIFF_COLORS[key] },
              ]}
              onPress={() => selectDifficulty(d)}
            >
              <Text style={[styles.diffText, active && { color: '#FFF' }]}>
                {DIFF_LABELS[key]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Riddle */}
      <ScrollView
        ref={cardScroll}
        style={styles.cardScroll}
        contentContainerStyle={styles.cardArea}
        keyboardShouldPersistTaps="handled"
      >
        <ClawBadge />
        {currentRiddle ? (
          <RiddleCard
            key={currentRiddle.id}
            riddle={currentRiddle}
            onFavorite={() => toggleFavorite(currentRiddle.id)}
            isFavorite={isFavorite(currentRiddle.id)}
            onReveal={recordToday}
          />
        ) : (
          <Text style={styles.emptyText}>No riddles match these filters.</Text>
        )}

        {currentRiddle && (
          <RiddleNavigation
            nextLabel="Next Riddle →"
            onPrevious={canNavigate ? () => moveRiddle(-1) : undefined}
            onNext={canNavigate ? () => moveRiddle(1) : undefined}
            position={currentIndex + 1}
            total={riddles.length}
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F7FF' },
  title: {
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  categoryScroll: { flexGrow: 0, flexShrink: 0 },
  pills: {
    paddingHorizontal: 16,
    gap: 8,
    paddingBottom: 4,
  },
  pill: {
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: '#FFF',
  },
  pillActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    textTransform: 'capitalize',
  },
  pillTextActive: { color: '#FFF' },
  diffRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 8,
  },
  diffPill: {
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: '#FFF',
  },
  diffText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
  },
  cardScroll: { flex: 1 },
  cardArea: { paddingBottom: 16, alignItems: 'center' },
  emptyText: { color: '#6B7280', margin: 16, textAlign: 'center' },
});
