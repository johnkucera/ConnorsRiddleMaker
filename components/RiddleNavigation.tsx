import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface Props {
  nextLabel: string;
  onNext: () => void;
  onPrevious?: () => void;
  horizontal?: boolean;
}

export default function RiddleNavigation({ nextLabel, onNext, onPrevious, horizontal }: Props) {
  const next = (
    <Pressable accessibilityRole="button" style={styles.next} onPress={onNext}>
      <Text style={styles.nextText}>{nextLabel}</Text>
    </Pressable>
  );
  const previous = (
    <Pressable
      accessibilityRole="button"
      aria-hidden={!onPrevious}
      disabled={!onPrevious}
      style={[styles.previous, !onPrevious && styles.hidden]}
      onPress={onPrevious}
    >
      <Text style={styles.previousText}>← Previous Riddle</Text>
    </Pressable>
  );

  return (
    <View style={horizontal ? styles.row : styles.column}>
      {horizontal ? previous : next}
      {horizontal ? next : previous}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingHorizontal: 12,
  },
  column: { alignItems: 'center', gap: 14, marginTop: 20 },
  next: {
    backgroundColor: '#7C3AED',
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 12,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  nextText: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  previous: {
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  previousText: { color: '#6B7280', fontSize: 14, fontWeight: '600' },
  hidden: { opacity: 0 },
});
