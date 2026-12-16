import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { challengesById } from '../constants/Challenges';
import { useRewards } from '../hooks/useRewards';
import RiddleCard from './RiddleCard';
import ScreenTitle from './ScreenTitle';

export default function ChallengeRound() {
  const { top, bottom } = useSafeAreaInsets();
  const { rewards, saveFailed, finishChallenge } = useRewards();
  const riddle = challengesById.get(rewards.activeChallengeId ?? '');
  if (!riddle) return null;

  const done = rewards.rewardedRiddles.includes(riddle.id) || rewards.revealedRiddles.includes(riddle.id);
  const continuePlaying = () => { if (done) void finishChallenge(); };

  return (
    <Modal animationType="fade" onRequestClose={continuePlaying}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, { paddingTop: top + 20, paddingBottom: bottom + 20 }]}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenTitle style={styles.title}>⚡ Surprise Challenge</ScreenTitle>
        <Text style={styles.instructions}>No hints. Type your answer carefully to earn a token.</Text>
        <RiddleCard key={riddle.id} riddle={riddle} challenge />
        {done && (
          <View style={styles.footer}>
            {saveFailed && <Text accessibilityRole="alert" style={styles.instructions}>Couldn’t save your progress. Try again.</Text>}
            <Pressable accessibilityRole="button" style={styles.continue} onPress={continuePlaying}>
              <Text style={styles.continueText}>Continue Playing</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8F7FF' },
  content: { width: '100%', maxWidth: 600, alignSelf: 'center' },
  title: { paddingHorizontal: 20 },
  instructions: { paddingHorizontal: 20, marginTop: 6, marginBottom: 12, fontSize: 15, color: '#4B5563' },
  footer: { alignItems: 'center', marginTop: 12 },
  continue: {
    backgroundColor: '#7C3AED', borderRadius: 22, minHeight: 44, justifyContent: 'center', paddingHorizontal: 18,
  },
  continueText: { fontSize: 16, color: '#FFFFFF', fontWeight: '800' },
});
