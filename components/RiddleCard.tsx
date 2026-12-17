import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Animated,
  Platform,
} from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Riddle } from '../constants/types';
import { categoryColors } from '../constants/Colors';
import { companions, decorations, riddlePoints } from '../constants/Rewards';
import { clawToys } from '../constants/ClawToys';
import { useRewards } from '../hooks/useRewards';
import { useSpeechInput } from '../hooks/useSpeechInput';
import { riddleScoringId } from '../utils/riddleIdentity';
import PrizeCompanion from './PrizeCompanion';

const hintAccent = '#6B21A8';

interface Props {
  riddle: Riddle;
  onFavorite?: () => void;
  isFavorite?: boolean;
  onReveal?: () => void;
  challenge?: boolean;
}

export default function RiddleCard({ riddle, onFavorite, isFavorite, onReveal, challenge = false }: Props) {
  const { rewards, checkGuess, revealWithoutPoints } = useRewards();
  const [revealed, setRevealed] = useState(false);
  const [hintsShown, setHintsShown] = useState(0);
  const [earnedPoints, setEarnedPoints] = useState<number | null>(null);
  const [guess, setGuess] = useState('');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submitPending = useRef(false);
  const faceOpacity = useRef(new Animated.Value(1)).current;
  const decoration = decorations[rewards.active];
  const hintToy = rewards.claw.helper ? clawToys[rewards.claw.helper] : null;
  const scoringId = riddleScoringId(riddle.id);
  const alreadyEarned = rewards.rewardedRiddles.includes(scoringId);
  const canEarn = !alreadyEarned && !rewards.revealedRiddles.includes(scoringId);
  const showAnswer = revealed || (challenge && !canEarn);
  const points = riddlePoints[riddle.difficulty];
  const pointsLabel = challenge ? '+1 token' : canEarn ? `+${points} pts` : 'Practice · 0 pts';

  function updateGuess(text: string) {
    setGuess(text);
    setFeedback('');
  }

  const speech = useSpeechInput(updateGuess);
  const micLabel = {
    idle: 'Speak your guess',
    starting: 'Cancel microphone',
    listening: 'Finish speaking',
    processing: 'Processing speech',
  }[speech.phase];

  useEffect(() => {
    if (!revealed) return;
    const animation = Animated.timing(faceOpacity, {
      toValue: 1,
      duration: 160,
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [faceOpacity, revealed]);

  async function submitAnswer(action: 'check' | 'reveal') {
    if (submitPending.current || (action === 'check' && !guess.trim())) return;
    submitPending.current = true;
    setSubmitting(true);
    setFeedback('');

    try {
      speech.stopListening();
      if (action === 'check') {
        const result = await checkGuess(riddle, guess);
        if (result.status === 'incorrect') {
          setFeedback(challenge ? 'Not quite. Check your spelling and try again.' : 'Not quite. Try again or ask for a hint.');
          return;
        }
        if (result.status !== 'correct') {
          setFeedback('Couldn’t save your guess. Try checking again.');
          return;
        }
        setEarnedPoints(result.points);
      } else {
        const saved = await revealWithoutPoints(riddle.id);
        if (!saved) {
          setFeedback('Couldn’t save your progress. Try revealing again.');
          return;
        }
        setEarnedPoints(null);
      }

      faceOpacity.setValue(0.75);
      setRevealed(true);
      onReveal?.();
    } catch (error) {
      console.warn('Could not open the riddle answer', error);
      setFeedback('Something went wrong. Try again.');
    } finally {
      submitPending.current = false;
      setSubmitting(false);
    }
  }

  function hideAnswer() {
    setRevealed(false);
    setGuess('');
    setFeedback('');
    setHintsShown(0);
  }

  function showHint() {
    setHintsShown(count => Math.min(count + 1, riddle.hints.length));
  }

  const accentColor = categoryColors[riddle.category] ?? '#7C3AED';
  const cardAccent = decoration.accent ?? accentColor;
  const diffColor =
    riddle.difficulty === 'easy' ? '#22C55E' :
    riddle.difficulty === 'medium' ? '#F59E0B' : '#EF4444';

  return (
    <View style={styles.container}>
      {showAnswer ? (
        <Animated.View style={[
          styles.card,
          { borderColor: cardAccent, backgroundColor: cardAccent, opacity: faceOpacity },
        ]}>
          {onFavorite && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isFavorite ? 'Remove from Favorites' : 'Save to Favorites'}
              onPress={onFavorite}
              hitSlop={12}
              style={styles.backHeart}
            >
              <Text style={styles.heart}>{isFavorite ? '❤️' : '🤍'}</Text>
            </Pressable>
          )}
          <Pressable
            accessibilityRole={challenge ? undefined : 'button'}
            accessibilityLabel={`Answer. ${riddle.answer}`}
            accessibilityHint={challenge ? undefined : 'Returns to the question.'}
            onPress={challenge ? undefined : hideAnswer}
            style={styles.answerFace}
          >
            <Text style={styles.answerLabel}>Answer</Text>
            <Text style={styles.answerEmoji}>{riddle.emoji}</Text>
            <Text style={styles.answer}>{riddle.answer}</Text>
            {!challenge && <Text style={styles.tapHintBack}>Tap to see the question</Text>}
          </Pressable>
        </Animated.View>
      ) : (
        <View style={[
          styles.card,
          { borderColor: cardAccent, backgroundColor: decoration.background },
        ]}>
          <View style={styles.topRow}>
            <View style={[styles.badge, { backgroundColor: accentColor }]}>
              <Text style={styles.badgeText}>{riddle.category}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: diffColor }]}>
              <Text style={styles.badgeText}>{riddle.difficulty}</Text>
            </View>
            <Text style={styles.guessPoints}>{pointsLabel}</Text>
          </View>
          <Text style={styles.questionMark} aria-hidden>{decoration.emoji}</Text>
          <Text style={styles.question}>{riddle.question}</Text>
        </View>
      )}

      {rewards.companion && (
        <View style={styles.keychain}>
          <PrizeCompanion key={rewards.companion} companion={companions[rewards.companion]} />
        </View>
      )}

      {showAnswer && (challenge ? alreadyEarned : earnedPoints !== null) && (
        <Text accessibilityLiveRegion="polite" style={styles.earnedPoints}>
          {challenge ? 'Correct! +1 token' : earnedPoints ? `Correct! +${earnedPoints} points` : 'Correct!'}
        </Text>
      )}

      {/* Hints + Reveal — OUTSIDE the card, no flip conflict */}
      {!showAnswer && (
        <View style={styles.controls}>
          {!challenge && hintsShown > 0 && (
            <View style={styles.hints} accessibilityLiveRegion="polite">
              {riddle.hints.slice(0, hintsShown).map((hint, i) => (
                <View key={i} style={styles.hintPanel}>
                  <FontAwesome name="lightbulb-o" color={hintAccent} size={20} aria-hidden />
                  <View style={styles.hintCopy}>
                    <Text style={styles.hintLabel}>Hint {i + 1}</Text>
                    <Text style={styles.hintText}>{hint}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          <View style={styles.guessRow}>
            <TextInput
              accessibilityLabel="Your guess"
              style={styles.guessInput}
              placeholder="Type your guess"
              placeholderTextColor="#6B7280"
              value={guess}
              editable={!submitting}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              submitBehavior="submit"
              onChangeText={text => {
                speech.stopListening();
                updateGuess(text);
              }}
              onSubmitEditing={() => { void submitAnswer('check'); }}
            />
            {!challenge && speech.supported && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={micLabel}
                accessibilityState={{ busy: speech.phase === 'starting' || speech.phase === 'processing' }}
                disabled={submitting || speech.phase === 'processing'}
                onPress={speech.toggleListening}
                style={[styles.speechBtn, speech.phase !== 'idle' && styles.speechBtnActive]}
              >
                <FontAwesome
                  name={speech.phase === 'listening' ? 'stop' : speech.phase === 'idle' ? 'microphone' : 'hourglass-half'}
                  color={hintAccent}
                  size={19}
                  aria-hidden
                />
              </Pressable>
            )}
          </View>
          {!!(feedback || speech.speechFeedback) && (
            <Text accessibilityLiveRegion="polite" style={styles.feedback}>{feedback || speech.speechFeedback}</Text>
          )}

          <View style={styles.buttonRow}>
            <Pressable
              accessibilityRole="button"
              disabled={submitting || !guess.trim()}
              style={[styles.checkBtn, (submitting || !guess.trim()) && styles.checkBtnDisabled]}
              onPress={() => { void submitAnswer('check'); }}
            >
              <Text style={styles.checkBtnText}>Check Guess</Text>
            </Pressable>
            {!challenge && hintsShown < riddle.hints.length && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={hintToy ? `Ask ${hintToy.name} for Hint ${hintsShown + 1}` : `Show Hint ${hintsShown + 1}`}
                style={({ pressed }) => [
                  styles.hintBtn,
                  hintToy && [styles.toyHint, { backgroundColor: hintToy.color }],
                  pressed && hintToy && styles.toyPressed,
                ]}
                onPress={showHint}
              >
                {hintToy
                  ? <Text style={styles.toyHintEmoji} aria-hidden>{hintToy.emoji}</Text>
                  : <FontAwesome name="lightbulb-o" color={hintAccent} size={18} aria-hidden />}
                <Text style={styles.hintBtnText}>Hint {hintsShown + 1}</Text>
              </Pressable>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityHint={canEarn ? 'This riddle becomes practice only.' : undefined}
            style={styles.revealBtn}
            disabled={submitting}
            onPress={() => { void submitAnswer('reveal'); }}
          >
            <Text style={styles.revealBtnText}>
              {challenge ? 'Skip and Show Answer' : canEarn ? 'Reveal Without Points' : 'Reveal Answer'}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 600,
    paddingHorizontal: 20,
    marginVertical: 4,
  },
  card: {
    minHeight: 240,
    borderRadius: 24,
    borderWidth: 3,
    padding: 18,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  keychain: { alignSelf: 'flex-end', marginTop: -8, marginRight: 16, zIndex: 7 },
  topRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'space-between',
    alignItems: 'center',
    alignSelf: 'stretch',
    marginBottom: 12,
  },
  backHeart: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 1,
    padding: 4,
  },
  answerFace: { flexGrow: 1, alignSelf: 'stretch', justifyContent: 'center', alignItems: 'center' },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 12,
    textTransform: 'capitalize',
  },
  heart: {
    fontSize: 26,
  },
  questionMark: {
    fontSize: 36,
    textAlign: 'center',
    marginVertical: 4,
  },
  question: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1E1B4B',
    textAlign: 'center',
    lineHeight: 28,
  },
  // Controls area — below the card
  controls: {
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },
  hints: { alignSelf: 'stretch', gap: 8 },
  hintPanel: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#F3E8FF',
    borderRadius: 14,
    padding: 12,
  },
  hintCopy: { flex: 1, gap: 2 },
  hintLabel: { fontSize: 13, fontWeight: '800', color: hintAccent },
  hintText: { fontSize: 15, color: '#3B175A', lineHeight: 22 },
  hintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: hintAccent,
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  hintBtnText: {
    color: hintAccent,
    fontWeight: '700',
    fontSize: 15,
  },
  guessRow: { alignSelf: 'stretch', flexDirection: 'row', gap: 8 },
  guessInput: {
    flex: 1, minWidth: 0, minHeight: 48, borderWidth: 2, borderColor: '#DDD6FE',
    backgroundColor: '#FFFFFF', borderRadius: 16, paddingHorizontal: 14, color: '#1E1B4B', fontSize: 16,
  },
  speechBtn: {
    minWidth: 48, minHeight: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#EDE9FE',
  },
  speechBtnActive: { backgroundColor: '#DDD6FE' },
  feedback: { color: '#4B5563', fontSize: 14, textAlign: 'center' },
  buttonRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  checkBtn: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#7C3AED',
    borderRadius: 24,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  checkBtnDisabled: { backgroundColor: '#6B647A', shadowOpacity: 0, elevation: 0 },
  checkBtnText: {
    color: '#FFF',
    fontWeight: '800',
    fontSize: 16,
  },
  guessPoints: {
    color: '#1E1B4B', backgroundColor: '#FEF3C7',
    fontSize: 13, fontWeight: '800', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 2,
  },
  toyHint: { minHeight: 58, paddingVertical: 4, borderColor: hintAccent, justifyContent: 'center' },
  toyHintEmoji: { fontSize: 34, lineHeight: 45, includeFontPadding: false },
  toyPressed: { transform: [{ scale: 0.96 }] },
  revealBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  revealBtnText: { color: '#6B7280', fontSize: 14, fontWeight: '700' },
  earnedPoints: {
    alignSelf: 'center', color: '#92400E', backgroundColor: '#FEF3C7',
    fontSize: 14, fontWeight: '800', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, marginTop: 8,
  },
  answerLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 8,
  },
  answerEmoji: {
    fontSize: 64,
    marginBottom: 12,
  },
  answer: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 36,
  },
  tapHintBack: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
    fontStyle: 'italic',
    marginTop: 20,
  },
});
