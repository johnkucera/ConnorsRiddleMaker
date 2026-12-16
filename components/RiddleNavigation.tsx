import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface Props {
  nextLabel: string;
  onNext?: () => void;
  onPrevious?: () => void;
  position: number;
  total: number;
}

export default function RiddleNavigation({ nextLabel, onNext, onPrevious, position, total }: Props) {
  return (
    <View style={styles.container}>
      {onNext && (
        <>
          <Pressable accessibilityRole="button" style={styles.next} onPress={onNext}>
            <Text style={styles.nextText}>{nextLabel}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            aria-hidden={!onPrevious}
            disabled={!onPrevious}
            style={[styles.previous, !onPrevious && styles.hidden]}
            onPress={onPrevious}
          >
            <Text style={styles.previousText}>← Previous Riddle</Text>
          </Pressable>
        </>
      )}
      <Text accessibilityLiveRegion="polite" style={styles.position}>Riddle {position} of {total}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    paddingHorizontal: 12,
  },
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
  position: { color: '#6B7280', fontSize: 12, textAlign: 'center' },
  hidden: { opacity: 0 },
});
